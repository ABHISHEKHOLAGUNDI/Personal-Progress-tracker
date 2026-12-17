"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CheckSquare,
  Clock,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import {
  calculateDailyTaskProgress,
  calculateHabitConsistency,
  roundTo,
  sumTimeLogsByCategory,
  toLocalDateKey,
} from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import {
  ProductivityCategory,
  Task,
  TimeLogCategory,
} from "@/types/os";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
} from "@/components/ui/primitives";

const CATEGORIES: ProductivityCategory[] = [
  "College",
  "DSA",
  "Development",
  "Courses",
  "Projects",
  "Gym",
  "Personal",
];

const TIME_CATEGORIES: TimeLogCategory[] = [
  "College",
  "DSA",
  "Programming",
  "Projects",
  "Courses",
  "Fitness",
  "Other",
];

export default function ProductivityPage() {
  const {
    state,
    upsertItem,
    deleteItem,
    initializeStarterTemplates,
    showToast,
  } = usePersonalOS();

  const [tab, setTab] = useState("tasks");
  const [selectedDate, setSelectedDate] = useState(toLocalDateKey());

  // Task modal
  const [taskModal, setTaskModal] = useState<Partial<Task> | null>(null);
  // Habit input
  const [newHabitName, setNewHabitName] = useState("");
  const [newHabitCat, setNewHabitCat] = useState("Personal");
  // Time block form
  const [blockForm, setBlockForm] = useState({
    start_time: "09:00",
    end_time: "10:30",
    title: "",
    category: "DSA" as ProductivityCategory,
  });
  // Time log form
  const [timeLogForm, setTimeLogForm] = useState({
    category: "DSA" as TimeLogCategory,
    minutes: 60,
    notes: "",
  });

  // Pomodoro Focus Timer
  const [focusPreset, setFocusPreset] = useState<"25/5" | "50/10" | "custom">(
    "25/5"
  );
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [focusCategory, setFocusCategory] = useState<string>("DSA");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const todayKey = toLocalDateKey();

  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      const now = new Date().toISOString();
      upsertItem("focus_sessions", {
        id: makeId(),
        date: todayKey,
        category: focusCategory,
        duration_minutes: focusMinutes,
        mode: focusPreset,
        started_at: now,
        completed_at: now,
        notes: `${focusPreset} completed`,
      });
      showToast(
        `Focus session (${focusMinutes}m ${focusCategory}) saved!`,
        "success"
      );
      setSecondsLeft(focusMinutes * 60);
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [timerRunning, secondsLeft, focusCategory, focusMinutes, focusPreset, todayKey, upsertItem, showToast]);

  const taskStats = useMemo(
    () => calculateDailyTaskProgress(state.tasks, selectedDate),
    [state.tasks, selectedDate]
  );

  const timeBreakdown = useMemo(() => {
    const dayLogs = state.time_logs.filter((t) => t.date === selectedDate);
    const sums = sumTimeLogsByCategory(dayLogs);
    return TIME_CATEGORIES.map((cat) => ({
      category: cat,
      hours: roundTo((sums[cat] || 0) / 60, 2),
      minutes: sums[cat] || 0,
    }));
  }, [state.time_logs, selectedDate]);

  const focusTodayMinutes = state.focus_sessions
    .filter((f) => f.date === selectedDate)
    .reduce((s, f) => s + f.duration_minutes, 0);

  const toggleHabitToday = async (habitId: string) => {
    const existing = state.habit_logs.find(
      (l) => l.habit_id === habitId && l.date === selectedDate
    );
    if (existing) {
      await upsertItem("habit_logs", {
        ...existing,
        completed: !existing.completed,
      });
    } else {
      await upsertItem("habit_logs", {
        id: makeId(),
        habit_id: habitId,
        date: selectedDate,
        completed: true,
        notes: "",
      });
    }
  };

  const saveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskModal?.title?.trim()) return;
    await upsertItem("tasks", {
      id: taskModal.id || makeId(),
      title: taskModal.title.trim(),
      category: (taskModal.category as ProductivityCategory) || "Personal",
      priority: taskModal.priority || "Medium",
      due_date: taskModal.due_date || selectedDate,
      estimated_minutes: Number(taskModal.estimated_minutes ?? 30),
      actual_minutes: Number(taskModal.actual_minutes ?? 0),
      is_completed: Boolean(taskModal.is_completed),
      completed_at: taskModal.is_completed
        ? taskModal.completed_at || new Date().toISOString()
        : null,
      notes: taskModal.notes || "",
    });
    setTaskModal(null);
    showToast("Task saved", "success");
  };

  const saveFocusSessionNow = async () => {
    const elapsedMin = Math.max(
      1,
      Math.round((focusMinutes * 60 - secondsLeft) / 60) || focusMinutes
    );
    const now = new Date().toISOString();
    await upsertItem("focus_sessions", {
      id: makeId(),
      date: todayKey,
      category: focusCategory,
      duration_minutes: elapsedMin,
      mode: focusPreset,
      started_at: now,
      completed_at: now,
      notes: "Manually logged focus session",
    });
    setTimerRunning(false);
    setSecondsLeft(focusMinutes * 60);
    showToast(`Saved ${elapsedMin}m focus session`, "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Productivity System"
        subtitle="Task manager, time-blocked daily planner, habit streaks, Pomodoro timer & time allocation"
        actions={
          <>
            <Input
              type="date"
              aria-label="Productivity Date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <Button
              onClick={() =>
                setTaskModal({
                  category: "DSA",
                  priority: "Medium",
                  due_date: selectedDate,
                  estimated_minutes: 30,
                  actual_minutes: 0,
                  is_completed: false,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Task
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Tasks Completed"
          value={`${taskStats.completed} / ${taskStats.total}`}
          subtext={`${taskStats.completionPct}% done`}
          accent
          icon={<CheckSquare className="h-4 w-4" />}
        />
        <StatCard
          label="Active Habits"
          value={state.habits.filter((h) => h.is_active).length}
          icon={<Flame className="h-4 w-4 text-orange-400" />}
        />
        <StatCard
          label="Focus Time"
          value={`${roundTo(focusTodayMinutes / 60, 2)}h`}
          subtext={`${focusTodayMinutes} min logged`}
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Time Tracked"
          value={`${roundTo(
            timeBreakdown.reduce((s, b) => s + b.minutes, 0) / 60,
            2
          )}h`}
          subtext={`On ${selectedDate}`}
        />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "tasks", label: "Task Manager", count: state.tasks.length },
          { id: "habits", label: "Habit Tracker", count: state.habits.length },
          { id: "planner", label: "Daily Planner" },
          { id: "focus", label: "Focus Timer & Time Tracking" },
        ]}
      />

      {/* TASK MANAGER TAB */}
      {tab === "tasks" && (
        <div className="space-y-3">
          {state.tasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-5 w-5" />}
              title="No Tasks Added"
              description="Add tasks with categories, priorities, due dates, and estimated vs actual minutes."
              action={
                <Button
                  onClick={() =>
                    setTaskModal({
                      category: "Personal",
                      priority: "Medium",
                      due_date: selectedDate,
                      estimated_minutes: 30,
                    })
                  }
                >
                  <Plus className="h-4 w-4" /> Create First Task
                </Button>
              }
            />
          ) : (
            state.tasks.map((t) => (
              <Card
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5"
              >
                <label className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={t.is_completed}
                    onChange={() =>
                      upsertItem("tasks", {
                        ...t,
                        is_completed: !t.is_completed,
                        completed_at: !t.is_completed
                          ? new Date().toISOString()
                          : null,
                      })
                    }
                    className="accent-[#a3e635]"
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium truncate ${
                        t.is_completed ? "line-through text-muted" : ""
                      }`}
                    >
                      {t.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted mt-0.5">
                      <Badge>{t.category}</Badge>
                      <Badge
                        variant={
                          t.priority === "Critical" || t.priority === "High"
                            ? "danger"
                            : "default"
                        }
                      >
                        {t.priority}
                      </Badge>
                      <span className="font-mono">
                        Due: {t.due_date || "None"} · Est {t.estimated_minutes}m
                      </span>
                    </div>
                  </div>
                </label>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setTaskModal(t)}
                  >
                    Edit
                  </Button>
                  <button
                    type="button"
                    onClick={() => deleteItem("tasks", t.id)}
                    className="p-1.5 text-muted hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* HABIT TRACKER TAB */}
      {tab === "habits" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newHabitName.trim()) return;
              await upsertItem("habits", {
                id: makeId(),
                name: newHabitName.trim(),
                category: newHabitCat,
                is_active: true,
              });
              setNewHabitName("");
              showToast("Habit created", "success");
            }}
            className="flex flex-wrap gap-2"
          >
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="New daily habit (e.g., Read 15 pages)"
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
              />
            </div>
            <div className="w-40">
              <Select
                value={newHabitCat}
                onChange={(e) => setNewHabitCat(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit">
              <Plus className="h-3.5 w-3.5" /> Add Habit
            </Button>
          </form>

          {state.habits.length === 0 ? (
            <EmptyState
              icon={<Flame className="h-5 w-5" />}
              title="No Habits Configured"
              description="Load starter habits (Solve DSA, Study college, Code 1h, Exercise, Track nutrition) or add your own."
              action={
                <Button onClick={initializeStarterTemplates}>
                  Load Starter Habits
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.habits.map((h) => {
                const cons = calculateHabitConsistency(
                  h,
                  state.habit_logs,
                  30,
                  selectedDate
                );
                return (
                  <Card key={h.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cons.completedToday}
                          onChange={() => toggleHabitToday(h.id)}
                          className="h-4 w-4 accent-[#a3e635]"
                        />
                        <div>
                          <div className="text-sm font-semibold">{h.name}</div>
                          <div className="text-xs text-muted">
                            {h.category} · Streak: {cons.currentStreak}d (Best:{" "}
                            {cons.longestStreak}d)
                          </div>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteItem("habits", h.id)}
                        className="text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-secondary">
                        <span>30-day consistency ({cons.windowCount}/30)</span>
                        <span className="font-mono text-accent">
                          {cons.consistencyPct}%
                        </span>
                      </div>
                      <ProgressBar value={cons.consistencyPct} />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DAILY PLANNER TAB */}
      {tab === "planner" && (
        <div className="space-y-4">
          <Card>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!blockForm.title.trim()) return;
                await upsertItem("daily_time_blocks", {
                  id: makeId(),
                  date: selectedDate,
                  start_time: blockForm.start_time,
                  end_time: blockForm.end_time,
                  title: blockForm.title.trim(),
                  category: blockForm.category,
                  is_completed: false,
                });
                setBlockForm({ ...blockForm, title: "" });
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
            >
              <div className="sm:col-span-2">
                <Input
                  label="Start"
                  type="time"
                  value={blockForm.start_time}
                  onChange={(e) =>
                    setBlockForm({ ...blockForm, start_time: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="End"
                  type="time"
                  value={blockForm.end_time}
                  onChange={(e) =>
                    setBlockForm({ ...blockForm, end_time: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-4">
                <Input
                  label="Time Block Activity"
                  required
                  placeholder="Dynamic Programming Practice"
                  value={blockForm.title}
                  onChange={(e) =>
                    setBlockForm({ ...blockForm, title: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Select
                  label="Category"
                  value={blockForm.category}
                  onChange={(e) =>
                    setBlockForm({
                      ...blockForm,
                      category: e.target.value as ProductivityCategory,
                    })
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full">
                  Add Block
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-2">
            {state.daily_time_blocks
              .filter((b) => b.date === selectedDate)
              .sort((a, b) => a.start_time.localeCompare(b.start_time))
              .map((b) => (
                <Card
                  key={b.id}
                  className="flex items-center justify-between gap-3 p-3"
                >
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={b.is_completed}
                      onChange={() =>
                        upsertItem("daily_time_blocks", {
                          ...b,
                          is_completed: !b.is_completed,
                        })
                      }
                      className="accent-[#a3e635]"
                    />
                    <span className="font-mono text-xs text-accent">
                      {b.start_time} – {b.end_time}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        b.is_completed ? "line-through text-muted" : ""
                      }`}
                    >
                      {b.title}
                    </span>
                    <Badge>{b.category}</Badge>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteItem("daily_time_blocks", b.id)}
                    className="text-muted hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </Card>
              ))}
          </div>
        </div>
      )}

      {/* FOCUS TIMER & TIME TRACKING TAB */}
      {tab === "focus" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 space-y-4">
            <h2 className="text-sm font-semibold">Pomodoro Focus Timer</h2>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={focusPreset === "25/5" ? "primary" : "secondary"}
                onClick={() => {
                  setFocusPreset("25/5");
                  setFocusMinutes(25);
                  setSecondsLeft(25 * 60);
                  setTimerRunning(false);
                }}
              >
                25m Focus / 5m Break
              </Button>
              <Button
                size="sm"
                variant={focusPreset === "50/10" ? "primary" : "secondary"}
                onClick={() => {
                  setFocusPreset("50/10");
                  setFocusMinutes(50);
                  setSecondsLeft(50 * 60);
                  setTimerRunning(false);
                }}
              >
                50m Focus / 10m Break
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Category"
                value={focusCategory}
                onChange={(e) => setFocusCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Input
                label="Custom Minutes"
                type="number"
                min={1}
                value={focusMinutes}
                onChange={(e) => {
                  const m = Math.max(1, Number(e.target.value));
                  setFocusPreset("custom");
                  setFocusMinutes(m);
                  setSecondsLeft(m * 60);
                  setTimerRunning(false);
                }}
              />
            </div>

            <div className="rounded-2xl border border-subtle bg-surface-2 py-8 text-center">
              <div className="text-5xl font-mono font-bold text-accent">
                {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                {String(secondsLeft % 60).padStart(2, "0")}
              </div>
              <div className="mt-4 flex justify-center gap-2">
                <Button onClick={() => setTimerRunning((r) => !r)}>
                  {timerRunning ? (
                    <>
                      <Pause className="h-4 w-4" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" /> Start Focus
                    </>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(focusMinutes * 60);
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button variant="secondary" onClick={saveFocusSessionNow}>
                  Save Session
                </Button>
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-7 space-y-4">
            <h2 className="text-sm font-semibold">
              Where Your Time Is Actually Going ({selectedDate})
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await upsertItem("time_logs", {
                  id: makeId(),
                  date: selectedDate,
                  category: timeLogForm.category,
                  duration_minutes: Number(timeLogForm.minutes),
                  notes: timeLogForm.notes,
                });
                setTimeLogForm({ ...timeLogForm, notes: "" });
                showToast("Time logged", "success");
              }}
              className="grid grid-cols-12 gap-2 items-end"
            >
              <div className="col-span-4">
                <Select
                  label="Activity"
                  value={timeLogForm.category}
                  onChange={(e) =>
                    setTimeLogForm({
                      ...timeLogForm,
                      category: e.target.value as TimeLogCategory,
                    })
                  }
                >
                  {TIME_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="col-span-3">
                <Input
                  label="Minutes"
                  type="number"
                  min={5}
                  value={timeLogForm.minutes}
                  onChange={(e) =>
                    setTimeLogForm({
                      ...timeLogForm,
                      minutes: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="col-span-3">
                <Input
                  label="Notes"
                  value={timeLogForm.notes}
                  onChange={(e) =>
                    setTimeLogForm({ ...timeLogForm, notes: e.target.value })
                  }
                />
              </div>
              <div className="col-span-2">
                <Button type="submit" className="w-full">
                  Log
                </Button>
              </div>
            </form>

            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="category" stroke="#a1a1aa" fontSize={11} />
                  <YAxis stroke="#a1a1aa" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101014",
                      borderColor: "rgba(255,255,255,0.14)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="hours"
                    name="Hours"
                    fill="#a3e635"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Task Modal */}
      <Modal
        open={Boolean(taskModal)}
        onClose={() => setTaskModal(null)}
        title={taskModal?.id ? "Edit Task" : "Add Task"}
      >
        {taskModal && (
          <form onSubmit={saveTask} className="space-y-3">
            <Input
              label="Task Name"
              required
              value={taskModal.title || ""}
              onChange={(e) =>
                setTaskModal({ ...taskModal, title: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Category"
                value={taskModal.category || "Personal"}
                onChange={(e) =>
                  setTaskModal({
                    ...taskModal,
                    category: e.target.value as ProductivityCategory,
                  })
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Select
                label="Priority"
                value={taskModal.priority || "Medium"}
                onChange={(e) =>
                  setTaskModal({
                    ...taskModal,
                    priority: e.target.value as Task["priority"],
                  })
                }
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Due Date"
                type="date"
                value={taskModal.due_date || selectedDate}
                onChange={(e) =>
                  setTaskModal({ ...taskModal, due_date: e.target.value })
                }
              />
              <Input
                label="Est. Min"
                type="number"
                value={taskModal.estimated_minutes ?? 30}
                onChange={(e) =>
                  setTaskModal({
                    ...taskModal,
                    estimated_minutes: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Actual Min"
                type="number"
                value={taskModal.actual_minutes ?? 0}
                onChange={(e) =>
                  setTaskModal({
                    ...taskModal,
                    actual_minutes: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setTaskModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Task</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

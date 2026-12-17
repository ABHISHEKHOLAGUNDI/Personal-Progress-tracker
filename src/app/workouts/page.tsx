"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Dumbbell,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
  Trophy,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import {
  addDaysToDateKey,
  calculateEstimated1RM,
  calculateExercisePRs,
  calculateWorkoutVolume,
  roundTo,
  toLocalDateKey,
} from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import {
  MuscleGroup,
  WorkoutExercise,
  WorkoutSet,
} from "@/types/os";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from "@/components/ui/primitives";

interface DraftSet {
  id: string;
  reps: number;
  weight_kg: number;
  is_warmup: boolean;
}

interface DraftExercise {
  id: string;
  exercise_id: string | null;
  exercise_name: string;
  muscle_group: MuscleGroup;
  sets: DraftSet[];
}

export default function WorkoutsPage() {
  const {
    state,
    upsertItem,
    upsertMany,
    deleteItem,
    initializeStarterTemplates,
    showToast,
  } = usePersonalOS();

  const [tab, setTab] = useState("log");
  const [splitName, setSplitName] = useState("Push Day (PPL)");
  const [workoutDate, setWorkoutDate] = useState(toLocalDateKey());
  const [durationMin, setDurationMin] = useState(60);
  const [workoutNotes, setWorkoutNotes] = useState("");
  const [draftExercises, setDraftExercises] = useState<DraftExercise[]>([]);
  const [selectedExerciseName, setSelectedExerciseName] = useState("");

  // Rest Timer
  const [restSeconds, setRestSeconds] = useState(90);
  const [restRemaining, setRestRemaining] = useState(90);
  const [restRunning, setRestRunning] = useState(false);

  // Exercise library modal
  const [exerciseModal, setExerciseModal] = useState<{
    name: string;
    muscle_group: MuscleGroup;
    equipment: string;
  } | null>(null);
  const [progressExercise, setProgressExercise] = useState<string>("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayKey = toLocalDateKey();
  const weekStartKey = addDaysToDateKey(todayKey, -6);

  useEffect(() => {
    if (!restRunning) return;
    if (restRemaining <= 0) {
      setRestRunning(false);
      showToast("Rest timer complete — start your next set!", "info");
      return;
    }
    const timer = setTimeout(() => setRestRemaining((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [restRunning, restRemaining, showToast]);

  const prs = useMemo(
    () =>
      calculateExercisePRs(
        state.workouts,
        state.workout_exercises,
        state.workout_sets
      ),
    [state.workouts, state.workout_exercises, state.workout_sets]
  );

  const weeklyStats = useMemo(() => {
    const weekWorkouts = state.workouts.filter(
      (w) => w.date >= weekStartKey && w.date <= todayKey
    );
    const weekIds = new Set(weekWorkouts.map((w) => w.id));
    const weekWeIds = new Set(
      state.workout_exercises
        .filter((we) => weekIds.has(we.workout_id))
        .map((we) => we.id)
    );
    const weekSets = state.workout_sets.filter((s) =>
      weekWeIds.has(s.workout_exercise_id)
    );
    return {
      workoutsThisWeek: weekWorkouts.length,
      weeklyVolume: calculateWorkoutVolume(weekSets),
      totalWorkouts: state.workouts.length,
    };
  }, [state.workouts, state.workout_exercises, state.workout_sets, weekStartKey, todayKey]);

  const progressionData = useMemo(() => {
    const targetName =
      progressExercise ||
      prs[0]?.exerciseName ||
      state.exercises[0]?.name ||
      "";
    if (!targetName) return [];

    const workoutDateMap = new Map(state.workouts.map((w) => [w.id, w.date]));
    const matchingWE = state.workout_exercises.filter(
      (we) => we.exercise_name === targetName
    );
    const points: Array<{ date: string; maxWeight: number; e1rm: number; volume: number }> = [];

    for (const we of matchingWE) {
      const date = workoutDateMap.get(we.workout_id);
      if (!date) continue;
      const sets = state.workout_sets.filter(
        (s) => s.workout_exercise_id === we.id && !s.is_warmup
      );
      if (sets.length === 0) continue;
      const maxWeight = Math.max(...sets.map((s) => s.weight_kg));
      const e1rm = Math.max(
        ...sets.map((s) => calculateEstimated1RM(s.weight_kg, s.reps))
      );
      const volume = calculateWorkoutVolume(sets);
      points.push({ date, maxWeight, e1rm, volume });
    }
    return points.sort((a, b) => a.date.localeCompare(b.date));
  }, [progressExercise, prs, state.exercises, state.workouts, state.workout_exercises, state.workout_sets]);

  const addExerciseToDraft = (name: string) => {
    const ex = state.exercises.find((e) => e.name === name);
    setDraftExercises((prev) => [
      ...prev,
      {
        id: makeId(),
        exercise_id: ex?.id ?? null,
        exercise_name: name,
        muscle_group: ex?.muscle_group ?? "Chest",
        sets: [{ id: makeId(), reps: 10, weight_kg: 20, is_warmup: false }],
      },
    ]);
  };

  const loadSplitTemplate = (splitId: string) => {
    const sp = state.workout_splits.find((s) => s.id === splitId);
    if (!sp) return;
    setSplitName(sp.name);
    setDraftExercises(
      sp.exercise_names.map((name) => {
        const ex = state.exercises.find((e) => e.name === name);
        return {
          id: makeId(),
          exercise_id: ex?.id ?? null,
          exercise_name: name,
          muscle_group: ex?.muscle_group ?? "Chest",
          sets: [
            { id: makeId(), reps: 10, weight_kg: 20, is_warmup: false },
            { id: makeId(), reps: 10, weight_kg: 20, is_warmup: false },
            { id: makeId(), reps: 8, weight_kg: 20, is_warmup: false },
          ],
        };
      })
    );
  };

  const saveWorkout = async () => {
    if (draftExercises.length === 0) {
      showToast("Add at least one exercise before saving workout", "error");
      return;
    }
    const workoutId = makeId();
    await upsertItem("workouts", {
      id: workoutId,
      date: workoutDate,
      split_name: splitName || "Custom Workout",
      duration_minutes: Number(durationMin || 45),
      notes: workoutNotes,
    });

    const weList: WorkoutExercise[] = [];
    const setList: WorkoutSet[] = [];
    draftExercises.forEach((de, idx) => {
      const weId = makeId();
      weList.push({
        id: weId,
        workout_id: workoutId,
        exercise_id: de.exercise_id,
        exercise_name: de.exercise_name,
        muscle_group: de.muscle_group,
        sort_order: idx,
        notes: "",
      });
      de.sets.forEach((s, sIdx) => {
        setList.push({
          id: makeId(),
          workout_exercise_id: weId,
          set_number: sIdx + 1,
          reps: Number(s.reps),
          weight_kg: Number(s.weight_kg),
          is_warmup: s.is_warmup,
          rpe: null,
        });
      });
    });

    await upsertMany("workout_exercises", weList);
    await upsertMany("workout_sets", setList);
    setDraftExercises([]);
    setWorkoutNotes("");
    showToast("Workout and sets saved!", "success");
  };

  const draftVolume = useMemo(() => {
    let vol = 0;
    for (const ex of draftExercises) {
      for (const s of ex.sets) {
        if (!s.is_warmup) vol += s.reps * s.weight_kg;
      }
    }
    return roundTo(vol, 1);
  }, [draftExercises]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fitness & Workout Tracker"
        subtitle="Exercise library, PPL/Upper-Lower splits, set-by-set logger, rest timer & PR progression"
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              setExerciseModal({
                name: "",
                muscle_group: "Chest",
                equipment: "Dumbbell",
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Custom Exercise
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Workouts"
          value={weeklyStats.totalWorkouts}
          icon={<Dumbbell className="h-4 w-4" />}
        />
        <StatCard
          label="Weekly Frequency"
          value={`${weeklyStats.workoutsThisWeek} / 7d`}
          accent
          icon={<Flame className="h-4 w-4" />}
        />
        <StatCard
          label="7-Day Volume"
          value={`${weeklyStats.weeklyVolume.toLocaleString()} kg`}
        />
        <StatCard
          label="Exercises with PRs"
          value={prs.length}
          icon={<Trophy className="h-4 w-4 text-amber-400" />}
        />
      </div>

      {/* Rest Timer Bar */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-4 border-[#a3e635]/20">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-muted text-accent">
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-muted uppercase tracking-wider">
              Rest Timer
            </div>
            <div className="text-2xl font-mono font-bold text-accent">
              {Math.floor(restRemaining / 60)}:
              {String(restRemaining % 60).padStart(2, "0")}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[60, 90, 120, 180].map((sec) => (
            <Button
              key={sec}
              size="sm"
              variant={restSeconds === sec ? "primary" : "secondary"}
              onClick={() => {
                setRestSeconds(sec);
                setRestRemaining(sec);
                setRestRunning(false);
              }}
            >
              {sec}s
            </Button>
          ))}
          <Button
            size="sm"
            onClick={() => setRestRunning((r) => !r)}
          >
            {restRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Start
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setRestRunning(false);
              setRestRemaining(restSeconds);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </Card>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "log", label: "Log Workout" },
          { id: "history", label: "Workout History", count: state.workouts.length },
          { id: "prs", label: "PRs & Progression", count: prs.length },
          { id: "library", label: "Exercise Library", count: state.exercises.length },
        ]}
      />

      {state.exercises.length === 0 && tab === "library" && (
        <EmptyState
          icon={<Dumbbell className="h-5 w-5" />}
          title="Exercise Library Empty"
          description="Load the standard library covering Chest, Back, Shoulders, Arms, Legs, and Core."
          action={
            <Button onClick={initializeStarterTemplates}>
              Load Exercise Library & PPL Splits
            </Button>
          }
        />
      )}

      {/* LOG WORKOUT TAB */}
      {tab === "log" && (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Select
                label="Load Split Template"
                value=""
                onChange={(e) => loadSplitTemplate(e.target.value)}
              >
                <option value="">Choose PPL / Split Template...</option>
                {state.workout_splits.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.split_type})
                  </option>
                ))}
              </Select>
              <Input
                label="Session / Split Name"
                value={splitName}
                onChange={(e) => setSplitName(e.target.value)}
              />
              <Input
                label="Date"
                type="date"
                value={workoutDate}
                onChange={(e) => setWorkoutDate(e.target.value)}
              />
              <Input
                label="Duration (min)"
                type="number"
                min={1}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
              />
            </div>

            <div className="flex flex-wrap items-end gap-2 border-t border-subtle pt-3">
              <div className="flex-1 min-w-[220px]">
                <Select
                  label="Add Exercise from Library"
                  value={selectedExerciseName}
                  onChange={(e) => setSelectedExerciseName(e.target.value)}
                >
                  <option value="">Select exercise...</option>
                  {state.exercises.map((ex) => (
                    <option key={ex.id} value={ex.name}>
                      {ex.name} ({ex.muscle_group})
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                variant="secondary"
                disabled={!selectedExerciseName}
                onClick={() => {
                  if (selectedExerciseName) {
                    addExerciseToDraft(selectedExerciseName);
                    setSelectedExerciseName("");
                  }
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Exercise
              </Button>
            </div>
          </Card>

          {draftExercises.length > 0 && (
            <div className="space-y-3">
              {draftExercises.map((ex, exIdx) => (
                <Card key={ex.id} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{ex.exercise_name}</h3>
                      <Badge>{ex.muscle_group}</Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setDraftExercises((prev) =>
                          prev.filter((item) => item.id !== ex.id)
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {ex.sets.map((s, sIdx) => (
                      <div
                        key={s.id}
                        className="grid grid-cols-12 gap-2 items-center text-xs"
                      >
                        <div className="col-span-2 font-mono text-muted">
                          Set {sIdx + 1}
                        </div>
                        <div className="col-span-3">
                          <Input
                            type="number"
                            step="0.5"
                            min={0}
                            aria-label="Weight kg"
                            value={s.weight_kg}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setDraftExercises((prev) =>
                                prev.map((item, i) =>
                                  i !== exIdx
                                    ? item
                                    : {
                                        ...item,
                                        sets: item.sets.map((st, j) =>
                                          j === sIdx ? { ...st, weight_kg: val } : st
                                        ),
                                      }
                                )
                              );
                            }}
                          />
                        </div>
                        <div className="col-span-1 text-muted">kg</div>
                        <div className="col-span-3">
                          <Input
                            type="number"
                            min={0}
                            aria-label="Reps"
                            value={s.reps}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setDraftExercises((prev) =>
                                prev.map((item, i) =>
                                  i !== exIdx
                                    ? item
                                    : {
                                        ...item,
                                        sets: item.sets.map((st, j) =>
                                          j === sIdx ? { ...st, reps: val } : st
                                        ),
                                      }
                                )
                              );
                            }}
                          />
                        </div>
                        <div className="col-span-2 flex items-center gap-1">
                          <label className="flex items-center gap-1 text-[11px] text-muted cursor-pointer">
                            <input
                              type="checkbox"
                              checked={s.is_warmup}
                              onChange={() =>
                                setDraftExercises((prev) =>
                                  prev.map((item, i) =>
                                    i !== exIdx
                                      ? item
                                      : {
                                          ...item,
                                          sets: item.sets.map((st, j) =>
                                            j === sIdx
                                              ? { ...st, is_warmup: !st.is_warmup }
                                              : st
                                          ),
                                        }
                                  )
                                )
                              }
                            />
                            Warm
                          </label>
                        </div>
                        <div className="col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setDraftExercises((prev) =>
                                prev.map((item, i) =>
                                  i !== exIdx
                                    ? item
                                    : {
                                        ...item,
                                        sets: item.sets.filter((_, j) => j !== sIdx),
                                      }
                                )
                              )
                            }
                            className="text-muted hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setDraftExercises((prev) =>
                        prev.map((item, i) => {
                          if (i !== exIdx) return item;
                          const last = item.sets[item.sets.length - 1];
                          return {
                            ...item,
                            sets: [
                              ...item.sets,
                              {
                                id: makeId(),
                                reps: last?.reps ?? 10,
                                weight_kg: last?.weight_kg ?? 20,
                                is_warmup: false,
                              },
                            ],
                          };
                        })
                      )
                    }
                  >
                    + Add Set
                  </Button>
                </Card>
              ))}

              <Card className="space-y-3">
                <Textarea
                  label="Workout Notes"
                  value={workoutNotes}
                  onChange={(e) => setWorkoutNotes(e.target.value)}
                  placeholder="Energy level, progressive overload notes..."
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-secondary">
                    Working Volume:{" "}
                    <strong className="font-mono text-accent">
                      {draftVolume.toLocaleString()} kg
                    </strong>
                  </span>
                  <Button onClick={saveWorkout}>Save Completed Workout</Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* HISTORY TAB */}
      {tab === "history" && (
        <div className="space-y-3">
          {state.workouts.length === 0 ? (
            <EmptyState
              icon={<Dumbbell className="h-5 w-5" />}
              title="No Workouts Logged Yet"
              description="Log your first workout session to track volume, frequency, and personal bests."
            />
          ) : (
            [...state.workouts]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((w) => {
                const wes = state.workout_exercises.filter(
                  (e) => e.workout_id === w.id
                );
                const weIds = new Set(wes.map((e) => e.id));
                const sets = state.workout_sets.filter((s) =>
                  weIds.has(s.workout_exercise_id)
                );
                const vol = calculateWorkoutVolume(sets);
                return (
                  <Card key={w.id} className="space-y-2.5">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="accent">{w.date}</Badge>
                          <span className="text-xs font-mono text-muted">
                            {w.duration_minutes}m · {vol.toLocaleString()} kg vol
                          </span>
                        </div>
                        <h3 className="mt-1 text-base font-semibold">
                          {w.split_name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(w.id)}
                        className="text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {wes.map((we) => {
                        const exSets = sets.filter(
                          (s) => s.workout_exercise_id === we.id
                        );
                        return (
                          <div
                            key={we.id}
                            className="rounded-lg bg-surface-2 px-3 py-2 border border-subtle"
                          >
                            <div className="font-medium">{we.exercise_name}</div>
                            <div className="text-muted font-mono text-[11px] mt-0.5">
                              {exSets
                                .map((s) => `${s.weight_kg}kg×${s.reps}`)
                                .join(" · ")}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })
          )}
        </div>
      )}

      {/* PRS & PROGRESSION TAB */}
      {tab === "prs" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Exercise Progression</h3>
              <div className="w-56">
                <Select
                  value={progressExercise || prs[0]?.exerciseName || ""}
                  onChange={(e) => setProgressExercise(e.target.value)}
                >
                  {state.exercises.map((ex) => (
                    <option key={ex.id} value={ex.name}>
                      {ex.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            {progressionData.length === 0 ? (
              <p className="text-xs text-muted py-12 text-center">
                Log sets for this exercise across sessions to view progression.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progressionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" stroke="#a1a1aa" fontSize={11} />
                    <YAxis stroke="#a1a1aa" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#101014",
                        borderColor: "rgba(255,255,255,0.14)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="maxWeight"
                      name="Max Weight (kg)"
                      stroke="#a3e635"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="e1rm"
                      name="Est. 1RM (kg)"
                      stroke="#38bdf8"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-semibold">Personal Records (Working Sets)</h3>
            {prs.length === 0 ? (
              <p className="text-xs text-muted">No PRs recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {prs.map((pr) => (
                  <div
                    key={pr.exerciseName}
                    className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-xs border border-subtle"
                  >
                    <div>
                      <div className="font-medium">{pr.exerciseName}</div>
                      <div className="text-muted font-mono text-[11px]">
                        Best: {pr.maxWeightKg}kg × {pr.bestSetReps} ({pr.achievedDate})
                      </div>
                    </div>
                    <Badge variant="accent">e1RM {pr.bestEstimated1RM}kg</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* LIBRARY TAB */}
      {tab === "library" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {state.exercises.map((ex) => (
            <Card key={ex.id} className="flex items-center justify-between p-3.5">
              <div>
                <div className="text-sm font-medium">{ex.name}</div>
                <div className="text-xs text-muted">
                  {ex.muscle_group} · {ex.equipment}
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  addExerciseToDraft(ex.name);
                  setTab("log");
                }}
              >
                + Log
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* Custom Exercise Modal */}
      <Modal
        open={Boolean(exerciseModal)}
        onClose={() => setExerciseModal(null)}
        title="Add Custom Exercise"
      >
        {exerciseModal && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!exerciseModal.name.trim()) return;
              await upsertItem("exercises", {
                id: makeId(),
                name: exerciseModal.name.trim(),
                muscle_group: exerciseModal.muscle_group,
                equipment: exerciseModal.equipment,
                is_default: false,
                notes: "",
              });
              setExerciseModal(null);
              showToast("Exercise added to library", "success");
            }}
            className="space-y-3"
          >
            <Input
              label="Exercise Name"
              required
              value={exerciseModal.name}
              onChange={(e) =>
                setExerciseModal({ ...exerciseModal, name: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Muscle Group"
                value={exerciseModal.muscle_group}
                onChange={(e) =>
                  setExerciseModal({
                    ...exerciseModal,
                    muscle_group: e.target.value as MuscleGroup,
                  })
                }
              >
                {[
                  "Chest",
                  "Back",
                  "Shoulders",
                  "Arms",
                  "Legs",
                  "Core",
                  "Cardio",
                  "Full Body",
                ].map((mg) => (
                  <option key={mg} value={mg}>
                    {mg}
                  </option>
                ))}
              </Select>
              <Input
                label="Equipment"
                value={exerciseModal.equipment}
                onChange={(e) =>
                  setExerciseModal({
                    ...exerciseModal,
                    equipment: e.target.value,
                  })
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setExerciseModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Add Exercise</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteItem("workouts", confirmDeleteId);
        }}
        title="Delete Workout"
        description="Remove this workout session from your history?"
      />
    </div>
  );
}

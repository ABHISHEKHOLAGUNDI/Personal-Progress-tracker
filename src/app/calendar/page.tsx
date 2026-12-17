"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Trash2,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import { addDaysToDateKey, toLocalDateKey } from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import { CalendarCategory, CalendarEvent } from "@/types/os";
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
} from "@/components/ui/primitives";

interface UnifiedCalendarItem {
  id: string;
  sourceType:
    | "calendar_event"
    | "exam"
    | "assignment"
    | "course"
    | "dsa_revision"
    | "project"
    | "workout"
    | "task";
  sourceId: string;
  date: string;
  title: string;
  category: CalendarCategory;
  timeLabel?: string;
  movable: boolean;
}

export default function CalendarPage() {
  const { state, upsertItem, deleteItem, showToast } = usePersonalOS();
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [anchorDate, setAnchorDate] = useState(toLocalDateKey());
  const [eventModal, setEventModal] = useState<Partial<CalendarEvent> | null>(
    null
  );

  const items = useMemo<UnifiedCalendarItem[]>(() => {
    const list: UnifiedCalendarItem[] = [];

    for (const ev of state.calendar_events) {
      list.push({
        id: `ev-${ev.id}`,
        sourceType: "calendar_event",
        sourceId: ev.id,
        date: ev.event_date,
        title: ev.title,
        category: ev.category,
        timeLabel: ev.start_time || undefined,
        movable: true,
      });
    }
    for (const ex of state.examinations) {
      list.push({
        id: `ex-${ex.id}`,
        sourceType: "exam",
        sourceId: ex.id,
        date: ex.exam_date,
        title: `Exam: ${ex.title}`,
        category: "Exam",
        movable: true,
      });
    }
    for (const a of state.assignments) {
      list.push({
        id: `asg-${a.id}`,
        sourceType: "assignment",
        sourceId: a.id,
        date: a.deadline.slice(0, 10),
        title: `Due: ${a.title}`,
        category: "Assignment",
        movable: true,
      });
    }
    for (const c of state.learning_courses) {
      if (c.target_completion_date) {
        list.push({
          id: `crs-${c.id}`,
          sourceType: "course",
          sourceId: c.id,
          date: c.target_completion_date,
          title: `Course Goal: ${c.name}`,
          category: "Course Deadline",
          movable: true,
        });
      }
    }
    for (const r of state.revision_schedules) {
      if (r.status === "pending") {
        const prob = state.leetcode_problems.find((p) => p.id === r.problem_id);
        list.push({
          id: `rev-${r.id}`,
          sourceType: "dsa_revision",
          sourceId: r.id,
          date: r.scheduled_date,
          title: `Revise: ${prob?.title || "DSA Problem"}`,
          category: "DSA Revision",
          movable: true,
        });
      }
    }
    for (const p of state.projects) {
      if (p.deadline) {
        list.push({
          id: `proj-${p.id}`,
          sourceType: "project",
          sourceId: p.id,
          date: p.deadline,
          title: `Project Due: ${p.name}`,
          category: "Project Deadline",
          movable: true,
        });
      }
    }
    for (const w of state.workouts) {
      list.push({
        id: `wk-${w.id}`,
        sourceType: "workout",
        sourceId: w.id,
        date: w.date,
        title: `Workout: ${w.split_name}`,
        category: "Workout",
        movable: true,
      });
    }
    for (const t of state.tasks) {
      if (t.due_date) {
        list.push({
          id: `tsk-${t.id}`,
          sourceType: "task",
          sourceId: t.id,
          date: t.due_date,
          title: t.title,
          category: "Personal",
          movable: true,
        });
      }
    }
    return list;
  }, [state]);

  const moveItemToDate = async (item: UnifiedCalendarItem, newDate: string) => {
    if (!newDate) return;
    switch (item.sourceType) {
      case "calendar_event": {
        const ev = state.calendar_events.find((e) => e.id === item.sourceId);
        if (ev) await upsertItem("calendar_events", { ...ev, event_date: newDate });
        break;
      }
      case "exam": {
        const ex = state.examinations.find((e) => e.id === item.sourceId);
        if (ex) await upsertItem("examinations", { ...ex, exam_date: newDate });
        break;
      }
      case "assignment": {
        const a = state.assignments.find((x) => x.id === item.sourceId);
        if (a) await upsertItem("assignments", { ...a, deadline: newDate });
        break;
      }
      case "course": {
        const c = state.learning_courses.find((x) => x.id === item.sourceId);
        if (c)
          await upsertItem("learning_courses", {
            ...c,
            target_completion_date: newDate,
          });
        break;
      }
      case "dsa_revision": {
        const r = state.revision_schedules.find((x) => x.id === item.sourceId);
        if (r)
          await upsertItem("revision_schedules", {
            ...r,
            scheduled_date: newDate,
          });
        break;
      }
      case "project": {
        const p = state.projects.find((x) => x.id === item.sourceId);
        if (p) await upsertItem("projects", { ...p, deadline: newDate });
        break;
      }
      case "workout": {
        const w = state.workouts.find((x) => x.id === item.sourceId);
        if (w) await upsertItem("workouts", { ...w, date: newDate });
        break;
      }
      case "task": {
        const t = state.tasks.find((x) => x.id === item.sourceId);
        if (t) await upsertItem("tasks", { ...t, due_date: newDate });
        break;
      }
    }
    showToast(`Moved "${item.title}" to ${newDate}`, "success");
  };

  const monthGridDays = useMemo(() => {
    const [y, m] = anchorDate.split("-").map(Number);
    const firstOfMonth = new Date(y, m - 1, 1);
    const startWeekday = firstOfMonth.getDay();
    const startKey = addDaysToDateKey(
      `${y}-${String(m).padStart(2, "0")}-01`,
      -startWeekday
    );
    return Array.from({ length: 35 }, (_, i) => addDaysToDateKey(startKey, i));
  }, [anchorDate]);

  const weekDays = useMemo(() => {
    const [y, m, d] = anchorDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const start = addDaysToDateKey(anchorDate, -dt.getDay());
    return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(start, i));
  }, [anchorDate]);

  const exportICS = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//PERSONAL OS//Calendar Export//EN",
    ];
    for (const item of items) {
      const compactDate = item.date.replace(/-/g, "");
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${item.id}@personalos.local`);
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
      lines.push(`SUMMARY:${item.title.replace(/,/g, "\\,")}`);
      lines.push(`CATEGORIES:${item.category}`);
      lines.push("END:VEVENT");
    }
    lines.push("END:VCALENDAR");

    const blob = new Blob([lines.join("\r\n")], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `personal-os-calendar-${toLocalDateKey()}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Calendar exported as .ics", "success");
  };

  const badgeVariant = (cat: CalendarCategory) => {
    if (cat === "Exam" || cat === "Assignment") return "danger" as const;
    if (cat === "DSA Revision" || cat === "Project Deadline")
      return "accent" as const;
    if (cat === "Workout") return "warning" as const;
    return "info" as const;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unified Calendar & Deadlines"
        subtitle="Classes, exams, assignments, course goals, DSA revisions, project deadlines, workouts & tasks"
        actions={
          <>
            <Button variant="secondary" onClick={exportICS}>
              <Download className="h-3.5 w-3.5" /> Export .ICS
            </Button>
            <Button
              onClick={() =>
                setEventModal({
                  category: "College Class",
                  event_date: anchorDate,
                  all_day: false,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Event
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          active={view}
          onChange={(id) => setView(id as "month" | "week" | "day")}
          tabs={[
            { id: "month", label: "Monthly" },
            { id: "week", label: "Weekly" },
            { id: "day", label: "Daily" },
          ]}
        />
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setAnchorDate(
                addDaysToDateKey(
                  anchorDate,
                  view === "month" ? -30 : view === "week" ? -7 : -1
                )
              )
            }
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Input
            type="date"
            aria-label="Calendar Anchor Date"
            value={anchorDate}
            onChange={(e) => setAnchorDate(e.target.value)}
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setAnchorDate(
                addDaysToDateKey(
                  anchorDate,
                  view === "month" ? 30 : view === "week" ? 7 : 1
                )
              )
            }
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* MONTH VIEW */}
      {view === "month" && (
        <div className="grid grid-cols-7 gap-1.5">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div
              key={d}
              className="text-center text-[11px] font-semibold uppercase text-muted py-1"
            >
              {d}
            </div>
          ))}
          {monthGridDays.map((dayKey) => {
            const dayItems = items.filter((i) => i.date === dayKey);
            const isSelected = dayKey === anchorDate;
            const isCurrentMonth =
              dayKey.slice(0, 7) === anchorDate.slice(0, 7);
            return (
              <div
                key={dayKey}
                onClick={() => setAnchorDate(dayKey)}
                className={`min-h-[96px] rounded-xl border p-2 transition-colors cursor-pointer ${
                  isSelected
                    ? "border-[#a3e635]/60 bg-surface-2"
                    : "border-subtle bg-surface hover-surface"
                } ${!isCurrentMonth ? "opacity-45" : ""}`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={isSelected ? "text-accent font-bold" : ""}>
                    {dayKey.slice(8)}
                  </span>
                  {dayItems.length > 0 && (
                    <span className="text-[10px] text-accent">
                      {dayItems.length}
                    </span>
                  )}
                </div>
                <div className="mt-1 space-y-1">
                  {dayItems.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="truncate rounded bg-surface-2 px-1.5 py-0.5 text-[10px] border border-subtle"
                      title={item.title}
                    >
                      {item.title}
                    </div>
                  ))}
                  {dayItems.length > 3 && (
                    <div className="text-[10px] text-muted">
                      +{dayItems.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* WEEK VIEW */}
      {view === "week" && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((dayKey) => {
            const dayItems = items.filter((i) => i.date === dayKey);
            return (
              <Card key={dayKey} className="space-y-2 p-3">
                <div className="font-mono text-xs font-semibold border-b border-subtle pb-1.5">
                  {dayKey}
                </div>
                {dayItems.length === 0 ? (
                  <p className="text-[11px] text-muted">Free</p>
                ) : (
                  <div className="space-y-1.5">
                    {dayItems.map((it) => (
                      <div
                        key={it.id}
                        className="rounded-lg bg-surface-2 p-2 text-[11px] space-y-1 border border-subtle"
                      >
                        <Badge variant={badgeVariant(it.category)}>
                          {it.category}
                        </Badge>
                        <div className="font-medium">{it.title}</div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* DAY VIEW WITH RESCHEDULING */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold">
              Agenda for {anchorDate}
            </h2>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setEventModal({
                category: "Personal",
                event_date: anchorDate,
              })
            }
          >
            + Event on {anchorDate}
          </Button>
        </div>

        {items.filter((i) => i.date === anchorDate).length === 0 ? (
          <p className="text-xs text-muted py-4">
            No scheduled items on {anchorDate}.
          </p>
        ) : (
          <div className="space-y-2">
            {items
              .filter((i) => i.date === anchorDate)
              .map((it) => (
                <div
                  key={it.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-subtle bg-surface-2 px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Badge variant={badgeVariant(it.category)}>
                      {it.category}
                    </Badge>
                    <span className="font-medium text-primary">{it.title}</span>
                    {it.timeLabel && (
                      <span className="font-mono text-muted">
                        {it.timeLabel}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-muted">
                      <span>Move to:</span>
                      <input
                        type="date"
                        value={it.date}
                        onChange={(e) => moveItemToDate(it, e.target.value)}
                        className="rounded border border-subtle bg-surface px-1.5 py-0.5 text-[11px] text-primary"
                      />
                    </label>
                    {it.sourceType === "calendar_event" && (
                      <button
                        type="button"
                        onClick={() =>
                          deleteItem("calendar_events", it.sourceId)
                        }
                        className="text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </Card>

      {/* Event Modal */}
      <Modal
        open={Boolean(eventModal)}
        onClose={() => setEventModal(null)}
        title="Add Calendar Event"
      >
        {eventModal && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!eventModal.title?.trim()) return;
              await upsertItem("calendar_events", {
                id: eventModal.id || makeId(),
                title: eventModal.title.trim(),
                category:
                  (eventModal.category as CalendarCategory) || "Personal",
                event_date: eventModal.event_date || anchorDate,
                start_time: eventModal.start_time || null,
                end_time: eventModal.end_time || null,
                all_day: Boolean(eventModal.all_day),
                description: eventModal.description || "",
                linked_type: null,
                linked_id: null,
              });
              setEventModal(null);
              showToast("Event added to calendar", "success");
            }}
            className="space-y-3"
          >
            <Input
              label="Event Title"
              required
              value={eventModal.title || ""}
              onChange={(e) =>
                setEventModal({ ...eventModal, title: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Category"
                value={eventModal.category || "College Class"}
                onChange={(e) =>
                  setEventModal({
                    ...eventModal,
                    category: e.target.value as CalendarCategory,
                  })
                }
              >
                {[
                  "College Class",
                  "Exam",
                  "Assignment",
                  "Course Deadline",
                  "DSA Revision",
                  "Project Deadline",
                  "Workout",
                  "Personal",
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Input
                label="Date"
                type="date"
                required
                value={eventModal.event_date || anchorDate}
                onChange={(e) =>
                  setEventModal({ ...eventModal, event_date: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start Time"
                type="time"
                value={eventModal.start_time || ""}
                onChange={(e) =>
                  setEventModal({
                    ...eventModal,
                    start_time: e.target.value || null,
                  })
                }
              />
              <Input
                label="End Time"
                type="time"
                value={eventModal.end_time || ""}
                onChange={(e) =>
                  setEventModal({
                    ...eventModal,
                    end_time: e.target.value || null,
                  })
                }
              />
            </div>
            <Textarea
              label="Description"
              value={eventModal.description || ""}
              onChange={(e) =>
                setEventModal({ ...eventModal, description: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setEventModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Event</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

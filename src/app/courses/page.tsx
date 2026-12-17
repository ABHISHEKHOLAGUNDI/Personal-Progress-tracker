"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  Clock,
  Edit3,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import {
  addDaysToDateKey,
  calculateCourseCompletion,
  roundTo,
  toLocalDateKey,
} from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import { CoursePlatform, LearningCourse } from "@/types/os";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Textarea,
} from "@/components/ui/primitives";

export default function CoursesPage() {
  const { state, upsertItem, deleteItem, updateProfile, showToast } =
    usePersonalOS();

  const [courseModal, setCourseModal] = useState<Partial<LearningCourse> | null>(
    null
  );
  const [manageCourseId, setManageCourseId] = useState<string | null>(null);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [newLecture, setNewLecture] = useState({
    module_id: "",
    title: "",
    duration_minutes: 20,
    resource_url: "",
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayKey = toLocalDateKey();
  const weekStartKey = addDaysToDateKey(todayKey, -6);

  const summary = useMemo(() => {
    const totalCourses = state.learning_courses.length;
    const totalLectures = state.lectures.length;
    const completedLectures = state.lectures.filter((l) => l.is_completed).length;
    const totalHours = roundTo(
      state.learning_courses.reduce((s, c) => s + c.learning_hours, 0),
      1
    );
    const weeklyCourseMinutes = state.time_logs
      .filter(
        (t) =>
          t.date >= weekStartKey &&
          t.date <= todayKey &&
          t.category === "Courses"
      )
      .reduce((s, t) => s + t.duration_minutes, 0);
    const todayCourseMinutes = state.time_logs
      .filter((t) => t.date === todayKey && t.category === "Courses")
      .reduce((s, t) => s + t.duration_minutes, 0);

    return {
      totalCourses,
      totalLectures,
      completedLectures,
      totalHours,
      weeklyHours: roundTo(weeklyCourseMinutes / 60, 1),
      todayHours: roundTo(todayCourseMinutes / 60, 2),
    };
  }, [state.learning_courses, state.lectures, state.time_logs, weekStartKey, todayKey]);

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseModal?.name?.trim()) return;
    await upsertItem("learning_courses", {
      id: courseModal.id || makeId(),
      name: courseModal.name.trim(),
      platform: (courseModal.platform as CoursePlatform) || "YouTube",
      instructor: courseModal.instructor || "",
      url: courseModal.url || "",
      start_date: courseModal.start_date || todayKey,
      target_completion_date: courseModal.target_completion_date || "",
      learning_hours: Number(courseModal.learning_hours ?? 0),
      notes: courseModal.notes || "",
      certificate_status: courseModal.certificate_status || "Not Earned",
      certificate_url: courseModal.certificate_url || "",
    });
    setCourseModal(null);
    showToast("Course saved", "success");
  };

  const addModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageCourseId || !newModuleTitle.trim()) return;
    const mod = {
      id: makeId(),
      course_id: manageCourseId,
      title: newModuleTitle.trim(),
      sort_order: state.course_modules.filter(
        (m) => m.course_id === manageCourseId
      ).length,
    };
    await upsertItem("course_modules", mod);
    setNewModuleTitle("");
    setNewLecture((prev) => ({ ...prev, module_id: mod.id }));
  };

  const addLecture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageCourseId || !newLecture.title.trim()) return;
    await upsertItem("lectures", {
      id: makeId(),
      course_id: manageCourseId,
      module_id: newLecture.module_id || null,
      title: newLecture.title.trim(),
      duration_minutes: Number(newLecture.duration_minutes || 20),
      is_completed: false,
      completed_at: null,
      resource_url: newLecture.resource_url.trim(),
      notes: "",
      sort_order: state.lectures.filter((l) => l.course_id === manageCourseId)
        .length,
    });
    setNewLecture((prev) => ({ ...prev, title: "", resource_url: "" }));
  };

  const toggleLecture = async (lectureId: string) => {
    const lec = state.lectures.find((l) => l.id === lectureId);
    if (!lec) return;
    const nextDone = !lec.is_completed;
    await upsertItem("lectures", {
      ...lec,
      is_completed: nextDone,
      completed_at: nextDone ? new Date().toISOString() : null,
    });
    const course = state.learning_courses.find((c) => c.id === lec.course_id);
    if (course && nextDone && lec.duration_minutes > 0) {
      await upsertItem("learning_courses", {
        ...course,
        learning_hours: roundTo(
          course.learning_hours + lec.duration_minutes / 60,
          2
        ),
      });
      await upsertItem("time_logs", {
        id: makeId(),
        date: todayKey,
        category: "Courses",
        duration_minutes: lec.duration_minutes,
        notes: `${course.name}: ${lec.title}`,
      });
    }
  };

  const activeCourse = state.learning_courses.find(
    (c) => c.id === manageCourseId
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses & Learning Tracker"
        subtitle="Track YouTube, Coursera, Udemy, edX, NPTEL & IIT online courses with lecture checklists"
        actions={
          <Button
            onClick={() =>
              setCourseModal({
                platform: "YouTube",
                start_date: todayKey,
                certificate_status: "Not Earned",
                learning_hours: 0,
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add Course
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Active Courses"
          value={summary.totalCourses}
          icon={<BookOpen className="h-4 w-4" />}
        />
        <StatCard
          label="Lectures Completed"
          value={`${summary.completedLectures} / ${summary.totalLectures}`}
          accent
        />
        <StatCard
          label="Total Course Hours"
          value={`${summary.totalHours}h`}
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Daily / Weekly Target"
          value={`${summary.todayHours}h / ${state.profile.daily_learning_goal_hours}h`}
          subtext={`Weekly logged: ${summary.weeklyHours}h`}
        />
      </div>

      {/* Daily learning target control */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 flex-1 min-w-[220px]">
          <div className="flex justify-between text-xs">
            <span className="text-secondary">Today&apos;s Learning Progress</span>
            <span className="font-mono text-accent">
              {summary.todayHours}h / {state.profile.daily_learning_goal_hours}h
            </span>
          </div>
          <ProgressBar
            value={summary.todayHours}
            max={Math.max(0.5, state.profile.daily_learning_goal_hours)}
          />
        </div>
        <div className="w-44">
          <Input
            label="Daily Goal (hrs)"
            type="number"
            step="0.5"
            min={0.5}
            value={state.profile.daily_learning_goal_hours}
            onChange={(e) =>
              updateProfile({
                daily_learning_goal_hours: Number(e.target.value),
              })
            }
          />
        </div>
      </Card>

      {state.learning_courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No Courses Added Yet"
          description="Add your NPTEL, IIT Online, Coursera, Udemy, or YouTube courses and break them into module & lecture checklists."
          action={
            <Button
              onClick={() =>
                setCourseModal({
                  platform: "NPTEL",
                  start_date: todayKey,
                  certificate_status: "Not Earned",
                  learning_hours: 0,
                })
              }
            >
              <Plus className="h-4 w-4" /> Add First Course
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.learning_courses.map((course) => {
            const comp = calculateCourseCompletion(
              course.id,
              state.course_modules,
              state.lectures
            );
            return (
              <Card key={course.id} className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent">{course.platform}</Badge>
                      <Badge
                        variant={
                          course.certificate_status === "Earned"
                            ? "success"
                            : "default"
                        }
                      >
                        <Award className="h-3 w-3" /> {course.certificate_status}
                      </Badge>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold flex items-center gap-1.5">
                      <span>{course.name}</span>
                      {course.url && (
                        <a
                          href={course.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-muted hover:text-accent"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </h3>
                    <p className="text-xs text-muted">
                      {course.instructor ? `${course.instructor} · ` : ""}
                      {course.learning_hours}h · Target:{" "}
                      {course.target_completion_date || "Flexible"}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setCourseModal(course)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmDeleteId(course.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-secondary">
                      {comp.completedLectures}/{comp.totalLectures} lectures (
                      {comp.pendingLectures} pending · {comp.totalModules} modules)
                    </span>
                    <span className="font-mono text-accent">
                      {comp.completionPct}%
                    </span>
                  </div>
                  <ProgressBar value={comp.completionPct} />
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-subtle">
                  <span className="text-xs text-muted truncate max-w-[60%]">
                    {course.notes || "No course notes yet"}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setManageCourseId(course.id)}
                  >
                    Lecture Checklist ({comp.totalLectures})
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Course Add/Edit Modal */}
      <Modal
        open={Boolean(courseModal)}
        onClose={() => setCourseModal(null)}
        title={courseModal?.id ? "Edit Course" : "Add Online Course"}
        maxWidth="max-w-xl"
      >
        {courseModal && (
          <form onSubmit={saveCourse} className="space-y-3">
            <Input
              label="Course Name"
              required
              value={courseModal.name || ""}
              onChange={(e) =>
                setCourseModal({ ...courseModal, name: e.target.value })
              }
              placeholder="Machine Learning Specialization"
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Platform"
                value={courseModal.platform || "YouTube"}
                onChange={(e) =>
                  setCourseModal({
                    ...courseModal,
                    platform: e.target.value as CoursePlatform,
                  })
                }
              >
                <option value="YouTube">YouTube</option>
                <option value="Coursera">Coursera</option>
                <option value="Udemy">Udemy</option>
                <option value="edX">edX</option>
                <option value="NPTEL">NPTEL</option>
                <option value="IIT Online">IIT Online</option>
                <option value="Other">Other</option>
              </Select>
              <Input
                label="Instructor"
                value={courseModal.instructor || ""}
                onChange={(e) =>
                  setCourseModal({ ...courseModal, instructor: e.target.value })
                }
              />
            </div>
            <Input
              label="Course URL"
              value={courseModal.url || ""}
              onChange={(e) =>
                setCourseModal({ ...courseModal, url: e.target.value })
              }
            />
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Start Date"
                type="date"
                value={courseModal.start_date || ""}
                onChange={(e) =>
                  setCourseModal({ ...courseModal, start_date: e.target.value })
                }
              />
              <Input
                label="Target Date"
                type="date"
                value={courseModal.target_completion_date || ""}
                onChange={(e) =>
                  setCourseModal({
                    ...courseModal,
                    target_completion_date: e.target.value,
                  })
                }
              />
              <Select
                label="Certificate"
                value={courseModal.certificate_status || "Not Earned"}
                onChange={(e) =>
                  setCourseModal({
                    ...courseModal,
                    certificate_status: e.target
                      .value as LearningCourse["certificate_status"],
                  })
                }
              >
                <option value="Not Earned">Not Earned</option>
                <option value="In Progress">In Progress</option>
                <option value="Earned">Earned</option>
              </Select>
            </div>
            <Textarea
              label="Course Notes"
              value={courseModal.notes || ""}
              onChange={(e) =>
                setCourseModal({ ...courseModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setCourseModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Course</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Lecture Checklist Modal */}
      <Modal
        open={Boolean(activeCourse)}
        onClose={() => setManageCourseId(null)}
        title={`Modules & Lectures — ${activeCourse?.name || ""}`}
        maxWidth="max-w-2xl"
      >
        {activeCourse && (
          <div className="space-y-4">
            <form onSubmit={addModule} className="flex gap-2">
              <Input
                placeholder="New module name (e.g., Week 1: Linear Regression)"
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
              />
              <Button type="submit" variant="secondary">
                + Module
              </Button>
            </form>

            <form
              onSubmit={addLecture}
              className="grid grid-cols-12 gap-2 items-end border-t border-subtle pt-3"
            >
              <div className="col-span-4">
                <Select
                  label="Module"
                  value={newLecture.module_id}
                  onChange={(e) =>
                    setNewLecture({ ...newLecture, module_id: e.target.value })
                  }
                >
                  <option value="">General</option>
                  {state.course_modules
                    .filter((m) => m.course_id === activeCourse.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                </Select>
              </div>
              <div className="col-span-4">
                <Input
                  label="Lecture Title"
                  required
                  value={newLecture.title}
                  onChange={(e) =>
                    setNewLecture({ ...newLecture, title: e.target.value })
                  }
                  placeholder="Lecture 1"
                />
              </div>
              <div className="col-span-2">
                <Input
                  label="Min"
                  type="number"
                  min={1}
                  value={newLecture.duration_minutes}
                  onChange={(e) =>
                    setNewLecture({
                      ...newLecture,
                      duration_minutes: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="col-span-2">
                <Button type="submit" className="w-full">
                  Add
                </Button>
              </div>
            </form>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {state.lectures
                .filter((l) => l.course_id === activeCourse.id)
                .map((lec) => {
                  const mod = state.course_modules.find(
                    (m) => m.id === lec.module_id
                  );
                  return (
                    <div
                      key={lec.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-subtle bg-surface-2 px-3 py-2 text-xs"
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={lec.is_completed}
                          onChange={() => toggleLecture(lec.id)}
                          className="accent-[#a3e635]"
                        />
                        <div>
                          {mod && (
                            <span className="text-[10px] text-accent mr-1.5">
                              [{mod.title}]
                            </span>
                          )}
                          <span
                            className={
                              lec.is_completed ? "line-through text-muted" : ""
                            }
                          >
                            {lec.title}
                          </span>
                          <span className="text-muted ml-2 font-mono">
                            {lec.duration_minutes}m
                          </span>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteItem("lectures", lec.id)}
                        className="text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteItem("learning_courses", confirmDeleteId);
        }}
        title="Delete Course"
        description="Delete this course and its modules/lectures?"
      />
    </div>
  );
}

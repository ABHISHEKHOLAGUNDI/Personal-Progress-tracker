"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckSquare,
  Code2,
  Dumbbell,
  Eye,
  EyeOff,
  FolderKanban,
  GraduationCap,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import {
  addDaysToDateKey,
  calculateAttendance,
  calculateBodyProgress,
  calculateCourseCompletion,
  calculateDSAStats,
  calculateHabitConsistency,
  calculateNutritionProgress,
  calculateSyllabusProgress,
  roundTo,
  toLocalDateKey,
} from "@/lib/calculations";
import { OverviewCardId } from "@/types/os";
import {
  Badge,
  Button,
  Card,
  Modal,
  PageHeader,
  ProgressBar,
} from "@/components/ui/primitives";

const CARD_META: Record<
  OverviewCardId,
  { title: string; href: string; icon: React.ReactNode }
> = {
  academic: {
    title: "Academic Summary",
    href: "/academics",
    icon: <GraduationCap className="h-4 w-4 text-accent" />,
  },
  coding: {
    title: "Coding & DSA Summary",
    href: "/dsa",
    icon: <Code2 className="h-4 w-4 text-emerald-400" />,
  },
  learning: {
    title: "Courses & Skills Summary",
    href: "/courses",
    icon: <BookOpen className="h-4 w-4 text-sky-400" />,
  },
  projects: {
    title: "Projects Summary",
    href: "/projects",
    icon: <FolderKanban className="h-4 w-4 text-purple-400" />,
  },
  fitness: {
    title: "Fitness & Nutrition Summary",
    href: "/workouts",
    icon: <Dumbbell className="h-4 w-4 text-orange-400" />,
  },
  productivity: {
    title: "Productivity & Habits",
    href: "/productivity",
    icon: <CheckSquare className="h-4 w-4 text-accent" />,
  },
};

export default function OverviewPage() {
  const { state, loading, initializeStarterTemplates, updateProfile } =
    usePersonalOS();
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const todayKey = toLocalDateKey();
  const weekStartKey = addDaysToDateKey(todayKey, -6);

  const metrics = useMemo(() => {
    // 1. Academic
    const activeSubjects = state.subjects.length;
    const syllabus = calculateSyllabusProgress(state.syllabus_topics);
    const pendingAssignments = state.assignments.filter(
      (a) => a.status === "pending" || a.status === "in_progress"
    ).length;
    const upcomingExams = state.examinations.filter(
      (e) => e.exam_date >= todayKey
    ).length;
    const attendance = calculateAttendance(
      state.attendance_records,
      state.profile.default_attendance_threshold
    );
    const studyMinutesToday = state.time_logs
      .filter((t) => t.date === todayKey && t.category === "College")
      .reduce((s, t) => s + t.duration_minutes, 0);
    const studyMinutesWeek = state.time_logs
      .filter(
        (t) =>
          t.date >= weekStartKey &&
          t.date <= todayKey &&
          t.category === "College"
      )
      .reduce((s, t) => s + t.duration_minutes, 0);

    // 2. Coding
    const dsa = calculateDSAStats(
      state.leetcode_problems,
      state.problem_attempts,
      todayKey
    );
    const codingMinutesToday =
      state.time_logs
        .filter(
          (t) =>
            t.date === todayKey &&
            (t.category === "DSA" || t.category === "Programming")
        )
        .reduce((s, t) => s + t.duration_minutes, 0) +
      state.focus_sessions
        .filter(
          (f) =>
            f.date === todayKey &&
            (f.category === "DSA" || f.category === "Development")
        )
        .reduce((s, f) => s + f.duration_minutes, 0);
    const topicsWithSolved = state.dsa_topics.filter((t) =>
      state.leetcode_problems.some(
        (p) =>
          (p.topic_id === t.id ||
            p.topic_name.toLowerCase() === t.name.toLowerCase()) &&
          (p.status === "Solved" || p.status === "Mastered")
      )
    ).length;

    // 3. Learning
    const activeCourses = state.learning_courses.length;
    const completedLectures = state.lectures.filter((l) => l.is_completed).length;
    const avgCoursePct =
      activeCourses === 0
        ? 0
        : roundTo(
            state.learning_courses.reduce(
              (acc, c) =>
                acc +
                calculateCourseCompletion(
                  c.id,
                  state.course_modules,
                  state.lectures
                ).completionPct,
              0
            ) / activeCourses,
            1
          );
    const totalLearningHours = roundTo(
      state.learning_courses.reduce((s, c) => s + c.learning_hours, 0),
      1
    );
    const activeSkills = state.skills.filter(
      (s) => s.learning_hours > 0 || s.current_proficiency > 1
    ).length;

    // 4. Projects
    const activeProjects = state.projects.filter(
      (p) => p.status !== "Completed" && p.status !== "On Hold"
    ).length;
    const completedMilestones = state.project_milestones.filter(
      (m) => m.is_completed
    ).length;
    const pendingProjectTasks = state.project_tasks.filter(
      (t) => t.kanban_status !== "Completed"
    ).length;
    const upcomingProjectDeadlines = state.projects.filter(
      (p) => p.deadline && p.deadline >= todayKey && p.status !== "Completed"
    ).length;

    // 5. Fitness & Nutrition
    const todaysWorkout = state.workouts.find((w) => w.date === todayKey);
    const todaysMeals = state.meal_entries.filter((m) => m.date === todayKey);
    const todaysWater = state.water_logs.filter((w) => w.date === todayKey);
    const nutrition = calculateNutritionProgress(
      todaysMeals,
      todaysWater,
      state.nutrition_goals
    );
    const body = calculateBodyProgress(state.body_measurements);

    // 6. Productivity
    const tasksCompletedToday = state.tasks.filter(
      (t) =>
        t.is_completed &&
        (!t.completed_at || t.completed_at.slice(0, 10) === todayKey)
    ).length;
    const totalActiveTasks = state.tasks.length;
    const activeHabits = state.habits.filter((h) => h.is_active);
    const habitsDoneToday = activeHabits.filter(
      (h) =>
        calculateHabitConsistency(h, state.habit_logs, 30, todayKey)
          .completedToday
    ).length;
    const focusHoursToday = roundTo(
      state.focus_sessions
        .filter((f) => f.date === todayKey)
        .reduce((s, f) => s + f.duration_minutes, 0) / 60,
      2
    );
    const dailyTotalItems = totalActiveTasks + activeHabits.length;
    const dailyCompletedItems = tasksCompletedToday + habitsDoneToday;
    const dailyCompletionPct =
      dailyTotalItems === 0
        ? 0
        : roundTo((dailyCompletedItems / dailyTotalItems) * 100, 1);

    return {
      activeSubjects,
      syllabus,
      pendingAssignments,
      upcomingExams,
      attendance,
      studyHoursToday: roundTo(studyMinutesToday / 60, 2),
      studyHoursWeek: roundTo(studyMinutesWeek / 60, 2),
      dsa,
      codingHoursToday: roundTo(codingMinutesToday / 60, 2),
      topicsWithSolved,
      totalDsaTopics: state.dsa_topics.length,
      activeCourses,
      completedLectures,
      avgCoursePct,
      totalLearningHours,
      activeSkills,
      activeProjects,
      completedMilestones,
      pendingProjectTasks,
      upcomingProjectDeadlines,
      todaysWorkout,
      nutrition,
      body,
      tasksCompletedToday,
      totalActiveTasks,
      habitsDoneToday,
      totalHabits: activeHabits.length,
      focusHoursToday,
      dailyCompletionPct,
    };
  }, [state, todayKey, weekStartKey]);

  const layout = state.profile.dashboard_layout;
  const visibleOrder = layout.order.filter((id) => !layout.hidden.includes(id));

  const isBrandNew =
    !state.profile.onboarding_completed &&
    state.programs.length === 0 &&
    state.dsa_topics.length === 0 &&
    state.exercises.length === 0 &&
    state.food_items.length === 0;

  const moveCard = (id: OverviewCardId, dir: -1 | 1) => {
    const order = [...layout.order];
    const idx = order.indexOf(id);
    const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= order.length) return;
    [order[idx], order[swap]] = [order[swap], order[idx]];
    updateProfile({ dashboard_layout: { ...layout, order } });
  };

  const toggleHideCard = (id: OverviewCardId) => {
    const hidden = layout.hidden.includes(id)
      ? layout.hidden.filter((h) => h !== id)
      : [...layout.hidden, id];
    updateProfile({ dashboard_layout: { ...layout, hidden } });
  };

  const renderCard = (id: OverviewCardId) => {
    const meta = CARD_META[id];
    switch (id) {
      case "academic":
        return (
          <Card key={id} className="flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {meta.icon}
                <h2 className="text-sm font-semibold">{meta.title}</h2>
              </div>
              <Link
                href={meta.href}
                className="text-xs text-muted hover:text-accent inline-flex items-center gap-1"
              >
                Open <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Active Subjects</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.activeSubjects}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Attendance</div>
                <div
                  className={`mt-1 text-lg font-mono font-semibold ${
                    metrics.attendance.conducted === 0
                      ? "text-primary"
                      : metrics.attendance.meetsThreshold
                      ? "text-accent"
                      : "text-rose-400"
                  }`}
                >
                  {metrics.attendance.conducted === 0
                    ? "—"
                    : `${metrics.attendance.percentage}%`}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Pending Assignments</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.pendingAssignments}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Upcoming Exams</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.upcomingExams}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-secondary">
                  Syllabus ({metrics.syllabus.completed}/{metrics.syllabus.total} topics)
                </span>
                <span className="font-mono text-accent">
                  {metrics.syllabus.percentage}%
                </span>
              </div>
              <ProgressBar value={metrics.syllabus.percentage} />
              <div className="flex justify-between text-[11px] text-muted pt-1">
                <span>Study today: {metrics.studyHoursToday}h</span>
                <span>7d study: {metrics.studyHoursWeek}h</span>
              </div>
            </div>
          </Card>
        );

      case "coding":
        return (
          <Card key={id} className="flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {meta.icon}
                <h2 className="text-sm font-semibold">{meta.title}</h2>
              </div>
              <Link
                href={meta.href}
                className="text-xs text-muted hover:text-accent inline-flex items-center gap-1"
              >
                Open <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Unique Solved</div>
                <div className="mt-1 text-lg font-mono font-semibold text-accent">
                  {metrics.dsa.totalSolved}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">This Week</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.dsa.solvedThisWeek}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Streak</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.dsa.currentStreak}d
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <Badge variant="success">Easy {metrics.dsa.easySolved}</Badge>
              <Badge variant="warning">Med {metrics.dsa.mediumSolved}</Badge>
              <Badge variant="danger">Hard {metrics.dsa.hardSolved}</Badge>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-secondary">
                  DSA Topics Active ({metrics.topicsWithSolved}/{metrics.totalDsaTopics})
                </span>
                <span className="font-mono text-secondary">
                  Coding today: {metrics.codingHoursToday}h
                </span>
              </div>
              <ProgressBar
                value={metrics.topicsWithSolved}
                max={Math.max(1, metrics.totalDsaTopics)}
              />
            </div>
          </Card>
        );

      case "learning":
        return (
          <Card key={id} className="flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {meta.icon}
                <h2 className="text-sm font-semibold">{meta.title}</h2>
              </div>
              <Link
                href={meta.href}
                className="text-xs text-muted hover:text-accent inline-flex items-center gap-1"
              >
                Open <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Active Courses</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.activeCourses}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Lectures Done</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.completedLectures}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Learning Hours</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.totalLearningHours}h
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Skills in Progress</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.activeSkills}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-secondary">Avg. Course Completion</span>
                <span className="font-mono text-accent">{metrics.avgCoursePct}%</span>
              </div>
              <ProgressBar value={metrics.avgCoursePct} colorClass="bg-sky-400" />
            </div>
          </Card>
        );

      case "projects":
        return (
          <Card key={id} className="flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {meta.icon}
                <h2 className="text-sm font-semibold">{meta.title}</h2>
              </div>
              <Link
                href={meta.href}
                className="text-xs text-muted hover:text-accent inline-flex items-center gap-1"
              >
                Open <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Active Projects</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.activeProjects}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Milestones Done</div>
                <div className="mt-1 text-lg font-mono font-semibold text-accent">
                  {metrics.completedMilestones}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Pending Tasks</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.pendingProjectTasks}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Upcoming Deadlines</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.upcomingProjectDeadlines}
                </div>
              </div>
            </div>
            <div className="text-xs text-secondary flex items-center justify-between border-t border-subtle pt-2.5">
              <span>Total tracked projects</span>
              <span className="font-mono font-semibold">{state.projects.length}</span>
            </div>
          </Card>
        );

      case "fitness":
        return (
          <Card key={id} className="flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {meta.icon}
                <h2 className="text-sm font-semibold">{meta.title}</h2>
              </div>
              <Link
                href={meta.href}
                className="text-xs text-muted hover:text-accent inline-flex items-center gap-1"
              >
                Open <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 border border-subtle text-xs">
              <span className="text-secondary">Today&apos;s Workout</span>
              {metrics.todaysWorkout ? (
                <Badge variant="accent">
                  {metrics.todaysWorkout.split_name} ·{" "}
                  {metrics.todaysWorkout.duration_minutes}m
                </Badge>
              ) : (
                <Badge>Not logged yet</Badge>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Calories</div>
                <div className="mt-1 text-sm font-mono font-semibold">
                  {metrics.nutrition.calories}
                  <span className="text-[10px] text-muted">
                    /{state.nutrition_goals.calories_target}
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Protein</div>
                <div className="mt-1 text-sm font-mono font-semibold text-accent">
                  {metrics.nutrition.protein_g}g
                  <span className="text-[10px] text-muted">
                    /{state.nutrition_goals.protein_target_g}g
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Water</div>
                <div className="mt-1 text-sm font-mono font-semibold">
                  {roundTo(metrics.nutrition.water_ml / 1000, 1)}L
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-secondary">
                  Daily Calorie Progress
                </span>
                <span className="font-mono text-muted">
                  Weight:{" "}
                  {metrics.body.currentWeight !== null
                    ? `${metrics.body.currentWeight} kg`
                    : "—"}
                </span>
              </div>
              <ProgressBar
                value={metrics.nutrition.caloriesPct}
                colorClass="bg-orange-400"
              />
            </div>
          </Card>
        );

      case "productivity":
        return (
          <Card key={id} className="flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {meta.icon}
                <h2 className="text-sm font-semibold">{meta.title}</h2>
              </div>
              <Link
                href={meta.href}
                className="text-xs text-muted hover:text-accent inline-flex items-center gap-1"
              >
                Open <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Tasks Done</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.tasksCompletedToday}
                  <span className="text-xs text-muted">
                    /{metrics.totalActiveTasks}
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Habits</div>
                <div className="mt-1 text-lg font-mono font-semibold text-accent">
                  {metrics.habitsDoneToday}
                  <span className="text-xs text-muted">
                    /{metrics.totalHabits}
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-2.5 border border-subtle">
                <div className="text-muted">Focus Today</div>
                <div className="mt-1 text-lg font-mono font-semibold">
                  {metrics.focusHoursToday}h
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-secondary">Daily Execution Score</span>
                <span className="font-mono text-accent">
                  {metrics.dailyCompletionPct}%
                </span>
              </div>
              <ProgressBar value={metrics.dailyCompletionPct} />
            </div>
          </Card>
        );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Command Center — ${todayKey}`}
        subtitle="Real-time telemetry across academics, DSA, engineering, career, fitness & habits"
        actions={
          <>
            {!state.profile.onboarding_completed && (
              <Button onClick={initializeStarterTemplates}>
                <Sparkles className="h-3.5 w-3.5" />
                Initialize Starter Templates
              </Button>
            )}
            <Button variant="secondary" onClick={() => setCustomizeOpen(true)}>
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Customize Dashboard
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-xl border border-subtle bg-surface animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {isBrandNew && (
            <Card className="border-[#a3e635]/30 bg-gradient-to-br from-[#a3e635]/10 via-surface to-surface">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Badge variant="accent">New Workspace</Badge>
                    <span className="text-xs text-muted">
                      Zero fabricated data — 100% real tracking
                    </span>
                  </div>
                  <h2 className="text-base font-semibold">
                    Welcome to PERSONAL OS
                  </h2>
                  <p className="text-xs text-secondary max-w-2xl">
                    Initialize the starter templates to load editable academic suggestions
                    (Quad AI B.Tech AI/ML & IIT Guwahati BS Data Science), 31 DSA topics,
                    16 technical skills, CS fundamentals, standard gym exercises, and Indian
                    raw/cooked food nutrition macros — with zero fake completed records.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button onClick={initializeStarterTemplates}>
                    <Sparkles className="h-4 w-4" />
                    Load Starter Templates
                  </Button>
                  <Link href="/academics">
                    <Button variant="secondary">Add First Subject</Button>
                  </Link>
                </div>
              </div>
            </Card>
          )}

          {visibleOrder.length === 0 ? (
            <Card className="text-center py-10 space-y-3">
              <p className="text-sm text-secondary">
                All dashboard summary cards are currently hidden.
              </p>
              <Button variant="secondary" onClick={() => setCustomizeOpen(true)}>
                Restore Cards
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleOrder.map((id) => renderCard(id))}
            </div>
          )}

          {/* Quick Action Strip */}
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-secondary">
                Quick Launch Modules
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/academics">
                  <Button size="sm" variant="secondary">
                    Log Attendance
                  </Button>
                </Link>
                <Link href="/dsa">
                  <Button size="sm" variant="secondary">
                    Record LeetCode Problem
                  </Button>
                </Link>
                <Link href="/workouts">
                  <Button size="sm" variant="secondary">
                    Start Workout
                  </Button>
                </Link>
                <Link href="/nutrition">
                  <Button size="sm" variant="secondary">
                    Log Indian Meal
                  </Button>
                </Link>
                <Link href="/productivity">
                  <Button size="sm" variant="secondary">
                    Open Focus Timer
                  </Button>
                </Link>
                <Link href="/analytics">
                  <Button size="sm" variant="secondary">
                    View Full Analytics
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </>
      )}

      {/* Customize Dashboard Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Overview Cards"
      >
        <div className="space-y-2.5">
          <p className="text-xs text-secondary mb-3">
            Reorder or toggle visibility of summary cards on your Overview workspace.
          </p>
          {layout.order.map((id, idx) => {
            const hidden = layout.hidden.includes(id);
            return (
              <div
                key={id}
                className="flex items-center justify-between rounded-lg border border-subtle bg-surface-2 px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  {CARD_META[id].icon}
                  <span
                    className={`text-sm font-medium ${
                      hidden ? "text-muted line-through" : "text-primary"
                    }`}
                  >
                    {CARD_META[id].title}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={idx === 0}
                    onClick={() => moveCard(id, -1)}
                    title="Move Up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={idx === layout.order.length - 1}
                    onClick={() => moveCard(id, 1)}
                    title="Move Down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => toggleHideCard(id)}
                  >
                    {hidden ? (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Show
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Hide
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}

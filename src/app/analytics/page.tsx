"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Flame } from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import {
  addDaysToDateKey,
  calculateAttendance,
  calculateDSAStats,
  calculateNutritionProgress,
  calculateSyllabusProgress,
  isProblemSolved,
  roundTo,
  sumTimeLogsByCategory,
  toLocalDateKey,
} from "@/lib/calculations";
import {
  Badge,
  Card,
  Input,
  PageHeader,
  ProgressBar,
  StatCard,
  Tabs,
} from "@/components/ui/primitives";

export default function AnalyticsPage() {
  const { state } = usePersonalOS();
  const todayKey = toLocalDateKey();

  const [reportTab, setReportTab] = useState("weekly");
  const [fromDate, setFromDate] = useState(addDaysToDateKey(todayKey, -29));
  const [toDate, setToDate] = useState(todayKey);

  const rangeMetrics = useMemo(() => {
    const inRange = (d?: string | null) =>
      Boolean(d && d >= fromDate && d <= toDate);

    const solvedInRange = state.leetcode_problems.filter(
      (p) => isProblemSolved(p) && inRange(p.date_solved)
    );
    const workoutsInRange = state.workouts.filter((w) => inRange(w.date));
    const timeLogsInRange = state.time_logs.filter((t) => inRange(t.date));
    const focusInRange = state.focus_sessions.filter((f) => inRange(f.date));
    const mealsInRange = state.meal_entries.filter((m) => inRange(m.date));
    const tasksDoneInRange = state.tasks.filter(
      (t) => t.is_completed && inRange(t.completed_at?.slice(0, 10) || t.due_date)
    );

    const timeByCat = sumTimeLogsByCategory(timeLogsInRange);
    const focusMin = focusInRange.reduce((s, f) => s + f.duration_minutes, 0);
    const totalProductiveMin =
      timeLogsInRange.reduce((s, t) => s + t.duration_minutes, 0) + focusMin;

    // Daily telemetry
    const todaysMeals = state.meal_entries.filter((m) => m.date === todayKey);
    const todaysWater = state.water_logs.filter((w) => w.date === todayKey);
    const todaysNutrition = calculateNutritionProgress(
      todaysMeals,
      todaysWater,
      state.nutrition_goals
    );
    const todaysWorkout = state.workouts.find((w) => w.date === todayKey);
    const todaysSolved = state.leetcode_problems.filter(
      (p) => isProblemSolved(p) && p.date_solved === todayKey
    ).length;

    // Weekly
    const weekStart = addDaysToDateKey(todayKey, -6);
    const dsa = calculateDSAStats(state.leetcode_problems, state.problem_attempts, todayKey);
    const att = calculateAttendance(
      state.attendance_records,
      state.profile.default_attendance_threshold
    );
    const syl = calculateSyllabusProgress(state.syllabus_topics);

    const weeklyWorkouts = state.workouts.filter(
      (w) => w.date >= weekStart && w.date <= todayKey
    ).length;
    const weeklyProductiveHours = roundTo(
      (state.time_logs
        .filter((t) => t.date >= weekStart && t.date <= todayKey)
        .reduce((s, t) => s + t.duration_minutes, 0) +
        state.focus_sessions
          .filter((f) => f.date >= weekStart && f.date <= todayKey)
          .reduce((s, f) => s + f.duration_minutes, 0)) /
        60,
      1
    );

    // 14-day comparison chart (DSA vs Workouts vs Focus hours)
    const dailySeries: Array<{
      label: string;
      dsa: number;
      hours: number;
      calories: number;
    }> = [];
    for (let i = 13; i >= 0; i--) {
      const dk = addDaysToDateKey(todayKey, -i);
      const daySolved = state.leetcode_problems.filter(
        (p) => isProblemSolved(p) && p.date_solved === dk
      ).length;
      const dayMin =
        state.time_logs
          .filter((t) => t.date === dk)
          .reduce((s, t) => s + t.duration_minutes, 0) +
        state.focus_sessions
          .filter((f) => f.date === dk)
          .reduce((s, f) => s + f.duration_minutes, 0);
      const dayCals = state.meal_entries
        .filter((m) => m.date === dk)
        .reduce((s, m) => s + m.calories, 0);
      dailySeries.push({
        label: dk.slice(5),
        dsa: daySolved,
        hours: roundTo(dayMin / 60, 2),
        calories: Math.round(dayCals),
      });
    }

    // 90-day activity heatmap
    const heatmapDays: Array<{ date: string; count: number }> = [];
    for (let i = 83; i >= 0; i--) {
      const dk = addDaysToDateKey(todayKey, -i);
      const count =
        state.leetcode_problems.filter(
          (p) => isProblemSolved(p) && p.date_solved === dk
        ).length +
        state.workouts.filter((w) => w.date === dk).length +
        state.habit_logs.filter((h) => h.date === dk && h.completed).length +
        state.focus_sessions.filter((f) => f.date === dk).length;
      heatmapDays.push({ date: dk, count });
    }

    // Insights strictly derived from recorded data
    const realInsights: string[] = [];
    if (solvedInRange.length > 0) {
      realInsights.push(
        `You solved ${solvedInRange.length} unique DSA problems between ${fromDate} and ${toDate}.`
      );
    }
    if (att.conducted > 0) {
      realInsights.push(
        `Overall attendance is ${att.percentage}% (${att.attended}/${att.conducted} classes), ${
          att.meetsThreshold ? "above" : "below"
        } your ${att.threshold}% target.`
      );
    }
    if (workoutsInRange.length > 0) {
      realInsights.push(
        `Completed ${workoutsInRange.length} workout sessions in the selected range.`
      );
    }
    if (realInsights.length === 0) {
      realInsights.push(
        "No activity logged in this date range yet. Log DSA problems, attendance, meals, workouts, or focus sessions to generate real data-backed insights."
      );
    }

    return {
      solvedInRange: solvedInRange.length,
      workoutsInRange: workoutsInRange.length,
      mealsInRange: mealsInRange.length,
      tasksDoneInRange: tasksDoneInRange.length,
      totalProductiveHours: roundTo(totalProductiveMin / 60, 1),
      timeByCatData: Object.entries(timeByCat).map(([name, min]) => ({
        name,
        hours: roundTo(min / 60, 2),
      })),
      todaysNutrition,
      todaysWorkout,
      todaysSolved,
      dsa,
      att,
      syl,
      weeklyWorkouts,
      weeklyProductiveHours,
      dailySeries,
      heatmapDays,
      realInsights,
    };
  }, [state, fromDate, toDate, todayKey]);

  const skillRadar = useMemo(
    () =>
      state.skills.slice(0, 8).map((s) => ({
        subject: s.name,
        level: s.current_proficiency,
        target: s.target_proficiency,
      })),
    [state.skills]
  );

  const weightTrend = useMemo(
    () =>
      [...state.body_measurements]
        .filter((m) => m.weight_kg !== null)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((m) => ({ date: m.date.slice(5), weight: m.weight_kg })),
    [state.body_measurements]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Advanced Analytics & Reports"
        subtitle="Cross-module Daily, Weekly & Monthly telemetry derived strictly from recorded user data"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              aria-label="From Date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <span className="text-xs text-muted">to</span>
            <Input
              type="date"
              aria-label="To Date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        }
      />

      {/* Range Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          label="Productive Hours"
          value={`${rangeMetrics.totalProductiveHours}h`}
          subtext="Selected date range"
          accent
        />
        <StatCard
          label="DSA Solved"
          value={rangeMetrics.solvedInRange}
          subtext={`Total unique: ${rangeMetrics.dsa.totalSolved}`}
        />
        <StatCard
          label="Workouts"
          value={rangeMetrics.workoutsInRange}
          subtext={`7-day: ${rangeMetrics.weeklyWorkouts}`}
        />
        <StatCard
          label="Tasks Completed"
          value={rangeMetrics.tasksDoneInRange}
        />
        <StatCard
          label="Syllabus Done"
          value={`${rangeMetrics.syl.percentage}%`}
          subtext={`${rangeMetrics.syl.completed}/${rangeMetrics.syl.total} topics`}
        />
      </div>

      <Tabs
        active={reportTab}
        onChange={setReportTab}
        tabs={[
          { id: "daily", label: "Daily Report" },
          { id: "weekly", label: "Weekly Report" },
          { id: "monthly", label: "Monthly & Long-Term" },
        ]}
      />

      {reportTab === "daily" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="space-y-2">
            <h3 className="text-sm font-semibold">Today ({todayKey})</h3>
            <div className="text-xs space-y-1.5 text-secondary">
              <div className="flex justify-between">
                <span>DSA Questions Solved</span>
                <span className="font-mono text-accent">
                  {rangeMetrics.todaysSolved}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Workout Status</span>
                <span className="font-mono">
                  {rangeMetrics.todaysWorkout
                    ? rangeMetrics.todaysWorkout.split_name
                    : "Not logged"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Nutrition Calories</span>
                <span className="font-mono">
                  {rangeMetrics.todaysNutrition.calories} /{" "}
                  {state.nutrition_goals.calories_target} kcal
                </span>
              </div>
              <div className="flex justify-between">
                <span>Protein Intake</span>
                <span className="font-mono text-accent">
                  {rangeMetrics.todaysNutrition.protein_g}g /{" "}
                  {state.nutrition_goals.protein_target_g}g
                </span>
              </div>
            </div>
          </Card>

          <Card className="md:col-span-2 space-y-2">
            <h3 className="text-sm font-semibold">Data-Backed Insights</h3>
            <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
              {rangeMetrics.realInsights.map((ins, i) => (
                <li key={i}>{ins}</li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {reportTab === "weekly" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <h3 className="text-sm font-semibold">
              14-Day Productive Hours & DSA Solved
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rangeMetrics.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" stroke="#a1a1aa" fontSize={11} />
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
                    name="Productive Hours"
                    fill="#38bdf8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="dsa"
                    name="DSA Solved"
                    fill="#a3e635"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="space-y-3">
            <h3 className="text-sm font-semibold">
              Where Time Went ({fromDate} → {toDate})
            </h3>
            {rangeMetrics.timeByCatData.length === 0 ? (
              <p className="text-xs text-muted py-16 text-center">
                No time logs recorded in this date range.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rangeMetrics.timeByCatData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#a1a1aa" fontSize={11} />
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
            )}
          </Card>
        </div>
      )}

      {reportTab === "monthly" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <h3 className="text-sm font-semibold">Technical Skill Radar</h3>
            {skillRadar.length === 0 ? (
              <p className="text-xs text-muted py-16 text-center">
                Add skills to view radar comparison.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={skillRadar}>
                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    />
                    <PolarRadiusAxis domain={[0, 5]} />
                    <Radar
                      name="Current"
                      dataKey="level"
                      stroke="#a3e635"
                      fill="#a3e635"
                      fillOpacity={0.35}
                    />
                    <Radar
                      name="Target"
                      dataKey="target"
                      stroke="#38bdf8"
                      fill="#38bdf8"
                      fillOpacity={0.1}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <h3 className="text-sm font-semibold">Body Weight Progression</h3>
            {weightTrend.length === 0 ? (
              <p className="text-xs text-muted py-16 text-center">
                Log body weight entries to see weight trend.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" stroke="#a1a1aa" fontSize={11} />
                    <YAxis domain={["auto", "auto"]} stroke="#a1a1aa" fontSize={11} />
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
                      dataKey="weight"
                      stroke="#a3e635"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* 84-Day Activity Heatmap */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold">
              84-Day Consistency Heatmap (DSA + Workouts + Habits + Focus)
            </h2>
          </div>
          <Badge>
            <BarChart3 className="h-3 w-3" /> Real Activity Grid
          </Badge>
        </div>
        <div className="grid grid-cols-12 sm:grid-cols-21 lg:grid-cols-28 gap-1.5">
          {rangeMetrics.heatmapDays.map((d) => {
            const bg =
              d.count === 0
                ? "bg-surface-2"
                : d.count === 1
                ? "bg-[#a3e635]/30"
                : d.count <= 3
                ? "bg-[#a3e635]/60"
                : "bg-[#a3e635]";
            return (
              <div
                key={d.date}
                title={`${d.date}: ${d.count} actions`}
                className={`h-4 rounded-[3px] border border-subtle ${bg}`}
              />
            );
          })}
        </div>
        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between text-xs text-secondary">
            <span>Academic Attendance</span>
            <span className="font-mono">
              {rangeMetrics.att.conducted === 0
                ? "No records"
                : `${rangeMetrics.att.percentage}%`}
            </span>
          </div>
          <ProgressBar value={rangeMetrics.att.percentage} />
        </div>
      </Card>
    </div>
  );
}

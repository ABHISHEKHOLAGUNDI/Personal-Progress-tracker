import { describe, expect, it } from "vitest";
import {
  calculateAttendance,
  calculateCourseCompletion,
  calculateDSAStats,
  calculateEstimated1RM,
  calculateExercisePRs,
  calculateNutritionProgress,
  calculateWorkoutVolume,
  getRevisionQueue,
  scaleFoodMacros,
} from "./calculations";
import {
  AttendanceRecord,
  DSAProblem,
  FoodItem,
  MealEntry,
  ProblemAttempt,
  RevisionSchedule,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from "@/types/os";

describe("Attendance Calculations", () => {
  it("computes exact percentage excluding cancelled classes", () => {
    const records: AttendanceRecord[] = [
      { id: "1", subject_id: "s1", date: "2026-12-01", status: "present", slot_label: "L1", notes: "" },
      { id: "2", subject_id: "s1", date: "2026-12-02", status: "present", slot_label: "L1", notes: "" },
      { id: "3", subject_id: "s1", date: "2026-12-03", status: "present", slot_label: "L1", notes: "" },
      { id: "4", subject_id: "s1", date: "2026-12-04", status: "absent", slot_label: "L1", notes: "" },
      { id: "5", subject_id: "s1", date: "2026-12-05", status: "cancelled", slot_label: "L1", notes: "" },
    ];
    const res = calculateAttendance(records, 75);
    expect(res.conducted).toBe(4);
    expect(res.attended).toBe(3);
    expect(res.missed).toBe(1);
    expect(res.cancelled).toBe(1);
    expect(res.percentage).toBe(75);
    expect(res.meetsThreshold).toBe(true);
    expect(res.classesNeededToReachThreshold).toBe(0);
    expect(res.classesCanMissWithoutDropping).toBe(0);
  });

  it("calculates classes needed to recover to 75% and buffer when above 75%", () => {
    // 6 attended out of 10 = 60%. To reach 75%: (6+x)/(10+x) >= 0.75 => 6+x >= 7.5+0.75x => 0.25x >= 1.5 => x = 6
    const below: AttendanceRecord[] = [
      ...Array.from({ length: 6 }, (_, i) => ({
        id: `p${i}`,
        subject_id: "s1",
        date: `2026-12-0${i + 1}`,
        status: "present" as const,
        slot_label: "L1",
        notes: "",
      })),
      ...Array.from({ length: 4 }, (_, i) => ({
        id: `a${i}`,
        subject_id: "s1",
        date: `2026-12-1${i}`,
        status: "absent" as const,
        slot_label: "L1",
        notes: "",
      })),
    ];
    const lowRes = calculateAttendance(below, 75);
    expect(lowRes.percentage).toBe(60);
    expect(lowRes.meetsThreshold).toBe(false);
    expect(lowRes.classesNeededToReachThreshold).toBe(6);

    // 9 attended out of 10 = 90%. Can miss y classes: 9/(10+y) >= 0.75 => 10+y <= 12 => y = 2
    const above: AttendanceRecord[] = [
      ...Array.from({ length: 9 }, (_, i) => ({
        id: `p${i}`,
        subject_id: "s1",
        date: `2026-12-0${i + 1}`,
        status: "present" as const,
        slot_label: "L1",
        notes: "",
      })),
      { id: "a0", subject_id: "s1", date: "2026-12-10", status: "absent", slot_label: "L1", notes: "" },
    ];
    const highRes = calculateAttendance(above, 75);
    expect(highRes.percentage).toBe(90);
    expect(highRes.classesCanMissWithoutDropping).toBe(2);
  });
});

describe("DSA Unique Problem Counting & Streaks", () => {
  it("never double-counts repeated attempts on the same problem", () => {
    const problems: DSAProblem[] = [
      {
        id: "1",
        platform: "LeetCode",
        problem_number: "1",
        title: "Two Sum",
        url: "",
        difficulty: "Easy",
        topic_id: null,
        topic_name: "Arrays",
        status: "Solved",
        date_attempted: "2026-12-15",
        date_solved: "2026-12-15",
        time_taken_minutes: 20,
        attempts_count: 4,
        solution_language: "C++",
        personal_notes: "",
        solution_explanation: "",
        revision_status: "None",
        confidence_rating: 5,
      },
      {
        id: "2",
        platform: "LeetCode",
        problem_number: "1",
        title: "two sum", // duplicate entry with different casing
        url: "",
        difficulty: "Easy",
        topic_id: null,
        topic_name: "Arrays",
        status: "Mastered",
        date_attempted: "2026-12-16",
        date_solved: "2026-12-16",
        time_taken_minutes: 10,
        attempts_count: 1,
        solution_language: "C++",
        personal_notes: "",
        solution_explanation: "",
        revision_status: "Revised",
        confidence_rating: 5,
      },
      {
        id: "3",
        platform: "LeetCode",
        problem_number: "53",
        title: "Maximum Subarray",
        url: "",
        difficulty: "Medium",
        topic_id: null,
        topic_name: "Arrays",
        status: "Attempted",
        date_attempted: "2026-12-17",
        date_solved: null,
        time_taken_minutes: 35,
        attempts_count: 2,
        solution_language: "C++",
        personal_notes: "",
        solution_explanation: "",
        revision_status: "None",
        confidence_rating: 2,
      },
    ];

    const attempts: ProblemAttempt[] = [
      { id: "a1", problem_id: "1", attempted_at: "2026-12-15T10:00:00Z", outcome: "solved", time_taken_minutes: 20, language: "C++", notes: "" },
      { id: "a2", problem_id: "1", attempted_at: "2026-12-16T10:00:00Z", outcome: "revised", time_taken_minutes: 10, language: "C++", notes: "" },
    ];

    const stats = calculateDSAStats(problems, attempts, "2026-12-17");
    expect(stats.totalUniqueProblems).toBe(2);
    expect(stats.totalSolved).toBe(1);
    expect(stats.easySolved).toBe(1);
    expect(stats.mediumSolved).toBe(0);
    expect(stats.currentStreak).toBe(3); // Dec 15, 16, 17
  });

  it("categorizes overdue vs due-today vs upcoming revisions", () => {
    const revs: RevisionSchedule[] = [
      { id: "r1", problem_id: "1", scheduled_date: "2026-12-16", interval_days: 1, status: "pending", completed_at: null, notes: "" },
      { id: "r2", problem_id: "2", scheduled_date: "2026-12-17", interval_days: 3, status: "pending", completed_at: null, notes: "" },
      { id: "r3", problem_id: "3", scheduled_date: "2026-12-20", interval_days: 7, status: "pending", completed_at: null, notes: "" },
      { id: "r4", problem_id: "4", scheduled_date: "2026-12-15", interval_days: 1, status: "completed", completed_at: "2026-12-15T12:00:00Z", notes: "" },
    ];
    const q = getRevisionQueue(revs, "2026-12-17");
    expect(q.overdue).toHaveLength(1);
    expect(q.dueToday).toHaveLength(1);
    expect(q.upcoming).toHaveLength(1);
    expect(q.totalPending).toBe(3);
  });
});

describe("Nutrition Macro Scaling (Raw vs Cooked)", () => {
  it("scales macros accurately and preserves raw/cooked preparation state", () => {
    const rawSoya: FoodItem = {
      id: "f1",
      name: "Soya Chunks (Raw Dry)",
      serving_size_g: 50,
      serving_label: "50g dry",
      preparation_state: "raw",
      calories: 172,
      protein_g: 26,
      carbs_g: 16.5,
      fat_g: 0.3,
      fibre_g: 6.5,
      is_default: true,
    };

    const scaled = scaleFoodMacros(rawSoya, 75, "raw");
    expect(scaled.preparation_state).toBe("raw");
    expect(scaled.servings).toBe(1.5);
    expect(scaled.calories).toBe(258);
    expect(scaled.protein_g).toBe(39);
    expect(scaled.carbs_g).toBe(24.8);

    const entries: MealEntry[] = [
      {
        id: "m1",
        date: "2026-12-17",
        meal_category: "Lunch",
        food_item_id: "f1",
        food_name: rawSoya.name,
        ...scaled,
        quantity_g: 75,
        notes: "",
      },
    ];
    const progress = calculateNutritionProgress(entries, [{ id: "w1", date: "2026-12-17", amount_ml: 1750, logged_at: "" }], {
      calories_target: 2580,
      protein_target_g: 130,
      carbs_target_g: 300,
      fat_target_g: 70,
      fibre_target_g: 35,
      water_target_ml: 3500,
    });
    expect(progress.caloriesPct).toBe(10);
    expect(progress.proteinPct).toBe(30);
    expect(progress.waterPct).toBe(50);
  });
});

describe("Workout Volume & Personal Records", () => {
  it("computes working set volume excluding warmups and detects PRs", () => {
    const workouts: Workout[] = [
      { id: "w1", date: "2026-12-17", split_name: "Push", duration_minutes: 60, notes: "" },
    ];
    const wes: WorkoutExercise[] = [
      { id: "we1", workout_id: "w1", exercise_id: null, exercise_name: "Barbell Bench Press", muscle_group: "Chest", sort_order: 0, notes: "" },
    ];
    const sets: WorkoutSet[] = [
      { id: "s0", workout_exercise_id: "we1", set_number: 1, reps: 12, weight_kg: 40, is_warmup: true, rpe: null },
      { id: "s1", workout_exercise_id: "we1", set_number: 2, reps: 8, weight_kg: 80, is_warmup: false, rpe: null },
      { id: "s2", workout_exercise_id: "we1", set_number: 3, reps: 6, weight_kg: 85, is_warmup: false, rpe: null },
    ];

    expect(calculateWorkoutVolume(sets, false)).toBe(8 * 80 + 6 * 85); // 1150 kg
    expect(calculateEstimated1RM(85, 6)).toBe(102);

    const prs = calculateExercisePRs(workouts, wes, sets);
    expect(prs).toHaveLength(1);
    expect(prs[0].maxWeightKg).toBe(85);
    expect(prs[0].bestEstimated1RM).toBe(102);
  });
});

describe("Course Completion", () => {
  it("computes exact percentage from completed/total lectures", () => {
    const res = calculateCourseCompletion(
      "c1",
      [{ id: "m1", course_id: "c1", title: "Week 1", sort_order: 0 }],
      [
        { id: "l1", course_id: "c1", module_id: "m1", title: "Intro", duration_minutes: 15, is_completed: true, completed_at: null, resource_url: "", notes: "", sort_order: 0 },
        { id: "l2", course_id: "c1", module_id: "m1", title: "Setup", duration_minutes: 20, is_completed: true, completed_at: null, resource_url: "", notes: "", sort_order: 1 },
        { id: "l3", course_id: "c1", module_id: "m1", title: "Core", duration_minutes: 25, is_completed: false, completed_at: null, resource_url: "", notes: "", sort_order: 2 },
        { id: "l4", course_id: "c1", module_id: "m1", title: "Lab", duration_minutes: 30, is_completed: false, completed_at: null, resource_url: "", notes: "", sort_order: 3 },
      ]
    );
    expect(res.totalLectures).toBe(4);
    expect(res.completedLectures).toBe(2);
    expect(res.pendingLectures).toBe(2);
    expect(res.completionPct).toBe(50);
  });
});

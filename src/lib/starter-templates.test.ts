import { describe, expect, it } from "vitest";
import {
  applyStarterTemplates,
  createEmptyOSState,
} from "./starter-templates";
import {
  calculateBodyProgress,
  calculateCareerCriteria,
  calculateDSAStats,
  calculateHabitConsistency,
  calculateSyllabusProgress,
} from "./calculations";

describe("Starter Templates & Zero Fabricated Data Guarantee", () => {
  it("loads Quad AI & IIT Guwahati, 31 DSA topics, 16 skills, exercises, and Indian foods with ZERO fabricated user progress", () => {
    const empty = createEmptyOSState();
    expect(empty.profile.onboarding_completed).toBe(false);
    expect(empty.leetcode_problems).toHaveLength(0);

    const initialized = applyStarterTemplates(empty);
    expect(initialized.profile.onboarding_completed).toBe(true);
    expect(initialized.programs.map((p) => p.institution)).toEqual([
      "Quad AI",
      "IIT Guwahati",
    ]);
    expect(initialized.semesters).toHaveLength(2);
    expect(initialized.dsa_topics).toHaveLength(31);
    expect(initialized.skills).toHaveLength(16);
    expect(initialized.exercises.length).toBeGreaterThanOrEqual(20);
    expect(initialized.food_items.some((f) => f.preparation_state === "raw")).toBe(
      true
    );
    expect(
      initialized.food_items.some((f) => f.preparation_state === "cooked")
    ).toBe(true);

    // Zero fabricated user logs
    expect(initialized.leetcode_problems).toHaveLength(0);
    expect(initialized.workouts).toHaveLength(0);
    expect(initialized.meal_entries).toHaveLength(0);
    expect(initialized.attendance_records).toHaveLength(0);
    expect(initialized.tasks).toHaveLength(0);
    expect(initialized.skills.every((s) => s.learning_hours === 0)).toBe(true);

    const dsaStats = calculateDSAStats(initialized.leetcode_problems);
    expect(dsaStats.totalSolved).toBe(0);
    expect(dsaStats.currentStreak).toBe(0);

    const career = calculateCareerCriteria({
      problems: initialized.leetcode_problems,
      topics: initialized.dsa_topics,
      revisions: initialized.revision_schedules,
      projects: initialized.projects,
      projectTasks: initialized.project_tasks,
      projectMilestones: initialized.project_milestones,
      skills: initialized.skills,
      fundamentals: initialized.career_fundamentals,
      interviews: initialized.interview_sessions,
    });
    expect(career.dsaSolved).toBe(0);
    expect(career.fundamentalsCompleted).toBe(0);
  });

  it("computes body progress, syllabus progress, and habit consistency accurately", () => {
    const syl = calculateSyllabusProgress([
      {
        id: "t1",
        subject_id: "s1",
        unit_number: 1,
        chapter_name: "Ch1",
        topic_name: "Matrices",
        is_completed: true,
        completed_at: "2026-12-17T00:00:00Z",
        notes: "",
        sort_order: 0,
      },
      {
        id: "t2",
        subject_id: "s1",
        unit_number: 1,
        chapter_name: "Ch1",
        topic_name: "Eigenvalues",
        is_completed: false,
        completed_at: null,
        notes: "",
        sort_order: 1,
      },
    ]);
    expect(syl.percentage).toBe(50);

    const body = calculateBodyProgress([
      {
        id: "b1",
        date: "2026-12-01",
        weight_kg: 76,
        chest_cm: 98,
        waist_cm: 84,
        arms_cm: 35,
        thighs_cm: 56,
        hips_cm: 96,
        target_weight_kg: 72,
        custom_measurements: {},
        notes: "",
      },
      {
        id: "b2",
        date: "2026-12-17",
        weight_kg: 74.5,
        chest_cm: 98,
        waist_cm: 82,
        arms_cm: 35.5,
        thighs_cm: 56,
        hips_cm: 95,
        target_weight_kg: 72,
        custom_measurements: {},
        notes: "",
      },
    ]);
    expect(body.startWeight).toBe(76);
    expect(body.currentWeight).toBe(74.5);
    expect(body.weightDelta).toBe(-1.5);
    expect(body.weeklyAvgWeight).toBe(75.25);

    const habit = calculateHabitConsistency(
      { id: "h1", name: "Solve DSA", category: "DSA", is_active: true },
      [
        { id: "l1", habit_id: "h1", date: "2026-12-16", completed: true, notes: "" },
        { id: "l2", habit_id: "h1", date: "2026-12-17", completed: true, notes: "" },
      ],
      10,
      "2026-12-17"
    );
    expect(habit.completedToday).toBe(true);
    expect(habit.currentStreak).toBe(2);
    expect(habit.consistencyPct).toBe(20);
  });
});

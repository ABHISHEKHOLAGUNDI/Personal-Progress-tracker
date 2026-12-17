import type { SupabaseClient } from "@supabase/supabase-js";
import { createEmptyOSState } from "@/lib/starter-templates";
import { PersonalOSState } from "@/types/os";

export const OS_ARRAY_TABLES = [
  "programs",
  "semesters",
  "subjects",
  "syllabus_topics",
  "attendance_records",
  "assignments",
  "examinations",
  "exam_results",
  "dsa_topics",
  "leetcode_problems",
  "problem_attempts",
  "revision_schedules",
  "skills",
  "skill_logs",
  "learning_courses",
  "course_modules",
  "lectures",
  "projects",
  "project_tasks",
  "project_milestones",
  "career_opportunities",
  "interview_sessions",
  "career_fundamentals",
  "career_documents",
  "exercises",
  "workout_splits",
  "workouts",
  "workout_exercises",
  "workout_sets",
  "food_items",
  "meals",
  "meal_entries",
  "water_logs",
  "body_measurements",
  "progress_photos",
  "habits",
  "habit_logs",
  "tasks",
  "daily_time_blocks",
  "focus_sessions",
  "time_logs",
  "calendar_events",
  "daily_goals",
] as const;

export type OSArrayTable = (typeof OS_ARRAY_TABLES)[number];

export async function fetchFullStateFromSupabase(
  supabase: SupabaseClient,
  userId: string
): Promise<PersonalOSState> {
  const base = createEmptyOSState();

  const [profileRes, codingGoalsRes, nutritionGoalsRes, ...tableResults] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("coding_goals").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("nutrition_goals").select("*").eq("user_id", userId).maybeSingle(),
      ...OS_ARRAY_TABLES.map((tbl) =>
        supabase.from(tbl).select("*").eq("user_id", userId)
      ),
    ]);

  if (profileRes.data) {
    base.profile = {
      id: profileRes.data.id,
      full_name: profileRes.data.full_name ?? base.profile.full_name,
      email: profileRes.data.email ?? "",
      target_role: profileRes.data.target_role ?? base.profile.target_role,
      default_attendance_threshold: Number(
        profileRes.data.default_attendance_threshold ?? 75
      ),
      theme: profileRes.data.theme === "light" ? "light" : "dark",
      dashboard_layout:
        profileRes.data.dashboard_layout ?? base.profile.dashboard_layout,
      onboarding_completed: Boolean(profileRes.data.onboarding_completed),
      daily_study_goal_hours: Number(profileRes.data.daily_study_goal_hours ?? 3),
      daily_learning_goal_hours: Number(
        profileRes.data.daily_learning_goal_hours ?? 1.5
      ),
    };
  } else {
    base.profile.id = userId;
  }

  if (codingGoalsRes.data) {
    base.coding_goals = {
      daily_questions_target: Number(
        codingGoalsRes.data.daily_questions_target ?? 3
      ),
      weekly_questions_target: Number(
        codingGoalsRes.data.weekly_questions_target ?? 15
      ),
      monthly_questions_target: Number(
        codingGoalsRes.data.monthly_questions_target ?? 60
      ),
      daily_minutes_target: Number(codingGoalsRes.data.daily_minutes_target ?? 90),
    };
  }

  if (nutritionGoalsRes.data) {
    base.nutrition_goals = {
      calories_target: Number(nutritionGoalsRes.data.calories_target ?? 2400),
      protein_target_g: Number(nutritionGoalsRes.data.protein_target_g ?? 140),
      carbs_target_g: Number(nutritionGoalsRes.data.carbs_target_g ?? 280),
      fat_target_g: Number(nutritionGoalsRes.data.fat_target_g ?? 70),
      fibre_target_g: Number(nutritionGoalsRes.data.fibre_target_g ?? 35),
      water_target_ml: Number(nutritionGoalsRes.data.water_target_ml ?? 3500),
    };
  }

  OS_ARRAY_TABLES.forEach((tbl, index) => {
    const res = tableResults[index];
    if (res && !res.error && Array.isArray(res.data)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (base as any)[tbl] = res.data.map((row: Record<string, unknown>) => {
        const cleaned = { ...row };
        delete cleaned.user_id;
        return cleaned;
      });
    }
  });

  // Resolve signed URLs for private progress photos
  if (base.progress_photos.length > 0) {
    const withUrls = await Promise.all(
      base.progress_photos.map(async (photo) => {
        if (!photo.storage_path || photo.storage_path.startsWith("data:")) {
          return { ...photo, preview_url: photo.storage_path };
        }
        const { data } = await supabase.storage
          .from("progress-photos")
          .createSignedUrl(photo.storage_path, 3600);
        return { ...photo, preview_url: data?.signedUrl ?? "" };
      })
    );
    base.progress_photos = withUrls;
  }

  return base;
}

export async function upsertTableRowsToSupabase(
  supabase: SupabaseClient,
  userId: string,
  table: OSArrayTable,
  rows: Record<string, unknown>[]
) {
  if (rows.length === 0) return { error: null };
  const payload = rows.map((row) => {
    const copy: Record<string, unknown> = { ...row, user_id: userId };
    if (table === "progress_photos") {
      delete copy.preview_url;
    }
    return copy;
  });
  return await supabase.from(table).upsert(payload, { onConflict: "id" });
}

export async function deleteTableRowsFromSupabase(
  supabase: SupabaseClient,
  userId: string,
  table: OSArrayTable,
  ids: string[]
) {
  if (ids.length === 0) return { error: null };
  return await supabase
    .from(table)
    .delete()
    .eq("user_id", userId)
    .in("id", ids);
}

export async function pushFullStateToSupabase(
  supabase: SupabaseClient,
  userId: string,
  state: PersonalOSState
): Promise<string[]> {
  const errors: string[] = [];

  const { error: profileErr } = await supabase.from("profiles").upsert(
    {
      id: userId,
      full_name: state.profile.full_name,
      email: state.profile.email || null,
      target_role: state.profile.target_role,
      default_attendance_threshold: state.profile.default_attendance_threshold,
      theme: state.profile.theme,
      dashboard_layout: state.profile.dashboard_layout,
      onboarding_completed: state.profile.onboarding_completed,
      daily_study_goal_hours: state.profile.daily_study_goal_hours,
      daily_learning_goal_hours: state.profile.daily_learning_goal_hours,
    },
    { onConflict: "id" }
  );
  if (profileErr) errors.push(`profiles: ${profileErr.message}`);

  const { error: cgErr } = await supabase.from("coding_goals").upsert(
    {
      user_id: userId,
      ...state.coding_goals,
    },
    { onConflict: "user_id" }
  );
  if (cgErr) errors.push(`coding_goals: ${cgErr.message}`);

  const { error: ngErr } = await supabase.from("nutrition_goals").upsert(
    {
      user_id: userId,
      ...state.nutrition_goals,
    },
    { onConflict: "user_id" }
  );
  if (ngErr) errors.push(`nutrition_goals: ${ngErr.message}`);

  // Push in foreign-key dependency order
  for (const table of OS_ARRAY_TABLES) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = (state as any)[table] as Record<string, unknown>[];
    if (rows && rows.length > 0) {
      const { error } = await upsertTableRowsToSupabase(
        supabase,
        userId,
        table,
        rows
      );
      if (error) errors.push(`${table}: ${error.message}`);
    }
  }

  return errors;
}

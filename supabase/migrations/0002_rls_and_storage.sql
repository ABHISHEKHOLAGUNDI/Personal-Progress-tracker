-- PERSONAL OS - Row Level Security (RLS) & Private Storage Bucket Policies
-- Ensures strict single-user / per-user isolation on every table and private progress photos.

do $$
declare
  tbl text;
  tables text[] := array[
    'programs', 'semesters', 'subjects', 'syllabus_topics', 'attendance_records',
    'assignments', 'examinations', 'exam_results', 'dsa_topics', 'leetcode_problems',
    'problem_attempts', 'revision_schedules', 'coding_goals', 'skills', 'skill_logs',
    'learning_courses', 'course_modules', 'lectures', 'projects', 'project_tasks',
    'project_milestones', 'career_opportunities', 'interview_sessions',
    'career_fundamentals', 'career_documents', 'exercises', 'workout_splits',
    'workouts', 'workout_exercises', 'workout_sets', 'food_items', 'meals',
    'meal_entries', 'nutrition_goals', 'water_logs', 'body_measurements',
    'progress_photos', 'habits', 'habit_logs', 'tasks', 'daily_time_blocks',
    'focus_sessions', 'time_logs', 'calendar_events', 'daily_goals'
  ];
begin
  execute 'alter table public.profiles enable row level security';
  execute 'drop policy if exists "profiles_self_all" on public.profiles';
  execute 'create policy "profiles_self_all" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id)';

  foreach tbl in array tables loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('drop policy if exists "%s_user_all" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s_user_all" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      tbl, tbl
    );
  end loop;
end $$;

-- Private bucket for body progress photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'progress-photos',
  'progress-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "progress_photos_select" on storage.objects;
create policy "progress_photos_select"
on storage.objects for select
using (bucket_id = 'progress-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "progress_photos_insert" on storage.objects;
create policy "progress_photos_insert"
on storage.objects for insert
with check (bucket_id = 'progress-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "progress_photos_delete" on storage.objects;
create policy "progress_photos_delete"
on storage.objects for delete
using (bucket_id = 'progress-photos' and auth.uid()::text = (storage.foldername(name))[1]);

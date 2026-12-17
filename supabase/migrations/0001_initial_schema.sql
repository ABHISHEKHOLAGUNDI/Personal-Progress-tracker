-- PERSONAL OS - Initial Normalized Relational Schema (Supabase PostgreSQL)
-- Run this migration in Supabase SQL Editor or via Supabase CLI (`supabase db push`)

create extension if not exists "pgcrypto";

-- Helper trigger for updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Student Developer',
  email text,
  target_role text not null default 'AI/ML & Software Engineering',
  default_attendance_threshold numeric(5,2) not null default 75.00 check (default_attendance_threshold >= 0 and default_attendance_threshold <= 100),
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  dashboard_layout jsonb not null default '{"order":["academic","coding","learning","projects","fitness","productivity"],"hidden":[]}'::jsonb,
  onboarding_completed boolean not null default false,
  daily_study_goal_hours numeric(4,2) not null default 3.00,
  daily_learning_goal_hours numeric(4,2) not null default 1.50,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. COLLEGE & ACADEMICS
create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  institution text not null default '',
  degree text not null default '',
  start_year int,
  end_year int,
  is_active boolean not null default true,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  name text not null,
  academic_year text not null default '',
  semester_number int not null default 1,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  name text not null,
  code text not null default '',
  faculty text not null default '',
  credits numeric(4,2) not null default 4.0,
  total_units int not null default 5 check (total_units >= 0),
  required_attendance_pct numeric(5,2) not null default 75.00 check (required_attendance_pct >= 0 and required_attendance_pct <= 100),
  internal_max_marks numeric(6,2) not null default 40,
  internal_obtained_marks numeric(6,2),
  exam_max_marks numeric(6,2) not null default 60,
  exam_obtained_marks numeric(6,2),
  final_grade text not null default '',
  study_materials text not null default '',
  notes text not null default '',
  study_hours numeric(6,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.syllabus_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  unit_number int not null default 1,
  chapter_name text not null default '',
  topic_name text not null,
  is_completed boolean not null default false,
  completed_at timestamptz,
  notes text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present', 'absent', 'cancelled')),
  slot_label text not null default 'Lecture 1',
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, subject_id, date, slot_label)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  deadline timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'submitted', 'graded')),
  max_marks numeric(6,2) not null default 100,
  marks_obtained numeric(6,2),
  submitted_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.examinations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  semester_id uuid references public.semesters(id) on delete set null,
  title text not null,
  exam_date date not null,
  topics_to_prepare text not null default '',
  prep_completion_pct numeric(5,2) not null default 0 check (prep_completion_pct >= 0 and prep_completion_pct <= 100),
  max_marks numeric(6,2) not null default 100,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  examination_id uuid not null references public.examinations(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  marks_obtained numeric(6,2) not null,
  max_marks numeric(6,2) not null,
  grade text not null default '',
  remarks text not null default '',
  published_date date,
  created_at timestamptz not null default now()
);

-- 3. DSA & LEETCODE
create table if not exists public.dsa_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('Foundation', 'Arrays & Strings', 'Data Structures', 'Algorithms')),
  name text not null,
  target_problems int not null default 15 check (target_problems >= 0),
  confidence_level int not null default 1 check (confidence_level between 1 and 5),
  revision_status text not null default 'Not Started' check (revision_status in ('Not Started', 'In Progress', 'Needs Revision', 'Reviewed')),
  notes text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.leetcode_problems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null default 'LeetCode' check (platform in ('LeetCode', 'GeeksforGeeks', 'Codeforces', 'HackerRank', 'CodeChef')),
  problem_number text not null default '',
  title text not null,
  url text not null default '',
  difficulty text not null default 'Medium' check (difficulty in ('Easy', 'Medium', 'Hard')),
  topic_id uuid references public.dsa_topics(id) on delete set null,
  topic_name text not null default 'Arrays',
  status text not null default 'Not Started' check (status in ('Not Started', 'Attempted', 'Solved', 'Needs Revision', 'Mastered')),
  date_attempted date,
  date_solved date,
  time_taken_minutes int not null default 0 check (time_taken_minutes >= 0),
  attempts_count int not null default 0 check (attempts_count >= 0),
  solution_language text not null default 'C++',
  personal_notes text not null default '',
  solution_explanation text not null default '',
  revision_status text not null default 'None' check (revision_status in ('None', 'Scheduled', 'Due', 'Revised')),
  confidence_rating int not null default 3 check (confidence_rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, platform, title)
);

create table if not exists public.problem_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  problem_id uuid not null references public.leetcode_problems(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  outcome text not null check (outcome in ('attempted', 'solved', 'revised')),
  time_taken_minutes int not null default 0,
  language text not null default 'C++',
  notes text not null default ''
);

create table if not exists public.revision_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  problem_id uuid not null references public.leetcode_problems(id) on delete cascade,
  scheduled_date date not null,
  interval_days int not null check (interval_days in (1, 3, 7, 14, 30)),
  status text not null default 'pending' check (status in ('pending', 'completed', 'skipped')),
  completed_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.coding_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  daily_questions_target int not null default 3 check (daily_questions_target >= 0),
  weekly_questions_target int not null default 15 check (weekly_questions_target >= 0),
  monthly_questions_target int not null default 60 check (monthly_questions_target >= 0),
  daily_minutes_target int not null default 90 check (daily_minutes_target >= 0),
  updated_at timestamptz not null default now()
);

-- 4. PROGRAMMING SKILLS
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Language',
  current_proficiency int not null default 1 check (current_proficiency between 1 and 5),
  target_proficiency int not null default 4 check (target_proficiency between 1 and 5),
  learning_hours numeric(7,2) not null default 0,
  topics_completed int not null default 0,
  practice_exercises int not null default 0,
  last_practiced_date date,
  resources text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.skill_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  date date not null,
  hours numeric(5,2) not null default 0,
  exercises_completed int not null default 0,
  topics_covered text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 5. COURSES & LEARNING
create table if not exists public.learning_courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  platform text not null default 'YouTube' check (platform in ('YouTube', 'Coursera', 'Udemy', 'edX', 'NPTEL', 'IIT Online', 'Other')),
  instructor text not null default '',
  url text not null default '',
  start_date date,
  target_completion_date date,
  learning_hours numeric(7,2) not null default 0,
  notes text not null default '',
  certificate_status text not null default 'Not Earned' check (certificate_status in ('Not Earned', 'In Progress', 'Earned')),
  certificate_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  title text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.lectures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  module_id uuid references public.course_modules(id) on delete cascade,
  title text not null,
  duration_minutes int not null default 0,
  is_completed boolean not null default false,
  completed_at timestamptz,
  resource_url text not null default '',
  notes text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 6. PROJECTS
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  category text not null default 'Personal' check (category in ('Personal', 'Academic', 'Professional', 'Open Source')),
  tech_stack text[] not null default '{}',
  github_url text not null default '',
  live_url text not null default '',
  start_date date,
  deadline date,
  status text not null default 'Planning' check (status in ('Idea', 'Planning', 'Development', 'Testing', 'Deployed', 'Completed', 'On Hold')),
  team_members text[] not null default '{}',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text not null default '',
  kanban_status text not null default 'To Do' check (kanban_status in ('To Do', 'In Progress', 'Review', 'Completed')),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Critical')),
  due_date date,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  due_date date,
  is_completed boolean not null default false,
  completed_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 7. CAREER & INTERNSHIPS
create table if not exists public.career_opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company text not null,
  role text not null,
  opportunity_type text not null default 'Internship' check (opportunity_type in ('Internship', 'Full-Time', 'Research', 'Open Source')),
  pathway text not null default 'Software Engineering' check (pathway in ('Software Engineering', 'Data Science', 'AI/ML Engineering', 'Research Internships', 'Open Source / GSoC')),
  application_date date,
  deadline date,
  status text not null default 'Saved' check (status in ('Saved', 'Applied', 'Online Assessment', 'Interview', 'Offer', 'Rejected')),
  interview_date date,
  job_url text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_type text not null default 'Technical' check (session_type in ('DSA', 'Technical', 'HR', 'Mock')),
  company text not null default '',
  topic text not null,
  session_date date not null,
  duration_minutes int not null default 45,
  score_rating int check (score_rating between 1 and 5),
  weak_areas text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.career_fundamentals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (subject in ('Operating Systems', 'DBMS', 'Computer Networks', 'Object-Oriented Programming', 'Software Engineering')),
  topic text not null,
  is_completed boolean not null default false,
  confidence int not null default 2 check (confidence between 1 and 5),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.career_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  doc_type text not null check (doc_type in ('Resume', 'GitHub Profile', 'LinkedIn Profile', 'Portfolio Website', 'Certificate')),
  title text not null,
  version_label text not null default 'v1.0',
  url text not null default '',
  last_updated date not null default current_date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 8. FITNESS & WORKOUT TRACKER
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  muscle_group text not null check (muscle_group in ('Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio', 'Full Body')),
  equipment text not null default 'Barbell',
  is_default boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.workout_splits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  split_type text not null default 'Push/Pull/Legs' check (split_type in ('Push/Pull/Legs', 'Upper/Lower', 'Full Body', 'Custom')),
  schedule_days text[] not null default '{}',
  exercise_names text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  split_name text not null default 'Custom Workout',
  duration_minutes int not null default 60 check (duration_minutes >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id uuid not null references public.workouts(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  exercise_name text not null,
  muscle_group text not null default 'Chest',
  sort_order int not null default 0,
  notes text not null default ''
);

create table if not exists public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
  set_number int not null,
  reps int not null check (reps >= 0),
  weight_kg numeric(6,2) not null default 0 check (weight_kg >= 0),
  is_warmup boolean not null default false,
  rpe numeric(3,1)
);

-- 9. DIET & NUTRITION
create table if not exists public.food_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  serving_size_g numeric(7,2) not null default 100 check (serving_size_g > 0),
  serving_label text not null default '100g',
  preparation_state text not null default 'cooked' check (preparation_state in ('raw', 'cooked', 'as_served')),
  calories numeric(7,2) not null default 0,
  protein_g numeric(6,2) not null default 0,
  carbs_g numeric(6,2) not null default 0,
  fat_g numeric(6,2) not null default 0,
  fibre_g numeric(6,2) not null default 0,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  meal_category text not null default 'Lunch' check (meal_category in ('Breakfast', 'Morning Snacks', 'Lunch', 'Evening Snacks', 'Dinner')),
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  meal_category text not null check (meal_category in ('Breakfast', 'Morning Snacks', 'Lunch', 'Evening Snacks', 'Dinner')),
  food_item_id uuid references public.food_items(id) on delete set null,
  food_name text not null,
  preparation_state text not null check (preparation_state in ('raw', 'cooked', 'as_served')),
  quantity_g numeric(7,2) not null check (quantity_g > 0),
  servings numeric(6,2) not null default 1,
  calories numeric(7,2) not null default 0,
  protein_g numeric(6,2) not null default 0,
  carbs_g numeric(6,2) not null default 0,
  fat_g numeric(6,2) not null default 0,
  fibre_g numeric(6,2) not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.nutrition_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  calories_target numeric(7,2) not null default 2400,
  protein_target_g numeric(6,2) not null default 140,
  carbs_target_g numeric(6,2) not null default 280,
  fat_target_g numeric(6,2) not null default 70,
  fibre_target_g numeric(6,2) not null default 35,
  water_target_ml int not null default 3500,
  updated_at timestamptz not null default now()
);

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  amount_ml int not null check (amount_ml > 0),
  logged_at timestamptz not null default now()
);

-- 10. BODY PROGRESS
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  weight_kg numeric(5,2),
  chest_cm numeric(5,2),
  waist_cm numeric(5,2),
  arms_cm numeric(5,2),
  thighs_cm numeric(5,2),
  hips_cm numeric(5,2),
  target_weight_kg numeric(5,2),
  custom_measurements jsonb not null default '{}'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  storage_path text not null,
  pose_label text not null default 'Front',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 11. PRODUCTIVITY & HABITS
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Personal',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  date date not null,
  completed boolean not null default true,
  notes text not null default '',
  unique (user_id, habit_id, date)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'Personal' check (category in ('College', 'DSA', 'Development', 'Courses', 'Projects', 'Gym', 'Personal')),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Critical')),
  due_date date,
  estimated_minutes int not null default 30 check (estimated_minutes >= 0),
  actual_minutes int not null default 0 check (actual_minutes >= 0),
  is_completed boolean not null default false,
  completed_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_time_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  title text not null,
  category text not null default 'Personal',
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  category text not null default 'DSA',
  duration_minutes int not null check (duration_minutes > 0),
  mode text not null default '25/5',
  started_at timestamptz not null default now(),
  completed_at timestamptz not null default now(),
  notes text not null default ''
);

create table if not exists public.time_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  category text not null check (category in ('College', 'DSA', 'Programming', 'Projects', 'Courses', 'Fitness', 'Other')),
  duration_minutes int not null check (duration_minutes > 0),
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 12. CALENDAR & DAILY GOALS
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'Personal' check (category in ('College Class', 'Exam', 'Assignment', 'Course Deadline', 'DSA Revision', 'Project Deadline', 'Workout', 'Personal')),
  event_date date not null,
  start_time time,
  end_time time,
  all_day boolean not null default false,
  description text not null default '',
  linked_type text,
  linked_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  study_hours_target numeric(4,2) not null default 3,
  coding_hours_target numeric(4,2) not null default 2,
  learning_hours_target numeric(4,2) not null default 1.5,
  tasks_target int not null default 5,
  notes text not null default '',
  unique (user_id, date)
);

-- INDEXES
create index if not exists idx_subjects_user_semester on public.subjects(user_id, semester_id);
create index if not exists idx_attendance_user_subject_date on public.attendance_records(user_id, subject_id, date);
create index if not exists idx_assignments_user_deadline on public.assignments(user_id, deadline);
create index if not exists idx_leetcode_user_status on public.leetcode_problems(user_id, status, difficulty);
create index if not exists idx_revision_user_date_status on public.revision_schedules(user_id, scheduled_date, status);
create index if not exists idx_lectures_course on public.lectures(user_id, course_id);
create index if not exists idx_project_tasks_project on public.project_tasks(user_id, project_id, kanban_status);
create index if not exists idx_workouts_user_date on public.workouts(user_id, date desc);
create index if not exists idx_meal_entries_user_date on public.meal_entries(user_id, date desc);
create index if not exists idx_habit_logs_user_date on public.habit_logs(user_id, date desc);
create index if not exists idx_tasks_user_due on public.tasks(user_id, due_date, is_completed);
create index if not exists idx_calendar_user_date on public.calendar_events(user_id, event_date);

-- AUTO-CREATE PROFILE ON SIGNUP
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', 'Personal OS User'))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

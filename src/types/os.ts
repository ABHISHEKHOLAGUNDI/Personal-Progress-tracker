export type ThemeMode = "dark" | "light";

export type OverviewCardId =
  | "academic"
  | "coding"
  | "learning"
  | "projects"
  | "fitness"
  | "productivity";

export interface DashboardLayout {
  order: OverviewCardId[];
  hidden: OverviewCardId[];
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  target_role: string;
  default_attendance_threshold: number;
  theme: ThemeMode;
  dashboard_layout: DashboardLayout;
  onboarding_completed: boolean;
  daily_study_goal_hours: number;
  daily_learning_goal_hours: number;
}

// ==========================================
// 1. COLLEGE & ACADEMICS
// ==========================================
export interface Program {
  id: string;
  name: string;
  institution: string;
  degree: string;
  start_year: number | null;
  end_year: number | null;
  is_active: boolean;
  notes: string;
  created_at: string;
}

export interface Semester {
  id: string;
  program_id: string;
  name: string;
  academic_year: string;
  semester_number: number;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

export interface Subject {
  id: string;
  program_id: string;
  semester_id: string;
  name: string;
  code: string;
  faculty: string;
  credits: number;
  total_units: number;
  required_attendance_pct: number;
  internal_max_marks: number;
  internal_obtained_marks: number | null;
  exam_max_marks: number;
  exam_obtained_marks: number | null;
  final_grade: string;
  study_materials: string;
  notes: string;
  study_hours: number;
}

export interface SyllabusTopic {
  id: string;
  subject_id: string;
  unit_number: number;
  chapter_name: string;
  topic_name: string;
  is_completed: boolean;
  completed_at: string | null;
  notes: string;
  sort_order: number;
}

export type AttendanceStatus = "present" | "absent" | "cancelled";

export interface AttendanceRecord {
  id: string;
  subject_id: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  slot_label: string;
  notes: string;
}

export type AssignmentStatus = "pending" | "in_progress" | "submitted" | "graded";

export interface Assignment {
  id: string;
  subject_id: string;
  title: string;
  deadline: string; // YYYY-MM-DD or ISO
  status: AssignmentStatus;
  max_marks: number;
  marks_obtained: number | null;
  submitted_at: string | null;
  notes: string;
}

export interface Examination {
  id: string;
  subject_id: string;
  semester_id: string | null;
  title: string;
  exam_date: string; // YYYY-MM-DD
  topics_to_prepare: string;
  prep_completion_pct: number;
  max_marks: number;
  notes: string;
}

export interface ExamResult {
  id: string;
  examination_id: string;
  subject_id: string;
  marks_obtained: number;
  max_marks: number;
  grade: string;
  remarks: string;
  published_date: string;
}

// ==========================================
// 2. DSA & LEETCODE
// ==========================================
export type DSACategory =
  | "Foundation"
  | "Arrays & Strings"
  | "Data Structures"
  | "Algorithms";

export interface DSATopic {
  id: string;
  category: DSACategory;
  name: string;
  target_problems: number;
  confidence_level: 1 | 2 | 3 | 4 | 5;
  revision_status: "Not Started" | "In Progress" | "Needs Revision" | "Reviewed";
  notes: string;
  sort_order: number;
}

export type CodingPlatform =
  | "LeetCode"
  | "GeeksforGeeks"
  | "Codeforces"
  | "HackerRank"
  | "CodeChef";

export type Difficulty = "Easy" | "Medium" | "Hard";

export type ProblemStatus =
  | "Not Started"
  | "Attempted"
  | "Solved"
  | "Needs Revision"
  | "Mastered";

export interface DSAProblem {
  id: string;
  platform: CodingPlatform;
  problem_number: string;
  title: string;
  url: string;
  difficulty: Difficulty;
  topic_id: string | null;
  topic_name: string;
  status: ProblemStatus;
  date_attempted: string | null;
  date_solved: string | null;
  time_taken_minutes: number;
  attempts_count: number;
  solution_language: string;
  personal_notes: string;
  solution_explanation: string;
  revision_status: "None" | "Scheduled" | "Due" | "Revised";
  confidence_rating: 1 | 2 | 3 | 4 | 5;
}

export interface ProblemAttempt {
  id: string;
  problem_id: string;
  attempted_at: string;
  outcome: "attempted" | "solved" | "revised";
  time_taken_minutes: number;
  language: string;
  notes: string;
}

export type RevisionInterval = 1 | 3 | 7 | 14 | 30;

export interface RevisionSchedule {
  id: string;
  problem_id: string;
  scheduled_date: string; // YYYY-MM-DD
  interval_days: RevisionInterval;
  status: "pending" | "completed" | "skipped";
  completed_at: string | null;
  notes: string;
}

export interface CodingGoals {
  daily_questions_target: number;
  weekly_questions_target: number;
  monthly_questions_target: number;
  daily_minutes_target: number;
}

// ==========================================
// 3. PROGRAMMING SKILLS
// ==========================================
export type ProficiencyLevel = 1 | 2 | 3 | 4 | 5;

export interface Skill {
  id: string;
  name: string;
  category: string;
  current_proficiency: ProficiencyLevel;
  target_proficiency: ProficiencyLevel;
  learning_hours: number;
  topics_completed: number;
  practice_exercises: number;
  last_practiced_date: string | null;
  resources: string;
  notes: string;
}

export interface SkillLog {
  id: string;
  skill_id: string;
  date: string;
  hours: number;
  exercises_completed: number;
  topics_covered: string;
  notes: string;
}

// ==========================================
// 4. COURSES & LEARNING
// ==========================================
export type CoursePlatform =
  | "YouTube"
  | "Coursera"
  | "Udemy"
  | "edX"
  | "NPTEL"
  | "IIT Online"
  | "Other";

export interface LearningCourse {
  id: string;
  name: string;
  platform: CoursePlatform;
  instructor: string;
  url: string;
  start_date: string;
  target_completion_date: string;
  learning_hours: number;
  notes: string;
  certificate_status: "Not Earned" | "In Progress" | "Earned";
  certificate_url: string;
}

export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  sort_order: number;
}

export interface Lecture {
  id: string;
  course_id: string;
  module_id: string | null;
  title: string;
  duration_minutes: number;
  is_completed: boolean;
  completed_at: string | null;
  resource_url: string;
  notes: string;
  sort_order: number;
}

// ==========================================
// 5. PROJECTS
// ==========================================
export type ProjectStatus =
  | "Idea"
  | "Planning"
  | "Development"
  | "Testing"
  | "Deployed"
  | "Completed"
  | "On Hold";

export type KanbanStatus = "To Do" | "In Progress" | "Review" | "Completed";

export interface Project {
  id: string;
  name: string;
  description: string;
  category: "Personal" | "Academic" | "Professional" | "Open Source";
  tech_stack: string[];
  github_url: string;
  live_url: string;
  start_date: string;
  deadline: string;
  status: ProjectStatus;
  team_members: string[];
  notes: string;
}

export interface ProjectTask {
  id: string;
  project_id: string;
  title: string;
  description: string;
  kanban_status: KanbanStatus;
  priority: "Low" | "Medium" | "High" | "Critical";
  due_date: string | null;
  sort_order: number;
}

export interface ProjectMilestone {
  id: string;
  project_id: string;
  title: string;
  due_date: string | null;
  is_completed: boolean;
  completed_at: string | null;
  notes: string;
}

// ==========================================
// 6. CAREER & INTERNSHIPS
// ==========================================
export type CareerPathway =
  | "Software Engineering"
  | "Data Science"
  | "AI/ML Engineering"
  | "Research Internships"
  | "Open Source / GSoC";

export interface CareerOpportunity {
  id: string;
  company: string;
  role: string;
  opportunity_type: "Internship" | "Full-Time" | "Research" | "Open Source";
  pathway: CareerPathway;
  application_date: string | null;
  deadline: string | null;
  status:
    | "Saved"
    | "Applied"
    | "Online Assessment"
    | "Interview"
    | "Offer"
    | "Rejected";
  interview_date: string | null;
  job_url: string;
  notes: string;
}

export interface InterviewSession {
  id: string;
  session_type: "DSA" | "Technical" | "HR" | "Mock";
  company: string;
  topic: string;
  session_date: string;
  duration_minutes: number;
  score_rating: number;
  weak_areas: string;
  notes: string;
}

export type CSFundamentalSubject =
  | "Operating Systems"
  | "DBMS"
  | "Computer Networks"
  | "Object-Oriented Programming"
  | "Software Engineering";

export interface CareerFundamental {
  id: string;
  subject: CSFundamentalSubject;
  topic: string;
  is_completed: boolean;
  confidence: 1 | 2 | 3 | 4 | 5;
  notes: string;
}

export interface CareerDocument {
  id: string;
  doc_type:
    | "Resume"
    | "GitHub Profile"
    | "LinkedIn Profile"
    | "Portfolio Website"
    | "Certificate";
  title: string;
  version_label: string;
  url: string;
  last_updated: string;
  notes: string;
}

// ==========================================
// 7. FITNESS & WORKOUT TRACKER
// ==========================================
export type MuscleGroup =
  | "Chest"
  | "Back"
  | "Shoulders"
  | "Arms"
  | "Legs"
  | "Core"
  | "Cardio"
  | "Full Body";

export interface ExerciseLibraryItem {
  id: string;
  name: string;
  muscle_group: MuscleGroup;
  equipment: string;
  is_default: boolean;
  notes: string;
}

export interface WorkoutSplit {
  id: string;
  name: string;
  split_type: "Push/Pull/Legs" | "Upper/Lower" | "Full Body" | "Custom";
  schedule_days: string[];
  exercise_names: string[];
}

export interface Workout {
  id: string;
  date: string;
  split_name: string;
  duration_minutes: number;
  notes: string;
}

export interface WorkoutExercise {
  id: string;
  workout_id: string;
  exercise_id: string | null;
  exercise_name: string;
  muscle_group: MuscleGroup;
  sort_order: number;
  notes: string;
}

export interface WorkoutSet {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  reps: number;
  weight_kg: number;
  is_warmup: boolean;
  rpe: number | null;
}

// ==========================================
// 8. DIET & NUTRITION
// ==========================================
export type PreparationState = "raw" | "cooked" | "as_served";

export type MealCategory =
  | "Breakfast"
  | "Morning Snacks"
  | "Lunch"
  | "Evening Snacks"
  | "Dinner";

export interface FoodItem {
  id: string;
  name: string;
  serving_size_g: number;
  serving_label: string;
  preparation_state: PreparationState;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  is_default: boolean;
}

export interface SavedMealItem {
  food_item_id: string;
  food_name: string;
  preparation_state: PreparationState;
  quantity_g: number;
}

export interface SavedMeal {
  id: string;
  name: string;
  meal_category: MealCategory;
  items: SavedMealItem[];
}

export interface MealEntry {
  id: string;
  date: string;
  meal_category: MealCategory;
  food_item_id: string | null;
  food_name: string;
  preparation_state: PreparationState;
  quantity_g: number;
  servings: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  notes: string;
}

export interface NutritionGoals {
  calories_target: number;
  protein_target_g: number;
  carbs_target_g: number;
  fat_target_g: number;
  fibre_target_g: number;
  water_target_ml: number;
}

export interface WaterLog {
  id: string;
  date: string;
  amount_ml: number;
  logged_at: string;
}

// ==========================================
// 9. BODY PROGRESS
// ==========================================
export interface BodyMeasurement {
  id: string;
  date: string;
  weight_kg: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  arms_cm: number | null;
  thighs_cm: number | null;
  hips_cm: number | null;
  target_weight_kg: number | null;
  custom_measurements: Record<string, number>;
  notes: string;
}

export interface ProgressPhoto {
  id: string;
  date: string;
  storage_path: string; // Supabase storage path or local data URL in local sandbox mode
  pose_label: string;
  notes: string;
  preview_url?: string;
}

// ==========================================
// 10. PRODUCTIVITY, HABITS & CALENDAR
// ==========================================
export type ProductivityCategory =
  | "College"
  | "DSA"
  | "Development"
  | "Courses"
  | "Projects"
  | "Gym"
  | "Personal";

export interface Habit {
  id: string;
  name: string;
  category: string;
  is_active: boolean;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  date: string;
  completed: boolean;
  notes: string;
}

export interface Task {
  id: string;
  title: string;
  category: ProductivityCategory;
  priority: "Low" | "Medium" | "High" | "Critical";
  due_date: string | null;
  estimated_minutes: number;
  actual_minutes: number;
  is_completed: boolean;
  completed_at: string | null;
  notes: string;
}

export interface DailyTimeBlock {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  title: string;
  category: ProductivityCategory;
  is_completed: boolean;
}

export interface FocusSession {
  id: string;
  date: string;
  category: string;
  duration_minutes: number;
  mode: string;
  started_at: string;
  completed_at: string;
  notes: string;
}

export type TimeLogCategory =
  | "College"
  | "DSA"
  | "Programming"
  | "Projects"
  | "Courses"
  | "Fitness"
  | "Other";

export interface TimeLog {
  id: string;
  date: string;
  category: TimeLogCategory;
  duration_minutes: number;
  notes: string;
}

export type CalendarCategory =
  | "College Class"
  | "Exam"
  | "Assignment"
  | "Course Deadline"
  | "DSA Revision"
  | "Project Deadline"
  | "Workout"
  | "Personal";

export interface CalendarEvent {
  id: string;
  title: string;
  category: CalendarCategory;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  all_day: boolean;
  description: string;
  linked_type: string | null;
  linked_id: string | null;
}

export interface DailyGoal {
  id: string;
  date: string;
  study_hours_target: number;
  coding_hours_target: number;
  learning_hours_target: number;
  tasks_target: number;
  notes: string;
}

// ==========================================
// COMPLETE APP STATE SNAPSHOT (FOR SYNC, EXPORT & RESTORE)
// ==========================================
export interface PersonalOSState {
  version: number;
  profile: UserProfile;
  programs: Program[];
  semesters: Semester[];
  subjects: Subject[];
  syllabus_topics: SyllabusTopic[];
  attendance_records: AttendanceRecord[];
  assignments: Assignment[];
  examinations: Examination[];
  exam_results: ExamResult[];
  dsa_topics: DSATopic[];
  leetcode_problems: DSAProblem[];
  problem_attempts: ProblemAttempt[];
  revision_schedules: RevisionSchedule[];
  coding_goals: CodingGoals;
  skills: Skill[];
  skill_logs: SkillLog[];
  learning_courses: LearningCourse[];
  course_modules: CourseModule[];
  lectures: Lecture[];
  projects: Project[];
  project_tasks: ProjectTask[];
  project_milestones: ProjectMilestone[];
  career_opportunities: CareerOpportunity[];
  interview_sessions: InterviewSession[];
  career_fundamentals: CareerFundamental[];
  career_documents: CareerDocument[];
  exercises: ExerciseLibraryItem[];
  workout_splits: WorkoutSplit[];
  workouts: Workout[];
  workout_exercises: WorkoutExercise[];
  workout_sets: WorkoutSet[];
  food_items: FoodItem[];
  meals: SavedMeal[];
  meal_entries: MealEntry[];
  nutrition_goals: NutritionGoals;
  water_logs: WaterLog[];
  body_measurements: BodyMeasurement[];
  progress_photos: ProgressPhoto[];
  habits: Habit[];
  habit_logs: HabitLog[];
  tasks: Task[];
  daily_time_blocks: DailyTimeBlock[];
  focus_sessions: FocusSession[];
  time_logs: TimeLog[];
  calendar_events: CalendarEvent[];
  daily_goals: DailyGoal[];
}

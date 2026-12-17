import {
  CareerFundamental,
  CSFundamentalSubject,
  DSACategory,
  DSATopic,
  ExerciseLibraryItem,
  FoodItem,
  Habit,
  MuscleGroup,
  PersonalOSState,
  Program,
  Semester,
  Skill,
  WorkoutSplit,
} from "@/types/os";

export function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const DSA_TOPIC_CATALOG: Array<{ category: DSACategory; name: string }> = [
  // FOUNDATION
  { category: "Foundation", name: "Time Complexity" },
  { category: "Foundation", name: "Space Complexity" },
  { category: "Foundation", name: "Mathematics" },
  { category: "Foundation", name: "Basic Programming" },
  // ARRAYS AND STRINGS
  { category: "Arrays & Strings", name: "Arrays" },
  { category: "Arrays & Strings", name: "Strings" },
  { category: "Arrays & Strings", name: "Prefix Sum" },
  { category: "Arrays & Strings", name: "Sliding Window" },
  { category: "Arrays & Strings", name: "Two Pointers" },
  { category: "Arrays & Strings", name: "Binary Search" },
  // DATA STRUCTURES
  { category: "Data Structures", name: "Linked Lists" },
  { category: "Data Structures", name: "Stacks" },
  { category: "Data Structures", name: "Queues" },
  { category: "Data Structures", name: "Hash Maps" },
  { category: "Data Structures", name: "Hash Sets" },
  { category: "Data Structures", name: "Heaps" },
  { category: "Data Structures", name: "Priority Queues" },
  { category: "Data Structures", name: "Trees" },
  { category: "Data Structures", name: "Binary Search Trees" },
  { category: "Data Structures", name: "Tries" },
  { category: "Data Structures", name: "Graphs" },
  // ALGORITHMS
  { category: "Algorithms", name: "Sorting" },
  { category: "Algorithms", name: "Searching" },
  { category: "Algorithms", name: "Recursion" },
  { category: "Algorithms", name: "Backtracking" },
  { category: "Algorithms", name: "Greedy Algorithms" },
  { category: "Algorithms", name: "Dynamic Programming" },
  { category: "Algorithms", name: "Bit Manipulation" },
  { category: "Algorithms", name: "Graph Algorithms" },
  { category: "Algorithms", name: "Topological Sorting" },
  { category: "Algorithms", name: "Union Find" },
];

export const INITIAL_SKILLS_CATALOG: Array<{ name: string; category: string }> = [
  { name: "Python", category: "Language" },
  { name: "C++", category: "Language" },
  { name: "JavaScript", category: "Language" },
  { name: "HTML", category: "Web Frontend" },
  { name: "CSS", category: "Web Frontend" },
  { name: "React", category: "Web Frontend" },
  { name: "Node.js", category: "Backend" },
  { name: "SQL", category: "Database" },
  { name: "Git", category: "Dev Tools" },
  { name: "NumPy", category: "Data & AI" },
  { name: "Pandas", category: "Data & AI" },
  { name: "Scikit-learn", category: "Data & AI" },
  { name: "Data Structures", category: "Core CS" },
  { name: "Algorithms", category: "Core CS" },
  { name: "Machine Learning", category: "Data & AI" },
  { name: "Deep Learning", category: "Data & AI" },
];

export const STANDARD_EXERCISES: Array<{
  name: string;
  muscle_group: MuscleGroup;
  equipment: string;
}> = [
  // Chest
  { name: "Barbell Bench Press", muscle_group: "Chest", equipment: "Barbell" },
  { name: "Incline Dumbbell Press", muscle_group: "Chest", equipment: "Dumbbell" },
  { name: "Cable Chest Fly", muscle_group: "Chest", equipment: "Cable" },
  { name: "Push-Ups", muscle_group: "Chest", equipment: "Bodyweight" },
  // Back
  { name: "Pull-Ups", muscle_group: "Back", equipment: "Bodyweight" },
  { name: "Lat Pulldown", muscle_group: "Back", equipment: "Cable" },
  { name: "Barbell Bent-Over Row", muscle_group: "Back", equipment: "Barbell" },
  { name: "Seated Cable Row", muscle_group: "Back", equipment: "Cable" },
  { name: "Conventional Deadlift", muscle_group: "Back", equipment: "Barbell" },
  // Shoulders
  { name: "Overhead Barbell Press", muscle_group: "Shoulders", equipment: "Barbell" },
  { name: "Dumbbell Lateral Raise", muscle_group: "Shoulders", equipment: "Dumbbell" },
  { name: "Face Pulls", muscle_group: "Shoulders", equipment: "Cable" },
  // Arms
  { name: "Barbell Bicep Curl", muscle_group: "Arms", equipment: "Barbell" },
  { name: "Hammer Curl", muscle_group: "Arms", equipment: "Dumbbell" },
  { name: "Tricep Rope Pushdown", muscle_group: "Arms", equipment: "Cable" },
  { name: "Overhead Dumbbell Tricep Extension", muscle_group: "Arms", equipment: "Dumbbell" },
  // Legs
  { name: "Barbell Back Squat", muscle_group: "Legs", equipment: "Barbell" },
  { name: "Romanian Deadlift", muscle_group: "Legs", equipment: "Barbell" },
  { name: "Leg Press", muscle_group: "Legs", equipment: "Machine" },
  { name: "Walking Lunges", muscle_group: "Legs", equipment: "Dumbbell" },
  { name: "Standing Calf Raise", muscle_group: "Legs", equipment: "Machine" },
  // Core
  { name: "Hanging Leg Raise", muscle_group: "Core", equipment: "Bodyweight" },
  { name: "Plank", muscle_group: "Core", equipment: "Bodyweight" },
  { name: "Cable Crunch", muscle_group: "Core", equipment: "Cable" },
];

// Accurate Indian-food-friendly starter catalog (clearly distinguishing RAW vs COOKED weights!)
export const INDIAN_FOOD_CATALOG: Array<Omit<FoodItem, "id">> = [
  {
    name: "White Rice (Raw)",
    serving_size_g: 100,
    serving_label: "100g raw",
    preparation_state: "raw",
    calories: 356,
    protein_g: 6.8,
    carbs_g: 78.2,
    fat_g: 0.5,
    fibre_g: 1.3,
    is_default: true,
  },
  {
    name: "White Rice (Cooked)",
    serving_size_g: 100,
    serving_label: "100g cooked",
    preparation_state: "cooked",
    calories: 130,
    protein_g: 2.7,
    carbs_g: 28.2,
    fat_g: 0.3,
    fibre_g: 0.4,
    is_default: true,
  },
  {
    name: "Whole Wheat Chapati (Cooked)",
    serving_size_g: 40,
    serving_label: "1 medium roti (40g)",
    preparation_state: "cooked",
    calories: 104,
    protein_g: 3.1,
    carbs_g: 20.5,
    fat_g: 1.2,
    fibre_g: 2.8,
    is_default: true,
  },
  {
    name: "Toor Dal (Raw)",
    serving_size_g: 100,
    serving_label: "100g raw dry",
    preparation_state: "raw",
    calories: 335,
    protein_g: 22.3,
    carbs_g: 57.6,
    fat_g: 1.7,
    fibre_g: 9.1,
    is_default: true,
  },
  {
    name: "Dal Tadka (Cooked)",
    serving_size_g: 150,
    serving_label: "1 katori (150g cooked)",
    preparation_state: "cooked",
    calories: 145,
    protein_g: 7.5,
    carbs_g: 18.0,
    fat_g: 4.5,
    fibre_g: 3.5,
    is_default: true,
  },
  {
    name: "Paneer (Raw / Fresh)",
    serving_size_g: 100,
    serving_label: "100g raw",
    preparation_state: "raw",
    calories: 265,
    protein_g: 18.3,
    carbs_g: 3.4,
    fat_g: 20.8,
    fibre_g: 0,
    is_default: true,
  },
  {
    name: "Whole Egg (Boiled / Cooked)",
    serving_size_g: 50,
    serving_label: "1 large egg (50g)",
    preparation_state: "cooked",
    calories: 77,
    protein_g: 6.3,
    carbs_g: 0.6,
    fat_g: 5.3,
    fibre_g: 0,
    is_default: true,
  },
  {
    name: "Toned Milk",
    serving_size_g: 250,
    serving_label: "1 glass (250ml)",
    preparation_state: "as_served",
    calories: 150,
    protein_g: 7.8,
    carbs_g: 12.0,
    fat_g: 7.5,
    fibre_g: 0,
    is_default: true,
  },
  {
    name: "Curd / Dahi (Plain)",
    serving_size_g: 100,
    serving_label: "100g bowl",
    preparation_state: "as_served",
    calories: 60,
    protein_g: 3.5,
    carbs_g: 4.5,
    fat_g: 3.0,
    fibre_g: 0,
    is_default: true,
  },
  {
    name: "Rolled Oats (Raw)",
    serving_size_g: 50,
    serving_label: "50g dry oats",
    preparation_state: "raw",
    calories: 194,
    protein_g: 6.8,
    carbs_g: 33.1,
    fat_g: 3.4,
    fibre_g: 5.1,
    is_default: true,
  },
  {
    name: "Peanuts (Roasted)",
    serving_size_g: 30,
    serving_label: "30g handful",
    preparation_state: "as_served",
    calories: 175,
    protein_g: 7.7,
    carbs_g: 5.0,
    fat_g: 14.9,
    fibre_g: 2.5,
    is_default: true,
  },
  {
    name: "Almonds (Raw)",
    serving_size_g: 15,
    serving_label: "12 almonds (15g)",
    preparation_state: "raw",
    calories: 87,
    protein_g: 3.2,
    carbs_g: 3.2,
    fat_g: 7.5,
    fibre_g: 1.9,
    is_default: true,
  },
  {
    name: "Soya Chunks (Raw Dry)",
    serving_size_g: 50,
    serving_label: "50g dry weight",
    preparation_state: "raw",
    calories: 172,
    protein_g: 26.0,
    carbs_g: 16.5,
    fat_g: 0.3,
    fibre_g: 6.5,
    is_default: true,
  },
  {
    name: "Soya Chunks (Boiled & Squeezed)",
    serving_size_g: 100,
    serving_label: "100g cooked weight",
    preparation_state: "cooked",
    calories: 115,
    protein_g: 17.3,
    carbs_g: 11.0,
    fat_g: 0.2,
    fibre_g: 4.3,
    is_default: true,
  },
  {
    name: "Banana",
    serving_size_g: 118,
    serving_label: "1 medium banana (118g)",
    preparation_state: "raw",
    calories: 105,
    protein_g: 1.3,
    carbs_g: 27.0,
    fat_g: 0.4,
    fibre_g: 3.1,
    is_default: true,
  },
  {
    name: "Mixed Seasonal Fruits",
    serving_size_g: 150,
    serving_label: "150g bowl",
    preparation_state: "raw",
    calories: 78,
    protein_g: 1.0,
    carbs_g: 19.0,
    fat_g: 0.3,
    fibre_g: 3.2,
    is_default: true,
  },
  {
    name: "Mixed Sabzi / Cooked Vegetables",
    serving_size_g: 150,
    serving_label: "150g cooked serving",
    preparation_state: "cooked",
    calories: 110,
    protein_g: 3.2,
    carbs_g: 13.5,
    fat_g: 4.8,
    fibre_g: 4.5,
    is_default: true,
  },
];

export const CS_FUNDAMENTALS_CATALOG: Array<{
  subject: CSFundamentalSubject;
  topics: string[];
}> = [
  {
    subject: "Operating Systems",
    topics: [
      "Processes vs Threads & Context Switching",
      "CPU Scheduling Algorithms",
      "Deadlocks & Synchronization (Mutex, Semaphores)",
      "Memory Management, Paging & Virtual Memory",
      "File Systems & I/O",
    ],
  },
  {
    subject: "DBMS",
    topics: [
      "ER Model & Normalization (1NF to BCNF)",
      "SQL Joins, Subqueries & Window Functions",
      "Indexing (B-Trees & Hash Indexes)",
      "Transactions & ACID Properties",
      "Concurrency Control & Locking",
    ],
  },
  {
    subject: "Computer Networks",
    topics: [
      "OSI & TCP/IP Models",
      "HTTP, HTTPS, DNS & TLS Handshake",
      "TCP vs UDP & Congestion Control",
      "IP Addressing, Subnetting & Routing",
    ],
  },
  {
    subject: "Object-Oriented Programming",
    topics: [
      "Encapsulation, Abstraction, Inheritance & Polymorphism",
      "SOLID Design Principles",
      "Interfaces vs Abstract Classes",
      "Common Design Patterns (Singleton, Factory, Observer)",
    ],
  },
  {
    subject: "Software Engineering",
    topics: [
      "SDLC, Agile & Git Workflows",
      "REST API Design & System Architecture",
      "Testing (Unit, Integration, E2E)",
      "CI/CD & Observability",
    ],
  },
];

export const STARTER_HABITS = [
  { name: "Solve DSA questions", category: "DSA" },
  { name: "Study college subjects", category: "College" },
  { name: "Code for 1 hour", category: "Development" },
  { name: "Complete a course lecture", category: "Courses" },
  { name: "Exercise / Workout", category: "Fitness" },
  { name: "Track nutrition", category: "Fitness" },
  { name: "Read technical material", category: "Personal" },
];

export function createEmptyOSState(): PersonalOSState {
  return {
    version: 1,
    profile: {
      id: "local-user",
      full_name: "Personal OS Owner",
      email: "",
      target_role: "AI/ML & Software Engineering",
      default_attendance_threshold: 75,
      theme: "dark",
      dashboard_layout: {
        order: ["academic", "coding", "learning", "projects", "fitness", "productivity"],
        hidden: [],
      },
      onboarding_completed: false,
      daily_study_goal_hours: 3,
      daily_learning_goal_hours: 1.5,
    },
    programs: [],
    semesters: [],
    subjects: [],
    syllabus_topics: [],
    attendance_records: [],
    assignments: [],
    examinations: [],
    exam_results: [],
    dsa_topics: [],
    leetcode_problems: [],
    problem_attempts: [],
    revision_schedules: [],
    coding_goals: {
      daily_questions_target: 3,
      weekly_questions_target: 15,
      monthly_questions_target: 60,
      daily_minutes_target: 90,
    },
    skills: [],
    skill_logs: [],
    learning_courses: [],
    course_modules: [],
    lectures: [],
    projects: [],
    project_tasks: [],
    project_milestones: [],
    career_opportunities: [],
    interview_sessions: [],
    career_fundamentals: [],
    career_documents: [],
    exercises: [],
    workout_splits: [],
    workouts: [],
    workout_exercises: [],
    workout_sets: [],
    food_items: [],
    meals: [],
    meal_entries: [],
    nutrition_goals: {
      calories_target: 2400,
      protein_target_g: 140,
      carbs_target_g: 280,
      fat_target_g: 70,
      fibre_target_g: 35,
      water_target_ml: 3500,
    },
    water_logs: [],
    body_measurements: [],
    progress_photos: [],
    habits: [],
    habit_logs: [],
    tasks: [],
    daily_time_blocks: [],
    focus_sessions: [],
    time_logs: [],
    calendar_events: [],
    daily_goals: [],
  };
}

/**
 * Generates clean starter templates (reference catalogs + suggested dual programs)
 * with ZERO fabricated user progress (0 solved problems, 0 study hours, 0 workouts, 0 meals).
 */
export function applyStarterTemplates(current: PersonalOSState): PersonalOSState {
  const nowYear = new Date().getFullYear();

  const programs: Program[] =
    current.programs.length > 0
      ? current.programs
      : [
          {
            id: makeId(),
            name: "Quad AI: B.Tech CSE (AI/ML)",
            institution: "Quad AI",
            degree: "B.Tech Computer Science and Engineering (AI/ML)",
            start_year: nowYear,
            end_year: nowYear + 4,
            is_active: true,
            notes: "Editable starter program template",
            created_at: new Date().toISOString(),
          },
          {
            id: makeId(),
            name: "IIT Guwahati: BS Data Science and AI",
            institution: "IIT Guwahati",
            degree: "BS Data Science and AI",
            start_year: nowYear,
            end_year: nowYear + 4,
            is_active: true,
            notes: "Editable starter program template",
            created_at: new Date().toISOString(),
          },
        ];

  const semesters: Semester[] =
    current.semesters.length > 0
      ? current.semesters
      : programs.map((p) => ({
          id: makeId(),
          program_id: p.id,
          name: "Semester 1",
          academic_year: `${nowYear}-${nowYear + 1}`,
          semester_number: 1,
          start_date: `${nowYear}-08-01`,
          end_date: `${nowYear}-12-20`,
          is_current: true,
        }));

  const dsa_topics: DSATopic[] =
    current.dsa_topics.length > 0
      ? current.dsa_topics
      : DSA_TOPIC_CATALOG.map((item, idx) => ({
          id: makeId(),
          category: item.category,
          name: item.name,
          target_problems: 15,
          confidence_level: 1,
          revision_status: "Not Started",
          notes: "",
          sort_order: idx,
        }));

  const skills: Skill[] =
    current.skills.length > 0
      ? current.skills
      : INITIAL_SKILLS_CATALOG.map((s) => ({
          id: makeId(),
          name: s.name,
          category: s.category,
          current_proficiency: 1,
          target_proficiency: 4,
          learning_hours: 0,
          topics_completed: 0,
          practice_exercises: 0,
          last_practiced_date: null,
          resources: "",
          notes: "",
        }));

  const exercises: ExerciseLibraryItem[] =
    current.exercises.length > 0
      ? current.exercises
      : STANDARD_EXERCISES.map((ex) => ({
          id: makeId(),
          name: ex.name,
          muscle_group: ex.muscle_group,
          equipment: ex.equipment,
          is_default: true,
          notes: "",
        }));

  const workout_splits: WorkoutSplit[] =
    current.workout_splits.length > 0
      ? current.workout_splits
      : [
          {
            id: makeId(),
            name: "Push Day (PPL)",
            split_type: "Push/Pull/Legs",
            schedule_days: ["Mon", "Thu"],
            exercise_names: [
              "Barbell Bench Press",
              "Incline Dumbbell Press",
              "Overhead Barbell Press",
              "Dumbbell Lateral Raise",
              "Tricep Rope Pushdown",
            ],
          },
          {
            id: makeId(),
            name: "Pull Day (PPL)",
            split_type: "Push/Pull/Legs",
            schedule_days: ["Tue", "Fri"],
            exercise_names: [
              "Pull-Ups",
              "Barbell Bent-Over Row",
              "Seated Cable Row",
              "Face Pulls",
              "Barbell Bicep Curl",
            ],
          },
          {
            id: makeId(),
            name: "Legs & Core (PPL)",
            split_type: "Push/Pull/Legs",
            schedule_days: ["Wed", "Sat"],
            exercise_names: [
              "Barbell Back Squat",
              "Romanian Deadlift",
              "Leg Press",
              "Standing Calf Raise",
              "Hanging Leg Raise",
            ],
          },
        ];

  const food_items: FoodItem[] =
    current.food_items.length > 0
      ? current.food_items
      : INDIAN_FOOD_CATALOG.map((f) => ({
          id: makeId(),
          ...f,
        }));

  const career_fundamentals: CareerFundamental[] =
    current.career_fundamentals.length > 0
      ? current.career_fundamentals
      : CS_FUNDAMENTALS_CATALOG.flatMap((group) =>
          group.topics.map((topic) => ({
            id: makeId(),
            subject: group.subject,
            topic,
            is_completed: false,
            confidence: 1 as const,
            notes: "",
          }))
        );

  const habits: Habit[] =
    current.habits.length > 0
      ? current.habits
      : STARTER_HABITS.map((h) => ({
          id: makeId(),
          name: h.name,
          category: h.category,
          is_active: true,
        }));

  return {
    ...current,
    profile: {
      ...current.profile,
      onboarding_completed: true,
    },
    programs,
    semesters,
    dsa_topics,
    skills,
    exercises,
    workout_splits,
    food_items,
    career_fundamentals,
    habits,
  };
}

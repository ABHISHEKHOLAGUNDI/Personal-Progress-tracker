import {
  AttendanceRecord,
  BodyMeasurement,
  CareerFundamental,
  CourseModule,
  DSAProblem,
  DSATopic,
  FoodItem,
  Habit,
  HabitLog,
  InterviewSession,
  Lecture,
  MealEntry,
  NutritionGoals,
  PreparationState,
  ProblemAttempt,
  Project,
  ProjectMilestone,
  ProjectTask,
  RevisionSchedule,
  Skill,
  SyllabusTopic,
  Task,
  TimeLog,
  WaterLog,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from "@/types/os";

// ==========================================
// DATE HELPERS (Local YYYY-MM-DD safe)
// ==========================================
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toLocalDateKey(dt);
}

export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = fromKey.split("-").map(Number);
  const [y2, m2, d2] = toKey.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function roundTo(value: number, decimals = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

// ==========================================
// 1. ATTENDANCE CALCULATIONS
// ==========================================
export interface AttendanceSummary {
  conducted: number;
  attended: number;
  missed: number;
  cancelled: number;
  percentage: number;
  threshold: number;
  meetsThreshold: boolean;
  classesNeededToReachThreshold: number;
  classesCanMissWithoutDropping: number;
}

export function calculateAttendance(
  records: AttendanceRecord[],
  thresholdPct = 75
): AttendanceSummary {
  const threshold = Math.min(100, Math.max(0, thresholdPct));
  let attended = 0;
  let missed = 0;
  let cancelled = 0;

  for (const r of records) {
    if (r.status === "present") attended += 1;
    else if (r.status === "absent") missed += 1;
    else if (r.status === "cancelled") cancelled += 1;
  }

  const conducted = attended + missed;
  const percentage = conducted === 0 ? 0 : roundTo((attended / conducted) * 100, 2);
  const targetRatio = threshold / 100;

  // How many consecutive classes must attend to reach threshold:
  // (attended + x) / (conducted + x) >= targetRatio
  // x >= (targetRatio * conducted - attended) / (1 - targetRatio)
  let classesNeededToReachThreshold = 0;
  if (conducted > 0 && percentage < threshold) {
    if (threshold >= 100) {
      classesNeededToReachThreshold = missed > 0 ? Infinity : 0;
    } else {
      const needed = (targetRatio * conducted - attended) / (1 - targetRatio);
      classesNeededToReachThreshold = Math.max(0, Math.ceil(needed));
    }
  }

  // How many classes can miss while remaining >= threshold:
  // attended / (conducted + y) >= targetRatio
  // y <= (attended / targetRatio) - conducted
  let classesCanMissWithoutDropping = 0;
  if (conducted > 0 && percentage >= threshold) {
    if (threshold === 0) {
      classesCanMissWithoutDropping = Infinity;
    } else {
      const maxTotal = attended / targetRatio;
      classesCanMissWithoutDropping = Math.max(0, Math.floor(maxTotal - conducted));
    }
  }

  return {
    conducted,
    attended,
    missed,
    cancelled,
    percentage,
    threshold,
    meetsThreshold: conducted === 0 ? true : percentage >= threshold,
    classesNeededToReachThreshold,
    classesCanMissWithoutDropping,
  };
}

// ==========================================
// 2. SYLLABUS COMPLETION
// ==========================================
export function calculateSyllabusProgress(topics: SyllabusTopic[]): {
  total: number;
  completed: number;
  pending: number;
  percentage: number;
} {
  const total = topics.length;
  const completed = topics.filter((t) => t.is_completed).length;
  const pending = total - completed;
  const percentage = total === 0 ? 0 : roundTo((completed / total) * 100, 1);
  return { total, completed, pending, percentage };
}

// ==========================================
// 3. DSA & LEETCODE UNIQUE PROBLEM COUNTING & STREAKS
// ==========================================
export function isProblemSolved(problem: DSAProblem): boolean {
  if (problem.status === "Solved" || problem.status === "Mastered") return true;
  if (problem.status === "Needs Revision" && Boolean(problem.date_solved)) return true;
  return false;
}

export function normalizeProblemKey(platform: string, title: string, problemNumber?: string): string {
  const cleanNum = (problemNumber || "").trim().toLowerCase();
  const cleanTitle = title.trim().toLowerCase().replace(/\s+/g, " ");
  return `${platform.toLowerCase()}::${cleanNum ? cleanNum + "::" : ""}${cleanTitle}`;
}

export interface DSAStats {
  totalUniqueProblems: number;
  totalSolved: number;
  totalAttempted: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  solvedToday: number;
  solvedThisWeek: number;
  solvedThisMonth: number;
  currentStreak: number;
  longestStreak: number;
  activeDates: Set<string>;
}

export function calculateDSAStats(
  problems: DSAProblem[],
  attempts: ProblemAttempt[] = [],
  todayKey: string = toLocalDateKey()
): DSAStats {
  // Deduplicate unique problems by normalized (platform, title)
  const uniqueMap = new Map<string, DSAProblem>();
  for (const p of problems) {
    const key = `${p.platform.toLowerCase()}::${p.title.trim().toLowerCase()}`;
    const existing = uniqueMap.get(key);
    if (!existing) {
      uniqueMap.set(key, p);
    } else if (!isProblemSolved(existing) && isProblemSolved(p)) {
      uniqueMap.set(key, p);
    }
  }

  const uniqueProblems = Array.from(uniqueMap.values());
  const solvedProblems = uniqueProblems.filter(isProblemSolved);
  const attemptedProblems = uniqueProblems.filter(
    (p) => p.status !== "Not Started" || p.attempts_count > 0
  );

  const easySolved = solvedProblems.filter((p) => p.difficulty === "Easy").length;
  const mediumSolved = solvedProblems.filter((p) => p.difficulty === "Medium").length;
  const hardSolved = solvedProblems.filter((p) => p.difficulty === "Hard").length;

  const weekStart = addDaysToDateKey(todayKey, -6);
  const monthPrefix = todayKey.slice(0, 7);

  let solvedToday = 0;
  let solvedThisWeek = 0;
  let solvedThisMonth = 0;

  const activeDates = new Set<string>();
  for (const p of solvedProblems) {
    if (p.date_solved) {
      activeDates.add(p.date_solved);
      if (p.date_solved === todayKey) solvedToday += 1;
      if (p.date_solved >= weekStart && p.date_solved <= todayKey) solvedThisWeek += 1;
      if (p.date_solved.startsWith(monthPrefix)) solvedThisMonth += 1;
    }
  }
  for (const p of attemptedProblems) {
    if (p.date_attempted) activeDates.add(p.date_attempted);
  }
  for (const a of attempts) {
    if (a.attempted_at) activeDates.add(a.attempted_at.slice(0, 10));
  }

  const { currentStreak, longestStreak } = calculateStreaksFromDateSet(activeDates, todayKey);

  return {
    totalUniqueProblems: uniqueProblems.length,
    totalSolved: solvedProblems.length,
    totalAttempted: attemptedProblems.length,
    easySolved,
    mediumSolved,
    hardSolved,
    solvedToday,
    solvedThisWeek,
    solvedThisMonth,
    currentStreak,
    longestStreak,
    activeDates,
  };
}

export function calculateStreaksFromDateSet(
  dates: Set<string>,
  todayKey: string = toLocalDateKey()
): { currentStreak: number; longestStreak: number } {
  if (dates.size === 0) return { currentStreak: 0, longestStreak: 0 };

  const sorted = Array.from(dates).sort();
  let longestStreak = 1;
  let run = 1;

  for (let i = 1; i < sorted.length; i++) {
    const diff = daysBetweenDateKeys(sorted[i - 1], sorted[i]);
    if (diff === 1) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else if (diff > 1) {
      run = 1;
    }
  }

  // Current streak counts backwards from today, or yesterday if today hasn't had activity yet
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  let cursor = dates.has(todayKey)
    ? todayKey
    : dates.has(yesterdayKey)
    ? yesterdayKey
    : null;

  let currentStreak = 0;
  while (cursor && dates.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  return { currentStreak, longestStreak };
}

export function calculateTopicStats(topic: DSATopic, problems: DSAProblem[]) {
  const topicProblems = problems.filter(
    (p) => p.topic_id === topic.id || p.topic_name.toLowerCase() === topic.name.toLowerCase()
  );
  const solved = topicProblems.filter(isProblemSolved);
  const attempted = topicProblems.filter((p) => p.status !== "Not Started");
  const denominator = Math.max(topic.target_problems, topicProblems.length, 1);
  const completionPct = roundTo((solved.length / denominator) * 100, 1);

  return {
    totalLogged: topicProblems.length,
    target: topic.target_problems,
    attempted: attempted.length,
    solved: solved.length,
    easy: solved.filter((p) => p.difficulty === "Easy").length,
    medium: solved.filter((p) => p.difficulty === "Medium").length,
    hard: solved.filter((p) => p.difficulty === "Hard").length,
    completionPct: Math.min(100, completionPct),
  };
}

export function getRevisionQueue(
  revisions: RevisionSchedule[],
  todayKey: string = toLocalDateKey()
) {
  const pending = revisions.filter((r) => r.status === "pending");
  const overdue = pending.filter((r) => r.scheduled_date < todayKey);
  const dueToday = pending.filter((r) => r.scheduled_date === todayKey);
  const upcoming = pending.filter((r) => r.scheduled_date > todayKey);
  return { overdue, dueToday, upcoming, totalPending: pending.length };
}

// ==========================================
// 4. COURSE COMPLETION
// ==========================================
export function calculateCourseCompletion(
  courseId: string,
  modules: CourseModule[],
  lectures: Lecture[]
) {
  const courseModules = modules.filter((m) => m.course_id === courseId);
  const courseLectures = lectures.filter((l) => l.course_id === courseId);
  const totalLectures = courseLectures.length;
  const completedLectures = courseLectures.filter((l) => l.is_completed).length;
  const pendingLectures = totalLectures - completedLectures;
  const completionPct =
    totalLectures === 0 ? 0 : roundTo((completedLectures / totalLectures) * 100, 1);

  return {
    totalModules: courseModules.length,
    totalLectures,
    completedLectures,
    pendingLectures,
    completionPct,
  };
}

// ==========================================
// 5. NUTRITION & MACROS (RAW VS COOKED ACCURATE SCALING)
// ==========================================
export interface MacroTotals {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
}

export function scaleFoodMacros(
  food: FoodItem,
  quantityGrams: number,
  preparationState?: PreparationState
): MacroTotals & { servings: number; preparation_state: PreparationState } {
  const ratio = quantityGrams / (food.serving_size_g || 100);
  return {
    servings: roundTo(ratio, 2),
    preparation_state: preparationState ?? food.preparation_state,
    calories: roundTo(food.calories * ratio, 1),
    protein_g: roundTo(food.protein_g * ratio, 1),
    carbs_g: roundTo(food.carbs_g * ratio, 1),
    fat_g: roundTo(food.fat_g * ratio, 1),
    fibre_g: roundTo(food.fibre_g * ratio, 1),
  };
}

export function sumMealEntries(entries: MealEntry[]): MacroTotals {
  return entries.reduce<MacroTotals>(
    (acc, item) => ({
      calories: roundTo(acc.calories + item.calories, 1),
      protein_g: roundTo(acc.protein_g + item.protein_g, 1),
      carbs_g: roundTo(acc.carbs_g + item.carbs_g, 1),
      fat_g: roundTo(acc.fat_g + item.fat_g, 1),
      fibre_g: roundTo(acc.fibre_g + item.fibre_g, 1),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fibre_g: 0 }
  );
}

export function calculateNutritionProgress(
  entries: MealEntry[],
  waterLogs: WaterLog[],
  goals: NutritionGoals
) {
  const totals = sumMealEntries(entries);
  const waterMl = waterLogs.reduce((sum, w) => sum + w.amount_ml, 0);
  const pct = (val: number, target: number) =>
    target <= 0 ? 0 : roundTo(Math.min(100, (val / target) * 100), 1);

  return {
    ...totals,
    water_ml: waterMl,
    caloriesPct: pct(totals.calories, goals.calories_target),
    proteinPct: pct(totals.protein_g, goals.protein_target_g),
    carbsPct: pct(totals.carbs_g, goals.carbs_target_g),
    fatPct: pct(totals.fat_g, goals.fat_target_g),
    fibrePct: pct(totals.fibre_g, goals.fibre_target_g),
    waterPct: pct(waterMl, goals.water_target_ml),
  };
}

// ==========================================
// 6. WORKOUT VOLUME & PERSONAL RECORDS
// ==========================================
export function calculateWorkoutVolume(
  sets: WorkoutSet[],
  includeWarmups = false
): number {
  let volume = 0;
  for (const s of sets) {
    if (!includeWarmups && s.is_warmup) continue;
    volume += s.reps * s.weight_kg;
  }
  return roundTo(volume, 1);
}

export function calculateEstimated1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return roundTo(weightKg, 1);
  // Epley formula
  return roundTo(weightKg * (1 + reps / 30), 1);
}

export interface ExercisePR {
  exerciseName: string;
  maxWeightKg: number;
  bestSetReps: number;
  bestEstimated1RM: number;
  maxSingleSetVolume: number;
  achievedDate: string;
}

export function calculateExercisePRs(
  workouts: Workout[],
  workoutExercises: WorkoutExercise[],
  sets: WorkoutSet[]
): ExercisePR[] {
  const workoutDateMap = new Map(workouts.map((w) => [w.id, w.date]));
  const exerciseMap = new Map(workoutExercises.map((e) => [e.id, e]));
  const prMap = new Map<string, ExercisePR>();

  for (const s of sets) {
    if (s.is_warmup) continue;
    const we = exerciseMap.get(s.workout_exercise_id);
    if (!we) continue;
    const date = workoutDateMap.get(we.workout_id) ?? "";
    const e1rm = calculateEstimated1RM(s.weight_kg, s.reps);
    const setVol = s.weight_kg * s.reps;

    const existing = prMap.get(we.exercise_name);
    if (!existing) {
      prMap.set(we.exercise_name, {
        exerciseName: we.exercise_name,
        maxWeightKg: s.weight_kg,
        bestSetReps: s.reps,
        bestEstimated1RM: e1rm,
        maxSingleSetVolume: setVol,
        achievedDate: date,
      });
    } else {
      if (s.weight_kg > existing.maxWeightKg) {
        existing.maxWeightKg = s.weight_kg;
        existing.bestSetReps = s.reps;
        existing.achievedDate = date;
      }
      if (e1rm > existing.bestEstimated1RM) {
        existing.bestEstimated1RM = e1rm;
      }
      if (setVol > existing.maxSingleSetVolume) {
        existing.maxSingleSetVolume = setVol;
      }
    }
  }

  return Array.from(prMap.values()).sort((a, b) => b.maxWeightKg - a.maxWeightKg);
}

// ==========================================
// 7. BODY PROGRESS STATS
// ==========================================
export function calculateBodyProgress(measurements: BodyMeasurement[]) {
  const sorted = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
  const withWeight = sorted.filter((m) => m.weight_kg !== null && m.weight_kg !== undefined);

  const starting = sorted[0] ?? null;
  const current = sorted[sorted.length - 1] ?? null;

  const startWeight = withWeight[0]?.weight_kg ?? null;
  const currentWeight = withWeight[withWeight.length - 1]?.weight_kg ?? null;
  const weightDelta =
    startWeight !== null && currentWeight !== null
      ? roundTo(currentWeight - startWeight, 2)
      : null;

  const last7 = withWeight.slice(-7);
  const weeklyAvgWeight =
    last7.length > 0
      ? roundTo(last7.reduce((s, m) => s + (m.weight_kg || 0), 0) / last7.length, 2)
      : null;

  const last30 = withWeight.slice(-30);
  const monthlyAvgWeight =
    last30.length > 0
      ? roundTo(last30.reduce((s, m) => s + (m.weight_kg || 0), 0) / last30.length, 2)
      : null;

  return {
    starting,
    current,
    startWeight,
    currentWeight,
    weightDelta,
    weeklyAvgWeight,
    monthlyAvgWeight,
    targetWeight: current?.target_weight_kg ?? null,
  };
}

// ==========================================
// 8. HABITS & PRODUCTIVITY
// ==========================================
export function calculateHabitConsistency(
  habit: Habit,
  logs: HabitLog[],
  days = 30,
  todayKey: string = toLocalDateKey()
) {
  const startKey = addDaysToDateKey(todayKey, -(days - 1));
  const habitLogs = logs.filter((l) => l.habit_id === habit.id && l.completed);
  const completedSet = new Set(habitLogs.map((l) => l.date));
  const windowCount = habitLogs.filter((l) => l.date >= startKey && l.date <= todayKey).length;
  const { currentStreak, longestStreak } = calculateStreaksFromDateSet(completedSet, todayKey);

  return {
    completedToday: completedSet.has(todayKey),
    windowCount,
    consistencyPct: roundTo((windowCount / days) * 100, 1),
    currentStreak,
    longestStreak,
  };
}

// ==========================================
// 9. CAREER TRANSPARENT METRICS (NO ARBITRARY SCORE)
// ==========================================
export function calculateCareerCriteria(params: {
  problems: DSAProblem[];
  topics: DSATopic[];
  revisions: RevisionSchedule[];
  projects: Project[];
  projectTasks: ProjectTask[];
  projectMilestones: ProjectMilestone[];
  skills: Skill[];
  fundamentals: CareerFundamental[];
  interviews: InterviewSession[];
}) {
  const dsaStats = calculateDSAStats(params.problems);
  const topicsCovered = params.topics.filter((t) =>
    params.problems.some(
      (p) =>
        (p.topic_id === t.id || p.topic_name.toLowerCase() === t.name.toLowerCase()) &&
        isProblemSolved(p)
    )
  ).length;

  const completedRevisions = params.revisions.filter((r) => r.status === "completed").length;
  const totalRevisions = params.revisions.length;

  const deployedOrCompletedProjects = params.projects.filter(
    (p) => p.status === "Deployed" || p.status === "Completed"
  ).length;

  const fundamentalsCompleted = params.fundamentals.filter((f) => f.is_completed).length;

  return {
    dsaSolved: dsaStats.totalSolved,
    topicsCovered,
    totalTopics: params.topics.length,
    revisionCompletionPct:
      totalRevisions === 0 ? 0 : roundTo((completedRevisions / totalRevisions) * 100, 1),
    totalProjects: params.projects.length,
    deployedProjects: deployedOrCompletedProjects,
    skillsAtIntermediateOrAbove: params.skills.filter((s) => s.current_proficiency >= 3).length,
    fundamentalsCompleted,
    fundamentalsTotal: params.fundamentals.length,
    mockInterviewsLogged: params.interviews.length,
    milestonesCompleted: params.projectMilestones.filter((m) => m.is_completed).length,
    tasksCompleted: params.projectTasks.filter((t) => t.kanban_status === "Completed").length,
  };
}

export function sumTimeLogsByCategory(logs: TimeLog[]): Record<string, number> {
  return logs.reduce<Record<string, number>>((acc, log) => {
    acc[log.category] = (acc[log.category] || 0) + log.duration_minutes;
    return acc;
  }, {});
}

export function calculateDailyTaskProgress(tasks: Task[], todayKey: string = toLocalDateKey()) {
  const todaysOrOpen = tasks.filter((t) => !t.due_date || t.due_date === todayKey || t.is_completed);
  const completed = tasks.filter((t) => t.is_completed).length;
  const total = tasks.length;
  return {
    total,
    completed,
    pending: total - completed,
    todaysCount: todaysOrOpen.length,
    completionPct: total === 0 ? 0 : roundTo((completed / total) * 100, 1),
  };
}

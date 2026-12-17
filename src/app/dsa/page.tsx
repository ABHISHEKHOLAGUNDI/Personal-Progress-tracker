"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarClock,
  CheckCircle2,
  Code2,
  Edit3,
  ExternalLink,
  Flame,
  Plus,
  RefreshCw,
  Repeat,
  Target,
  Trash2,
  Upload,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import {
  addDaysToDateKey,
  calculateDSAStats,
  calculateTopicStats,
  getRevisionQueue,
  isProblemSolved,
  toLocalDateKey,
} from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import {
  CodingPlatform,
  Difficulty,
  DSAProblem,
  DSATopic,
  ProblemStatus,
  RevisionInterval,
} from "@/types/os";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from "@/components/ui/primitives";

const INTERVALS: RevisionInterval[] = [1, 3, 7, 14, 30];

export default function DSAPage() {
  const {
    state,
    upsertItem,
    upsertMany,
    deleteItem,
    updateCodingGoals,
    initializeStarterTemplates,
    showToast,
  } = usePersonalOS();

  const [tab, setTab] = useState("problems");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [filterTopic, setFilterTopic] = useState<string>("all");
  const [filterPlatform, setFilterPlatform] = useState<string>("all");

  const [problemModal, setProblemModal] = useState<Partial<DSAProblem> | null>(null);
  const [goalsModal, setGoalsModal] = useState(false);
  const [csvModal, setCsvModal] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [cfHandle, setCfHandle] = useState("");
  const [cfLoading, setCfLoading] = useState(false);
  const [revisionProblem, setRevisionProblem] = useState<DSAProblem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayKey = toLocalDateKey();

  const stats = useMemo(
    () => calculateDSAStats(state.leetcode_problems, state.problem_attempts, todayKey),
    [state.leetcode_problems, state.problem_attempts, todayKey]
  );

  const revisionQueue = useMemo(
    () => getRevisionQueue(state.revision_schedules, todayKey),
    [state.revision_schedules, todayKey]
  );

  const problemMap = useMemo(
    () => new Map(state.leetcode_problems.map((p) => [p.id, p])),
    [state.leetcode_problems]
  );

  const filteredProblems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.leetcode_problems.filter((p) => {
      if (filterStatus !== "all" && p.status !== filterStatus) return false;
      if (filterDifficulty !== "all" && p.difficulty !== filterDifficulty) return false;
      if (filterTopic !== "all" && p.topic_name !== filterTopic) return false;
      if (filterPlatform !== "all" && p.platform !== filterPlatform) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.problem_number.toLowerCase().includes(q) &&
        !p.topic_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    state.leetcode_problems,
    search,
    filterStatus,
    filterDifficulty,
    filterTopic,
    filterPlatform,
  ]);

  const weeklyChartData = useMemo(() => {
    const days: Array<{ date: string; label: string; solved: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const dk = addDaysToDateKey(todayKey, -i);
      const count = state.leetcode_problems.filter(
        (p) => isProblemSolved(p) && p.date_solved === dk
      ).length;
      days.push({ date: dk, label: dk.slice(5), solved: count });
    }
    return days;
  }, [state.leetcode_problems, todayKey]);

  const saveProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemModal?.title?.trim()) return;

    const cleanTitle = problemModal.title.trim();
    const platform = (problemModal.platform as CodingPlatform) || "LeetCode";

    // Prevent duplicate unique problem entries when creating new
    if (!problemModal.id) {
      const duplicate = state.leetcode_problems.find(
        (p) =>
          p.platform === platform &&
          p.title.trim().toLowerCase() === cleanTitle.toLowerCase()
      );
      if (duplicate) {
        showToast(
          `"${cleanTitle}" already exists on ${platform}. Log an attempt on the existing problem instead.`,
          "error"
        );
        return;
      }
    }

    const matchedTopic = state.dsa_topics.find(
      (t) =>
        t.id === problemModal.topic_id ||
        t.name === problemModal.topic_name
    );

    const status = (problemModal.status as ProblemStatus) || "Solved";
    const solvedNow = status === "Solved" || status === "Mastered";

    const item: DSAProblem = {
      id: problemModal.id || makeId(),
      platform,
      problem_number: problemModal.problem_number?.trim() || "",
      title: cleanTitle,
      url: problemModal.url?.trim() || "",
      difficulty: (problemModal.difficulty as Difficulty) || "Medium",
      topic_id: matchedTopic?.id ?? null,
      topic_name: matchedTopic?.name || problemModal.topic_name || "Arrays",
      status,
      date_attempted: problemModal.date_attempted || todayKey,
      date_solved: solvedNow
        ? problemModal.date_solved || todayKey
        : problemModal.date_solved || null,
      time_taken_minutes: Number(problemModal.time_taken_minutes ?? 25),
      attempts_count: Math.max(1, Number(problemModal.attempts_count ?? 1)),
      solution_language: problemModal.solution_language || "C++",
      personal_notes: problemModal.personal_notes || "",
      solution_explanation: problemModal.solution_explanation || "",
      revision_status: problemModal.revision_status || "None",
      confidence_rating: (problemModal.confidence_rating as 1 | 2 | 3 | 4 | 5) || 3,
    };

    await upsertItem("leetcode_problems", item);
    if (!problemModal.id) {
      await upsertItem("problem_attempts", {
        id: makeId(),
        problem_id: item.id,
        attempted_at: new Date().toISOString(),
        outcome: solvedNow ? "solved" : "attempted",
        time_taken_minutes: item.time_taken_minutes,
        language: item.solution_language,
        notes: "Initial log",
      });
    }

    setProblemModal(null);
    showToast("Problem saved", "success");
  };

  const logRepeatedAttempt = async (p: DSAProblem, solved: boolean) => {
    await upsertItem("problem_attempts", {
      id: makeId(),
      problem_id: p.id,
      attempted_at: new Date().toISOString(),
      outcome: solved ? "solved" : "attempted",
      time_taken_minutes: p.time_taken_minutes || 20,
      language: p.solution_language,
      notes: "Repeated practice attempt",
    });
    await upsertItem("leetcode_problems", {
      ...p,
      attempts_count: p.attempts_count + 1,
      date_attempted: todayKey,
      date_solved: solved && !p.date_solved ? todayKey : p.date_solved,
      status: solved && p.status === "Attempted" ? "Solved" : p.status,
    });
    showToast("Attempt recorded (unique problem count preserved)", "success");
  };

  const scheduleRevision = async (p: DSAProblem, intervalDays: RevisionInterval) => {
    const scheduledDate = addDaysToDateKey(todayKey, intervalDays);
    await upsertItem("revision_schedules", {
      id: makeId(),
      problem_id: p.id,
      scheduled_date: scheduledDate,
      interval_days: intervalDays,
      status: "pending",
      completed_at: null,
      notes: "",
    });
    await upsertItem("leetcode_problems", {
      ...p,
      revision_status: "Scheduled",
    });
    setRevisionProblem(null);
    showToast(`Revision scheduled in ${intervalDays} day(s) (${scheduledDate})`, "success");
  };

  const markRevisionDone = async (revId: string) => {
    const rev = state.revision_schedules.find((r) => r.id === revId);
    if (!rev) return;
    await upsertItem("revision_schedules", {
      ...rev,
      status: "completed",
      completed_at: new Date().toISOString(),
    });
    const prob = problemMap.get(rev.problem_id);
    if (prob) {
      await upsertItem("leetcode_problems", {
        ...prob,
        revision_status: "Revised",
      });
    }
    showToast("Revision completed", "success");
  };

  const handleCSVImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      showToast("Paste CSV with a header row and at least one problem row", "error");
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const existingKeys = new Set(
      state.leetcode_problems.map(
        (p) => `${p.platform.toLowerCase()}::${p.title.trim().toLowerCase()}`
      )
    );

    const imported: DSAProblem[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] || "";
      });

      const title = row.title || row.problem || row.name;
      if (!title) continue;
      const platform = (row.platform as CodingPlatform) || "LeetCode";
      const key = `${platform.toLowerCase()}::${title.toLowerCase()}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);

      const diffRaw = (row.difficulty || "Medium").toLowerCase();
      const difficulty: Difficulty =
        diffRaw === "easy" ? "Easy" : diffRaw === "hard" ? "Hard" : "Medium";

      const statusRaw = (row.status || "Solved").toLowerCase();
      const status: ProblemStatus =
        statusRaw === "mastered"
          ? "Mastered"
          : statusRaw === "attempted"
          ? "Attempted"
          : statusRaw === "needs revision"
          ? "Needs Revision"
          : "Solved";

      imported.push({
        id: makeId(),
        platform,
        problem_number: row.number || row.id || "",
        title,
        url: row.url || "",
        difficulty,
        topic_id: null,
        topic_name: row.topic || "Arrays",
        status,
        date_attempted: row.date || todayKey,
        date_solved: status === "Solved" || status === "Mastered" ? row.date || todayKey : null,
        time_taken_minutes: Number(row.time_taken || 25),
        attempts_count: 1,
        solution_language: row.language || "C++",
        personal_notes: row.notes || "",
        solution_explanation: "",
        revision_status: "None",
        confidence_rating: 3,
      });
    }

    if (imported.length === 0) {
      showToast("No new unique problems found in CSV", "info");
    } else {
      await upsertMany("leetcode_problems", imported);
      showToast(`Imported ${imported.length} unique problems`, "success");
    }
    setCsvModal(false);
    setCsvText("");
  };

  const syncCodeforcesPublic = async () => {
    if (!cfHandle.trim()) return;
    setCfLoading(true);
    try {
      const res = await fetch(
        `https://codeforces.com/api/user.status?handle=${encodeURIComponent(
          cfHandle.trim()
        )}&from=1&count=100`
      );
      const data = await res.json();
      if (data.status !== "OK") throw new Error(data.comment || "Codeforces API error");

      const existingKeys = new Set(
        state.leetcode_problems.map(
          (p) => `${p.platform.toLowerCase()}::${p.title.trim().toLowerCase()}`
        )
      );

      const newItems: DSAProblem[] = [];
      for (const sub of data.result || []) {
        if (sub.verdict !== "OK" || !sub.problem?.name) continue;
        const title = sub.problem.name as string;
        const key = `codeforces::${title.toLowerCase()}`;
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);

        const rating = Number(sub.problem.rating || 1200);
        const difficulty: Difficulty =
          rating <= 1100 ? "Easy" : rating <= 1600 ? "Medium" : "Hard";
        const solvedDate = sub.creationTimeSeconds
          ? toLocalDateKey(new Date(sub.creationTimeSeconds * 1000))
          : todayKey;

        newItems.push({
          id: makeId(),
          platform: "Codeforces",
          problem_number: `${sub.problem.contestId || ""}${sub.problem.index || ""}`,
          title,
          url: sub.problem.contestId
            ? `https://codeforces.com/contest/${sub.problem.contestId}/problem/${sub.problem.index}`
            : "",
          difficulty,
          topic_id: null,
          topic_name: sub.problem.tags?.[0] || "Algorithms",
          status: "Solved",
          date_attempted: solvedDate,
          date_solved: solvedDate,
          time_taken_minutes: 30,
          attempts_count: 1,
          solution_language: sub.programmingLanguage || "C++",
          personal_notes: "",
          solution_explanation: "",
          revision_status: "None",
          confidence_rating: 3,
        });
      }

      if (newItems.length > 0) {
        await upsertMany("leetcode_problems", newItems);
        showToast(`Synced ${newItems.length} solved Codeforces problems`, "success");
      } else {
        showToast("No new Codeforces solved problems found", "info");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Codeforces sync failed", "error");
    } finally {
      setCfLoading(false);
    }
  };

  const todayMinutes = state.leetcode_problems
    .filter((p) => p.date_attempted === todayKey || p.date_solved === todayKey)
    .reduce((s, p) => s + p.time_taken_minutes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="DSA & LeetCode Tracker"
        subtitle="Unique problem deduplication, 31-topic syllabus, spaced repetition & multi-platform coding logs"
        actions={
          <>
            <Button variant="secondary" onClick={() => setGoalsModal(true)}>
              <Target className="h-3.5 w-3.5" /> Goals
            </Button>
            <Button variant="secondary" onClick={() => setCsvModal(true)}>
              <Upload className="h-3.5 w-3.5" /> Import CSV
            </Button>
            <Button
              onClick={() =>
                setProblemModal({
                  platform: "LeetCode",
                  difficulty: "Medium",
                  status: "Solved",
                  topic_name: state.dsa_topics[0]?.name || "Arrays",
                  solution_language: "C++",
                  confidence_rating: 3,
                  time_taken_minutes: 25,
                  attempts_count: 1,
                  date_attempted: todayKey,
                  date_solved: todayKey,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Log Problem
            </Button>
          </>
        }
      />

      {/* Profile KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Unique Solved"
          value={stats.totalSolved}
          subtext={`${stats.totalAttempted} attempted`}
          accent
          icon={<Code2 className="h-4 w-4" />}
        />
        <StatCard label="Easy" value={stats.easySolved} subtext="Solved" />
        <StatCard label="Medium" value={stats.mediumSolved} subtext="Solved" />
        <StatCard label="Hard" value={stats.hardSolved} subtext="Solved" />
        <StatCard
          label="Current Streak"
          value={`${stats.currentStreak}d`}
          subtext={`Longest: ${stats.longestStreak}d`}
          icon={<Flame className="h-4 w-4 text-orange-400" />}
        />
        <StatCard
          label="Revision Queue"
          value={revisionQueue.dueToday.length + revisionQueue.overdue.length}
          subtext={`${revisionQueue.overdue.length} overdue`}
          icon={<CalendarClock className="h-4 w-4" />}
        />
      </div>

      {/* Daily / Weekly / Monthly Goals Strip */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-secondary">Daily Target</span>
              <span className="font-mono text-accent">
                {stats.solvedToday} / {state.coding_goals.daily_questions_target}
              </span>
            </div>
            <ProgressBar
              value={stats.solvedToday}
              max={Math.max(1, state.coding_goals.daily_questions_target)}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-secondary">Weekly Target</span>
              <span className="font-mono">
                {stats.solvedThisWeek} / {state.coding_goals.weekly_questions_target}
              </span>
            </div>
            <ProgressBar
              value={stats.solvedThisWeek}
              max={Math.max(1, state.coding_goals.weekly_questions_target)}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-secondary">Monthly Target</span>
              <span className="font-mono">
                {stats.solvedThisMonth} / {state.coding_goals.monthly_questions_target}
              </span>
            </div>
            <ProgressBar
              value={stats.solvedThisMonth}
              max={Math.max(1, state.coding_goals.monthly_questions_target)}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-secondary">Daily Practice Time</span>
              <span className="font-mono">
                {todayMinutes}m / {state.coding_goals.daily_minutes_target}m
              </span>
            </div>
            <ProgressBar
              value={todayMinutes}
              max={Math.max(1, state.coding_goals.daily_minutes_target)}
              colorClass="bg-sky-400"
            />
          </div>
        </div>
      </Card>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "problems", label: "Question Database", count: state.leetcode_problems.length },
          { id: "topics", label: "DSA Topic Tracker", count: state.dsa_topics.length },
          {
            id: "revisions",
            label: "Revision Queue",
            count: revisionQueue.totalPending,
          },
          { id: "platforms", label: "Activity & Sync" },
        ]}
      />

      {/* QUESTION DATABASE TAB */}
      {tab === "problems" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <Input
              placeholder="Search problem name, #, topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="Not Started">Not Started</option>
              <option value="Attempted">Attempted</option>
              <option value="Solved">Solved</option>
              <option value="Needs Revision">Needs Revision</option>
              <option value="Mastered">Mastered</option>
            </Select>
            <Select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </Select>
            <Select
              value={filterTopic}
              onChange={(e) => setFilterTopic(e.target.value)}
            >
              <option value="all">All Topics</option>
              {state.dsa_topics.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </Select>
            <Select
              value={filterPlatform}
              onChange={(e) => setFilterPlatform(e.target.value)}
            >
              <option value="all">All Platforms</option>
              <option value="LeetCode">LeetCode</option>
              <option value="GeeksforGeeks">GeeksforGeeks</option>
              <option value="Codeforces">Codeforces</option>
              <option value="HackerRank">HackerRank</option>
              <option value="CodeChef">CodeChef</option>
            </Select>
          </div>

          {filteredProblems.length === 0 ? (
            <EmptyState
              icon={<Code2 className="h-5 w-5" />}
              title="No DSA Problems Logged"
              description="Record LeetCode, Codeforces, or GFG problems with notes, solution explanations, confidence ratings, and spaced-repetition revision schedules."
              action={
                <Button
                  onClick={() =>
                    setProblemModal({
                      platform: "LeetCode",
                      difficulty: "Medium",
                      status: "Solved",
                      topic_name: state.dsa_topics[0]?.name || "Arrays",
                      solution_language: "C++",
                      confidence_rating: 3,
                      time_taken_minutes: 25,
                      attempts_count: 1,
                      date_attempted: todayKey,
                      date_solved: todayKey,
                    })
                  }
                >
                  <Plus className="h-4 w-4" /> Log First Problem
                </Button>
              }
            />
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-surface-2 text-muted border-b border-subtle">
                    <tr>
                      <th className="py-3 px-4">Problem</th>
                      <th className="py-3 px-3">Platform</th>
                      <th className="py-3 px-3">Difficulty</th>
                      <th className="py-3 px-3">Topic</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Attempts</th>
                      <th className="py-3 px-3">Conf.</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {filteredProblems.map((p) => (
                      <tr key={p.id} className="hover-surface">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 font-medium text-primary">
                            {p.problem_number && (
                              <span className="font-mono text-muted">
                                #{p.problem_number}
                              </span>
                            )}
                            <span>{p.title}</span>
                            {p.url && (
                              <a
                                href={p.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-muted hover:text-accent"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                          {p.date_solved && (
                            <div className="text-[11px] text-muted font-mono">
                              Solved {p.date_solved} · {p.solution_language} ·{" "}
                              {p.time_taken_minutes}m
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-secondary">{p.platform}</td>
                        <td className="py-3 px-3">
                          <Badge
                            variant={
                              p.difficulty === "Easy"
                                ? "success"
                                : p.difficulty === "Medium"
                                ? "warning"
                                : "danger"
                            }
                          >
                            {p.difficulty}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-secondary">
                          {p.topic_name}
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant={
                              p.status === "Mastered" || p.status === "Solved"
                                ? "accent"
                                : p.status === "Needs Revision"
                                ? "warning"
                                : "default"
                            }
                          >
                            {p.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 font-mono">{p.attempts_count}</td>
                        <td className="py-3 px-3 font-mono">
                          {p.confidence_rating}/5
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Log repeated attempt without duplicating solved count"
                              onClick={() => logRepeatedAttempt(p, true)}
                            >
                              +Try
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Schedule Revision"
                              onClick={() => setRevisionProblem(p)}
                            >
                              <Repeat className="h-3.5 w-3.5 text-sky-400" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setProblemModal(p)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmDeleteId(p.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* DSA TOPIC TRACKER TAB */}
      {tab === "topics" && (
        <div className="space-y-6">
          {state.dsa_topics.length === 0 ? (
            <EmptyState
              icon={<Code2 className="h-5 w-5" />}
              title="No DSA Topics Loaded"
              description="Load the 31 structured DSA topics across Foundation, Arrays & Strings, Data Structures, and Algorithms."
              action={
                <Button onClick={initializeStarterTemplates}>
                  Load 31 DSA Topics
                </Button>
              }
            />
          ) : (
            (["Foundation", "Arrays & Strings", "Data Structures", "Algorithms"] as const).map(
              (cat) => {
                const topics = state.dsa_topics.filter((t) => t.category === cat);
                return (
                  <div key={cat} className="space-y-3">
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
                      {cat} ({topics.length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {topics.map((t) => {
                        const tStats = calculateTopicStats(
                          t,
                          state.leetcode_problems
                        );
                        return (
                          <Card key={t.id} className="space-y-3 p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-semibold">{t.name}</h3>
                                <p className="text-xs text-muted">
                                  Solved {tStats.solved} / {tStats.target} target (
                                  {tStats.attempted} attempted)
                                </p>
                              </div>
                              <span className="font-mono text-xs text-accent">
                                {tStats.completionPct}%
                              </span>
                            </div>
                            <ProgressBar value={tStats.completionPct} />
                            <div className="flex items-center justify-between text-[11px] text-secondary">
                              <span>
                                E:{tStats.easy} · M:{tStats.medium} · H:{tStats.hard}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={t.confidence_level}
                                  onChange={(e) =>
                                    upsertItem("dsa_topics", {
                                      ...t,
                                      confidence_level: Number(
                                        e.target.value
                                      ) as DSATopic["confidence_level"],
                                    })
                                  }
                                  className="rounded border border-subtle bg-surface-2 px-1.5 py-0.5 text-[11px]"
                                  aria-label={`Confidence for ${t.name}`}
                                >
                                  {[1, 2, 3, 4, 5].map((lvl) => (
                                    <option key={lvl} value={lvl}>
                                      Conf {lvl}/5
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={t.revision_status}
                                  onChange={(e) =>
                                    upsertItem("dsa_topics", {
                                      ...t,
                                      revision_status: e.target
                                        .value as DSATopic["revision_status"],
                                    })
                                  }
                                  className="rounded border border-subtle bg-surface-2 px-1.5 py-0.5 text-[11px]"
                                  aria-label={`Revision status for ${t.name}`}
                                >
                                  <option value="Not Started">Not Started</option>
                                  <option value="In Progress">In Progress</option>
                                  <option value="Needs Revision">Needs Revision</option>
                                  <option value="Reviewed">Reviewed</option>
                                </select>
                              </div>
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              }
            )
          )}
        </div>
      )}

      {/* REVISION QUEUE TAB */}
      {tab === "revisions" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="space-y-3 border-rose-500/25">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-rose-400">
                  Overdue Revisions
                </h3>
                <Badge variant="danger">{revisionQueue.overdue.length}</Badge>
              </div>
              {revisionQueue.overdue.length === 0 ? (
                <p className="text-xs text-muted">No overdue revisions.</p>
              ) : (
                revisionQueue.overdue.map((r) => {
                  const p = problemMap.get(r.problem_id);
                  return (
                    <div
                      key={r.id}
                      className="rounded-lg bg-surface-2 p-2.5 text-xs space-y-2 border border-subtle"
                    >
                      <div className="font-medium">
                        {p?.title || "Problem"} ({r.interval_days}d)
                      </div>
                      <div className="flex items-center justify-between text-muted">
                        <span className="font-mono">Due {r.scheduled_date}</span>
                        <Button
                          size="sm"
                          onClick={() => markRevisionDone(r.id)}
                        >
                          <CheckCircle2 className="h-3 w-3" /> Revised
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </Card>

            <Card className="space-y-3 border-[#a3e635]/25">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-accent">
                  Due Today ({todayKey})
                </h3>
                <Badge variant="accent">{revisionQueue.dueToday.length}</Badge>
              </div>
              {revisionQueue.dueToday.length === 0 ? (
                <p className="text-xs text-muted">Nothing scheduled for today.</p>
              ) : (
                revisionQueue.dueToday.map((r) => {
                  const p = problemMap.get(r.problem_id);
                  return (
                    <div
                      key={r.id}
                      className="rounded-lg bg-surface-2 p-2.5 text-xs space-y-2 border border-subtle"
                    >
                      <div className="font-medium">
                        {p?.title || "Problem"} ({r.interval_days}d)
                      </div>
                      <div className="flex items-center justify-between text-muted">
                        <span>{p?.topic_name}</span>
                        <Button
                          size="sm"
                          onClick={() => markRevisionDone(r.id)}
                        >
                          <CheckCircle2 className="h-3 w-3" /> Revised
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Upcoming Revisions</h3>
                <Badge>{revisionQueue.upcoming.length}</Badge>
              </div>
              {revisionQueue.upcoming.length === 0 ? (
                <p className="text-xs text-muted">
                  Schedule Day 1/3/7/14/30 revisions from any solved problem row.
                </p>
              ) : (
                revisionQueue.upcoming.slice(0, 12).map((r) => {
                  const p = problemMap.get(r.problem_id);
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-xs"
                    >
                      <span className="truncate">{p?.title || "Problem"}</span>
                      <span className="font-mono text-muted shrink-0">
                        {r.scheduled_date}
                      </span>
                    </div>
                  );
                })
              )}
            </Card>
          </div>
        </div>
      )}

      {/* ACTIVITY & PLATFORM SYNC TAB */}
      {tab === "platforms" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <h3 className="text-sm font-semibold">
              14-Day Daily Coding Activity
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" stroke="#a1a1aa" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#a1a1aa" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101014",
                      borderColor: "rgba(255,255,255,0.14)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="solved"
                    name="Problems Solved"
                    fill="#a3e635"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="space-y-4">
            <h3 className="text-sm font-semibold">
              Optional Platform Integrations (No Passwords Stored)
            </h3>
            <div className="space-y-2">
              <p className="text-xs text-secondary">
                Sync solved submissions directly from the official public Codeforces API using only your public handle.
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="Codeforces handle (e.g. tourist)"
                  value={cfHandle}
                  onChange={(e) => setCfHandle(e.target.value)}
                />
                <Button
                  onClick={syncCodeforcesPublic}
                  disabled={cfLoading || !cfHandle.trim()}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${cfLoading ? "animate-spin" : ""}`}
                  />
                  Sync CF
                </Button>
              </div>
            </div>

            <div className="border-t border-subtle pt-4 space-y-2">
              <p className="text-xs text-secondary">
                Import LeetCode, GeeksforGeeks, HackerRank, or CodeChef problem logs from CSV without duplicates.
              </p>
              <Button variant="secondary" onClick={() => setCsvModal(true)}>
                <Upload className="h-3.5 w-3.5" /> Open CSV Importer
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Problem Modal */}
      <Modal
        open={Boolean(problemModal)}
        onClose={() => setProblemModal(null)}
        title={problemModal?.id ? "Edit Problem" : "Log DSA Problem"}
        maxWidth="max-w-2xl"
      >
        {problemModal && (
          <form onSubmit={saveProblem} className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <Select
                label="Platform"
                value={problemModal.platform || "LeetCode"}
                onChange={(e) =>
                  setProblemModal({
                    ...problemModal,
                    platform: e.target.value as CodingPlatform,
                  })
                }
              >
                <option value="LeetCode">LeetCode</option>
                <option value="GeeksforGeeks">GeeksforGeeks</option>
                <option value="Codeforces">Codeforces</option>
                <option value="HackerRank">HackerRank</option>
                <option value="CodeChef">CodeChef</option>
              </Select>
              <Input
                label="Problem #"
                value={problemModal.problem_number || ""}
                onChange={(e) =>
                  setProblemModal({
                    ...problemModal,
                    problem_number: e.target.value,
                  })
                }
                placeholder="1"
              />
              <Select
                label="Difficulty"
                value={problemModal.difficulty || "Medium"}
                onChange={(e) =>
                  setProblemModal({
                    ...problemModal,
                    difficulty: e.target.value as Difficulty,
                  })
                }
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
            </div>

            <Input
              label="Problem Title"
              required
              value={problemModal.title || ""}
              onChange={(e) =>
                setProblemModal({ ...problemModal, title: e.target.value })
              }
              placeholder="Two Sum"
            />

            <div className="grid grid-cols-2 gap-3">
              <Select
                label="DSA Topic"
                value={problemModal.topic_name || "Arrays"}
                onChange={(e) => {
                  const t = state.dsa_topics.find(
                    (x) => x.name === e.target.value
                  );
                  setProblemModal({
                    ...problemModal,
                    topic_name: e.target.value,
                    topic_id: t?.id ?? null,
                  });
                }}
              >
                {state.dsa_topics.length > 0 ? (
                  state.dsa_topics.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.category})
                    </option>
                  ))
                ) : (
                  <option value="Arrays">Arrays</option>
                )}
              </Select>
              <Select
                label="Status"
                value={problemModal.status || "Solved"}
                onChange={(e) =>
                  setProblemModal({
                    ...problemModal,
                    status: e.target.value as ProblemStatus,
                  })
                }
              >
                <option value="Not Started">Not Started</option>
                <option value="Attempted">Attempted</option>
                <option value="Solved">Solved</option>
                <option value="Needs Revision">Needs Revision</option>
                <option value="Mastered">Mastered</option>
              </Select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Input
                label="Date Solved"
                type="date"
                value={problemModal.date_solved || ""}
                onChange={(e) =>
                  setProblemModal({
                    ...problemModal,
                    date_solved: e.target.value || null,
                  })
                }
              />
              <Input
                label="Time (min)"
                type="number"
                min={0}
                value={problemModal.time_taken_minutes ?? 25}
                onChange={(e) =>
                  setProblemModal({
                    ...problemModal,
                    time_taken_minutes: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Language"
                value={problemModal.solution_language || "C++"}
                onChange={(e) =>
                  setProblemModal({
                    ...problemModal,
                    solution_language: e.target.value,
                  })
                }
              />
              <Select
                label="Confidence (1-5)"
                value={problemModal.confidence_rating ?? 3}
                onChange={(e) =>
                  setProblemModal({
                    ...problemModal,
                    confidence_rating: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                  })
                }
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </Select>
            </div>

            <Input
              label="Problem URL"
              value={problemModal.url || ""}
              onChange={(e) =>
                setProblemModal({ ...problemModal, url: e.target.value })
              }
              placeholder="https://leetcode.com/problems/two-sum/"
            />

            <Textarea
              label="Personal Notes & Edge Cases"
              value={problemModal.personal_notes || ""}
              onChange={(e) =>
                setProblemModal({
                  ...problemModal,
                  personal_notes: e.target.value,
                })
              }
            />

            <Textarea
              label="Solution Explanation & Complexity"
              value={problemModal.solution_explanation || ""}
              onChange={(e) =>
                setProblemModal({
                  ...problemModal,
                  solution_explanation: e.target.value,
                })
              }
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setProblemModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Problem</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Schedule Revision Modal */}
      <Modal
        open={Boolean(revisionProblem)}
        onClose={() => setRevisionProblem(null)}
        title={`Schedule Revision — ${revisionProblem?.title}`}
      >
        {revisionProblem && (
          <div className="space-y-4">
            <p className="text-xs text-secondary">
              Choose a spaced-repetition interval from today ({todayKey}):
            </p>
            <div className="grid grid-cols-5 gap-2">
              {INTERVALS.map((days) => (
                <Button
                  key={days}
                  variant="secondary"
                  onClick={() => scheduleRevision(revisionProblem, days)}
                >
                  Day {days}
                </Button>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Daily DSA Goals Modal */}
      <Modal
        open={goalsModal}
        onClose={() => setGoalsModal(false)}
        title="DSA Practice Targets"
      >
        <div className="space-y-3">
          <Input
            label="Daily Questions Target"
            type="number"
            min={0}
            value={state.coding_goals.daily_questions_target}
            onChange={(e) =>
              updateCodingGoals({
                daily_questions_target: Number(e.target.value),
              })
            }
          />
          <Input
            label="Weekly Questions Target"
            type="number"
            min={0}
            value={state.coding_goals.weekly_questions_target}
            onChange={(e) =>
              updateCodingGoals({
                weekly_questions_target: Number(e.target.value),
              })
            }
          />
          <Input
            label="Monthly Questions Target"
            type="number"
            min={0}
            value={state.coding_goals.monthly_questions_target}
            onChange={(e) =>
              updateCodingGoals({
                monthly_questions_target: Number(e.target.value),
              })
            }
          />
          <Input
            label="Daily Practice Duration Target (minutes)"
            type="number"
            min={0}
            value={state.coding_goals.daily_minutes_target}
            onChange={(e) =>
              updateCodingGoals({
                daily_minutes_target: Number(e.target.value),
              })
            }
          />
          <div className="flex justify-end pt-2">
            <Button onClick={() => setGoalsModal(false)}>Done</Button>
          </div>
        </div>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={csvModal}
        onClose={() => setCsvModal(false)}
        title="Import DSA Problems from CSV"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCSVImport} className="space-y-3">
          <p className="text-xs text-secondary">
            Expected columns:{" "}
            <code className="font-mono text-accent">
              number,title,difficulty,topic,status,platform,language,date,url
            </code>
          </p>
          <Textarea
            rows={8}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={`number,title,difficulty,topic,status,platform,language,date\n1,Two Sum,Easy,Arrays,Solved,LeetCode,C++,${todayKey}`}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setCsvModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Import Unique Problems</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteItem("leetcode_problems", confirmDeleteId);
        }}
        title="Delete DSA Problem"
        description="Remove this problem from your question database? This cannot be undone."
      />
    </div>
  );
}

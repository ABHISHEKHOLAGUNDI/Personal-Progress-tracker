"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  BookMarked,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Edit3,
  GraduationCap,
  Plus,
  Trash2,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import {
  calculateAttendance,
  calculateSyllabusProgress,
  roundTo,
  toLocalDateKey,
} from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import {
  Assignment,
  AssignmentStatus,
  AttendanceStatus,
  Examination,
  Program,
  Semester,
  Subject,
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

export default function AcademicsPage() {
  const { state, upsertItem, deleteItem, initializeStarterTemplates, showToast } =
    usePersonalOS();

  const [tab, setTab] = useState<string>("subjects");
  const [selectedProgramId, setSelectedProgramId] = useState<string>("all");
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>("all");

  // Modals
  const [programModal, setProgramModal] = useState<Partial<Program> | null>(null);
  const [semesterModal, setSemesterModal] = useState<Partial<Semester> | null>(null);
  const [subjectModal, setSubjectModal] = useState<Partial<Subject> | null>(null);
  const [topicSubjectId, setTopicSubjectId] = useState<string | null>(null);
  const [newTopic, setNewTopic] = useState({
    unit_number: 1,
    chapter_name: "",
    topic_name: "",
  });

  const [attendanceModal, setAttendanceModal] = useState<{
    subject_id: string;
    date: string;
    status: AttendanceStatus;
    slot_label: string;
    notes: string;
  } | null>(null);

  const [assignmentModal, setAssignmentModal] = useState<Partial<Assignment> | null>(
    null
  );
  const [examModal, setExamModal] = useState<Partial<Examination> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    table:
      | "programs"
      | "semesters"
      | "subjects"
      | "assignments"
      | "examinations"
      | "attendance_records";
    id: string;
    label: string;
  } | null>(null);

  const todayKey = toLocalDateKey();

  const filteredSemesters = useMemo(() => {
    if (selectedProgramId === "all") return state.semesters;
    return state.semesters.filter((s) => s.program_id === selectedProgramId);
  }, [state.semesters, selectedProgramId]);

  const filteredSubjects = useMemo(() => {
    return state.subjects.filter((s) => {
      if (selectedProgramId !== "all" && s.program_id !== selectedProgramId)
        return false;
      if (selectedSemesterId !== "all" && s.semester_id !== selectedSemesterId)
        return false;
      return true;
    });
  }, [state.subjects, selectedProgramId, selectedSemesterId]);

  const subjectMap = useMemo(
    () => new Map(state.subjects.map((s) => [s.id, s])),
    [state.subjects]
  );

  const overallStats = useMemo(() => {
    const subjIds = new Set(filteredSubjects.map((s) => s.id));
    const records = state.attendance_records.filter((r) =>
      subjIds.size === 0 ? true : subjIds.has(r.subject_id)
    );
    const att = calculateAttendance(
      records,
      state.profile.default_attendance_threshold
    );
    const topics = state.syllabus_topics.filter((t) =>
      subjIds.size === 0 ? true : subjIds.has(t.subject_id)
    );
    const syl = calculateSyllabusProgress(topics);
    const pendingAssignments = state.assignments.filter(
      (a) =>
        (subjIds.size === 0 || subjIds.has(a.subject_id)) &&
        (a.status === "pending" || a.status === "in_progress")
    );
    const overdueAssignments = pendingAssignments.filter(
      (a) => a.deadline.slice(0, 10) < todayKey
    );

    return {
      att,
      syl,
      pendingCount: pendingAssignments.length,
      overdueCount: overdueAssignments.length,
    };
  }, [
    filteredSubjects,
    state.attendance_records,
    state.syllabus_topics,
    state.assignments,
    state.profile.default_attendance_threshold,
    todayKey,
  ]);

  // Chart data for Analytics tab
  const analyticsData = useMemo(() => {
    return filteredSubjects.map((subj) => {
      const syl = calculateSyllabusProgress(
        state.syllabus_topics.filter((t) => t.subject_id === subj.id)
      );
      const att = calculateAttendance(
        state.attendance_records.filter((r) => r.subject_id === subj.id),
        subj.required_attendance_pct
      );
      const internalPct =
        subj.internal_obtained_marks !== null && subj.internal_max_marks > 0
          ? roundTo(
              (subj.internal_obtained_marks / subj.internal_max_marks) * 100,
              1
            )
          : 0;
      return {
        name: subj.code || subj.name.slice(0, 12),
        fullName: subj.name,
        syllabusPct: syl.percentage,
        attendancePct: att.percentage,
        threshold: subj.required_attendance_pct,
        internalPct,
        studyHours: subj.study_hours,
      };
    });
  }, [filteredSubjects, state.syllabus_topics, state.attendance_records]);

  const saveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!programModal?.name?.trim()) return;
    const item: Program = {
      id: programModal.id || makeId(),
      name: programModal.name.trim(),
      institution: programModal.institution || "",
      degree: programModal.degree || "",
      start_year: programModal.start_year ?? new Date().getFullYear(),
      end_year: programModal.end_year ?? new Date().getFullYear() + 4,
      is_active: programModal.is_active ?? true,
      notes: programModal.notes || "",
      created_at: programModal.created_at || new Date().toISOString(),
    };
    await upsertItem("programs", item);
    setProgramModal(null);
    showToast("Program saved", "success");
  };

  const saveSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semesterModal?.name?.trim() || !semesterModal.program_id) return;
    const item: Semester = {
      id: semesterModal.id || makeId(),
      program_id: semesterModal.program_id,
      name: semesterModal.name.trim(),
      academic_year: semesterModal.academic_year || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
      semester_number: Number(semesterModal.semester_number || 1),
      start_date: semesterModal.start_date || todayKey,
      end_date: semesterModal.end_date || todayKey,
      is_current: Boolean(semesterModal.is_current),
    };
    await upsertItem("semesters", item);
    setSemesterModal(null);
    showToast("Semester saved", "success");
  };

  const saveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectModal?.name?.trim() || !subjectModal.program_id || !subjectModal.semester_id) {
      showToast("Please select a program, semester, and subject name", "error");
      return;
    }
    const item: Subject = {
      id: subjectModal.id || makeId(),
      program_id: subjectModal.program_id,
      semester_id: subjectModal.semester_id,
      name: subjectModal.name.trim(),
      code: subjectModal.code || "",
      faculty: subjectModal.faculty || "",
      credits: Number(subjectModal.credits ?? 4),
      total_units: Number(subjectModal.total_units ?? 5),
      required_attendance_pct: Number(
        subjectModal.required_attendance_pct ??
          state.profile.default_attendance_threshold
      ),
      internal_max_marks: Number(subjectModal.internal_max_marks ?? 40),
      internal_obtained_marks:
        subjectModal.internal_obtained_marks !== null &&
        subjectModal.internal_obtained_marks !== undefined &&
        String(subjectModal.internal_obtained_marks) !== ""
          ? Number(subjectModal.internal_obtained_marks)
          : null,
      exam_max_marks: Number(subjectModal.exam_max_marks ?? 60),
      exam_obtained_marks:
        subjectModal.exam_obtained_marks !== null &&
        subjectModal.exam_obtained_marks !== undefined &&
        String(subjectModal.exam_obtained_marks) !== ""
          ? Number(subjectModal.exam_obtained_marks)
          : null,
      final_grade: subjectModal.final_grade || "",
      study_materials: subjectModal.study_materials || "",
      notes: subjectModal.notes || "",
      study_hours: Number(subjectModal.study_hours ?? 0),
    };
    await upsertItem("subjects", item);
    setSubjectModal(null);
    showToast("Subject saved", "success");
  };

  const quickMarkAttendance = async (
    subjectId: string,
    status: AttendanceStatus
  ) => {
    const existingCount = state.attendance_records.filter(
      (r) => r.subject_id === subjectId && r.date === todayKey
    ).length;
    await upsertItem("attendance_records", {
      id: makeId(),
      subject_id: subjectId,
      date: todayKey,
      status,
      slot_label: `Lecture ${existingCount + 1}`,
      notes: "",
    });
    showToast(`Marked ${status} for today`, "success");
  };

  const saveAttendanceRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendanceModal?.subject_id) return;
    await upsertItem("attendance_records", {
      id: makeId(),
      subject_id: attendanceModal.subject_id,
      date: attendanceModal.date,
      status: attendanceModal.status,
      slot_label: attendanceModal.slot_label || "Lecture 1",
      notes: attendanceModal.notes,
    });
    setAttendanceModal(null);
    showToast("Attendance record logged", "success");
  };

  const saveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentModal?.title?.trim() || !assignmentModal.subject_id) return;
    await upsertItem("assignments", {
      id: assignmentModal.id || makeId(),
      subject_id: assignmentModal.subject_id,
      title: assignmentModal.title.trim(),
      deadline: assignmentModal.deadline || todayKey,
      status: (assignmentModal.status as AssignmentStatus) || "pending",
      max_marks: Number(assignmentModal.max_marks ?? 100),
      marks_obtained:
        assignmentModal.marks_obtained !== null &&
        assignmentModal.marks_obtained !== undefined &&
        String(assignmentModal.marks_obtained) !== ""
          ? Number(assignmentModal.marks_obtained)
          : null,
      submitted_at:
        assignmentModal.status === "submitted" ||
        assignmentModal.status === "graded"
          ? assignmentModal.submitted_at || todayKey
          : null,
      notes: assignmentModal.notes || "",
    });
    setAssignmentModal(null);
    showToast("Assignment saved", "success");
  };

  const saveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examModal?.title?.trim() || !examModal.subject_id) return;
    const subj = subjectMap.get(examModal.subject_id);
    await upsertItem("examinations", {
      id: examModal.id || makeId(),
      subject_id: examModal.subject_id,
      semester_id: subj?.semester_id ?? null,
      title: examModal.title.trim(),
      exam_date: examModal.exam_date || todayKey,
      topics_to_prepare: examModal.topics_to_prepare || "",
      prep_completion_pct: Number(examModal.prep_completion_pct ?? 0),
      max_marks: Number(examModal.max_marks ?? 100),
      notes: examModal.notes || "",
    });
    setExamModal(null);
    showToast("Examination saved", "success");
  };

  const addSyllabusTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicSubjectId || !newTopic.topic_name.trim()) return;
    await upsertItem("syllabus_topics", {
      id: makeId(),
      subject_id: topicSubjectId,
      unit_number: Number(newTopic.unit_number || 1),
      chapter_name: newTopic.chapter_name.trim(),
      topic_name: newTopic.topic_name.trim(),
      is_completed: false,
      completed_at: null,
      notes: "",
      sort_order: state.syllabus_topics.length,
    });
    setNewTopic({ unit_number: newTopic.unit_number, chapter_name: "", topic_name: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="College & Academics"
        subtitle="Multi-program semester, syllabus, attendance threshold calculator, assignments & exams"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setProgramModal({ is_active: true })}
            >
              <Plus className="h-3.5 w-3.5" /> Program
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                setSemesterModal({
                  program_id:
                    selectedProgramId !== "all"
                      ? selectedProgramId
                      : state.programs[0]?.id || "",
                  semester_number: 1,
                  is_current: true,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Semester
            </Button>
            <Button
              onClick={() =>
                setSubjectModal({
                  program_id:
                    selectedProgramId !== "all"
                      ? selectedProgramId
                      : state.programs[0]?.id || "",
                  semester_id:
                    selectedSemesterId !== "all"
                      ? selectedSemesterId
                      : filteredSemesters[0]?.id || "",
                  required_attendance_pct:
                    state.profile.default_attendance_threshold,
                  credits: 4,
                  total_units: 5,
                  internal_max_marks: 40,
                  exam_max_marks: 60,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Subject
            </Button>
          </>
        }
      />

      {/* Program & Semester Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-64">
          <Select
            aria-label="Filter Program"
            value={selectedProgramId}
            onChange={(e) => {
              setSelectedProgramId(e.target.value);
              setSelectedSemesterId("all");
            }}
          >
            <option value="all">All Programs ({state.programs.length})</option>
            {state.programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-56">
          <Select
            aria-label="Filter Semester"
            value={selectedSemesterId}
            onChange={(e) => setSelectedSemesterId(e.target.value)}
          >
            <option value="all">All Semesters ({filteredSemesters.length})</option>
            {filteredSemesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.academic_year})
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Active Subjects"
          value={filteredSubjects.length}
          subtext={`${state.programs.length} degree programs`}
          icon={<GraduationCap className="h-4 w-4" />}
        />
        <StatCard
          label="Overall Attendance"
          value={
            overallStats.att.conducted === 0
              ? "—"
              : `${overallStats.att.percentage}%`
          }
          subtext={`${overallStats.att.attended}/${overallStats.att.conducted} classes attended`}
          accent={overallStats.att.meetsThreshold}
          icon={<CalendarCheck className="h-4 w-4" />}
        />
        <StatCard
          label="Syllabus Completion"
          value={`${overallStats.syl.percentage}%`}
          subtext={`${overallStats.syl.completed}/${overallStats.syl.total} topics done`}
          icon={<BookMarked className="h-4 w-4" />}
        />
        <StatCard
          label="Pending Assignments"
          value={overallStats.pendingCount}
          subtext={
            overallStats.overdueCount > 0
              ? `${overallStats.overdueCount} overdue!`
              : "No overdue items"
          }
          icon={<ClipboardList className="h-4 w-4" />}
        />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "subjects", label: "Subjects & Syllabus", count: filteredSubjects.length },
          { id: "attendance", label: "Attendance Tracker", count: state.attendance_records.length },
          { id: "assignments", label: "Assignments", count: state.assignments.length },
          { id: "exams", label: "Examinations", count: state.examinations.length },
          { id: "programs", label: "Programs & Semesters", count: state.programs.length },
          { id: "analytics", label: "Academic Analytics" },
        ]}
      />

      {state.programs.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title="No Educational Programs Configured"
          description="Load the starter templates (Quad AI B.Tech CSE AI/ML & IIT Guwahati BS Data Science & AI) or create your own program."
          action={
            <div className="flex gap-2">
              <Button onClick={initializeStarterTemplates}>
                Load Quad AI & IIT Guwahati Templates
              </Button>
              <Button variant="secondary" onClick={() => setProgramModal({ is_active: true })}>
                Create Custom Program
              </Button>
            </div>
          }
        />
      ) : (
        <>
          {/* SUBJECTS TAB */}
          {tab === "subjects" && (
            <div className="space-y-4">
              {filteredSubjects.length === 0 ? (
                <EmptyState
                  icon={<BookMarked className="h-5 w-5" />}
                  title="No Subjects Added Yet"
                  description="Add subjects for your current semester to track syllabus units, chapters, marks, notes, and attendance."
                  action={
                    <Button
                      onClick={() =>
                        setSubjectModal({
                          program_id: state.programs[0]?.id || "",
                          semester_id: filteredSemesters[0]?.id || state.semesters[0]?.id || "",
                          required_attendance_pct: state.profile.default_attendance_threshold,
                          credits: 4,
                          total_units: 5,
                          internal_max_marks: 40,
                          exam_max_marks: 60,
                        })
                      }
                    >
                      <Plus className="h-4 w-4" /> Add First Subject
                    </Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredSubjects.map((subj) => {
                    const topics = state.syllabus_topics.filter(
                      (t) => t.subject_id === subj.id
                    );
                    const syl = calculateSyllabusProgress(topics);
                    const att = calculateAttendance(
                      state.attendance_records.filter(
                        (r) => r.subject_id === subj.id
                      ),
                      subj.required_attendance_pct
                    );
                    const prog = state.programs.find(
                      (p) => p.id === subj.program_id
                    );

                    return (
                      <Card key={subj.id} className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              {subj.code && (
                                <Badge variant="accent">{subj.code}</Badge>
                              )}
                              <Badge>{subj.credits} Cr</Badge>
                              {prog && (
                                <span className="text-[11px] text-muted">
                                  {prog.institution || prog.name}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1.5 text-base font-semibold">
                              {subj.name}
                            </h3>
                            <p className="text-xs text-muted">
                              {subj.faculty ? `Faculty: ${subj.faculty} · ` : ""}
                              {subj.total_units} Units · {subj.study_hours}h studied
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSubjectModal(subj)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setConfirmDelete({
                                  table: "subjects",
                                  id: subj.id,
                                  label: subj.name,
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-secondary">
                              Syllabus ({syl.completed}/{syl.total} topics)
                            </span>
                            <span className="font-mono text-accent">
                              {syl.percentage}%
                            </span>
                          </div>
                          <ProgressBar value={syl.percentage} />
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="rounded-lg bg-surface-2 p-2 border border-subtle">
                            <div className="text-muted">Attendance</div>
                            <div
                              className={`font-mono font-semibold mt-0.5 ${
                                att.conducted === 0
                                  ? "text-primary"
                                  : att.meetsThreshold
                                  ? "text-accent"
                                  : "text-rose-400"
                              }`}
                            >
                              {att.conducted === 0 ? "—" : `${att.percentage}%`}
                            </div>
                          </div>
                          <div className="rounded-lg bg-surface-2 p-2 border border-subtle">
                            <div className="text-muted">Internals</div>
                            <div className="font-mono font-semibold mt-0.5">
                              {subj.internal_obtained_marks ?? "—"} /{" "}
                              {subj.internal_max_marks}
                            </div>
                          </div>
                          <div className="rounded-lg bg-surface-2 p-2 border border-subtle">
                            <div className="text-muted">Final / Exam</div>
                            <div className="font-mono font-semibold mt-0.5">
                              {subj.exam_obtained_marks ?? "—"} /{" "}
                              {subj.exam_max_marks}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-subtle">
                          <div className="flex gap-1.5">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setTopicSubjectId(subj.id)}
                            >
                              Manage Syllabus ({topics.length})
                            </Button>
                          </div>
                          <div className="flex gap-1.5">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => quickMarkAttendance(subj.id, "present")}
                            >
                              + Present
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => quickMarkAttendance(subj.id, "absent")}
                            >
                              + Absent
                            </Button>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ATTENDANCE TAB */}
          {tab === "attendance" && (
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <p className="text-xs text-secondary">
                  Formula: Attendance % = (Classes attended / Total classes conducted) × 100. Cancelled classes are excluded from conducted totals.
                </p>
                <Button
                  size="sm"
                  onClick={() =>
                    setAttendanceModal({
                      subject_id: filteredSubjects[0]?.id || "",
                      date: todayKey,
                      status: "present",
                      slot_label: "Lecture 1",
                      notes: "",
                    })
                  }
                  disabled={filteredSubjects.length === 0}
                >
                  <Plus className="h-3.5 w-3.5" /> Log Attendance by Date
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSubjects.map((subj) => {
                  const recs = state.attendance_records.filter(
                    (r) => r.subject_id === subj.id
                  );
                  const att = calculateAttendance(
                    recs,
                    subj.required_attendance_pct
                  );
                  return (
                    <Card key={subj.id} className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold">{subj.name}</h3>
                          <p className="text-xs text-muted">
                            Target threshold: {att.threshold}% (editable in subject)
                          </p>
                        </div>
                        <Badge
                          variant={
                            att.conducted === 0
                              ? "default"
                              : att.meetsThreshold
                              ? "accent"
                              : "danger"
                          }
                        >
                          {att.conducted === 0 ? "No classes" : `${att.percentage}%`}
                        </Badge>
                      </div>

                      <ProgressBar
                        value={att.percentage}
                        colorClass={
                          att.meetsThreshold ? "bg-[#a3e635]" : "bg-rose-500"
                        }
                      />

                      <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                        <div className="rounded-lg bg-surface-2 p-2">
                          <div className="text-muted font-sans">Conducted</div>
                          <div className="font-semibold">{att.conducted}</div>
                        </div>
                        <div className="rounded-lg bg-surface-2 p-2">
                          <div className="text-muted font-sans">Attended</div>
                          <div className="font-semibold text-accent">
                            {att.attended}
                          </div>
                        </div>
                        <div className="rounded-lg bg-surface-2 p-2">
                          <div className="text-muted font-sans">Missed</div>
                          <div className="font-semibold text-rose-400">
                            {att.missed}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg border border-subtle bg-surface-2/70 p-2.5 text-xs">
                        {att.conducted === 0 ? (
                          <span className="text-muted">
                            Log your first class to compute buffer/recovery.
                          </span>
                        ) : att.meetsThreshold ? (
                          <span className="text-emerald-400">
                            Safe zone: You can miss{" "}
                            <strong className="font-mono">
                              {att.classesCanMissWithoutDropping === Infinity
                                ? "∞"
                                : att.classesCanMissWithoutDropping}
                            </strong>{" "}
                            more class(es) and stay ≥ {att.threshold}%.
                          </span>
                        ) : (
                          <span className="text-rose-400">
                            Recovery needed: Attend{" "}
                            <strong className="font-mono">
                              {att.classesNeededToReachThreshold === Infinity
                                ? "N/A"
                                : att.classesNeededToReachThreshold}
                            </strong>{" "}
                            consecutive class(es) to reach {att.threshold}%.
                          </span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => quickMarkAttendance(subj.id, "present")}
                        >
                          Present
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => quickMarkAttendance(subj.id, "absent")}
                        >
                          Absent
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => quickMarkAttendance(subj.id, "cancelled")}
                        >
                          Cancelled
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {state.attendance_records.length > 0 && (
                <Card className="space-y-3">
                  <h3 className="text-sm font-semibold">Recent Attendance Log</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="text-muted border-b border-subtle">
                        <tr>
                          <th className="py-2 pr-3">Date</th>
                          <th className="py-2 pr-3">Subject</th>
                          <th className="py-2 pr-3">Slot</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04]">
                        {[...state.attendance_records]
                          .sort((a, b) => b.date.localeCompare(a.date))
                          .slice(0, 25)
                          .map((r) => (
                            <tr key={r.id}>
                              <td className="py-2 pr-3 font-mono">{r.date}</td>
                              <td className="py-2 pr-3">
                                {subjectMap.get(r.subject_id)?.name || "Subject"}
                              </td>
                              <td className="py-2 pr-3 text-muted">
                                {r.slot_label}
                              </td>
                              <td className="py-2 pr-3">
                                <Badge
                                  variant={
                                    r.status === "present"
                                      ? "accent"
                                      : r.status === "absent"
                                      ? "danger"
                                      : "default"
                                  }
                                >
                                  {r.status}
                                </Badge>
                              </td>
                              <td className="py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    deleteItem("attendance_records", r.id)
                                  }
                                  className="text-muted hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5 inline" />
                                </button>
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

          {/* ASSIGNMENTS TAB */}
          {tab === "assignments" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={filteredSubjects.length === 0}
                  onClick={() =>
                    setAssignmentModal({
                      subject_id: filteredSubjects[0]?.id || "",
                      deadline: todayKey,
                      status: "pending",
                      max_marks: 100,
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add Assignment
                </Button>
              </div>
              {state.assignments.length === 0 ? (
                <EmptyState
                  icon={<ClipboardList className="h-5 w-5" />}
                  title="No Assignments Tracked"
                  description="Track deadlines, submission dates, marks obtained, and overdue status per subject."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[...state.assignments]
                    .sort((a, b) => a.deadline.localeCompare(b.deadline))
                    .map((a) => {
                      const overdue =
                        (a.status === "pending" || a.status === "in_progress") &&
                        a.deadline.slice(0, 10) < todayKey;
                      return (
                        <Card key={a.id} className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <Badge variant={overdue ? "danger" : "default"}>
                                  {overdue ? "Overdue" : a.status}
                                </Badge>
                                <span className="text-xs text-muted">
                                  {subjectMap.get(a.subject_id)?.name || "Subject"}
                                </span>
                              </div>
                              <h3 className="mt-1 text-sm font-semibold">
                                {a.title}
                              </h3>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setAssignmentModal(a)}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setConfirmDelete({
                                    table: "assignments",
                                    id: a.id,
                                    label: a.title,
                                  })
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-xs text-secondary font-mono">
                            <span>Due: {a.deadline.slice(0, 10)}</span>
                            <span>
                              Marks: {a.marks_obtained ?? "—"} / {a.max_marks}
                            </span>
                          </div>
                          {a.status !== "submitted" && a.status !== "graded" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                upsertItem("assignments", {
                                  ...a,
                                  status: "submitted",
                                  submitted_at: todayKey,
                                })
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                              Mark Submitted
                            </Button>
                          )}
                        </Card>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* EXAMS TAB */}
          {tab === "exams" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={filteredSubjects.length === 0}
                  onClick={() =>
                    setExamModal({
                      subject_id: filteredSubjects[0]?.id || "",
                      exam_date: todayKey,
                      prep_completion_pct: 0,
                      max_marks: 100,
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add Examination
                </Button>
              </div>
              {state.examinations.length === 0 ? (
                <EmptyState
                  icon={<AlertCircle className="h-5 w-5" />}
                  title="No Examinations Scheduled"
                  description="Add mid-semesters, end-semesters, or quizzes with preparation checklists."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[...state.examinations]
                    .sort((a, b) => a.exam_date.localeCompare(b.exam_date))
                    .map((ex) => (
                      <Card key={ex.id} className="space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <Badge variant="info">{ex.exam_date}</Badge>
                            <h3 className="mt-1.5 text-sm font-semibold">
                              {ex.title}
                            </h3>
                            <p className="text-xs text-muted">
                              {subjectMap.get(ex.subject_id)?.name || "Subject"} · Max{" "}
                              {ex.max_marks} marks
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setExamModal(ex)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setConfirmDelete({
                                  table: "examinations",
                                  id: ex.id,
                                  label: ex.title,
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                            </Button>
                          </div>
                        </div>
                        {ex.topics_to_prepare && (
                          <p className="text-xs text-secondary">
                            Topics: {ex.topics_to_prepare}
                          </p>
                        )}
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>Preparation Completion</span>
                            <span className="font-mono text-accent">
                              {ex.prep_completion_pct}%
                            </span>
                          </div>
                          <ProgressBar value={ex.prep_completion_pct} />
                        </div>
                      </Card>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* PROGRAMS & SEMESTERS TAB */}
          {tab === "programs" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {state.programs.map((p) => {
                const sems = state.semesters.filter((s) => s.program_id === p.id);
                return (
                  <Card key={p.id} className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge variant="accent">{p.institution || "Program"}</Badge>
                        <h3 className="mt-1.5 text-base font-semibold">{p.name}</h3>
                        <p className="text-xs text-secondary">{p.degree}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setProgramModal(p)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setConfirmDelete({
                              table: "programs",
                              id: p.id,
                              label: p.name,
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2 border-t border-subtle pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-secondary">Semesters</span>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setSemesterModal({
                              program_id: p.id,
                              semester_number: sems.length + 1,
                              is_current: true,
                            })
                          }
                        >
                          + Semester
                        </Button>
                      </div>
                      {sems.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-medium">{s.name}</span>{" "}
                            <span className="text-muted">({s.academic_year})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {s.is_current && <Badge variant="accent">Current</Badge>}
                            <button
                              type="button"
                              onClick={() => setSemesterModal(s)}
                              className="text-muted hover:text-primary cursor-pointer"
                            >
                              <Edit3 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* ANALYTICS TAB */}
          {tab === "analytics" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="space-y-3">
                <h3 className="text-sm font-semibold">
                  Subject-wise Attendance vs Required Threshold
                </h3>
                {analyticsData.length === 0 ? (
                  <p className="text-xs text-muted py-12 text-center">
                    Add subjects and attendance records to visualize comparisons.
                  </p>
                ) : (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analyticsData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="name" stroke="#a1a1aa" fontSize={11} />
                        <YAxis domain={[0, 100]} stroke="#a1a1aa" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#101014",
                            borderColor: "rgba(255,255,255,0.14)",
                            borderRadius: 8,
                            fontSize: 12,
                          }}
                        />
                        <ReferenceLine
                          y={state.profile.default_attendance_threshold}
                          stroke="#f59e0b"
                          strokeDasharray="4 4"
                        />
                        <Bar dataKey="attendancePct" name="Attendance %" radius={[6, 6, 0, 0]}>
                          {analyticsData.map((entry, idx) => (
                            <Cell
                              key={idx}
                              fill={
                                entry.attendancePct >= entry.threshold
                                  ? "#a3e635"
                                  : "#fb7185"
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>

              <Card className="space-y-3">
                <h3 className="text-sm font-semibold">
                  Syllabus Completion & Internal Marks (%)
                </h3>
                {analyticsData.length === 0 ? (
                  <p className="text-xs text-muted py-12 text-center">
                    Add subjects and syllabus topics to view academic progress.
                  </p>
                ) : (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analyticsData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="name" stroke="#a1a1aa" fontSize={11} />
                        <YAxis domain={[0, 100]} stroke="#a1a1aa" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#101014",
                            borderColor: "rgba(255,255,255,0.14)",
                            borderRadius: 8,
                            fontSize: 12,
                          }}
                        />
                        <Bar
                          dataKey="syllabusPct"
                          name="Syllabus %"
                          fill="#a3e635"
                          radius={[6, 6, 0, 0]}
                        />
                        <Bar
                          dataKey="internalPct"
                          name="Internal Marks %"
                          fill="#38bdf8"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>
            </div>
          )}
        </>
      )}

      {/* Program Modal */}
      <Modal
        open={Boolean(programModal)}
        onClose={() => setProgramModal(null)}
        title={programModal?.id ? "Edit Program" : "Add Educational Program"}
      >
        {programModal && (
          <form onSubmit={saveProgram} className="space-y-3">
            <Input
              label="Program Name"
              required
              value={programModal.name || ""}
              onChange={(e) =>
                setProgramModal({ ...programModal, name: e.target.value })
              }
              placeholder="e.g., Quad AI: B.Tech CSE (AI/ML)"
            />
            <Input
              label="Institution"
              value={programModal.institution || ""}
              onChange={(e) =>
                setProgramModal({ ...programModal, institution: e.target.value })
              }
            />
            <Input
              label="Degree"
              value={programModal.degree || ""}
              onChange={(e) =>
                setProgramModal({ ...programModal, degree: e.target.value })
              }
            />
            <Textarea
              label="Notes"
              value={programModal.notes || ""}
              onChange={(e) =>
                setProgramModal({ ...programModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setProgramModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Program</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Semester Modal */}
      <Modal
        open={Boolean(semesterModal)}
        onClose={() => setSemesterModal(null)}
        title={semesterModal?.id ? "Edit Semester" : "Add Semester"}
      >
        {semesterModal && (
          <form onSubmit={saveSemester} className="space-y-3">
            <Select
              label="Program"
              required
              value={semesterModal.program_id || ""}
              onChange={(e) =>
                setSemesterModal({ ...semesterModal, program_id: e.target.value })
              }
            >
              <option value="">Select Program</option>
              {state.programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Semester Name"
                required
                value={semesterModal.name || ""}
                onChange={(e) =>
                  setSemesterModal({ ...semesterModal, name: e.target.value })
                }
                placeholder="Semester 1"
              />
              <Input
                label="Academic Year"
                value={semesterModal.academic_year || ""}
                onChange={(e) =>
                  setSemesterModal({
                    ...semesterModal,
                    academic_year: e.target.value,
                  })
                }
                placeholder="2026-2027"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start Date"
                type="date"
                value={semesterModal.start_date || ""}
                onChange={(e) =>
                  setSemesterModal({
                    ...semesterModal,
                    start_date: e.target.value,
                  })
                }
              />
              <Input
                label="End Date"
                type="date"
                value={semesterModal.end_date || ""}
                onChange={(e) =>
                  setSemesterModal({ ...semesterModal, end_date: e.target.value })
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setSemesterModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Semester</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Subject Modal */}
      <Modal
        open={Boolean(subjectModal)}
        onClose={() => setSubjectModal(null)}
        title={subjectModal?.id ? "Edit Subject" : "Add Subject"}
        maxWidth="max-w-xl"
      >
        {subjectModal && (
          <form onSubmit={saveSubject} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Program"
                required
                value={subjectModal.program_id || ""}
                onChange={(e) =>
                  setSubjectModal({ ...subjectModal, program_id: e.target.value })
                }
              >
                <option value="">Select Program</option>
                {state.programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Semester"
                required
                value={subjectModal.semester_id || ""}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    semester_id: e.target.value,
                  })
                }
              >
                <option value="">Select Semester</option>
                {state.semesters
                  .filter(
                    (s) =>
                      !subjectModal.program_id ||
                      s.program_id === subjectModal.program_id
                  )
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <Input
                  label="Subject Name"
                  required
                  value={subjectModal.name || ""}
                  onChange={(e) =>
                    setSubjectModal({ ...subjectModal, name: e.target.value })
                  }
                  placeholder="Linear Algebra & ML Foundations"
                />
              </div>
              <Input
                label="Code"
                value={subjectModal.code || ""}
                onChange={(e) =>
                  setSubjectModal({ ...subjectModal, code: e.target.value })
                }
                placeholder="CS101"
              />
            </div>
            <div className="grid grid-cols-4 gap-3">
              <Input
                label="Credits"
                type="number"
                step="0.5"
                value={subjectModal.credits ?? 4}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    credits: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Units"
                type="number"
                value={subjectModal.total_units ?? 5}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    total_units: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Min Att. %"
                type="number"
                value={subjectModal.required_attendance_pct ?? 75}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    required_attendance_pct: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Study Hrs"
                type="number"
                step="0.5"
                value={subjectModal.study_hours ?? 0}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    study_hours: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Input
                label="Internal Obt."
                type="number"
                value={subjectModal.internal_obtained_marks ?? ""}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    internal_obtained_marks:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
              <Input
                label="Internal Max"
                type="number"
                value={subjectModal.internal_max_marks ?? 40}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    internal_max_marks: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Exam Obt."
                type="number"
                value={subjectModal.exam_obtained_marks ?? ""}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    exam_obtained_marks:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
              <Input
                label="Exam Max"
                type="number"
                value={subjectModal.exam_max_marks ?? 60}
                onChange={(e) =>
                  setSubjectModal({
                    ...subjectModal,
                    exam_max_marks: Number(e.target.value),
                  })
                }
              />
            </div>
            <Input
              label="Faculty"
              value={subjectModal.faculty || ""}
              onChange={(e) =>
                setSubjectModal({ ...subjectModal, faculty: e.target.value })
              }
            />
            <Input
              label="Study Materials / Resource URLs"
              value={subjectModal.study_materials || ""}
              onChange={(e) =>
                setSubjectModal({
                  ...subjectModal,
                  study_materials: e.target.value,
                })
              }
            />
            <Textarea
              label="Notes"
              value={subjectModal.notes || ""}
              onChange={(e) =>
                setSubjectModal({ ...subjectModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setSubjectModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Subject</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Syllabus Topics Modal */}
      <Modal
        open={Boolean(topicSubjectId)}
        onClose={() => setTopicSubjectId(null)}
        title={`Syllabus Topics — ${
          topicSubjectId ? subjectMap.get(topicSubjectId)?.name : ""
        }`}
        maxWidth="max-w-xl"
      >
        {topicSubjectId && (
          <div className="space-y-4">
            <form onSubmit={addSyllabusTopic} className="grid grid-cols-12 gap-2">
              <div className="col-span-2">
                <Input
                  type="number"
                  min={1}
                  placeholder="Unit"
                  value={newTopic.unit_number}
                  onChange={(e) =>
                    setNewTopic({
                      ...newTopic,
                      unit_number: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="col-span-4">
                <Input
                  placeholder="Chapter"
                  value={newTopic.chapter_name}
                  onChange={(e) =>
                    setNewTopic({ ...newTopic, chapter_name: e.target.value })
                  }
                />
              </div>
              <div className="col-span-4">
                <Input
                  required
                  placeholder="Topic name"
                  value={newTopic.topic_name}
                  onChange={(e) =>
                    setNewTopic({ ...newTopic, topic_name: e.target.value })
                  }
                />
              </div>
              <div className="col-span-2">
                <Button type="submit" className="w-full">
                  Add
                </Button>
              </div>
            </form>

            <div className="space-y-1.5 max-h-80 overflow-y-auto">
              {state.syllabus_topics
                .filter((t) => t.subject_id === topicSubjectId)
                .map((topic) => (
                  <div
                    key={topic.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-subtle bg-surface-2 px-3 py-2 text-xs"
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={topic.is_completed}
                        onChange={() =>
                          upsertItem("syllabus_topics", {
                            ...topic,
                            is_completed: !topic.is_completed,
                            completed_at: !topic.is_completed
                              ? new Date().toISOString()
                              : null,
                          })
                        }
                        className="accent-[#a3e635]"
                      />
                      <div>
                        <span className="font-mono text-muted mr-1.5">
                          U{topic.unit_number}
                        </span>
                        <span
                          className={
                            topic.is_completed ? "line-through text-muted" : ""
                          }
                        >
                          {topic.topic_name}
                        </span>
                        {topic.chapter_name && (
                          <span className="text-muted ml-1.5">
                            ({topic.chapter_name})
                          </span>
                        )}
                      </div>
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteItem("syllabus_topics", topic.id)}
                      className="text-muted hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Attendance by Date Modal */}
      <Modal
        open={Boolean(attendanceModal)}
        onClose={() => setAttendanceModal(null)}
        title="Log Attendance Record"
      >
        {attendanceModal && (
          <form onSubmit={saveAttendanceRecord} className="space-y-3">
            <Select
              label="Subject"
              required
              value={attendanceModal.subject_id}
              onChange={(e) =>
                setAttendanceModal({
                  ...attendanceModal,
                  subject_id: e.target.value,
                })
              }
            >
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Date"
                type="date"
                required
                value={attendanceModal.date}
                onChange={(e) =>
                  setAttendanceModal({ ...attendanceModal, date: e.target.value })
                }
              />
              <Select
                label="Status"
                value={attendanceModal.status}
                onChange={(e) =>
                  setAttendanceModal({
                    ...attendanceModal,
                    status: e.target.value as AttendanceStatus,
                  })
                }
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="cancelled">Cancelled / Off</option>
              </Select>
            </div>
            <Input
              label="Slot Label"
              value={attendanceModal.slot_label}
              onChange={(e) =>
                setAttendanceModal({
                  ...attendanceModal,
                  slot_label: e.target.value,
                })
              }
              placeholder="Lecture 1 / Lab"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setAttendanceModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Log Record</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Assignment Modal */}
      <Modal
        open={Boolean(assignmentModal)}
        onClose={() => setAssignmentModal(null)}
        title={assignmentModal?.id ? "Edit Assignment" : "Add Assignment"}
      >
        {assignmentModal && (
          <form onSubmit={saveAssignment} className="space-y-3">
            <Select
              label="Subject"
              required
              value={assignmentModal.subject_id || ""}
              onChange={(e) =>
                setAssignmentModal({
                  ...assignmentModal,
                  subject_id: e.target.value,
                })
              }
            >
              <option value="">Select Subject</option>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Input
              label="Assignment Name"
              required
              value={assignmentModal.title || ""}
              onChange={(e) =>
                setAssignmentModal({ ...assignmentModal, title: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Deadline"
                type="date"
                required
                value={(assignmentModal.deadline || "").slice(0, 10)}
                onChange={(e) =>
                  setAssignmentModal({
                    ...assignmentModal,
                    deadline: e.target.value,
                  })
                }
              />
              <Select
                label="Status"
                value={assignmentModal.status || "pending"}
                onChange={(e) =>
                  setAssignmentModal({
                    ...assignmentModal,
                    status: e.target.value as AssignmentStatus,
                  })
                }
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="submitted">Submitted</option>
                <option value="graded">Graded</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Marks Obtained"
                type="number"
                value={assignmentModal.marks_obtained ?? ""}
                onChange={(e) =>
                  setAssignmentModal({
                    ...assignmentModal,
                    marks_obtained:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
              <Input
                label="Maximum Marks"
                type="number"
                value={assignmentModal.max_marks ?? 100}
                onChange={(e) =>
                  setAssignmentModal({
                    ...assignmentModal,
                    max_marks: Number(e.target.value),
                  })
                }
              />
            </div>
            <Textarea
              label="Notes"
              value={assignmentModal.notes || ""}
              onChange={(e) =>
                setAssignmentModal({ ...assignmentModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setAssignmentModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Assignment</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Exam Modal */}
      <Modal
        open={Boolean(examModal)}
        onClose={() => setExamModal(null)}
        title={examModal?.id ? "Edit Examination" : "Add Examination"}
      >
        {examModal && (
          <form onSubmit={saveExam} className="space-y-3">
            <Select
              label="Subject"
              required
              value={examModal.subject_id || ""}
              onChange={(e) =>
                setExamModal({ ...examModal, subject_id: e.target.value })
              }
            >
              <option value="">Select Subject</option>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Input
              label="Exam Title"
              required
              value={examModal.title || ""}
              onChange={(e) =>
                setExamModal({ ...examModal, title: e.target.value })
              }
              placeholder="Mid-Semester Examination"
            />
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Exam Date"
                type="date"
                required
                value={examModal.exam_date || ""}
                onChange={(e) =>
                  setExamModal({ ...examModal, exam_date: e.target.value })
                }
              />
              <Input
                label="Max Marks"
                type="number"
                value={examModal.max_marks ?? 100}
                onChange={(e) =>
                  setExamModal({
                    ...examModal,
                    max_marks: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Prep %"
                type="number"
                min={0}
                max={100}
                value={examModal.prep_completion_pct ?? 0}
                onChange={(e) =>
                  setExamModal({
                    ...examModal,
                    prep_completion_pct: Number(e.target.value),
                  })
                }
              />
            </div>
            <Textarea
              label="Topics to Prepare"
              value={examModal.topics_to_prepare || ""}
              onChange={(e) =>
                setExamModal({
                  ...examModal,
                  topics_to_prepare: e.target.value,
                })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setExamModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Exam</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteItem(confirmDelete.table, confirmDelete.id);
        }}
        title="Confirm Deletion"
        description={`Are you sure you want to delete "${confirmDelete?.label}"? This action cannot be undone.`}
      />
    </div>
  );
}

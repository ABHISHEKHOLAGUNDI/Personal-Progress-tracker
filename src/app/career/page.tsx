"use client";

import React, { useMemo, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  MessageSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import { calculateCareerCriteria, toLocalDateKey } from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import {
  CareerDocument,
  CareerOpportunity,
  CareerPathway,
  CSFundamentalSubject,
  InterviewSession,
} from "@/types/os";
import {
  Badge,
  Button,
  Card,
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

const PATHWAYS: Array<{ id: CareerPathway; focus: string }> = [
  { id: "Software Engineering", focus: "DSA, System Design, Full-Stack Projects, CS Core" },
  { id: "Data Science", focus: "SQL, Statistics, Pandas, EDA, Experimentation" },
  { id: "AI/ML Engineering", focus: "PyTorch, Deep Learning, ML Systems, MLOps" },
  { id: "Research Internships", focus: "Papers, Math Foundations, Faculty Outreach, Implementations" },
  { id: "Open Source / GSoC", focus: "PRs, Issue Triage, Proposal Writing, Maintainer Interaction" },
];

export default function CareerPage() {
  const {
    state,
    upsertItem,
    deleteItem,
    initializeStarterTemplates,
    showToast,
  } = usePersonalOS();

  const [tab, setTab] = useState("criteria");
  const [selectedPathway, setSelectedPathway] = useState<string>("all");
  const [oppModal, setOppModal] = useState<Partial<CareerOpportunity> | null>(null);
  const [intModal, setIntModal] = useState<Partial<InterviewSession> | null>(null);
  const [docModal, setDocModal] = useState<Partial<CareerDocument> | null>(null);
  const [newFundTopic, setNewFundTopic] = useState<{
    subject: CSFundamentalSubject;
    topic: string;
  }>({ subject: "Operating Systems", topic: "" });

  const todayKey = toLocalDateKey();

  const criteria = useMemo(
    () =>
      calculateCareerCriteria({
        problems: state.leetcode_problems,
        topics: state.dsa_topics,
        revisions: state.revision_schedules,
        projects: state.projects,
        projectTasks: state.project_tasks,
        projectMilestones: state.project_milestones,
        skills: state.skills,
        fundamentals: state.career_fundamentals,
        interviews: state.interview_sessions,
      }),
    [state]
  );

  const filteredOpps = useMemo(() => {
    if (selectedPathway === "all") return state.career_opportunities;
    return state.career_opportunities.filter(
      (o) => o.pathway === selectedPathway
    );
  }, [state.career_opportunities, selectedPathway]);

  const saveOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppModal?.company?.trim() || !oppModal?.role?.trim()) return;
    await upsertItem("career_opportunities", {
      id: oppModal.id || makeId(),
      company: oppModal.company.trim(),
      role: oppModal.role.trim(),
      opportunity_type: oppModal.opportunity_type || "Internship",
      pathway: (oppModal.pathway as CareerPathway) || "Software Engineering",
      application_date: oppModal.application_date || null,
      deadline: oppModal.deadline || null,
      status: oppModal.status || "Saved",
      interview_date: oppModal.interview_date || null,
      job_url: oppModal.job_url || "",
      notes: oppModal.notes || "",
    });
    setOppModal(null);
    showToast("Opportunity saved", "success");
  };

  const saveInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intModal?.topic?.trim()) return;
    await upsertItem("interview_sessions", {
      id: intModal.id || makeId(),
      session_type: intModal.session_type || "Technical",
      company: intModal.company || "",
      topic: intModal.topic.trim(),
      session_date: intModal.session_date || todayKey,
      duration_minutes: Number(intModal.duration_minutes ?? 45),
      score_rating: Number(intModal.score_rating ?? 3),
      weak_areas: intModal.weak_areas || "",
      notes: intModal.notes || "",
    });
    setIntModal(null);
    showToast("Interview session logged", "success");
  };

  const saveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docModal?.title?.trim()) return;
    await upsertItem("career_documents", {
      id: docModal.id || makeId(),
      doc_type: docModal.doc_type || "Resume",
      title: docModal.title.trim(),
      version_label: docModal.version_label || "v1.0",
      url: docModal.url || "",
      last_updated: docModal.last_updated || todayKey,
      notes: docModal.notes || "",
    });
    setDocModal(null);
    showToast("Career document saved", "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career & Internship Preparation"
        subtitle="Transparent readiness criteria across DSA, Projects, CS Fundamentals, Documents, Interviews & Applications"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() =>
                setIntModal({
                  session_type: "Technical",
                  session_date: todayKey,
                  duration_minutes: 45,
                  score_rating: 3,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Mock Interview
            </Button>
            <Button
              onClick={() =>
                setOppModal({
                  opportunity_type: "Internship",
                  pathway: "AI/ML Engineering",
                  status: "Saved",
                  application_date: todayKey,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Opportunity
            </Button>
          </>
        }
      />

      {/* Transparent Criteria Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          label="DSA Solved"
          value={criteria.dsaSolved}
          subtext={`${criteria.topicsCovered}/${criteria.totalTopics} topics active`}
          accent
        />
        <StatCard
          label="Deployed Projects"
          value={criteria.deployedProjects}
          subtext={`${criteria.totalProjects} total built`}
        />
        <StatCard
          label="CS Fundamentals"
          value={`${criteria.fundamentalsCompleted}/${criteria.fundamentalsTotal}`}
          subtext="Verified topics"
        />
        <StatCard
          label="Mock Interviews"
          value={criteria.mockInterviewsLogged}
          subtext="Sessions logged"
        />
        <StatCard
          label="Opportunities"
          value={state.career_opportunities.length}
          subtext={`${
            state.career_opportunities.filter((o) => o.status === "Interview").length
          } interviewing`}
          icon={<Briefcase className="h-4 w-4" />}
        />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "criteria", label: "Preparation Criteria & Pathways" },
          { id: "opportunities", label: "Opportunities", count: state.career_opportunities.length },
          { id: "fundamentals", label: "CS Fundamentals", count: state.career_fundamentals.length },
          { id: "interviews", label: "Interview Prep", count: state.interview_sessions.length },
          { id: "documents", label: "Career Documents", count: state.career_documents.length },
        ]}
      />

      {/* CRITERIA & PATHWAYS TAB */}
      {tab === "criteria" && (
        <div className="space-y-5">
          <Card className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold">
                Transparent Preparation Criteria (Real Recorded Telemetry)
              </h2>
              <p className="text-xs text-muted">
                No arbitrary readiness score — each metric comes directly from your logged problems, projects, CS checklist, and mock sessions.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span>DSA Topic Coverage ({criteria.topicsCovered}/{criteria.totalTopics})</span>
                  <span className="font-mono text-accent">
                    {criteria.totalTopics > 0
                      ? Math.round((criteria.topicsCovered / criteria.totalTopics) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <ProgressBar
                  value={criteria.topicsCovered}
                  max={Math.max(1, criteria.totalTopics)}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span>DSA Revision Completion</span>
                  <span className="font-mono">{criteria.revisionCompletionPct}%</span>
                </div>
                <ProgressBar value={criteria.revisionCompletionPct} />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span>CS Fundamentals ({criteria.fundamentalsCompleted}/{criteria.fundamentalsTotal})</span>
                  <span className="font-mono text-sky-400">
                    {criteria.fundamentalsTotal > 0
                      ? Math.round(
                          (criteria.fundamentalsCompleted /
                            criteria.fundamentalsTotal) *
                            100
                        )
                      : 0}
                    %
                  </span>
                </div>
                <ProgressBar
                  value={criteria.fundamentalsCompleted}
                  max={Math.max(1, criteria.fundamentalsTotal)}
                  colorClass="bg-sky-400"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span>Skills at Intermediate+ ({criteria.skillsAtIntermediateOrAbove}/{state.skills.length})</span>
                  <span className="font-mono">
                    {state.skills.length > 0
                      ? Math.round(
                          (criteria.skillsAtIntermediateOrAbove /
                            state.skills.length) *
                            100
                        )
                      : 0}
                    %
                  </span>
                </div>
                <ProgressBar
                  value={criteria.skillsAtIntermediateOrAbove}
                  max={Math.max(1, state.skills.length)}
                />
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {PATHWAYS.map((pw) => {
              const count = state.career_opportunities.filter(
                (o) => o.pathway === pw.id
              ).length;
              return (
                <Card key={pw.id} className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{pw.id}</h3>
                    <Badge variant="accent">{count} tracked</Badge>
                  </div>
                  <p className="text-xs text-secondary">{pw.focus}</p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSelectedPathway(pw.id);
                      setTab("opportunities");
                    }}
                  >
                    Filter Opportunities
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* OPPORTUNITIES TAB */}
      {tab === "opportunities" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="w-60">
              <Select
                value={selectedPathway}
                onChange={(e) => setSelectedPathway(e.target.value)}
              >
                <option value="all">All Pathways</option>
                {PATHWAYS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              size="sm"
              onClick={() =>
                setOppModal({
                  opportunity_type: "Internship",
                  pathway: "Software Engineering",
                  status: "Saved",
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Opportunity
            </Button>
          </div>

          {filteredOpps.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="h-5 w-5" />}
              title="No Opportunities Logged"
              description="Track internships, full-time roles, research positions, and GSoC organizations."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredOpps.map((o) => (
                <Card key={o.id} className="space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="accent">{o.status}</Badge>
                        <Badge>{o.opportunity_type}</Badge>
                        <Badge variant="info">{o.pathway}</Badge>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold flex items-center gap-1.5">
                        {o.company} — {o.role}
                        {o.job_url && (
                          <a
                            href={o.job_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-muted hover:text-accent"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </h3>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setOppModal(o)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteItem("career_opportunities", o.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted font-mono">
                    {o.application_date && <span>Applied: {o.application_date}</span>}
                    {o.deadline && <span>Deadline: {o.deadline}</span>}
                    {o.interview_date && (
                      <span className="text-accent">Interview: {o.interview_date}</span>
                    )}
                  </div>
                  {o.notes && <p className="text-xs text-secondary">{o.notes}</p>}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CS FUNDAMENTALS TAB */}
      {tab === "fundamentals" && (
        <div className="space-y-4">
          {state.career_fundamentals.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="CS Fundamentals Checklist Empty"
              description="Load the core OS, DBMS, Computer Networks, OOP, and Software Engineering topics."
              action={
                <Button onClick={initializeStarterTemplates}>
                  Load CS Fundamentals
                </Button>
              }
            />
          ) : (
            <>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newFundTopic.topic.trim()) return;
                  await upsertItem("career_fundamentals", {
                    id: makeId(),
                    subject: newFundTopic.subject,
                    topic: newFundTopic.topic.trim(),
                    is_completed: false,
                    confidence: 2,
                    notes: "",
                  });
                  setNewFundTopic({ ...newFundTopic, topic: "" });
                }}
                className="flex flex-wrap gap-2"
              >
                <div className="w-56">
                  <Select
                    value={newFundTopic.subject}
                    onChange={(e) =>
                      setNewFundTopic({
                        ...newFundTopic,
                        subject: e.target.value as CSFundamentalSubject,
                      })
                    }
                  >
                    <option value="Operating Systems">Operating Systems</option>
                    <option value="DBMS">DBMS</option>
                    <option value="Computer Networks">Computer Networks</option>
                    <option value="Object-Oriented Programming">OOP</option>
                    <option value="Software Engineering">Software Engineering</option>
                  </Select>
                </div>
                <div className="flex-1 min-w-[200px]">
                  <Input
                    placeholder="Add custom CS fundamental topic..."
                    value={newFundTopic.topic}
                    onChange={(e) =>
                      setNewFundTopic({ ...newFundTopic, topic: e.target.value })
                    }
                  />
                </div>
                <Button type="submit">Add Topic</Button>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {(
                  [
                    "Operating Systems",
                    "DBMS",
                    "Computer Networks",
                    "Object-Oriented Programming",
                    "Software Engineering",
                  ] as CSFundamentalSubject[]
                ).map((subj) => {
                  const items = state.career_fundamentals.filter(
                    (f) => f.subject === subj
                  );
                  const done = items.filter((f) => f.is_completed).length;
                  return (
                    <Card key={subj} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">{subj}</h3>
                        <Badge variant="accent">
                          {done}/{items.length}
                        </Badge>
                      </div>
                      <div className="space-y-1.5">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 px-3 py-2 text-xs"
                          >
                            <label className="flex items-center gap-2 cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={item.is_completed}
                                onChange={() =>
                                  upsertItem("career_fundamentals", {
                                    ...item,
                                    is_completed: !item.is_completed,
                                  })
                                }
                                className="accent-[#a3e635]"
                              />
                              <span
                                className={
                                  item.is_completed
                                    ? "line-through text-muted"
                                    : ""
                                }
                              >
                                {item.topic}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                deleteItem("career_fundamentals", item.id)
                              }
                              className="text-muted hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* INTERVIEW PREP TAB */}
      {tab === "interviews" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() =>
                setIntModal({
                  session_type: "Technical",
                  session_date: todayKey,
                  duration_minutes: 45,
                  score_rating: 3,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Log Interview Session
            </Button>
          </div>
          {state.interview_sessions.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-5 w-5" />}
              title="No Interview Sessions Logged"
              description="Record mock interviews, DSA rounds, HR practice, and weak areas to improve systematically."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.interview_sessions.map((s) => (
                <Card key={s.id} className="space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex gap-2">
                        <Badge variant="accent">{s.session_type}</Badge>
                        <Badge>{s.score_rating}/5 rating</Badge>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold">
                        {s.topic} {s.company ? `(${s.company})` : ""}
                      </h3>
                      <p className="text-xs text-muted font-mono">
                        {s.session_date} · {s.duration_minutes}m
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteItem("interview_sessions", s.id)}
                      className="text-muted hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {s.weak_areas && (
                    <p className="text-xs text-amber-400">
                      Weak areas: {s.weak_areas}
                    </p>
                  )}
                  {s.notes && <p className="text-xs text-secondary">{s.notes}</p>}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CAREER DOCUMENTS TAB */}
      {tab === "documents" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() =>
                setDocModal({
                  doc_type: "Resume",
                  version_label: "v1.0",
                  last_updated: todayKey,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Document / Profile
            </Button>
          </div>
          {state.career_documents.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No Career Documents Linked"
              description="Keep track of Resume versions, GitHub, LinkedIn, Portfolio URLs, and verified certificates."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.career_documents.map((doc) => (
                <Card key={doc.id} className="space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex gap-2">
                        <Badge variant="accent">{doc.doc_type}</Badge>
                        <Badge>{doc.version_label}</Badge>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold">{doc.title}</h3>
                      <p className="text-xs text-muted font-mono">
                        Updated {doc.last_updated}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      {doc.url && (
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 text-muted hover:text-accent"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteItem("career_documents", doc.id)}
                        className="p-1.5 text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {doc.notes && <p className="text-xs text-secondary">{doc.notes}</p>}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Opportunity Modal */}
      <Modal
        open={Boolean(oppModal)}
        onClose={() => setOppModal(null)}
        title={oppModal?.id ? "Edit Opportunity" : "Add Career Opportunity"}
        maxWidth="max-w-xl"
      >
        {oppModal && (
          <form onSubmit={saveOpp} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Company / Organization"
                required
                value={oppModal.company || ""}
                onChange={(e) =>
                  setOppModal({ ...oppModal, company: e.target.value })
                }
              />
              <Input
                label="Role"
                required
                value={oppModal.role || ""}
                onChange={(e) =>
                  setOppModal({ ...oppModal, role: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Select
                label="Type"
                value={oppModal.opportunity_type || "Internship"}
                onChange={(e) =>
                  setOppModal({
                    ...oppModal,
                    opportunity_type: e.target
                      .value as CareerOpportunity["opportunity_type"],
                  })
                }
              >
                <option value="Internship">Internship</option>
                <option value="Full-Time">Full-Time</option>
                <option value="Research">Research</option>
                <option value="Open Source">Open Source</option>
              </Select>
              <Select
                label="Pathway"
                value={oppModal.pathway || "Software Engineering"}
                onChange={(e) =>
                  setOppModal({
                    ...oppModal,
                    pathway: e.target.value as CareerPathway,
                  })
                }
              >
                {PATHWAYS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id}
                  </option>
                ))}
              </Select>
              <Select
                label="Status"
                value={oppModal.status || "Saved"}
                onChange={(e) =>
                  setOppModal({
                    ...oppModal,
                    status: e.target.value as CareerOpportunity["status"],
                  })
                }
              >
                <option value="Saved">Saved</option>
                <option value="Applied">Applied</option>
                <option value="Online Assessment">Online Assessment</option>
                <option value="Interview">Interview</option>
                <option value="Offer">Offer</option>
                <option value="Rejected">Rejected</option>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Applied Date"
                type="date"
                value={oppModal.application_date || ""}
                onChange={(e) =>
                  setOppModal({
                    ...oppModal,
                    application_date: e.target.value || null,
                  })
                }
              />
              <Input
                label="Deadline"
                type="date"
                value={oppModal.deadline || ""}
                onChange={(e) =>
                  setOppModal({
                    ...oppModal,
                    deadline: e.target.value || null,
                  })
                }
              />
              <Input
                label="Interview Date"
                type="date"
                value={oppModal.interview_date || ""}
                onChange={(e) =>
                  setOppModal({
                    ...oppModal,
                    interview_date: e.target.value || null,
                  })
                }
              />
            </div>
            <Input
              label="Job URL"
              value={oppModal.job_url || ""}
              onChange={(e) =>
                setOppModal({ ...oppModal, job_url: e.target.value })
              }
            />
            <Textarea
              label="Notes"
              value={oppModal.notes || ""}
              onChange={(e) =>
                setOppModal({ ...oppModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setOppModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Opportunity</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Interview Modal */}
      <Modal
        open={Boolean(intModal)}
        onClose={() => setIntModal(null)}
        title="Log Interview Practice Session"
      >
        {intModal && (
          <form onSubmit={saveInterview} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Type"
                value={intModal.session_type || "Technical"}
                onChange={(e) =>
                  setIntModal({
                    ...intModal,
                    session_type: e.target.value as InterviewSession["session_type"],
                  })
                }
              >
                <option value="DSA">DSA</option>
                <option value="Technical">Technical</option>
                <option value="HR">HR</option>
                <option value="Mock">Mock</option>
              </Select>
              <Input
                label="Company (optional)"
                value={intModal.company || ""}
                onChange={(e) =>
                  setIntModal({ ...intModal, company: e.target.value })
                }
              />
            </div>
            <Input
              label="Topic / Focus"
              required
              value={intModal.topic || ""}
              onChange={(e) =>
                setIntModal({ ...intModal, topic: e.target.value })
              }
              placeholder="Graphs & System Design"
            />
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Date"
                type="date"
                value={intModal.session_date || todayKey}
                onChange={(e) =>
                  setIntModal({ ...intModal, session_date: e.target.value })
                }
              />
              <Input
                label="Duration (min)"
                type="number"
                value={intModal.duration_minutes ?? 45}
                onChange={(e) =>
                  setIntModal({
                    ...intModal,
                    duration_minutes: Number(e.target.value),
                  })
                }
              />
              <Select
                label="Self Rating"
                value={intModal.score_rating ?? 3}
                onChange={(e) =>
                  setIntModal({
                    ...intModal,
                    score_rating: Number(e.target.value),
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
              label="Weak Areas Identified"
              value={intModal.weak_areas || ""}
              onChange={(e) =>
                setIntModal({ ...intModal, weak_areas: e.target.value })
              }
            />
            <Textarea
              label="Session Notes"
              value={intModal.notes || ""}
              onChange={(e) =>
                setIntModal({ ...intModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setIntModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Session</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Document Modal */}
      <Modal
        open={Boolean(docModal)}
        onClose={() => setDocModal(null)}
        title="Save Career Document / Link"
      >
        {docModal && (
          <form onSubmit={saveDoc} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Document Type"
                value={docModal.doc_type || "Resume"}
                onChange={(e) =>
                  setDocModal({
                    ...docModal,
                    doc_type: e.target.value as CareerDocument["doc_type"],
                  })
                }
              >
                <option value="Resume">Resume</option>
                <option value="GitHub Profile">GitHub Profile</option>
                <option value="LinkedIn Profile">LinkedIn Profile</option>
                <option value="Portfolio Website">Portfolio Website</option>
                <option value="Certificate">Certificate</option>
              </Select>
              <Input
                label="Version"
                value={docModal.version_label || "v1.0"}
                onChange={(e) =>
                  setDocModal({ ...docModal, version_label: e.target.value })
                }
              />
            </div>
            <Input
              label="Title"
              required
              value={docModal.title || ""}
              onChange={(e) =>
                setDocModal({ ...docModal, title: e.target.value })
              }
              placeholder="AI/ML Internship Resume"
            />
            <Input
              label="URL"
              value={docModal.url || ""}
              onChange={(e) => setDocModal({ ...docModal, url: e.target.value })}
            />
            <Textarea
              label="Notes"
              value={docModal.notes || ""}
              onChange={(e) =>
                setDocModal({ ...docModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setDocModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Document</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

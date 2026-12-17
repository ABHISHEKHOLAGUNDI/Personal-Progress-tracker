"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  FolderKanban,
  GitBranch,
  Globe,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import { toLocalDateKey } from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import { KanbanStatus, Project, ProjectStatus, ProjectTask } from "@/types/os";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from "@/components/ui/primitives";

const KANBAN_COLS: KanbanStatus[] = [
  "To Do",
  "In Progress",
  "Review",
  "Completed",
];

const PROJECT_STATUSES: ProjectStatus[] = [
  "Idea",
  "Planning",
  "Development",
  "Testing",
  "Deployed",
  "Completed",
  "On Hold",
];

export default function ProjectsPage() {
  const { state, upsertItem, deleteItem, showToast } = usePersonalOS();
  const [tab, setTab] = useState("board");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [projectModal, setProjectModal] = useState<Partial<Project> | null>(null);
  const [techInput, setTechInput] = useState("");
  const [teamInput, setTeamInput] = useState("");
  const [taskModal, setTaskModal] = useState<Partial<ProjectTask> | null>(null);
  const [milestoneModal, setMilestoneModal] = useState<{
    project_id: string;
    title: string;
    due_date: string;
  } | null>(null);
  const [githubStats, setGithubStats] = useState<
    Record<string, { stars: number; forks: number; updated: string }>
  >({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayKey = toLocalDateKey();

  const projectMap = useMemo(
    () => new Map(state.projects.map((p) => [p.id, p])),
    [state.projects]
  );

  const filteredTasks = useMemo(() => {
    if (selectedProjectId === "all") return state.project_tasks;
    return state.project_tasks.filter((t) => t.project_id === selectedProjectId);
  }, [state.project_tasks, selectedProjectId]);

  const activeProjects = state.projects.filter(
    (p) => p.status !== "Completed" && p.status !== "On Hold"
  ).length;
  const completedProjects = state.projects.filter(
    (p) => p.status === "Completed" || p.status === "Deployed"
  ).length;

  const openProjectForm = (proj?: Partial<Project>) => {
    const p = proj ?? {
      category: "Personal",
      status: "Development",
      start_date: todayKey,
      tech_stack: [],
      team_members: [],
    };
    setTechInput((p.tech_stack || []).join(", "));
    setTeamInput((p.team_members || []).join(", "));
    setProjectModal(p);
  };

  const saveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectModal?.name?.trim()) return;
    await upsertItem("projects", {
      id: projectModal.id || makeId(),
      name: projectModal.name.trim(),
      description: projectModal.description || "",
      category: projectModal.category || "Personal",
      tech_stack: techInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      github_url: projectModal.github_url || "",
      live_url: projectModal.live_url || "",
      start_date: projectModal.start_date || todayKey,
      deadline: projectModal.deadline || "",
      status: (projectModal.status as ProjectStatus) || "Development",
      team_members: teamInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      notes: projectModal.notes || "",
    });
    setProjectModal(null);
    showToast("Project saved", "success");
  };

  const saveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskModal?.title?.trim() || !taskModal.project_id) return;
    await upsertItem("project_tasks", {
      id: taskModal.id || makeId(),
      project_id: taskModal.project_id,
      title: taskModal.title.trim(),
      description: taskModal.description || "",
      kanban_status: (taskModal.kanban_status as KanbanStatus) || "To Do",
      priority: taskModal.priority || "Medium",
      due_date: taskModal.due_date || null,
      sort_order: state.project_tasks.length,
    });
    setTaskModal(null);
    showToast("Task saved", "success");
  };

  const moveKanbanTask = async (task: ProjectTask, nextStatus: KanbanStatus) => {
    await upsertItem("project_tasks", { ...task, kanban_status: nextStatus });
  };

  const fetchGitHubRepoStats = async (proj: Project) => {
    const match = proj.github_url.match(/github\.com\/([^/]+)\/([^/]+)/i);
    if (!match) {
      showToast("Enter a valid GitHub repository URL first", "error");
      return;
    }
    const owner = match[1];
    const repo = match[2].replace(/\.git$/, "");
    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
      if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
      const data = await res.json();
      setGithubStats((prev) => ({
        ...prev,
        [proj.id]: {
          stars: data.stargazers_count ?? 0,
          forks: data.forks_count ?? 0,
          updated: (data.pushed_at || "").slice(0, 10),
        },
      }));
      showToast(`Fetched GitHub stats for ${owner}/${repo}`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "GitHub fetch failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Management"
        subtitle="Personal, academic & engineering builds with Kanban workflow, milestones & GitHub repo sync"
        actions={
          <>
            <Button
              variant="secondary"
              disabled={state.projects.length === 0}
              onClick={() =>
                setTaskModal({
                  project_id:
                    selectedProjectId !== "all"
                      ? selectedProjectId
                      : state.projects[0]?.id || "",
                  kanban_status: "To Do",
                  priority: "Medium",
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Task
            </Button>
            <Button onClick={() => openProjectForm()}>
              <Plus className="h-3.5 w-3.5" /> New Project
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Active Projects"
          value={activeProjects}
          accent
          icon={<FolderKanban className="h-4 w-4" />}
        />
        <StatCard label="Deployed / Done" value={completedProjects} />
        <StatCard
          label="Open Kanban Tasks"
          value={
            state.project_tasks.filter((t) => t.kanban_status !== "Completed")
              .length
          }
        />
        <StatCard
          label="Milestones Done"
          value={`${
            state.project_milestones.filter((m) => m.is_completed).length
          } / ${state.project_milestones.length}`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: "board", label: "Kanban Board", count: filteredTasks.length },
            { id: "projects", label: "All Projects", count: state.projects.length },
            {
              id: "milestones",
              label: "Milestones",
              count: state.project_milestones.length,
            },
          ]}
        />
        <div className="w-60">
          <Select
            aria-label="Filter by Project"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value="all">All Projects</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {state.projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No Projects Created Yet"
          description="Create personal, academic, or open-source projects with tech stacks, GitHub links, Kanban tasks, and milestones."
          action={
            <Button onClick={() => openProjectForm()}>
              <Plus className="h-4 w-4" /> Create First Project
            </Button>
          }
        />
      ) : (
        <>
          {tab === "board" && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {KANBAN_COLS.map((col) => {
                const colTasks = filteredTasks.filter(
                  (t) => t.kanban_status === col
                );
                return (
                  <Card key={col} className="space-y-3 bg-surface/70">
                    <div className="flex items-center justify-between border-b border-subtle pb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        {col}
                      </span>
                      <Badge variant={col === "Completed" ? "accent" : "default"}>
                        {colTasks.length}
                      </Badge>
                    </div>
                    <div className="space-y-2.5 min-h-[140px]">
                      {colTasks.map((task) => (
                        <div
                          key={task.id}
                          className="rounded-lg border border-subtle bg-surface-2 p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium text-primary">
                              {task.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => deleteItem("project_tasks", task.id)}
                              className="text-muted hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <Badge>{projectMap.get(task.project_id)?.name}</Badge>
                            <Badge
                              variant={
                                task.priority === "Critical" ||
                                task.priority === "High"
                                  ? "danger"
                                  : "default"
                              }
                            >
                              {task.priority}
                            </Badge>
                            {task.due_date && (
                              <span className="font-mono text-muted">
                                {task.due_date}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <select
                              value={task.kanban_status}
                              onChange={(e) =>
                                moveKanbanTask(
                                  task,
                                  e.target.value as KanbanStatus
                                )
                              }
                              className="rounded border border-subtle bg-surface px-1.5 py-1 text-[11px]"
                              aria-label={`Move ${task.title}`}
                            >
                              {KANBAN_COLS.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => setTaskModal(task)}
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

          {tab === "projects" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {state.projects.map((p) => {
                const gh = githubStats[p.id];
                return (
                  <Card key={p.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="accent">{p.status}</Badge>
                          <Badge>{p.category}</Badge>
                        </div>
                        <h3 className="mt-1.5 text-base font-semibold">{p.name}</h3>
                        <p className="text-xs text-secondary mt-0.5">
                          {p.description || "No description"}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openProjectForm(p)}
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
                    </div>

                    {p.tech_stack.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {p.tech_stack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded bg-surface-2 border border-subtle px-2 py-0.5 text-[11px] font-mono text-secondary"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-subtle pt-3 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        {p.github_url && (
                          <a
                            href={p.github_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-secondary hover:text-accent"
                          >
                            <GitBranch className="h-3.5 w-3.5" /> Repo
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {p.live_url && (
                          <a
                            href={p.live_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-secondary hover:text-accent"
                          >
                            <Globe className="h-3.5 w-3.5" /> Live
                          </a>
                        )}
                        {gh && (
                          <span className="font-mono text-[11px] text-accent">
                            ★ {gh.stars} · Forks {gh.forks} · Pushed {gh.updated}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1.5">
                        {p.github_url && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => fetchGitHubRepoStats(p)}
                          >
                            <RefreshCw className="h-3 w-3" /> GitHub Stats
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setMilestoneModal({
                              project_id: p.id,
                              title: "",
                              due_date: todayKey,
                            })
                          }
                        >
                          + Milestone
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {tab === "milestones" && (
            <div className="space-y-3">
              {state.project_milestones.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  title="No Milestones Added"
                  description="Add milestones from any project card to track major deliverables."
                />
              ) : (
                state.project_milestones.map((m) => (
                  <Card
                    key={m.id}
                    className="flex items-center justify-between gap-3 p-3.5"
                  >
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={m.is_completed}
                        onChange={() =>
                          upsertItem("project_milestones", {
                            ...m,
                            is_completed: !m.is_completed,
                            completed_at: !m.is_completed
                              ? new Date().toISOString()
                              : null,
                          })
                        }
                        className="accent-[#a3e635]"
                      />
                      <div>
                        <div
                          className={`text-sm font-medium ${
                            m.is_completed ? "line-through text-muted" : ""
                          }`}
                        >
                          {m.title}
                        </div>
                        <div className="text-xs text-muted">
                          {projectMap.get(m.project_id)?.name} · Due{" "}
                          {m.due_date || "Flexible"}
                        </div>
                      </div>
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteItem("project_milestones", m.id)}
                      className="text-muted hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Card>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* Project Modal */}
      <Modal
        open={Boolean(projectModal)}
        onClose={() => setProjectModal(null)}
        title={projectModal?.id ? "Edit Project" : "New Project"}
        maxWidth="max-w-xl"
      >
        {projectModal && (
          <form onSubmit={saveProject} className="space-y-3">
            <Input
              label="Project Name"
              required
              value={projectModal.name || ""}
              onChange={(e) =>
                setProjectModal({ ...projectModal, name: e.target.value })
              }
            />
            <Textarea
              label="Description"
              value={projectModal.description || ""}
              onChange={(e) =>
                setProjectModal({
                  ...projectModal,
                  description: e.target.value,
                })
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Category"
                value={projectModal.category || "Personal"}
                onChange={(e) =>
                  setProjectModal({
                    ...projectModal,
                    category: e.target.value as Project["category"],
                  })
                }
              >
                <option value="Personal">Personal</option>
                <option value="Academic">Academic</option>
                <option value="Professional">Professional</option>
                <option value="Open Source">Open Source</option>
              </Select>
              <Select
                label="Status"
                value={projectModal.status || "Development"}
                onChange={(e) =>
                  setProjectModal({
                    ...projectModal,
                    status: e.target.value as ProjectStatus,
                  })
                }
              >
                {PROJECT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
            <Input
              label="Tech Stack (comma separated)"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              placeholder="Next.js, TypeScript, Supabase, Tailwind"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="GitHub Repository URL"
                value={projectModal.github_url || ""}
                onChange={(e) =>
                  setProjectModal({
                    ...projectModal,
                    github_url: e.target.value,
                  })
                }
              />
              <Input
                label="Live Deployment URL"
                value={projectModal.live_url || ""}
                onChange={(e) =>
                  setProjectModal({ ...projectModal, live_url: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start Date"
                type="date"
                value={projectModal.start_date || ""}
                onChange={(e) =>
                  setProjectModal({
                    ...projectModal,
                    start_date: e.target.value,
                  })
                }
              />
              <Input
                label="Deadline"
                type="date"
                value={projectModal.deadline || ""}
                onChange={(e) =>
                  setProjectModal({ ...projectModal, deadline: e.target.value })
                }
              />
            </div>
            <Input
              label="Team Members (comma separated)"
              value={teamInput}
              onChange={(e) => setTeamInput(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setProjectModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Project</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Task Modal */}
      <Modal
        open={Boolean(taskModal)}
        onClose={() => setTaskModal(null)}
        title={taskModal?.id ? "Edit Kanban Task" : "Add Project Task"}
      >
        {taskModal && (
          <form onSubmit={saveTask} className="space-y-3">
            <Select
              label="Project"
              required
              value={taskModal.project_id || ""}
              onChange={(e) =>
                setTaskModal({ ...taskModal, project_id: e.target.value })
              }
            >
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Input
              label="Task Title"
              required
              value={taskModal.title || ""}
              onChange={(e) =>
                setTaskModal({ ...taskModal, title: e.target.value })
              }
            />
            <div className="grid grid-cols-3 gap-3">
              <Select
                label="Column"
                value={taskModal.kanban_status || "To Do"}
                onChange={(e) =>
                  setTaskModal({
                    ...taskModal,
                    kanban_status: e.target.value as KanbanStatus,
                  })
                }
              >
                {KANBAN_COLS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Select
                label="Priority"
                value={taskModal.priority || "Medium"}
                onChange={(e) =>
                  setTaskModal({
                    ...taskModal,
                    priority: e.target.value as ProjectTask["priority"],
                  })
                }
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </Select>
              <Input
                label="Due Date"
                type="date"
                value={taskModal.due_date || ""}
                onChange={(e) =>
                  setTaskModal({ ...taskModal, due_date: e.target.value || null })
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setTaskModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Task</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Milestone Modal */}
      <Modal
        open={Boolean(milestoneModal)}
        onClose={() => setMilestoneModal(null)}
        title="Add Project Milestone"
      >
        {milestoneModal && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!milestoneModal.title.trim()) return;
              await upsertItem("project_milestones", {
                id: makeId(),
                project_id: milestoneModal.project_id,
                title: milestoneModal.title.trim(),
                due_date: milestoneModal.due_date || null,
                is_completed: false,
                completed_at: null,
                notes: "",
              });
              setMilestoneModal(null);
              showToast("Milestone added", "success");
            }}
            className="space-y-3"
          >
            <Input
              label="Milestone Title"
              required
              value={milestoneModal.title}
              onChange={(e) =>
                setMilestoneModal({ ...milestoneModal, title: e.target.value })
              }
              placeholder="v1.0 Production Deploy"
            />
            <Input
              label="Due Date"
              type="date"
              value={milestoneModal.due_date}
              onChange={(e) =>
                setMilestoneModal({
                  ...milestoneModal,
                  due_date: e.target.value,
                })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setMilestoneModal(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Add Milestone</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteItem("projects", confirmDeleteId);
        }}
        title="Delete Project"
        description="Delete this project? Associated tasks and milestones will also be disconnected."
      />
    </div>
  );
}

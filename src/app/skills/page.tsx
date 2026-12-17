"use client";

import React, { useMemo, useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Clock, Cpu, Edit3, Plus, Trash2 } from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import { roundTo, toLocalDateKey } from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import { ProficiencyLevel, Skill } from "@/types/os";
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
  Textarea,
} from "@/components/ui/primitives";

const PROFICIENCY_LABELS: Record<ProficiencyLevel, string> = {
  1: "1 · Beginner",
  2: "2 · Basic",
  3: "3 · Intermediate",
  4: "4 · Advanced",
  5: "5 · Professional",
};

export default function SkillsPage() {
  const {
    state,
    upsertItem,
    deleteItem,
    initializeStarterTemplates,
    showToast,
  } = usePersonalOS();

  const [skillModal, setSkillModal] = useState<Partial<Skill> | null>(null);
  const [logSkill, setLogSkill] = useState<Skill | null>(null);
  const [logForm, setLogForm] = useState({
    date: toLocalDateKey(),
    hours: 1,
    exercises_completed: 2,
    topics_covered: "",
    notes: "",
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const projectsPerSkill = useMemo(() => {
    const map = new Map<string, number>();
    for (const proj of state.projects) {
      for (const tech of proj.tech_stack) {
        const key = tech.trim().toLowerCase();
        map.set(key, (map.get(key) || 0) + 1);
      }
    }
    return map;
  }, [state.projects]);

  const radarData = useMemo(() => {
    return state.skills.slice(0, 12).map((s) => ({
      skill: s.name,
      current: s.current_proficiency,
      target: s.target_proficiency,
    }));
  }, [state.skills]);

  const totalHours = roundTo(
    state.skills.reduce((s, sk) => s + sk.learning_hours, 0),
    1
  );

  const saveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillModal?.name?.trim()) return;
    const item: Skill = {
      id: skillModal.id || makeId(),
      name: skillModal.name.trim(),
      category: skillModal.category || "Language",
      current_proficiency: (skillModal.current_proficiency as ProficiencyLevel) || 1,
      target_proficiency: (skillModal.target_proficiency as ProficiencyLevel) || 4,
      learning_hours: Number(skillModal.learning_hours ?? 0),
      topics_completed: Number(skillModal.topics_completed ?? 0),
      practice_exercises: Number(skillModal.practice_exercises ?? 0),
      last_practiced_date: skillModal.last_practiced_date || null,
      resources: skillModal.resources || "",
      notes: skillModal.notes || "",
    };
    await upsertItem("skills", item);
    setSkillModal(null);
    showToast("Skill saved", "success");
  };

  // Logging hours updates hours, exercises, and last practiced date —
  // intentionally DOES NOT auto-increase current_proficiency!
  const submitPracticeLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logSkill) return;
    await upsertItem("skill_logs", {
      id: makeId(),
      skill_id: logSkill.id,
      date: logForm.date,
      hours: Number(logForm.hours),
      exercises_completed: Number(logForm.exercises_completed),
      topics_covered: logForm.topics_covered,
      notes: logForm.notes,
    });
    await upsertItem("skills", {
      ...logSkill,
      learning_hours: roundTo(logSkill.learning_hours + Number(logForm.hours), 2),
      practice_exercises:
        logSkill.practice_exercises + Number(logForm.exercises_completed),
      topics_completed:
        logSkill.topics_completed + (logForm.topics_covered.trim() ? 1 : 0),
      last_practiced_date: logForm.date,
    });
    setLogSkill(null);
    showToast(
      "Practice logged. Proficiency remains manual until you explicitly upgrade it.",
      "success"
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programming Skills Tracker"
        subtitle="1–5 mastery progression, radar telemetry, practice logs & project linkages"
        actions={
          <Button
            onClick={() =>
              setSkillModal({
                category: "Language",
                current_proficiency: 1,
                target_proficiency: 4,
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add Skill
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Tracked Skills"
          value={state.skills.length}
          icon={<Cpu className="h-4 w-4" />}
        />
        <StatCard
          label="Total Practice Hours"
          value={`${totalHours}h`}
          accent
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Intermediate+ (Lv 3+)"
          value={state.skills.filter((s) => s.current_proficiency >= 3).length}
        />
        <StatCard
          label="Target Reached"
          value={
            state.skills.filter(
              (s) => s.current_proficiency >= s.target_proficiency
            ).length
          }
        />
      </div>

      {state.skills.length === 0 ? (
        <EmptyState
          icon={<Cpu className="h-5 w-5" />}
          title="No Programming Skills Configured"
          description="Load the 16 suggested skills (Python, C++, JS, React, Node.js, SQL, NumPy, Pandas, ML/DL) or add custom skills."
          action={
            <Button onClick={initializeStarterTemplates}>
              Load Suggested Skills
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Radar Chart */}
          <Card className="xl:col-span-5 space-y-3">
            <div>
              <h2 className="text-sm font-semibold">Skill Proficiency Radar</h2>
              <p className="text-xs text-muted">
                Current vs target proficiency (scale 1–5; never auto-inflated by hours)
              </p>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis
                    dataKey="skill"
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                  />
                  <PolarRadiusAxis
                    domain={[0, 5]}
                    tick={{ fill: "#71717a", fontSize: 10 }}
                  />
                  <Radar
                    name="Target"
                    dataKey="target"
                    stroke="#38bdf8"
                    fill="#38bdf8"
                    fillOpacity={0.12}
                  />
                  <Radar
                    name="Current"
                    dataKey="current"
                    stroke="#a3e635"
                    fill="#a3e635"
                    fillOpacity={0.35}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101014",
                      borderColor: "rgba(255,255,255,0.14)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Skill Cards */}
          <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-3">
            {state.skills.map((skill) => {
              const linkedProjects =
                projectsPerSkill.get(skill.name.toLowerCase()) || 0;
              return (
                <Card key={skill.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge>{skill.category}</Badge>
                      <h3 className="mt-1 text-sm font-semibold">
                        {skill.name}
                      </h3>
                      <p className="text-[11px] text-muted">
                        {PROFICIENCY_LABELS[skill.current_proficiency]} → Target{" "}
                        {skill.target_proficiency}/5
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSkillModal(skill)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(skill.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                      </Button>
                    </div>
                  </div>

                  <ProgressBar
                    value={skill.current_proficiency}
                    max={5}
                  />

                  <div className="grid grid-cols-3 gap-2 text-[11px] text-secondary font-mono">
                    <div className="rounded bg-surface-2 px-2 py-1.5">
                      <div className="text-muted font-sans">Hours</div>
                      <div>{skill.learning_hours}h</div>
                    </div>
                    <div className="rounded bg-surface-2 px-2 py-1.5">
                      <div className="text-muted font-sans">Exercises</div>
                      <div>{skill.practice_exercises}</div>
                    </div>
                    <div className="rounded bg-surface-2 px-2 py-1.5">
                      <div className="text-muted font-sans">Projects</div>
                      <div>{linkedProjects}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-subtle text-[11px]">
                    <span className="text-muted">
                      Last: {skill.last_practiced_date || "Never"}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setLogSkill(skill);
                        setLogForm({
                          date: toLocalDateKey(),
                          hours: 1,
                          exercises_completed: 2,
                          topics_covered: "",
                          notes: "",
                        });
                      }}
                    >
                      + Log Practice
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Skill Modal */}
      <Modal
        open={Boolean(skillModal)}
        onClose={() => setSkillModal(null)}
        title={skillModal?.id ? "Edit Skill" : "Add Technical Skill"}
      >
        {skillModal && (
          <form onSubmit={saveSkill} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Skill Name"
                required
                value={skillModal.name || ""}
                onChange={(e) =>
                  setSkillModal({ ...skillModal, name: e.target.value })
                }
                placeholder="PyTorch"
              />
              <Input
                label="Category"
                value={skillModal.category || "Data & AI"}
                onChange={(e) =>
                  setSkillModal({ ...skillModal, category: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Current Proficiency (Manual)"
                value={skillModal.current_proficiency ?? 1}
                onChange={(e) =>
                  setSkillModal({
                    ...skillModal,
                    current_proficiency: Number(e.target.value) as ProficiencyLevel,
                  })
                }
              >
                {([1, 2, 3, 4, 5] as ProficiencyLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {PROFICIENCY_LABELS[lvl]}
                  </option>
                ))}
              </Select>
              <Select
                label="Target Proficiency"
                value={skillModal.target_proficiency ?? 4}
                onChange={(e) =>
                  setSkillModal({
                    ...skillModal,
                    target_proficiency: Number(e.target.value) as ProficiencyLevel,
                  })
                }
              >
                {([1, 2, 3, 4, 5] as ProficiencyLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {PROFICIENCY_LABELS[lvl]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Learning Hours"
                type="number"
                step="0.5"
                value={skillModal.learning_hours ?? 0}
                onChange={(e) =>
                  setSkillModal({
                    ...skillModal,
                    learning_hours: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Topics Done"
                type="number"
                value={skillModal.topics_completed ?? 0}
                onChange={(e) =>
                  setSkillModal({
                    ...skillModal,
                    topics_completed: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Exercises"
                type="number"
                value={skillModal.practice_exercises ?? 0}
                onChange={(e) =>
                  setSkillModal({
                    ...skillModal,
                    practice_exercises: Number(e.target.value),
                  })
                }
              />
            </div>
            <Input
              label="Learning Resources"
              value={skillModal.resources || ""}
              onChange={(e) =>
                setSkillModal({ ...skillModal, resources: e.target.value })
              }
            />
            <Textarea
              label="Notes"
              value={skillModal.notes || ""}
              onChange={(e) =>
                setSkillModal({ ...skillModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setSkillModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Skill</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Log Practice Modal */}
      <Modal
        open={Boolean(logSkill)}
        onClose={() => setLogSkill(null)}
        title={`Log Practice — ${logSkill?.name}`}
      >
        {logSkill && (
          <form onSubmit={submitPracticeLog} className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Date"
                type="date"
                value={logForm.date}
                onChange={(e) => setLogForm({ ...logForm, date: e.target.value })}
              />
              <Input
                label="Hours"
                type="number"
                step="0.25"
                min={0.25}
                value={logForm.hours}
                onChange={(e) =>
                  setLogForm({ ...logForm, hours: Number(e.target.value) })
                }
              />
              <Input
                label="Exercises"
                type="number"
                min={0}
                value={logForm.exercises_completed}
                onChange={(e) =>
                  setLogForm({
                    ...logForm,
                    exercises_completed: Number(e.target.value),
                  })
                }
              />
            </div>
            <Input
              label="Topics Covered"
              value={logForm.topics_covered}
              onChange={(e) =>
                setLogForm({ ...logForm, topics_covered: e.target.value })
              }
            />
            <Textarea
              label="Practice Notes"
              value={logForm.notes}
              onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setLogSkill(null)}>
                Cancel
              </Button>
              <Button type="submit">Log Practice</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteItem("skills", confirmDeleteId);
        }}
        title="Delete Skill"
        description="Remove this skill and stop tracking it? This cannot be undone."
      />
    </div>
  );
}

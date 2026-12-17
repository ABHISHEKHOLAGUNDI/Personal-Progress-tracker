"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckSquare,
  Code2,
  Cpu,
  Dumbbell,
  FolderKanban,
  GraduationCap,
  Search,
  StickyNote,
  Utensils,
  X,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";

interface SearchResultItem {
  id: string;
  type:
    | "Subject"
    | "DSA Question"
    | "Course"
    | "Project"
    | "Skill"
    | "Task"
    | "Exercise"
    | "Food"
    | "Note";
  title: string;
  subtitle: string;
  href: string;
}

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { state } = usePersonalOS();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const all: SearchResultItem[] = [];

    for (const s of state.subjects) {
      all.push({
        id: `subj-${s.id}`,
        type: "Subject",
        title: s.name,
        subtitle: `${s.code || "Subject"} · ${s.faculty || "College"}`,
        href: "/academics",
      });
      if (s.notes) {
        all.push({
          id: `subj-note-${s.id}`,
          type: "Note",
          title: `${s.name} Notes`,
          subtitle: s.notes.slice(0, 80),
          href: "/academics",
        });
      }
    }

    for (const p of state.leetcode_problems) {
      all.push({
        id: `dsa-${p.id}`,
        type: "DSA Question",
        title: p.problem_number ? `#${p.problem_number} ${p.title}` : p.title,
        subtitle: `${p.platform} · ${p.difficulty} · ${p.topic_name} · ${p.status}`,
        href: "/dsa",
      });
      if (p.personal_notes) {
        all.push({
          id: `dsa-note-${p.id}`,
          type: "Note",
          title: `${p.title} (DSA Note)`,
          subtitle: p.personal_notes.slice(0, 80),
          href: "/dsa",
        });
      }
    }

    for (const c of state.learning_courses) {
      all.push({
        id: `course-${c.id}`,
        type: "Course",
        title: c.name,
        subtitle: `${c.platform} · ${c.instructor || "Online Course"}`,
        href: "/courses",
      });
    }

    for (const proj of state.projects) {
      all.push({
        id: `proj-${proj.id}`,
        type: "Project",
        title: proj.name,
        subtitle: `${proj.category} · ${proj.status} · ${proj.tech_stack.join(", ")}`,
        href: "/projects",
      });
    }

    for (const sk of state.skills) {
      all.push({
        id: `skill-${sk.id}`,
        type: "Skill",
        title: sk.name,
        subtitle: `${sk.category} · Level ${sk.current_proficiency}/5`,
        href: "/skills",
      });
    }

    for (const t of state.tasks) {
      all.push({
        id: `task-${t.id}`,
        type: "Task",
        title: t.title,
        subtitle: `${t.category} · ${t.priority} · ${t.is_completed ? "Done" : "Pending"}`,
        href: "/productivity",
      });
    }

    for (const ex of state.exercises) {
      all.push({
        id: `ex-${ex.id}`,
        type: "Exercise",
        title: ex.name,
        subtitle: `${ex.muscle_group} · ${ex.equipment}`,
        href: "/workouts",
      });
    }

    for (const f of state.food_items) {
      all.push({
        id: `food-${f.id}`,
        type: "Food",
        title: f.name,
        subtitle: `${f.preparation_state.toUpperCase()} · ${f.calories} kcal / ${f.serving_label}`,
        href: "/nutrition",
      });
    }

    if (!q) return all.slice(0, 14);
    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [state, query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(results.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && results[selectedIndex]) {
        e.preventDefault();
        router.push(results[selectedIndex].href);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, results, selectedIndex, router, onClose]);

  if (!open) return null;

  const iconForType = (type: SearchResultItem["type"]) => {
    switch (type) {
      case "Subject":
        return <GraduationCap className="h-4 w-4 text-accent" />;
      case "DSA Question":
        return <Code2 className="h-4 w-4 text-emerald-400" />;
      case "Course":
        return <BookOpen className="h-4 w-4 text-sky-400" />;
      case "Project":
        return <FolderKanban className="h-4 w-4 text-purple-400" />;
      case "Skill":
        return <Cpu className="h-4 w-4 text-amber-400" />;
      case "Task":
        return <CheckSquare className="h-4 w-4 text-accent" />;
      case "Exercise":
        return <Dumbbell className="h-4 w-4 text-orange-400" />;
      case "Food":
        return <Utensils className="h-4 w-4 text-lime-400" />;
      case "Note":
        return <StickyNote className="h-4 w-4 text-yellow-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm animate-enter">
      <div className="w-full max-w-2xl rounded-2xl border border-strong bg-surface shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-subtle px-4 py-3">
          <Search className="h-4 w-4 text-muted shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search subjects, DSA questions, courses, projects, skills, tasks, exercises, foods, notes..."
            className="w-full bg-transparent text-sm text-primary placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted hover:text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-white/[0.04]">
          {results.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted">
              No matching records found across your Personal OS modules.
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  router.push(item.href);
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                  idx === selectedIndex ? "bg-surface-2" : "hover-surface"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 border border-subtle">
                    {iconForType(item.type)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-primary">
                      {item.title}
                    </div>
                    <div className="truncate text-xs text-muted">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded border border-subtle bg-surface-2 px-2 py-0.5 text-[10px] font-medium text-secondary">
                  {item.type}
                </span>
              </button>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-subtle bg-surface-2/60 px-4 py-2 text-[11px] text-muted">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span className="font-mono">PERSONAL OS SEARCH</span>
        </div>
      </div>
    </div>
  );
}

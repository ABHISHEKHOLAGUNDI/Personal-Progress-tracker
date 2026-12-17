"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Cloud,
  CloudUpload,
  Download,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import { toLocalDateKey } from "@/lib/calculations";
import { PersonalOSState } from "@/types/os";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  Input,
  PageHeader,
  Select,
} from "@/components/ui/primitives";

function toCSV(rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return "";
  const headers = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );
  const esc = (val: unknown) => {
    const s =
      val === null || val === undefined
        ? ""
        : typeof val === "object"
        ? JSON.stringify(val)
        : String(val);
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ].join("\n");
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SettingsPage() {
  const {
    state,
    user,
    supabaseConfigured,
    syncMode,
    syncError,
    updateProfile,
    initializeStarterTemplates,
    importFullBackup,
    resetAllData,
    pushLocalToCloud,
    refreshFromCloud,
    signOut,
    showToast,
  } = usePersonalOS();

  const [profileForm, setProfileForm] = useState({
    full_name: state.profile.full_name,
    target_role: state.profile.target_role,
    default_attendance_threshold: state.profile.default_attendance_threshold,
    daily_study_goal_hours: state.profile.daily_study_goal_hours,
    daily_learning_goal_hours: state.profile.daily_learning_goal_hours,
    theme: state.profile.theme,
  });

  const [pendingRestore, setPendingRestore] = useState<PersonalOSState | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);

  const todayKey = toLocalDateKey();

  const exportFullJSON = () => {
    downloadFile(
      JSON.stringify(state, null, 2),
      `personal-os-backup-${todayKey}.json`,
      "application/json"
    );
    showToast("Full JSON backup downloaded", "success");
  };

  const exportModuleCSV = (
    name: string,
    rows: Array<Record<string, unknown>>
  ) => {
    if (rows.length === 0) {
      showToast(`No ${name} records to export`, "info");
      return;
    }
    downloadFile(
      toCSV(rows),
      `personal-os-${name}-${todayKey}.csv`,
      "text/csv;charset=utf-8"
    );
    showToast(`Exported ${rows.length} ${name} rows to CSV`, "success");
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PersonalOSState;
      if (!parsed || typeof parsed !== "object" || !parsed.profile) {
        throw new Error("Invalid PERSONAL OS backup JSON structure");
      }
      setPendingRestore(parsed);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to parse backup file",
        "error"
      );
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Settings, Cloud Sync & Backup"
        subtitle="Profile preferences, Supabase PostgreSQL connection, JSON/CSV exports & restore"
      />

      {/* Profile & Preferences */}
      <Card className="space-y-4">
        <h2 className="text-sm font-semibold">Personal Profile & Preferences</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await updateProfile(profileForm);
            showToast("Profile settings saved", "success");
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name"
              value={profileForm.full_name}
              onChange={(e) =>
                setProfileForm({ ...profileForm, full_name: e.target.value })
              }
            />
            <Input
              label="Target Role / Focus"
              value={profileForm.target_role}
              onChange={(e) =>
                setProfileForm({ ...profileForm, target_role: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Default Attendance %"
              type="number"
              min={0}
              max={100}
              value={profileForm.default_attendance_threshold}
              onChange={(e) =>
                setProfileForm({
                  ...profileForm,
                  default_attendance_threshold: Number(e.target.value),
                })
              }
            />
            <Input
              label="Daily Study Goal (h)"
              type="number"
              step="0.5"
              value={profileForm.daily_study_goal_hours}
              onChange={(e) =>
                setProfileForm({
                  ...profileForm,
                  daily_study_goal_hours: Number(e.target.value),
                })
              }
            />
            <Input
              label="Daily Learning Goal (h)"
              type="number"
              step="0.5"
              value={profileForm.daily_learning_goal_hours}
              onChange={(e) =>
                setProfileForm({
                  ...profileForm,
                  daily_learning_goal_hours: Number(e.target.value),
                })
              }
            />
            <Select
              label="Theme"
              value={profileForm.theme}
              onChange={(e) =>
                setProfileForm({
                  ...profileForm,
                  theme: e.target.value as "dark" | "light",
                })
              }
            >
              <option value="dark">Dark Mode (Default)</option>
              <option value="light">Light Mode</option>
            </Select>
          </div>
          <div className="flex justify-end pt-1">
            <Button type="submit">Save Preferences</Button>
          </div>
        </form>
      </Card>

      {/* Supabase Cloud Persistence */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold">
              Supabase Database & Vercel Deployment
            </h2>
          </div>
          <Badge
            variant={
              syncMode === "cloud-synced"
                ? "accent"
                : syncMode === "error"
                ? "danger"
                : "warning"
            }
          >
            {syncMode}
          </Badge>
        </div>

        {!supabaseConfigured ? (
          <div className="space-y-2 text-xs text-secondary">
            <p>
              Supabase environment variables are not configured yet, so PERSONAL OS is running in local browser persistence mode. To deploy with Supabase on Vercel:
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Create a free Supabase project and run the SQL migrations in <code className="font-mono text-accent">supabase/migrations/</code>.</li>
              <li>Set <code className="font-mono text-accent">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="font-mono text-accent">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code className="font-mono">.env.local</code> and Vercel Environment Variables.</li>
              <li>Sign in via <Link href="/auth" className="text-accent underline">/auth</Link> and click &ldquo;Push Local Data to Supabase&rdquo;.</li>
            </ol>
          </div>
        ) : user ? (
          <div className="space-y-3">
            <p className="text-xs text-secondary">
              Signed in as <strong className="text-primary">{user.email}</strong>. Every create, edit, and delete syncs automatically to your Supabase PostgreSQL tables with Row-Level Security.
            </p>
            {syncError && (
              <p className="text-xs text-rose-400">Last sync notice: {syncError}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={refreshFromCloud}>
                <RefreshCw className="h-3.5 w-3.5" /> Pull from Supabase
              </Button>
              <Button size="sm" onClick={pushLocalToCloud}>
                <CloudUpload className="h-3.5 w-3.5" /> Push Local Data to Supabase
              </Button>
              <Button size="sm" variant="danger" onClick={signOut}>
                Sign Out
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-xs text-secondary">
              Supabase is configured! Sign in to enable real-time cloud persistence.
            </p>
            <Link href="/auth">
              <Button size="sm">Sign In to Supabase</Button>
            </Link>
          </div>
        )}
      </Card>

      {/* Backup, Export & Restore */}
      <Card className="space-y-4">
        <h2 className="text-sm font-semibold">Full Backup, Export & Restore</h2>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportFullJSON}>
            <Download className="h-3.5 w-3.5" /> Export Full JSON Backup
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              exportModuleCSV(
                "dsa-problems",
                state.leetcode_problems as unknown as Array<
                  Record<string, unknown>
                >
              )
            }
          >
            Export DSA CSV
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              exportModuleCSV(
                "attendance",
                state.attendance_records as unknown as Array<
                  Record<string, unknown>
                >
              )
            }
          >
            Export Attendance CSV
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              exportModuleCSV(
                "nutrition",
                state.meal_entries as unknown as Array<Record<string, unknown>>
              )
            }
          >
            Export Nutrition CSV
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              exportModuleCSV(
                "workouts",
                state.workouts as unknown as Array<Record<string, unknown>>
              )
            }
          >
            Export Workouts CSV
          </Button>
        </div>

        <div className="border-t border-subtle pt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium">Restore from JSON Backup</div>
            <div className="text-[11px] text-muted">
              Replaces current workspace state with a previously exported PERSONAL OS JSON file.
            </div>
          </div>
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-surface-2 px-3 py-2 text-xs font-medium cursor-pointer hover-surface">
            <Upload className="h-3.5 w-3.5 text-accent" />
            <span>Choose Backup JSON</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFile}
              className="hidden"
            />
          </label>
        </div>
      </Card>

      {/* Starter Templates & Destructive Reset */}
      <Card className="space-y-4 border-rose-500/20">
        <h2 className="text-sm font-semibold">Workspace Templates & Reset</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" onClick={initializeStarterTemplates}>
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Ensure Starter Templates Loaded
          </Button>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            <ShieldAlert className="h-3.5 w-3.5" />
            Clear Local Workspace Data
          </Button>
        </div>
      </Card>

      <ConfirmModal
        open={Boolean(pendingRestore)}
        onClose={() => setPendingRestore(null)}
        onConfirm={() => {
          if (pendingRestore) importFullBackup(pendingRestore);
        }}
        title="Confirm Backup Restore"
        description="Restoring this JSON backup will overwrite your current local workspace and sync restored records to Supabase if signed in. Continue?"
        confirmLabel="Restore Backup"
      />

      <ConfirmModal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetAllData}
        title="Clear All Local Data"
        description="This will erase all locally stored subjects, DSA logs, workouts, meals, and tasks. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, Clear All Data"
      />
    </div>
  );
}

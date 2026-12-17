"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  deleteTableRowsFromSupabase,
  fetchFullStateFromSupabase,
  OSArrayTable,
  pushFullStateToSupabase,
  upsertTableRowsToSupabase,
} from "@/lib/supabase/sync";
import {
  applyStarterTemplates,
  createEmptyOSState,
  makeId,
} from "@/lib/starter-templates";
import {
  CodingGoals,
  NutritionGoals,
  PersonalOSState,
  ProgressPhoto,
  UserProfile,
} from "@/types/os";

const LOCAL_STORAGE_KEY = "personal_os_state_v1";

export type SyncMode = "local" | "cloud-ready" | "cloud-synced" | "syncing" | "error";

interface OSContextValue {
  state: PersonalOSState;
  loading: boolean;
  syncMode: SyncMode;
  syncError: string | null;
  supabaseConfigured: boolean;
  user: User | null;
  toast: { message: string; type: "success" | "error" | "info" } | null;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  clearToast: () => void;

  // Auth & Cloud Actions
  refreshFromCloud: () => Promise<void>;
  pushLocalToCloud: () => Promise<void>;
  signOut: () => Promise<void>;

  // Generic CRUD Actions
  upsertItem: <K extends OSArrayTable>(
    table: K,
    item: PersonalOSState[K][number]
  ) => Promise<void>;
  upsertMany: <K extends OSArrayTable>(
    table: K,
    items: PersonalOSState[K][number][]
  ) => Promise<void>;
  deleteItem: <K extends OSArrayTable>(table: K, id: string) => Promise<void>;
  deleteMany: <K extends OSArrayTable>(table: K, ids: string[]) => Promise<void>;

  // Singleton Updates
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  updateCodingGoals: (patch: Partial<CodingGoals>) => Promise<void>;
  updateNutritionGoals: (patch: Partial<NutritionGoals>) => Promise<void>;

  // Templates, Backup & Storage
  initializeStarterTemplates: () => Promise<void>;
  importFullBackup: (incoming: PersonalOSState) => Promise<void>;
  resetAllData: () => Promise<void>;
  uploadProgressPhoto: (
    file: File,
    date: string,
    poseLabel: string,
    notes: string
  ) => Promise<void>;
  deleteProgressPhoto: (photo: ProgressPhoto) => Promise<void>;
}

const OSContext = createContext<OSContextValue | null>(null);

function readLocalState(): PersonalOSState {
  if (typeof window === "undefined") return createEmptyOSState();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createEmptyOSState();
    const parsed = JSON.parse(raw) as Partial<PersonalOSState>;
    const empty = createEmptyOSState();
    return {
      ...empty,
      ...parsed,
      profile: { ...empty.profile, ...(parsed.profile ?? {}) },
      coding_goals: { ...empty.coding_goals, ...(parsed.coding_goals ?? {}) },
      nutrition_goals: {
        ...empty.nutrition_goals,
        ...(parsed.nutrition_goals ?? {}),
      },
    };
  } catch {
    return createEmptyOSState();
  }
}

function writeLocalState(state: PersonalOSState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota gracefully
  }
}

export function PersonalOSProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersonalOSState>(() => createEmptyOSState());
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [syncMode, setSyncMode] = useState<SyncMode>("local");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  const supabaseConfigured = isSupabaseConfigured();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "info") => {
      setToast({ message, type });
    },
    []
  );

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  // Apply dark / light theme class
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (state.profile.theme === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
    } else {
      root.classList.remove("light");
      root.classList.add("dark");
    }
  }, [state.profile.theme]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    const local = readLocalState();

    if (!supabase) {
      setState(local);
      setSyncMode("local");
      setLoading(false);
      return;
    }

    try {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      setUser(authUser);

      if (authUser) {
        setSyncMode("syncing");
        const cloud = await fetchFullStateFromSupabase(supabase, authUser.id);
        setState(cloud);
        writeLocalState(cloud);
        setSyncMode("cloud-synced");
        setSyncError(null);
      } else {
        setState(local);
        setSyncMode("cloud-ready");
      }
    } catch (err) {
      setState(local);
      setSyncMode("error");
      setSyncError(err instanceof Error ? err.message : "Failed to load from Supabase");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadInitial();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadInitial();
      } else {
        setSyncMode("cloud-ready");
      }
    });
    return () => subscription.unsubscribe();
  }, [supabase, loadInitial]);

  const refreshFromCloud = useCallback(async () => {
    if (!supabase || !user) return;
    setSyncMode("syncing");
    try {
      const cloud = await fetchFullStateFromSupabase(supabase, user.id);
      setState(cloud);
      writeLocalState(cloud);
      setSyncMode("cloud-synced");
      setSyncError(null);
      showToast("Synced latest data from Supabase", "success");
    } catch (err) {
      setSyncMode("error");
      const msg = err instanceof Error ? err.message : "Sync failed";
      setSyncError(msg);
      showToast(msg, "error");
    }
  }, [supabase, user, showToast]);

  const pushLocalToCloud = useCallback(async () => {
    if (!supabase || !user) {
      showToast("Sign in to Supabase first to push data", "error");
      return;
    }
    setSyncMode("syncing");
    const errors = await pushFullStateToSupabase(supabase, user.id, state);
    if (errors.length > 0) {
      setSyncMode("error");
      setSyncError(errors[0]);
      showToast(`Sync completed with warning: ${errors[0]}`, "error");
    } else {
      setSyncMode("cloud-synced");
      setSyncError(null);
      showToast("All local data synced to Supabase", "success");
    }
  }, [supabase, user, state, showToast]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setSyncMode("cloud-ready");
    showToast("Signed out", "info");
  }, [supabase, showToast]);

  const upsertItem = useCallback(
    async <K extends OSArrayTable>(table: K, item: PersonalOSState[K][number]) => {
      setState((prev) => {
        const list = prev[table] as Array<{ id: string }>;
        const exists = list.some((x) => x.id === (item as { id: string }).id);
        const nextList = exists
          ? list.map((x) =>
              x.id === (item as { id: string }).id ? item : x
            )
          : [item, ...list];
        const next = { ...prev, [table]: nextList };
        writeLocalState(next);
        return next;
      });

      if (supabase && user) {
        const { error } = await upsertTableRowsToSupabase(
          supabase,
          user.id,
          table,
          [item as unknown as Record<string, unknown>]
        );
        if (error) {
          setSyncMode("error");
          setSyncError(error.message);
          showToast(`Supabase sync error (${table}): ${error.message}`, "error");
        } else {
          setSyncMode("cloud-synced");
        }
      }
    },
    [supabase, user, showToast]
  );

  const upsertMany = useCallback(
    async <K extends OSArrayTable>(
      table: K,
      items: PersonalOSState[K][number][]
    ) => {
      if (items.length === 0) return;
      setState((prev) => {
        const map = new Map<string, PersonalOSState[K][number]>();
        for (const existing of prev[table]) {
          map.set((existing as { id: string }).id, existing);
        }
        for (const incoming of items) {
          map.set((incoming as { id: string }).id, incoming);
        }
        const next = { ...prev, [table]: Array.from(map.values()) };
        writeLocalState(next);
        return next;
      });

      if (supabase && user) {
        const { error } = await upsertTableRowsToSupabase(
          supabase,
          user.id,
          table,
          items as unknown as Record<string, unknown>[]
        );
        if (error) {
          setSyncMode("error");
          setSyncError(error.message);
          showToast(`Supabase sync error (${table}): ${error.message}`, "error");
        } else {
          setSyncMode("cloud-synced");
        }
      }
    },
    [supabase, user, showToast]
  );

  const deleteItem = useCallback(
    async <K extends OSArrayTable>(table: K, id: string) => {
      setState((prev) => {
        const nextList = (prev[table] as Array<{ id: string }>).filter(
          (x) => x.id !== id
        );
        const next = { ...prev, [table]: nextList };
        writeLocalState(next);
        return next;
      });

      if (supabase && user) {
        const { error } = await deleteTableRowsFromSupabase(
          supabase,
          user.id,
          table,
          [id]
        );
        if (error) {
          setSyncMode("error");
          setSyncError(error.message);
          showToast(`Delete sync error (${table}): ${error.message}`, "error");
        }
      }
    },
    [supabase, user, showToast]
  );

  const deleteMany = useCallback(
    async <K extends OSArrayTable>(table: K, ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setState((prev) => {
        const nextList = (prev[table] as Array<{ id: string }>).filter(
          (x) => !idSet.has(x.id)
        );
        const next = { ...prev, [table]: nextList };
        writeLocalState(next);
        return next;
      });

      if (supabase && user) {
        const { error } = await deleteTableRowsFromSupabase(
          supabase,
          user.id,
          table,
          ids
        );
        if (error) {
          setSyncMode("error");
          setSyncError(error.message);
          showToast(`Delete sync error (${table}): ${error.message}`, "error");
        }
      }
    },
    [supabase, user, showToast]
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      let updatedProfile: UserProfile | null = null;
      setState((prev) => {
        updatedProfile = { ...prev.profile, ...patch };
        const next = { ...prev, profile: updatedProfile };
        writeLocalState(next);
        return next;
      });

      if (supabase && user && updatedProfile) {
        const p = updatedProfile as UserProfile;
        const { error } = await supabase.from("profiles").upsert(
          {
            id: user.id,
            full_name: p.full_name,
            email: p.email || user.email || null,
            target_role: p.target_role,
            default_attendance_threshold: p.default_attendance_threshold,
            theme: p.theme,
            dashboard_layout: p.dashboard_layout,
            onboarding_completed: p.onboarding_completed,
            daily_study_goal_hours: p.daily_study_goal_hours,
            daily_learning_goal_hours: p.daily_learning_goal_hours,
          },
          { onConflict: "id" }
        );
        if (error) showToast(`Profile sync error: ${error.message}`, "error");
      }
    },
    [supabase, user, showToast]
  );

  const updateCodingGoals = useCallback(
    async (patch: Partial<CodingGoals>) => {
      let updated: CodingGoals | null = null;
      setState((prev) => {
        updated = { ...prev.coding_goals, ...patch };
        const next = { ...prev, coding_goals: updated };
        writeLocalState(next);
        return next;
      });

      if (supabase && user && updated) {
        const { error } = await supabase
          .from("coding_goals")
          .upsert({ user_id: user.id, ...(updated as CodingGoals) }, { onConflict: "user_id" });
        if (error) showToast(`Coding goals sync error: ${error.message}`, "error");
      }
    },
    [supabase, user, showToast]
  );

  const updateNutritionGoals = useCallback(
    async (patch: Partial<NutritionGoals>) => {
      let updated: NutritionGoals | null = null;
      setState((prev) => {
        updated = { ...prev.nutrition_goals, ...patch };
        const next = { ...prev, nutrition_goals: updated };
        writeLocalState(next);
        return next;
      });

      if (supabase && user && updated) {
        const { error } = await supabase
          .from("nutrition_goals")
          .upsert(
            { user_id: user.id, ...(updated as NutritionGoals) },
            { onConflict: "user_id" }
          );
        if (error) showToast(`Nutrition goals sync error: ${error.message}`, "error");
      }
    },
    [supabase, user, showToast]
  );

  const initializeStarterTemplates = useCallback(async () => {
    const templated = applyStarterTemplates(state);
    setState(templated);
    writeLocalState(templated);

    if (supabase && user) {
      setSyncMode("syncing");
      const errs = await pushFullStateToSupabase(supabase, user.id, templated);
      if (errs.length > 0) {
        setSyncMode("error");
        showToast(`Templates saved locally; cloud warning: ${errs[0]}`, "error");
        return;
      }
      setSyncMode("cloud-synced");
    }
    showToast("Starter templates initialized cleanly", "success");
  }, [state, supabase, user, showToast]);

  const importFullBackup = useCallback(
    async (incoming: PersonalOSState) => {
      const empty = createEmptyOSState();
      const merged: PersonalOSState = {
        ...empty,
        ...incoming,
        profile: { ...empty.profile, ...(incoming.profile ?? {}) },
        coding_goals: { ...empty.coding_goals, ...(incoming.coding_goals ?? {}) },
        nutrition_goals: {
          ...empty.nutrition_goals,
          ...(incoming.nutrition_goals ?? {}),
        },
      };
      setState(merged);
      writeLocalState(merged);

      if (supabase && user) {
        setSyncMode("syncing");
        const errs = await pushFullStateToSupabase(supabase, user.id, merged);
        if (errs.length > 0) {
          setSyncMode("error");
          showToast(`Restored locally; cloud warning: ${errs[0]}`, "error");
          return;
        }
        setSyncMode("cloud-synced");
      }
      showToast("Full backup restored successfully", "success");
    },
    [supabase, user, showToast]
  );

  const resetAllData = useCallback(async () => {
    const empty = createEmptyOSState();
    setState(empty);
    writeLocalState(empty);
    showToast("All local workspace data cleared", "info");
  }, [showToast]);

  const uploadProgressPhoto = useCallback(
    async (file: File, date: string, poseLabel: string, notes: string) => {
      const photoId = makeId();

      if (supabase && user) {
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${user.id}/${photoId}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("progress-photos")
          .upload(path, file, { upsert: true });
        if (uploadErr) {
          showToast(`Photo upload failed: ${uploadErr.message}`, "error");
          return;
        }
        const { data: signed } = await supabase.storage
          .from("progress-photos")
          .createSignedUrl(path, 3600);

        const photo: ProgressPhoto = {
          id: photoId,
          date,
          storage_path: path,
          pose_label: poseLabel,
          notes,
          preview_url: signed?.signedUrl ?? "",
        };
        await upsertItem("progress_photos", photo);
        showToast("Private progress photo uploaded", "success");
        return;
      }

      // Local Sandbox Mode: compress or read as DataURL
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });

      const photo: ProgressPhoto = {
        id: photoId,
        date,
        storage_path: dataUrl,
        pose_label: poseLabel,
        notes,
        preview_url: dataUrl,
      };
      await upsertItem("progress_photos", photo);
      showToast("Progress photo saved locally", "success");
    },
    [supabase, user, upsertItem, showToast]
  );

  const deleteProgressPhoto = useCallback(
    async (photo: ProgressPhoto) => {
      if (supabase && user && photo.storage_path && !photo.storage_path.startsWith("data:")) {
        await supabase.storage.from("progress-photos").remove([photo.storage_path]);
      }
      await deleteItem("progress_photos", photo.id);
      showToast("Progress photo deleted", "info");
    },
    [supabase, user, deleteItem, showToast]
  );

  const value: OSContextValue = {
    state,
    loading,
    syncMode,
    syncError,
    supabaseConfigured,
    user,
    toast,
    showToast,
    clearToast,
    refreshFromCloud,
    pushLocalToCloud,
    signOut,
    upsertItem,
    upsertMany,
    deleteItem,
    deleteMany,
    updateProfile,
    updateCodingGoals,
    updateNutritionGoals,
    initializeStarterTemplates,
    importFullBackup,
    resetAllData,
    uploadProgressPhoto,
    deleteProgressPhoto,
  };

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
}

export function usePersonalOS() {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error("usePersonalOS must be used within PersonalOSProvider");
  return ctx;
}

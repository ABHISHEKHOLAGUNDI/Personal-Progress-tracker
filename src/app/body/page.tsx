"use client";

import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Camera, Plus, Scale, Trash2 } from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import { calculateBodyProgress, toLocalDateKey } from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import { BodyMeasurement, ProgressPhoto } from "@/types/os";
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
  Textarea,
} from "@/components/ui/primitives";

export default function BodyProgressPage() {
  const {
    state,
    upsertItem,
    deleteItem,
    uploadProgressPhoto,
    deleteProgressPhoto,
    showToast,
  } = usePersonalOS();

  const [measureModal, setMeasureModal] = useState<Partial<BodyMeasurement> | null>(
    null
  );
  const [photoModal, setPhotoModal] = useState<{
    date: string;
    pose_label: string;
    notes: string;
    file: File | null;
  } | null>(null);
  const [confirmPhoto, setConfirmPhoto] = useState<ProgressPhoto | null>(null);

  const todayKey = toLocalDateKey();

  const stats = useMemo(
    () => calculateBodyProgress(state.body_measurements),
    [state.body_measurements]
  );

  const weightChartData = useMemo(() => {
    return [...state.body_measurements]
      .filter((m) => m.weight_kg !== null)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((m) => ({
        date: m.date,
        weight: m.weight_kg,
        target: m.target_weight_kg,
      }));
  }, [state.body_measurements]);

  const saveMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!measureModal?.date) return;

    const existingForDate = state.body_measurements.find(
      (m) => m.date === measureModal.date && m.id !== measureModal.id
    );
    const id = measureModal.id || existingForDate?.id || makeId();

    const toNum = (v: unknown) =>
      v === "" || v === null || v === undefined ? null : Number(v);

    await upsertItem("body_measurements", {
      id,
      date: measureModal.date,
      weight_kg: toNum(measureModal.weight_kg),
      chest_cm: toNum(measureModal.chest_cm),
      waist_cm: toNum(measureModal.waist_cm),
      arms_cm: toNum(measureModal.arms_cm),
      thighs_cm: toNum(measureModal.thighs_cm),
      hips_cm: toNum(measureModal.hips_cm),
      target_weight_kg: toNum(measureModal.target_weight_kg),
      custom_measurements: measureModal.custom_measurements || {},
      notes: measureModal.notes || "",
    });
    setMeasureModal(null);
    showToast("Body measurements saved", "success");
  };

  const submitPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoModal?.file) {
      showToast("Select an image file first", "error");
      return;
    }
    await uploadProgressPhoto(
      photoModal.file,
      photoModal.date,
      photoModal.pose_label,
      photoModal.notes
    );
    setPhotoModal(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Body Progress"
        subtitle="Weight trend, weekly/monthly averages, tape measurements & private progress photos"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() =>
                setPhotoModal({
                  date: todayKey,
                  pose_label: "Front",
                  notes: "",
                  file: null,
                })
              }
            >
              <Camera className="h-3.5 w-3.5" /> Upload Photo
            </Button>
            <Button
              onClick={() =>
                setMeasureModal({
                  date: todayKey,
                  target_weight_kg: stats.targetWeight ?? 72,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Log Measurements
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          label="Current Weight"
          value={stats.currentWeight !== null ? `${stats.currentWeight} kg` : "—"}
          subtext={
            stats.weightDelta !== null
              ? `${stats.weightDelta > 0 ? "+" : ""}${stats.weightDelta} kg from start`
              : "Log weight to track"
          }
          accent
          icon={<Scale className="h-4 w-4" />}
        />
        <StatCard
          label="Weekly Average"
          value={stats.weeklyAvgWeight !== null ? `${stats.weeklyAvgWeight} kg` : "—"}
          subtext="Last 7 entries"
        />
        <StatCard
          label="Monthly Average"
          value={stats.monthlyAvgWeight !== null ? `${stats.monthlyAvgWeight} kg` : "—"}
          subtext="Last 30 entries"
        />
        <StatCard
          label="Target Weight"
          value={stats.targetWeight !== null ? `${stats.targetWeight} kg` : "—"}
        />
        <StatCard
          label="Waist (cm)"
          value={
            stats.current?.waist_cm !== null &&
            stats.current?.waist_cm !== undefined
              ? `${stats.current.waist_cm} cm`
              : "—"
          }
          subtext={
            stats.starting?.waist_cm
              ? `Start: ${stats.starting.waist_cm} cm`
              : undefined
          }
          icon={<Activity className="h-4 w-4" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-semibold">Weight Progression</h2>
          {weightChartData.length === 0 ? (
            <EmptyState
              icon={<Scale className="h-5 w-5" />}
              title="No Weight Entries Logged"
              description="Record your morning weight and body measurements to see weekly and monthly trends."
              action={
                <Button onClick={() => setMeasureModal({ date: todayKey })}>
                  Record First Weight
                </Button>
              }
            />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" stroke="#a1a1aa" fontSize={11} />
                  <YAxis domain={["auto", "auto"]} stroke="#a1a1aa" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101014",
                      borderColor: "rgba(255,255,255,0.14)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    name="Weight (kg)"
                    stroke="#a3e635"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="target"
                    name="Target (kg)"
                    stroke="#38bdf8"
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-3">
          <h2 className="text-sm font-semibold">Starting vs Current Measurements</h2>
          {!stats.current ? (
            <p className="text-xs text-muted">No measurements logged yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {(
                [
                  ["Weight (kg)", "weight_kg"],
                  ["Chest (cm)", "chest_cm"],
                  ["Waist (cm)", "waist_cm"],
                  ["Arms (cm)", "arms_cm"],
                  ["Thighs (cm)", "thighs_cm"],
                  ["Hips (cm)", "hips_cm"],
                ] as const
              ).map(([label, field]) => {
                const startVal = stats.starting?.[field] ?? null;
                const curVal = stats.current?.[field] ?? null;
                const diff =
                  startVal !== null && curVal !== null
                    ? (curVal - startVal).toFixed(1)
                    : null;
                return (
                  <div
                    key={field}
                    className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 border border-subtle"
                  >
                    <span className="text-secondary">{label}</span>
                    <div className="font-mono flex items-center gap-3">
                      <span className="text-muted">Start: {startVal ?? "—"}</span>
                      <span className="font-semibold text-primary">
                        Now: {curVal ?? "—"}
                      </span>
                      {diff !== null && (
                        <Badge variant="accent">
                          {Number(diff) > 0 ? `+${diff}` : diff}
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Private Progress Photos */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Private Progress Photos</h2>
            <p className="text-xs text-muted">
              Stored securely in your private Supabase Storage bucket (with signed URLs) or local sandbox storage.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setPhotoModal({
                date: todayKey,
                pose_label: "Front",
                notes: "",
                file: null,
              })
            }
          >
            <Camera className="h-3.5 w-3.5" /> Add Photo
          </Button>
        </div>

        {state.progress_photos.length === 0 ? (
          <p className="text-xs text-muted py-6 text-center">
            No progress photos uploaded yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {state.progress_photos.map((photo) => (
              <div
                key={photo.id}
                className="rounded-xl border border-subtle bg-surface-2 overflow-hidden flex flex-col"
              >
                {photo.preview_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo.preview_url}
                    alt={`${photo.pose_label} on ${photo.date}`}
                    className="h-44 w-full object-cover"
                  />
                ) : (
                  <div className="h-44 flex items-center justify-center text-xs text-muted">
                    Private Photo
                  </div>
                )}
                <div className="p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium">{photo.pose_label}</div>
                    <div className="text-[11px] text-muted font-mono">
                      {photo.date}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmPhoto(photo)}
                    className="text-muted hover:text-rose-400 cursor-pointer"
                    title="Delete private photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Measurement History Table */}
      {state.body_measurements.length > 0 && (
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold">Measurement Log</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-muted border-b border-subtle">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Weight</th>
                  <th className="py-2 pr-3">Chest</th>
                  <th className="py-2 pr-3">Waist</th>
                  <th className="py-2 pr-3">Arms</th>
                  <th className="py-2 pr-3">Thighs</th>
                  <th className="py-2 pr-3">Hips</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] font-mono">
                {[...state.body_measurements]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((m) => (
                    <tr key={m.id}>
                      <td className="py-2 pr-3">{m.date}</td>
                      <td className="py-2 pr-3 text-accent">
                        {m.weight_kg ?? "—"}
                      </td>
                      <td className="py-2 pr-3">{m.chest_cm ?? "—"}</td>
                      <td className="py-2 pr-3">{m.waist_cm ?? "—"}</td>
                      <td className="py-2 pr-3">{m.arms_cm ?? "—"}</td>
                      <td className="py-2 pr-3">{m.thighs_cm ?? "—"}</td>
                      <td className="py-2 pr-3">{m.hips_cm ?? "—"}</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => deleteItem("body_measurements", m.id)}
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

      {/* Measurements Modal */}
      <Modal
        open={Boolean(measureModal)}
        onClose={() => setMeasureModal(null)}
        title="Log Body Measurements"
      >
        {measureModal && (
          <form onSubmit={saveMeasurement} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Date"
                type="date"
                required
                value={measureModal.date || todayKey}
                onChange={(e) =>
                  setMeasureModal({ ...measureModal, date: e.target.value })
                }
              />
              <Input
                label="Weight (kg)"
                type="number"
                step="0.1"
                value={measureModal.weight_kg ?? ""}
                onChange={(e) =>
                  setMeasureModal({
                    ...measureModal,
                    weight_kg:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Chest (cm)"
                type="number"
                step="0.1"
                value={measureModal.chest_cm ?? ""}
                onChange={(e) =>
                  setMeasureModal({
                    ...measureModal,
                    chest_cm:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
              <Input
                label="Waist (cm)"
                type="number"
                step="0.1"
                value={measureModal.waist_cm ?? ""}
                onChange={(e) =>
                  setMeasureModal({
                    ...measureModal,
                    waist_cm:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
              <Input
                label="Arms (cm)"
                type="number"
                step="0.1"
                value={measureModal.arms_cm ?? ""}
                onChange={(e) =>
                  setMeasureModal({
                    ...measureModal,
                    arms_cm:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Thighs (cm)"
                type="number"
                step="0.1"
                value={measureModal.thighs_cm ?? ""}
                onChange={(e) =>
                  setMeasureModal({
                    ...measureModal,
                    thighs_cm:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
              <Input
                label="Hips (cm)"
                type="number"
                step="0.1"
                value={measureModal.hips_cm ?? ""}
                onChange={(e) =>
                  setMeasureModal({
                    ...measureModal,
                    hips_cm:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
              <Input
                label="Target Weight (kg)"
                type="number"
                step="0.1"
                value={measureModal.target_weight_kg ?? ""}
                onChange={(e) =>
                  setMeasureModal({
                    ...measureModal,
                    target_weight_kg:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </div>
            <Textarea
              label="Notes"
              value={measureModal.notes || ""}
              onChange={(e) =>
                setMeasureModal({ ...measureModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setMeasureModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Entry</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Photo Upload Modal */}
      <Modal
        open={Boolean(photoModal)}
        onClose={() => setPhotoModal(null)}
        title="Upload Private Progress Photo"
      >
        {photoModal && (
          <form onSubmit={submitPhoto} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Date"
                type="date"
                required
                value={photoModal.date}
                onChange={(e) =>
                  setPhotoModal({ ...photoModal, date: e.target.value })
                }
              />
              <Select
                label="Pose"
                value={photoModal.pose_label}
                onChange={(e) =>
                  setPhotoModal({ ...photoModal, pose_label: e.target.value })
                }
              >
                <option value="Front">Front</option>
                <option value="Side">Side</option>
                <option value="Back">Back</option>
              </Select>
            </div>
            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-secondary">
                Image File (JPEG/PNG/WebP)
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  setPhotoModal({
                    ...photoModal,
                    file: e.target.files?.[0] ?? null,
                  })
                }
                className="block w-full text-xs text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary"
              />
            </label>
            <Input
              label="Notes"
              value={photoModal.notes}
              onChange={(e) =>
                setPhotoModal({ ...photoModal, notes: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setPhotoModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Upload Privately</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmPhoto)}
        onClose={() => setConfirmPhoto(null)}
        onConfirm={() => {
          if (confirmPhoto) deleteProgressPhoto(confirmPhoto);
        }}
        title="Delete Progress Photo"
        description="Permanently delete this private progress photo from storage?"
      />
    </div>
  );
}

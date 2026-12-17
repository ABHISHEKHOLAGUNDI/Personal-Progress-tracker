"use client";

import React, { useMemo, useState } from "react";
import {
  Droplets,
  Flame,
  Plus,
  Target,
  Trash2,
  Utensils,
} from "lucide-react";
import { usePersonalOS } from "@/lib/data/os-store";
import {
  calculateNutritionProgress,
  roundTo,
  scaleFoodMacros,
  toLocalDateKey,
} from "@/lib/calculations";
import { makeId } from "@/lib/starter-templates";
import {
  FoodItem,
  MealCategory,
  PreparationState,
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
} from "@/components/ui/primitives";

const MEAL_CATEGORIES: MealCategory[] = [
  "Breakfast",
  "Morning Snacks",
  "Lunch",
  "Evening Snacks",
  "Dinner",
];

export default function NutritionPage() {
  const {
    state,
    upsertItem,
    deleteItem,
    updateNutritionGoals,
    initializeStarterTemplates,
    showToast,
  } = usePersonalOS();

  const [selectedDate, setSelectedDate] = useState(toLocalDateKey());
  const [logModal, setLogModal] = useState<{
    meal_category: MealCategory;
    food_item_id: string;
    quantity_g: number;
    preparation_state: PreparationState;
    notes: string;
  } | null>(null);

  const [foodModal, setFoodModal] = useState<Partial<FoodItem> | null>(null);
  const [goalsModal, setGoalsModal] = useState(false);

  const dayEntries = useMemo(
    () => state.meal_entries.filter((m) => m.date === selectedDate),
    [state.meal_entries, selectedDate]
  );

  const dayWater = useMemo(
    () => state.water_logs.filter((w) => w.date === selectedDate),
    [state.water_logs, selectedDate]
  );

  const progress = useMemo(
    () =>
      calculateNutritionProgress(dayEntries, dayWater, state.nutrition_goals),
    [dayEntries, dayWater, state.nutrition_goals]
  );

  const selectedFood = useMemo(
    () => state.food_items.find((f) => f.id === logModal?.food_item_id),
    [state.food_items, logModal?.food_item_id]
  );

  const previewMacros = useMemo(() => {
    if (!selectedFood || !logModal) return null;
    return scaleFoodMacros(
      selectedFood,
      logModal.quantity_g,
      logModal.preparation_state
    );
  }, [selectedFood, logModal]);

  const addWater = async (ml: number) => {
    await upsertItem("water_logs", {
      id: makeId(),
      date: selectedDate,
      amount_ml: ml,
      logged_at: new Date().toISOString(),
    });
    showToast(`+${ml} ml water logged`, "success");
  };

  const submitMealEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFood || !logModal || !previewMacros) return;
    await upsertItem("meal_entries", {
      id: makeId(),
      date: selectedDate,
      meal_category: logModal.meal_category,
      food_item_id: selectedFood.id,
      food_name: selectedFood.name,
      preparation_state: previewMacros.preparation_state,
      quantity_g: Number(logModal.quantity_g),
      servings: previewMacros.servings,
      calories: previewMacros.calories,
      protein_g: previewMacros.protein_g,
      carbs_g: previewMacros.carbs_g,
      fat_g: previewMacros.fat_g,
      fibre_g: previewMacros.fibre_g,
      notes: logModal.notes,
    });
    setLogModal(null);
    showToast("Meal entry logged", "success");
  };

  const saveCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodModal?.name?.trim()) return;
    await upsertItem("food_items", {
      id: makeId(),
      name: foodModal.name.trim(),
      serving_size_g: Number(foodModal.serving_size_g || 100),
      serving_label: foodModal.serving_label || "100g",
      preparation_state:
        (foodModal.preparation_state as PreparationState) || "cooked",
      calories: Number(foodModal.calories || 0),
      protein_g: Number(foodModal.protein_g || 0),
      carbs_g: Number(foodModal.carbs_g || 0),
      fat_g: Number(foodModal.fat_g || 0),
      fibre_g: Number(foodModal.fibre_g || 0),
      is_default: false,
    });
    setFoodModal(null);
    showToast("Custom food added", "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Diet & Nutrition Tracker"
        subtitle="Indian-food-friendly macro tracker with explicit Raw vs Cooked weight accuracy"
        actions={
          <>
            <Input
              type="date"
              aria-label="Nutrition Date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <Button variant="secondary" onClick={() => setGoalsModal(true)}>
              <Target className="h-3.5 w-3.5" /> Targets
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                setFoodModal({
                  serving_size_g: 100,
                  serving_label: "100g",
                  preparation_state: "cooked",
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Custom Food
            </Button>
            <Button
              disabled={state.food_items.length === 0}
              onClick={() =>
                setLogModal({
                  meal_category: "Lunch",
                  food_item_id: state.food_items[0]?.id || "",
                  quantity_g: state.food_items[0]?.serving_size_g || 100,
                  preparation_state:
                    state.food_items[0]?.preparation_state || "cooked",
                  notes: "",
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Log Food
            </Button>
          </>
        }
      />

      {state.food_items.length === 0 ? (
        <EmptyState
          icon={<Utensils className="h-5 w-5" />}
          title="Indian Food Database Not Loaded"
          description="Load the starter Indian nutrition catalog (Rice raw/cooked, Chapati, Dal raw/cooked, Paneer, Eggs, Soya Chunks raw/cooked, Oats, Peanuts, etc.)."
          action={
            <Button onClick={initializeStarterTemplates}>
              Load Indian Food Catalog
            </Button>
          }
        />
      ) : (
        <>
          {/* Daily Macro Rings / Bars */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <StatCard
              label="Calories"
              value={`${progress.calories}`}
              subtext={`Target: ${state.nutrition_goals.calories_target} kcal`}
              accent
              icon={<Flame className="h-4 w-4" />}
            />
            <StatCard
              label="Protein"
              value={`${progress.protein_g}g`}
              subtext={`Target: ${state.nutrition_goals.protein_target_g}g`}
            />
            <StatCard
              label="Carbs"
              value={`${progress.carbs_g}g`}
              subtext={`Target: ${state.nutrition_goals.carbs_target_g}g`}
            />
            <StatCard
              label="Fat"
              value={`${progress.fat_g}g`}
              subtext={`Target: ${state.nutrition_goals.fat_target_g}g`}
            />
            <StatCard
              label="Fibre"
              value={`${progress.fibre_g}g`}
              subtext={`Target: ${state.nutrition_goals.fibre_target_g}g`}
            />
            <StatCard
              label="Water"
              value={`${roundTo(progress.water_ml / 1000, 2)}L`}
              subtext={`Target: ${roundTo(
                state.nutrition_goals.water_target_ml / 1000,
                1
              )}L`}
              icon={<Droplets className="h-4 w-4 text-sky-400" />}
            />
          </div>

          <Card className="p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Calories ({progress.caloriesPct}%)</span>
                  <span className="font-mono">
                    {progress.calories}/{state.nutrition_goals.calories_target}
                  </span>
                </div>
                <ProgressBar value={progress.caloriesPct} />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Protein ({progress.proteinPct}%)</span>
                  <span className="font-mono text-accent">
                    {progress.protein_g}g/{state.nutrition_goals.protein_target_g}g
                  </span>
                </div>
                <ProgressBar value={progress.proteinPct} />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Water ({progress.waterPct}%)</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => addWater(250)}
                      className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-sky-400 border border-subtle cursor-pointer"
                    >
                      +250ml
                    </button>
                    <button
                      type="button"
                      onClick={() => addWater(500)}
                      className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-sky-400 border border-subtle cursor-pointer"
                    >
                      +500ml
                    </button>
                  </div>
                </div>
                <ProgressBar value={progress.waterPct} colorClass="bg-sky-400" />
              </div>
            </div>
          </Card>

          {/* 5 Meal Categories */}
          <div className="space-y-4">
            {MEAL_CATEGORIES.map((cat) => {
              const items = dayEntries.filter((e) => e.meal_category === cat);
              const catCals = roundTo(
                items.reduce((s, i) => s + i.calories, 0),
                0
              );
              const catProt = roundTo(
                items.reduce((s, i) => s + i.protein_g, 0),
                1
              );
              return (
                <Card key={cat} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-subtle pb-2.5">
                    <div>
                      <h3 className="text-sm font-semibold">{cat}</h3>
                      <p className="text-xs text-muted font-mono">
                        {catCals} kcal · {catProt}g protein
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setLogModal({
                          meal_category: cat,
                          food_item_id: state.food_items[0]?.id || "",
                          quantity_g: state.food_items[0]?.serving_size_g || 100,
                          preparation_state:
                            state.food_items[0]?.preparation_state || "cooked",
                          notes: "",
                        })
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </Button>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-muted">No entries for {cat}.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-lg bg-surface-2 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium truncate">
                                {item.food_name}
                              </span>
                              <Badge
                                variant={
                                  item.preparation_state === "raw"
                                    ? "warning"
                                    : item.preparation_state === "cooked"
                                    ? "accent"
                                    : "default"
                                }
                              >
                                {item.preparation_state.toUpperCase()} ·{" "}
                                {item.quantity_g}g
                              </Badge>
                            </div>
                            <div className="text-[11px] text-muted font-mono mt-0.5">
                              {item.calories} kcal · P:{item.protein_g}g · C:
                              {item.carbs_g}g · F:{item.fat_g}g · Fib:
                              {item.fibre_g}g
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteItem("meal_entries", item.id)}
                            className="text-muted hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Log Food Modal */}
      <Modal
        open={Boolean(logModal)}
        onClose={() => setLogModal(null)}
        title={`Log Food — ${logModal?.meal_category}`}
      >
        {logModal && (
          <form onSubmit={submitMealEntry} className="space-y-3">
            <Select
              label="Meal Category"
              value={logModal.meal_category}
              onChange={(e) =>
                setLogModal({
                  ...logModal,
                  meal_category: e.target.value as MealCategory,
                })
              }
            >
              {MEAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select
              label="Food Item"
              value={logModal.food_item_id}
              onChange={(e) => {
                const food = state.food_items.find(
                  (f) => f.id === e.target.value
                );
                setLogModal({
                  ...logModal,
                  food_item_id: e.target.value,
                  quantity_g: food?.serving_size_g ?? 100,
                  preparation_state: food?.preparation_state ?? "cooked",
                });
              }}
            >
              {state.food_items.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} [{f.preparation_state.toUpperCase()}] ({f.calories} kcal /{" "}
                  {f.serving_label})
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Weight / Quantity (g or ml)"
                type="number"
                step="1"
                min={1}
                value={logModal.quantity_g}
                onChange={(e) =>
                  setLogModal({
                    ...logModal,
                    quantity_g: Number(e.target.value),
                  })
                }
              />
              <Select
                label="Weight State (Raw vs Cooked)"
                value={logModal.preparation_state}
                onChange={(e) =>
                  setLogModal({
                    ...logModal,
                    preparation_state: e.target.value as PreparationState,
                  })
                }
              >
                <option value="raw">Raw Weight</option>
                <option value="cooked">Cooked Weight</option>
                <option value="as_served">As Served</option>
              </Select>
            </div>
            {previewMacros && (
              <div className="rounded-lg bg-surface-2 p-3 text-xs font-mono border border-subtle">
                Calculated: {previewMacros.calories} kcal · P:
                {previewMacros.protein_g}g · C:{previewMacros.carbs_g}g · F:
                {previewMacros.fat_g}g · Fib:{previewMacros.fibre_g}g
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setLogModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Log Meal Entry</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Custom Food Modal */}
      <Modal
        open={Boolean(foodModal)}
        onClose={() => setFoodModal(null)}
        title="Add Custom Food Item"
      >
        {foodModal && (
          <form onSubmit={saveCustomFood} className="space-y-3">
            <Input
              label="Food Name"
              required
              value={foodModal.name || ""}
              onChange={(e) =>
                setFoodModal({ ...foodModal, name: e.target.value })
              }
              placeholder="Whey Protein Isolate"
            />
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Base Serving (g)"
                type="number"
                min={1}
                value={foodModal.serving_size_g ?? 100}
                onChange={(e) =>
                  setFoodModal({
                    ...foodModal,
                    serving_size_g: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Label"
                value={foodModal.serving_label || "100g"}
                onChange={(e) =>
                  setFoodModal({ ...foodModal, serving_label: e.target.value })
                }
              />
              <Select
                label="State"
                value={foodModal.preparation_state || "cooked"}
                onChange={(e) =>
                  setFoodModal({
                    ...foodModal,
                    preparation_state: e.target.value as PreparationState,
                  })
                }
              >
                <option value="raw">Raw</option>
                <option value="cooked">Cooked</option>
                <option value="as_served">As Served</option>
              </Select>
            </div>
            <div className="grid grid-cols-5 gap-2">
              <Input
                label="Kcal"
                type="number"
                step="0.1"
                value={foodModal.calories ?? 0}
                onChange={(e) =>
                  setFoodModal({ ...foodModal, calories: Number(e.target.value) })
                }
              />
              <Input
                label="Prot(g)"
                type="number"
                step="0.1"
                value={foodModal.protein_g ?? 0}
                onChange={(e) =>
                  setFoodModal({
                    ...foodModal,
                    protein_g: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Carb(g)"
                type="number"
                step="0.1"
                value={foodModal.carbs_g ?? 0}
                onChange={(e) =>
                  setFoodModal({ ...foodModal, carbs_g: Number(e.target.value) })
                }
              />
              <Input
                label="Fat(g)"
                type="number"
                step="0.1"
                value={foodModal.fat_g ?? 0}
                onChange={(e) =>
                  setFoodModal({ ...foodModal, fat_g: Number(e.target.value) })
                }
              />
              <Input
                label="Fib(g)"
                type="number"
                step="0.1"
                value={foodModal.fibre_g ?? 0}
                onChange={(e) =>
                  setFoodModal({ ...foodModal, fibre_g: Number(e.target.value) })
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setFoodModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Custom Food</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Targets Modal */}
      <Modal
        open={goalsModal}
        onClose={() => setGoalsModal(false)}
        title="Daily Nutrition Targets"
      >
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Calories (kcal)"
            type="number"
            value={state.nutrition_goals.calories_target}
            onChange={(e) =>
              updateNutritionGoals({ calories_target: Number(e.target.value) })
            }
          />
          <Input
            label="Protein (g)"
            type="number"
            value={state.nutrition_goals.protein_target_g}
            onChange={(e) =>
              updateNutritionGoals({ protein_target_g: Number(e.target.value) })
            }
          />
          <Input
            label="Carbs (g)"
            type="number"
            value={state.nutrition_goals.carbs_target_g}
            onChange={(e) =>
              updateNutritionGoals({ carbs_target_g: Number(e.target.value) })
            }
          />
          <Input
            label="Fat (g)"
            type="number"
            value={state.nutrition_goals.fat_target_g}
            onChange={(e) =>
              updateNutritionGoals({ fat_target_g: Number(e.target.value) })
            }
          />
          <Input
            label="Fibre (g)"
            type="number"
            value={state.nutrition_goals.fibre_target_g}
            onChange={(e) =>
              updateNutritionGoals({ fibre_target_g: Number(e.target.value) })
            }
          />
          <Input
            label="Water (ml)"
            type="number"
            value={state.nutrition_goals.water_target_ml}
            onChange={(e) =>
              updateNutritionGoals({ water_target_ml: Number(e.target.value) })
            }
          />
        </div>
        <div className="flex justify-end pt-4">
          <Button onClick={() => setGoalsModal(false)}>Done</Button>
        </div>
      </Modal>
    </div>
  );
}

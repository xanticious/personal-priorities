import { useState } from "react";
import { useSelector } from "@xstate/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faPlus,
  faPencil,
  faTrash,
  faCheck,
  faXmark,
  faChevronUp,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";
import { useAppContext } from "../contexts/AppContext";
import { Button } from "../components/shared/Button";
import { deriveEnergyLabel, ENERGY_COLORS, ENERGY_LABEL_TEXT } from "../services/defaults";
import type { Priority, Category, PrioritySchedule, DayOfWeek } from "../types";
import styles from "./PrioritiesPage.module.css";

const DAY_LABELS: { day: DayOfWeek; short: string }[] = [
  { day: 0, short: "Sun" },
  { day: 1, short: "Mon" },
  { day: 2, short: "Tue" },
  { day: 3, short: "Wed" },
  { day: 4, short: "Thu" },
  { day: 5, short: "Fri" },
  { day: 6, short: "Sat" },
];

function minutesToTimeStr(minutes: number): string {
  const h = Math.floor(minutes / 60)
    .toString()
    .padStart(2, "0");
  const m = (minutes % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

function timeStrToMinutes(str: string): number {
  const [h = "0", m = "0"] = str.split(":");
  return parseInt(h, 10) * 60 + parseInt(m, 10);
}

function formatScheduleSummary(schedule: PrioritySchedule): string {
  if (schedule.type === "single") return "Single occurrence";
  if (schedule.days.length === 0) return "Recurring (no days set)";
  const dayNames = schedule.days
    .slice()
    .sort((a, b) => a - b)
    .map((d) => DAY_LABELS.find((l) => l.day === d)?.short ?? "")
    .join(", ");
  const h = Math.floor(schedule.startMinute / 60);
  const m = schedule.startMinute % 60;
  const ampm = h < 12 ? "AM" : "PM";
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const timeStr = `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
  return `Recurring · ${dayNames} · ${timeStr} · ${schedule.durationMinutes}min`;
}

// ─── Energy Delta Editor ─────────────────────────────────────────────────────

interface EnergyEditorProps {
  value: number;
  onChange: (v: number) => void;
}

function EnergyEditor({ value, onChange }: EnergyEditorProps) {
  const label = deriveEnergyLabel(value);
  const color = ENERGY_COLORS[label];
  return (
    <div className={styles.energyEditor}>
      <div className={styles.energyRow}>
        <input
          type="range"
          min={-100}
          max={100}
          step={5}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className={styles.energySlider}
          style={{ accentColor: color }}
        />
        <span className={styles.energyValue} style={{ color }}>
          {value > 0 ? "+" : ""}
          {value}
        </span>
      </div>
      <span className={styles.energyBadge} style={{ background: color }}>
        {ENERGY_LABEL_TEXT[label]}
      </span>
    </div>
  );
}

// ─── Inline Priority Form ─────────────────────────────────────────────────────

interface PriorityFormProps {
  categoryId: string | null;
  categories: Category[];
  initial?: {
    name: string;
    energyDelta: number;
    categoryId: string | null;
    schedule: PrioritySchedule;
  };
  onSave: (
    name: string,
    energyDelta: number,
    categoryId: string | null,
    schedule: PrioritySchedule,
  ) => void;
  onCancel: () => void;
}

function PriorityForm({ categoryId, categories, initial, onSave, onCancel }: PriorityFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [energyDelta, setEnergyDelta] = useState(initial?.energyDelta ?? 0);
  const [catId, setCatId] = useState<string | null>(initial?.categoryId ?? categoryId);
  const [scheduleType, setScheduleType] = useState<"single" | "recurring">(
    initial?.schedule.type ?? "single",
  );
  const [days, setDays] = useState<DayOfWeek[]>(initial?.schedule.days ?? []);
  const [startMinute, setStartMinute] = useState(initial?.schedule.startMinute ?? 480);
  const [durationMinutes, setDurationMinutes] = useState(initial?.schedule.durationMinutes ?? 60);

  function toggleDay(day: DayOfWeek) {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const schedule: PrioritySchedule = {
      type: scheduleType,
      days: scheduleType === "recurring" ? days : [],
      startMinute,
      durationMinutes,
    };
    onSave(trimmed, energyDelta, catId, schedule);
  }

  return (
    <form onSubmit={handleSubmit} className={styles.priorityForm}>
      <div className={styles.formRow}>
        <input
          type="text"
          className={styles.input}
          placeholder="Priority name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          maxLength={60}
        />
        {categories.length > 0 && (
          <select
            className={styles.select}
            value={catId ?? ""}
            onChange={(e) => setCatId(e.target.value || null)}
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <EnergyEditor value={energyDelta} onChange={setEnergyDelta} />

      {/* Schedule */}
      <div className={styles.scheduleSection}>
        <div className={styles.scheduleTypeRow}>
          <label className={styles.scheduleRadio}>
            <input
              type="radio"
              name="scheduleType"
              value="single"
              checked={scheduleType === "single"}
              onChange={() => setScheduleType("single")}
            />
            Single occurrence
          </label>
          <label className={styles.scheduleRadio}>
            <input
              type="radio"
              name="scheduleType"
              value="recurring"
              checked={scheduleType === "recurring"}
              onChange={() => setScheduleType("recurring")}
            />
            Recurring
          </label>
        </div>

        {scheduleType === "recurring" && (
          <div className={styles.recurringOptions}>
            <div className={styles.dayPicker}>
              {DAY_LABELS.map(({ day, short }) => (
                <button
                  key={day}
                  type="button"
                  className={`${styles.dayBtn} ${days.includes(day) ? styles.dayBtnActive : ""}`}
                  onClick={() => toggleDay(day)}
                >
                  {short}
                </button>
              ))}
            </div>
            <div className={styles.timeRow}>
              <label className={styles.timeLabel}>Start time</label>
              <input
                type="time"
                className={styles.timeInput}
                value={minutesToTimeStr(startMinute)}
                onChange={(e) => setStartMinute(timeStrToMinutes(e.target.value))}
                step={900}
              />
              <label className={styles.timeLabel}>Duration</label>
              <select
                className={styles.select}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              >
                {[15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480].map((d) => (
                  <option key={d} value={d}>
                    {d < 60 ? `${d}m` : `${d / 60}h${d % 60 ? ` ${d % 60}m` : ""}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className={styles.formActions}>
        <Button type="submit" size="sm" disabled={!name.trim()}>
          <FontAwesomeIcon icon={faCheck} />
          Save
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          <FontAwesomeIcon icon={faXmark} />
          Cancel
        </Button>
      </div>
    </form>
  );
}

// ─── Priority Row ─────────────────────────────────────────────────────────────

interface PriorityRowProps {
  priority: Priority;
  categories: Category[];
  profileId: string;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  isEditing: boolean;
  onCancelEdit: () => void;
  onSaveEdit: (
    name: string,
    energyDelta: number,
    categoryId: string | null,
    schedule: PrioritySchedule,
  ) => void;
  onDelete: () => void;
  onMove: (direction: "up" | "down") => void;
}

function PriorityRow({
  priority,
  categories,
  isFirst,
  isLast,
  onEdit,
  isEditing,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onMove,
}: PriorityRowProps) {
  const color = ENERGY_COLORS[priority.energyLabel];
  const labelText = ENERGY_LABEL_TEXT[priority.energyLabel];

  if (isEditing) {
    return (
      <li className={styles.priorityItem}>
        <PriorityForm
          categoryId={priority.categoryId}
          categories={categories}
          initial={{
            name: priority.name,
            energyDelta: priority.energyDelta,
            categoryId: priority.categoryId,
            schedule: priority.schedule,
          }}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
        />
      </li>
    );
  }

  return (
    <li className={styles.priorityItem}>
      <div className={styles.priorityColorBar} style={{ background: color }} />
      <div className={styles.priorityContent}>
        <span className={styles.priorityName}>{priority.name}</span>
        <span className={styles.energyChip} style={{ color, borderColor: color }}>
          {priority.energyDelta > 0 ? "+" : ""}
          {priority.energyDelta} &nbsp;·&nbsp; {labelText}
        </span>
        <span className={styles.scheduleChip}>{formatScheduleSummary(priority.schedule)}</span>
      </div>
      <div className={styles.priorityActions}>
        <button
          className={styles.iconBtn}
          onClick={() => onMove("up")}
          disabled={isFirst}
          title="Move up"
          aria-label="Move priority up"
        >
          <FontAwesomeIcon icon={faChevronUp} />
        </button>
        <button
          className={styles.iconBtn}
          onClick={() => onMove("down")}
          disabled={isLast}
          title="Move down"
          aria-label="Move priority down"
        >
          <FontAwesomeIcon icon={faChevronDown} />
        </button>
        <button className={styles.iconBtn} onClick={onEdit} title="Edit" aria-label="Edit priority">
          <FontAwesomeIcon icon={faPencil} />
        </button>
        <button
          className={`${styles.iconBtn} ${styles.danger}`}
          onClick={onDelete}
          title="Delete"
          aria-label="Delete priority"
        >
          <FontAwesomeIcon icon={faTrash} />
        </button>
      </div>
    </li>
  );
}

// ─── Category Section ─────────────────────────────────────────────────────────

interface CategorySectionProps {
  category: Category | null;
  priorities: Priority[];
  allCategories: Category[];
  profileId: string;
  onAddPriority: (
    name: string,
    energyDelta: number,
    categoryId: string | null,
    schedule: PrioritySchedule,
  ) => void;
  onUpdatePriority: (
    priorityId: string,
    name: string,
    energyDelta: number,
    categoryId: string | null,
    schedule: PrioritySchedule,
  ) => void;
  onDeletePriority: (priorityId: string) => void;
  onMovePriority: (priorityId: string, categoryId: string | null, direction: "up" | "down") => void;
  onEditCategory: (categoryId: string, name: string) => void;
  onDeleteCategory: (categoryId: string) => void;
}

function CategorySection({
  category,
  priorities,
  allCategories,
  profileId,
  onAddPriority,
  onUpdatePriority,
  onDeletePriority,
  onMovePriority,
  onEditCategory,
  onDeleteCategory,
}: CategorySectionProps) {
  const [addingPriority, setAddingPriority] = useState(false);
  const [editingPriorityId, setEditingPriorityId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState(false);
  const [catNameInput, setCatNameInput] = useState(category?.name ?? "");

  const sorted = [...priorities].sort((a, b) => a.order - b.order);

  return (
    <section className={styles.categorySection}>
      <div className={styles.categoryHeader}>
        {category ? (
          editingCategoryName ? (
            <form
              className={styles.catNameForm}
              onSubmit={(e) => {
                e.preventDefault();
                const t = catNameInput.trim();
                if (t) onEditCategory(category.id, t);
                setEditingCategoryName(false);
              }}
            >
              <input
                className={styles.input}
                value={catNameInput}
                onChange={(e) => setCatNameInput(e.target.value)}
                autoFocus
                maxLength={40}
              />
              <button type="submit" className={styles.iconBtn} title="Save">
                <FontAwesomeIcon icon={faCheck} />
              </button>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={() => setEditingCategoryName(false)}
                title="Cancel"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </form>
          ) : (
            <>
              <h3 className={styles.categoryName}>{category.name}</h3>
              <button
                className={styles.iconBtn}
                onClick={() => {
                  setCatNameInput(category.name);
                  setEditingCategoryName(true);
                }}
                title="Rename category"
                aria-label="Rename category"
              >
                <FontAwesomeIcon icon={faPencil} />
              </button>
              <button
                className={`${styles.iconBtn} ${styles.danger}`}
                onClick={() => {
                  if (
                    window.confirm(
                      `Delete category "${category.name}"? Priorities in this category will become uncategorized.`,
                    )
                  ) {
                    onDeleteCategory(category.id);
                  }
                }}
                title="Delete category"
                aria-label="Delete category"
              >
                <FontAwesomeIcon icon={faTrash} />
              </button>
            </>
          )
        ) : (
          <h3 className={styles.categoryName}>Uncategorized</h3>
        )}

        <button className={styles.addPriorityBtn} onClick={() => setAddingPriority(true)}>
          <FontAwesomeIcon icon={faPlus} />
          Add Priority
        </button>
      </div>

      <ul className={styles.priorityList}>
        {sorted.map((pr, idx) => (
          <PriorityRow
            key={pr.id}
            priority={pr}
            categories={allCategories}
            profileId={profileId}
            isFirst={idx === 0}
            isLast={idx === sorted.length - 1}
            isEditing={editingPriorityId === pr.id}
            onEdit={() => setEditingPriorityId(pr.id)}
            onCancelEdit={() => setEditingPriorityId(null)}
            onSaveEdit={(name, energyDelta, categoryId, schedule) => {
              onUpdatePriority(pr.id, name, energyDelta, categoryId, schedule);
              setEditingPriorityId(null);
            }}
            onDelete={() => {
              if (window.confirm(`Delete priority "${pr.name}"?`)) {
                onDeletePriority(pr.id);
              }
            }}
            onMove={(direction) => onMovePriority(pr.id, pr.categoryId, direction)}
          />
        ))}

        {addingPriority && (
          <li className={styles.priorityItem}>
            <PriorityForm
              categoryId={category?.id ?? null}
              categories={allCategories}
              onSave={(name, energyDelta, categoryId, schedule) => {
                onAddPriority(name, energyDelta, categoryId, schedule);
                setAddingPriority(false);
              }}
              onCancel={() => setAddingPriority(false)}
            />
          </li>
        )}
      </ul>

      {sorted.length === 0 && !addingPriority && (
        <p className={styles.emptyCategory}>
          No priorities yet.{" "}
          <button className={styles.inlineBtn} onClick={() => setAddingPriority(true)}>
            Add one
          </button>
        </p>
      )}
    </section>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function PrioritiesPage() {
  const { appActorRef, profileActorRef } = useAppContext();
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const { profiles, activeProfileId } = useSelector(profileActorRef, (s) => s.context);

  const profile = profiles.find((p) => p.id === activeProfileId);

  if (!profile) {
    appActorRef.send({ type: "BACK_TO_HOME" });
    return null;
  }

  const categoriesById = new Map(profile.categories.map((c) => [c.id, c]));

  const sortedCategories = [...profile.categories].sort((a, b) => a.order - b.order);

  const uncategorized = profile.priorities.filter(
    (pr) => pr.categoryId === null || !categoriesById.has(pr.categoryId),
  );

  function addCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    profileActorRef.send({
      type: "ADD_CATEGORY",
      profileId: profile!.id,
      name: trimmed,
    });
    setNewCategoryName("");
    setAddingCategory(false);
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          className={styles.backBtn}
          onClick={() => appActorRef.send({ type: "BACK_TO_PROFILE_OVERVIEW" })}
        >
          <FontAwesomeIcon icon={faChevronLeft} />
          {profile.name}
        </button>
        <h1 className={styles.title}>Priorities & Categories</h1>
        <p className={styles.subtitle}>
          Define your activities, rate their energy impact, and organize them into categories.
        </p>
      </header>

      <main className={styles.main}>
        {sortedCategories.map((cat) => {
          const catPriorities = profile.priorities.filter((pr) => pr.categoryId === cat.id);
          return (
            <CategorySection
              key={cat.id}
              category={cat}
              priorities={catPriorities}
              allCategories={profile.categories}
              profileId={profile.id}
              onAddPriority={(name, energyDelta, categoryId, schedule) =>
                profileActorRef.send({
                  type: "ADD_PRIORITY",
                  profileId: profile.id,
                  name,
                  energyDelta,
                  categoryId,
                  schedule,
                })
              }
              onUpdatePriority={(priorityId, name, energyDelta, categoryId, schedule) =>
                profileActorRef.send({
                  type: "UPDATE_PRIORITY",
                  profileId: profile.id,
                  priorityId,
                  name,
                  energyDelta,
                  categoryId,
                  schedule,
                })
              }
              onDeletePriority={(priorityId) =>
                profileActorRef.send({
                  type: "DELETE_PRIORITY",
                  profileId: profile.id,
                  priorityId,
                })
              }
              onMovePriority={(priorityId, categoryId, direction) =>
                profileActorRef.send({
                  type: "MOVE_PRIORITY",
                  profileId: profile.id,
                  priorityId,
                  categoryId,
                  direction,
                })
              }
              onEditCategory={(categoryId, name) =>
                profileActorRef.send({
                  type: "UPDATE_CATEGORY",
                  profileId: profile.id,
                  categoryId,
                  name,
                })
              }
              onDeleteCategory={(categoryId) =>
                profileActorRef.send({
                  type: "DELETE_CATEGORY",
                  profileId: profile.id,
                  categoryId,
                })
              }
            />
          );
        })}

        {uncategorized.length > 0 && (
          <CategorySection
            category={null}
            priorities={uncategorized}
            allCategories={profile.categories}
            profileId={profile.id}
            onAddPriority={(name, energyDelta, categoryId, schedule) =>
              profileActorRef.send({
                type: "ADD_PRIORITY",
                profileId: profile.id,
                name,
                energyDelta,
                categoryId,
                schedule,
              })
            }
            onUpdatePriority={(priorityId, name, energyDelta, categoryId, schedule) =>
              profileActorRef.send({
                type: "UPDATE_PRIORITY",
                profileId: profile.id,
                priorityId,
                name,
                energyDelta,
                categoryId,
                schedule,
              })
            }
            onDeletePriority={(priorityId) =>
              profileActorRef.send({
                type: "DELETE_PRIORITY",
                profileId: profile.id,
                priorityId,
              })
            }
            onMovePriority={(priorityId, categoryId, direction) =>
              profileActorRef.send({
                type: "MOVE_PRIORITY",
                profileId: profile.id,
                priorityId,
                categoryId,
                direction,
              })
            }
            onEditCategory={() => {}}
            onDeleteCategory={() => {}}
          />
        )}

        <div className={styles.addCategoryRow}>
          {addingCategory ? (
            <form
              className={styles.addCategoryForm}
              onSubmit={(e) => {
                e.preventDefault();
                addCategory();
              }}
            >
              <input
                className={styles.input}
                placeholder="Category name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                autoFocus
                maxLength={40}
              />
              <Button type="submit" size="sm" disabled={!newCategoryName.trim()}>
                <FontAwesomeIcon icon={faCheck} />
                Add
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAddingCategory(false);
                  setNewCategoryName("");
                }}
              >
                Cancel
              </Button>
            </form>
          ) : (
            <Button variant="secondary" onClick={() => setAddingCategory(true)}>
              <FontAwesomeIcon icon={faPlus} />
              Add Category
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}

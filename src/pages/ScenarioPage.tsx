import { useState, useCallback, useMemo } from "react";
import { useMachine, useSelector } from "@xstate/react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventDropArg, DateSelectArg, EventClickArg } from "@fullcalendar/core";
import type { EventResizeDoneArg } from "@fullcalendar/interaction";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faPlus,
  faTrash,
  faBolt,
  faClock,
  faCheck,
  faXmark,
  faPencil,
} from "@fortawesome/free-solid-svg-icons";
import { useAppContext } from "../contexts/AppContext";
import { calendarMachine } from "../machines/calendarMachine";
import { ENERGY_COLORS, ENERGY_LABEL_TEXT } from "../services/defaults";
import {
  simulateEnergy,
  netEnergyDelta,
  totalScheduledMinutes,
  timeBlockToDateStr,
  dateToTimeBlock,
} from "../services/energyCalc";
import type { Scenario, TimeBlock } from "../types";
import styles from "./ScenarioPage.module.css";

// ─── Scenario Create Form ─────────────────────────────────────────────────────

interface ScenarioFormProps {
  onSave: (name: string, description: string, type: "actual" | "desired") => void;
  onCancel: () => void;
}

function ScenarioForm({ onSave, onCancel }: ScenarioFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"actual" | "desired">("desired");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed, description.trim(), type);
  }

  return (
    <form onSubmit={handleSubmit} className={styles.scenarioForm}>
      <div className={styles.formRow}>
        <input
          autoFocus
          type="text"
          className={styles.input}
          placeholder="Scenario name (e.g. Ideal Week)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
        <select
          className={styles.select}
          value={type}
          onChange={(e) => setType(e.target.value as "actual" | "desired")}
        >
          <option value="desired">Desired</option>
          <option value="actual">Actual</option>
        </select>
      </div>
      <input
        type="text"
        className={styles.input}
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        maxLength={200}
      />
      <div className={styles.formActions}>
        <button type="submit" className={styles.btnPrimary} disabled={!name.trim()}>
          <FontAwesomeIcon icon={faCheck} />
          Create
        </button>
        <button type="button" className={styles.btnGhost} onClick={onCancel}>
          <FontAwesomeIcon icon={faXmark} />
          Cancel
        </button>
      </div>
    </form>
  );
}

// ─── Priority Picker Modal ────────────────────────────────────────────────────

interface PriorityPickerProps {
  priorities: Array<{ id: string; name: string; energyLabel: string }>;
  onConfirm: (priorityId: string) => void;
  onCancel: () => void;
}

function PriorityPicker({ priorities, onConfirm, onCancel }: PriorityPickerProps) {
  const [selectedId, setSelectedId] = useState(priorities[0]?.id ?? "");

  return (
    <div className={styles.modalOverlay} onClick={onCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 className={styles.modalTitle}>Choose a Priority</h3>
        <div className={styles.priorityList}>
          {priorities.map((p) => (
            <label key={p.id} className={styles.priorityOption}>
              <input
                type="radio"
                name="priority"
                value={p.id}
                checked={selectedId === p.id}
                onChange={() => setSelectedId(p.id)}
              />
              <span
                className={styles.priorityDot}
                style={{
                  background: ENERGY_COLORS[p.energyLabel as keyof typeof ENERGY_COLORS],
                }}
              />
              <span className={styles.priorityOptionName}>{p.name}</span>
            </label>
          ))}
        </div>
        <div className={styles.formActions}>
          <button
            className={styles.btnPrimary}
            disabled={!selectedId}
            onClick={() => selectedId && onConfirm(selectedId)}
          >
            <FontAwesomeIcon icon={faCheck} />
            Add Block
          </button>
          <button className={styles.btnGhost} onClick={onCancel}>
            <FontAwesomeIcon icon={faXmark} />
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Energy Chart ─────────────────────────────────────────────────────────────

interface EnergyChartProps {
  scenario: Scenario;
  priorities: Array<{ id: string; energyDelta: number; energyLabel: string }>;
}

function EnergyChart({ scenario, priorities }: EnergyChartProps) {
  const points = useMemo(
    () => simulateEnergy(scenario, priorities as Parameters<typeof simulateEnergy>[1]),
    [scenario, priorities],
  );

  const net = useMemo(
    () => netEnergyDelta(points, scenario.startingEnergy),
    [points, scenario.startingEnergy],
  );

  const netColor = net >= 0 ? "var(--color-success)" : "var(--color-danger)";

  return (
    <div className={styles.chartSection}>
      <div className={styles.chartHeader}>
        <h3 className={styles.chartTitle}>
          <FontAwesomeIcon icon={faBolt} className={styles.chartIcon} />
          Energy Curve
        </h3>
        <span className={styles.netBadge} style={{ color: netColor }}>
          Net: {net >= 0 ? "+" : ""}
          {net}%
        </span>
      </div>
      <ResponsiveContainer width="100%" height={100}>
        <AreaChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="energyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6C3BEB" stopOpacity={0.5} />
              <stop offset="95%" stopColor="#6C3BEB" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
            interval={23}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tickFormatter={(v: number) => `${v}%`}
            tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip
            formatter={(value) => [`${value}%`, "Energy"]}
            labelFormatter={(label) => String(label ?? "")}
            contentStyle={{
              background: "var(--color-surface-2)",
              border: "1px solid var(--color-border)",
              borderRadius: "8px",
              color: "var(--color-text)",
              fontSize: "0.85rem",
            }}
          />
          <ReferenceLine
            y={10}
            stroke="var(--color-danger)"
            strokeDasharray="4 4"
            label={{ value: "10%", fill: "var(--color-danger)", fontSize: 10 }}
          />
          <ReferenceLine
            y={scenario.startingEnergy}
            stroke="var(--color-text-muted)"
            strokeDasharray="4 4"
          />
          <Area
            type="monotone"
            dataKey="energy"
            stroke="#6C3BEB"
            strokeWidth={2}
            fill="url(#energyGradient)"
            dot={false}
            activeDot={{ r: 4, fill: "#6C3BEB" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Starting Energy Slider ───────────────────────────────────────────────────

interface StartingEnergyProps {
  value: number;
  onChange: (v: number) => void;
}

function StartingEnergySlider({ value, onChange }: StartingEnergyProps) {
  const color =
    value >= 60
      ? "var(--color-success)"
      : value >= 30
        ? "var(--color-amber)"
        : "var(--color-danger)";
  return (
    <div className={styles.startingEnergy}>
      <label className={styles.startingEnergyLabel}>Starting Energy</label>
      <div className={styles.startingEnergyRow}>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className={styles.energySlider}
          style={{ accentColor: color }}
        />
        <span className={styles.startingEnergyValue} style={{ color }}>
          {value}%
        </span>
      </div>
    </div>
  );
}

// ─── Main ScenarioPage ────────────────────────────────────────────────────────

export function ScenarioPage() {
  const { appActorRef, profileActorRef, scenarioActorRef } = useAppContext();
  const [calState, calSend] = useMachine(calendarMachine);

  const { profiles, activeProfileId } = useSelector(profileActorRef, (s) => s.context);
  const { activeScenarioId } = useSelector(scenarioActorRef, (s) => s.context);

  const [showCreateForm, setShowCreateForm] = useState(false);

  const profile = profiles.find((p) => p.id === activeProfileId);

  if (!profile) {
    appActorRef.send({ type: "BACK_TO_HOME" });
    return null;
  }

  const activeScenario = profile.scenarios.find((s) => s.id === activeScenarioId) ?? null;

  // ─── Calendar event conversion ──────────────────────────────────────────────

  const calendarEvents = useMemo(() => {
    if (!activeScenario) return [];
    return activeScenario.timeBlocks
      .map((tb) => {
        const priority = profile.priorities.find((p) => p.id === tb.priorityId);
        if (!priority) return null;
        const color = ENERGY_COLORS[priority.energyLabel];
        return {
          id: tb.id,
          title: priority.name,
          start: timeBlockToDateStr(tb.day, tb.startMinute),
          end: timeBlockToDateStr(tb.day, tb.startMinute + tb.durationMinutes),
          backgroundColor: color,
          borderColor: color,
          textColor: "#fff",
          extendedProps: { priorityId: priority.id },
        };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);
  }, [activeScenario, profile.priorities]);

  // ─── Calendar handlers ──────────────────────────────────────────────────────

  const handleSelect = useCallback(
    (arg: DateSelectArg) => {
      if (!activeScenario) return;
      const { day, startMinute, durationMinutes } = dateToTimeBlock(arg.start, arg.end);
      const snappedDuration = Math.max(15, Math.round(durationMinutes / 15) * 15);
      calSend({
        type: "SELECT_SLOT",
        day: day as TimeBlock["day"],
        startMinute,
        durationMinutes: snappedDuration,
      });
    },
    [activeScenario, calSend],
  );

  const handleEventDrop = useCallback(
    (arg: EventDropArg) => {
      if (!activeScenario || !arg.event.start || !arg.event.end) return;
      const { day, startMinute, durationMinutes } = dateToTimeBlock(arg.event.start, arg.event.end);
      profileActorRef.send({
        type: "UPDATE_TIME_BLOCK",
        profileId: profile.id,
        scenarioId: activeScenario.id,
        timeBlockId: arg.event.id,
        day: day as TimeBlock["day"],
        startMinute,
        durationMinutes,
      });
    },
    [activeScenario, profile.id, profileActorRef],
  );

  const handleEventResize = useCallback(
    (arg: EventResizeDoneArg) => {
      if (!activeScenario || !arg.event.start || !arg.event.end) return;
      const { day, startMinute, durationMinutes } = dateToTimeBlock(arg.event.start, arg.event.end);
      profileActorRef.send({
        type: "UPDATE_TIME_BLOCK",
        profileId: profile.id,
        scenarioId: activeScenario.id,
        timeBlockId: arg.event.id,
        day: day as TimeBlock["day"],
        startMinute,
        durationMinutes,
      });
    },
    [activeScenario, profile.id, profileActorRef],
  );

  const handleEventClick = useCallback(
    (arg: EventClickArg) => {
      if (!activeScenario) return;
      if (confirm(`Delete "${arg.event.title}"?`)) {
        profileActorRef.send({
          type: "DELETE_TIME_BLOCK",
          profileId: profile.id,
          scenarioId: activeScenario.id,
          timeBlockId: arg.event.id,
        });
      }
    },
    [activeScenario, profile.id, profileActorRef],
  );

  const handlePriorityConfirm = useCallback(
    (priorityId: string) => {
      if (!activeScenario || !calState.context.pendingSlot) return;
      const { day, startMinute, durationMinutes } = calState.context.pendingSlot;
      profileActorRef.send({
        type: "ADD_TIME_BLOCK",
        profileId: profile.id,
        scenarioId: activeScenario.id,
        priorityId,
        day,
        startMinute,
        durationMinutes,
      });
      calSend({ type: "CONFIRM" });
    },
    [activeScenario, calState.context.pendingSlot, profile.id, profileActorRef, calSend],
  );

  // ─── Scenario CRUD ──────────────────────────────────────────────────────────

  function handleCreateScenario(name: string, description: string, type: "actual" | "desired") {
    // profile is guaranteed non-null here because of the early-return guard above
    const profileId = profile!.id;
    profileActorRef.send({
      type: "CREATE_SCENARIO",
      profileId,
      name,
      description,
      scenarioType: type,
    });
    setShowCreateForm(false);
    // Select the newly created scenario (it's the last one added)
    // We'll select it after the state update via a short delay workaround
    // by watching for the new scenario in an effect — but simplest: select after next render
    // For now we select the last scenario in the next tick
    setTimeout(() => {
      const updated = profiles.find((p) => p.id === activeProfileId);
      if (!updated) return;
      const last = updated.scenarios[updated.scenarios.length - 1];
      if (last) scenarioActorRef.send({ type: "SELECT_SCENARIO", id: last.id });
    }, 0);
  }

  function handleDeleteScenario(scenarioId: string) {
    if (!confirm("Delete this scenario and all its time blocks?")) return;
    profileActorRef.send({
      type: "DELETE_SCENARIO",
      profileId: profile!.id,
      scenarioId,
    });
    if (activeScenarioId === scenarioId) {
      scenarioActorRef.send({ type: "DESELECT_SCENARIO" });
    }
  }

  function handleStartingEnergyChange(value: number) {
    if (!activeScenario) return;
    profileActorRef.send({
      type: "UPDATE_SCENARIO",
      profileId: profile!.id,
      scenarioId: activeScenario.id,
      name: activeScenario.name,
      description: activeScenario.description,
      scenarioType: activeScenario.type,
      startingEnergy: value,
    });
  }

  // ─── Stats ──────────────────────────────────────────────────────────────────

  const scheduledHours = activeScenario
    ? Math.round((totalScheduledMinutes(activeScenario) / 60) * 10) / 10
    : 0;
  const utilizationPct = activeScenario
    ? Math.round((totalScheduledMinutes(activeScenario) / (168 * 60)) * 100)
    : 0;

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <button
          className={styles.backBtn}
          onClick={() => appActorRef.send({ type: "BACK_TO_PROFILE_OVERVIEW" })}
        >
          <FontAwesomeIcon icon={faChevronLeft} />
          {profile.name}
        </button>
        <h1 className={styles.pageTitle}>Weekly Scenarios</h1>
      </header>

      <div className={styles.layout}>
        {/* Left panel: scenario list + settings */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarSection}>
            <div className={styles.sidebarHeader}>
              <h2 className={styles.sidebarTitle}>Scenarios</h2>
              {!showCreateForm && (
                <button className={styles.addBtn} onClick={() => setShowCreateForm(true)}>
                  <FontAwesomeIcon icon={faPlus} />
                </button>
              )}
            </div>

            {showCreateForm && (
              <ScenarioForm
                onSave={handleCreateScenario}
                onCancel={() => setShowCreateForm(false)}
              />
            )}

            {profile.scenarios.length === 0 && !showCreateForm && (
              <p className={styles.emptyNote}>No scenarios yet. Create one to start planning.</p>
            )}

            <ul className={styles.scenarioList}>
              {profile.scenarios.map((s) => (
                <li
                  key={s.id}
                  className={`${styles.scenarioItem} ${s.id === activeScenarioId ? styles.active : ""}`}
                  onClick={() => scenarioActorRef.send({ type: "SELECT_SCENARIO", id: s.id })}
                >
                  <div className={styles.scenarioItemContent}>
                    <span className={styles.scenarioName}>{s.name}</span>
                    <span className={styles.scenarioBadge}>{s.type}</span>
                  </div>
                  <button
                    className={styles.deleteBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteScenario(s.id);
                    }}
                    aria-label={`Delete ${s.name}`}
                  >
                    <FontAwesomeIcon icon={faTrash} />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {activeScenario && (
            <>
              <div className={styles.sidebarSection}>
                <StartingEnergySlider
                  value={activeScenario.startingEnergy}
                  onChange={handleStartingEnergyChange}
                />
              </div>

              <div className={styles.sidebarSection}>
                <div className={styles.statsRow}>
                  <div className={styles.stat}>
                    <FontAwesomeIcon icon={faClock} className={styles.statIcon} />
                    <span className={styles.statValue}>{scheduledHours}h</span>
                    <span className={styles.statLabel}>Scheduled</span>
                  </div>
                  <div className={styles.stat}>
                    <span
                      className={styles.statValue}
                      style={{
                        color: utilizationPct > 90 ? "var(--color-danger)" : "var(--color-success)",
                      }}
                    >
                      {utilizationPct}%
                    </span>
                    <span className={styles.statLabel}>Utilization</span>
                  </div>
                </div>
                {utilizationPct > 90 && (
                  <p className={styles.warning}>⚠ Over 90% of your week is scheduled.</p>
                )}
              </div>

              <div className={styles.sidebarSection}>
                <h3 className={styles.sidebarTitle}>Priority Legend</h3>
                <ul className={styles.legend}>
                  {(
                    ["very-draining", "draining", "neutral", "restoring", "very-restoring"] as const
                  ).map((label) => (
                    <li key={label} className={styles.legendItem}>
                      <span
                        className={styles.legendDot}
                        style={{ background: ENERGY_COLORS[label] }}
                      />
                      <span className={styles.legendText}>{ENERGY_LABEL_TEXT[label]}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.sidebarSection}>
                <p className={styles.hint}>
                  Drag on the calendar to add a time block. Drag blocks to move them. Drag the
                  bottom edge to resize. Click a block to delete it.
                </p>
              </div>
            </>
          )}
        </aside>

        {/* Main area */}
        <main className={styles.main}>
          {!activeScenario ? (
            <div className={styles.emptyState}>
              <FontAwesomeIcon icon={faPencil} className={styles.emptyIcon} />
              <h2 className={styles.emptyTitle}>Select or create a scenario</h2>
              <p className={styles.emptyDesc}>
                Choose a scenario from the left panel, or create a new one to start building your
                week.
              </p>
              <button className={styles.btnPrimary} onClick={() => setShowCreateForm(true)}>
                <FontAwesomeIcon icon={faPlus} />
                New Scenario
              </button>
            </div>
          ) : (
            <>
              <div className={styles.scenarioToolbar}>
                <div>
                  <h2 className={styles.scenarioTitle}>{activeScenario.name}</h2>
                  {activeScenario.description && (
                    <p className={styles.scenarioDesc}>{activeScenario.description}</p>
                  )}
                </div>
                <span className={`${styles.typeBadge} ${styles[activeScenario.type]}`}>
                  {activeScenario.type}
                </span>
              </div>

              <div className={styles.calendarWrapper}>
                <FullCalendar
                  plugins={[timeGridPlugin, interactionPlugin]}
                  initialView="timeGridWeek"
                  timeZone="UTC"
                  initialDate="2024-01-07"
                  validRange={{ start: "2024-01-07", end: "2024-01-14" }}
                  headerToolbar={false}
                  dayHeaderFormat={{ weekday: "long" }}
                  slotDuration="00:15:00"
                  snapDuration="00:15:00"
                  slotLabelInterval="01:00"
                  slotLabelFormat={{ hour: "numeric", hour12: true }}
                  scrollTime="07:00:00"
                  slotMinTime="00:00:00"
                  slotMaxTime="24:00:00"
                  height="100%"
                  expandRows
                  selectable
                  selectMirror
                  editable
                  eventResizableFromStart={false}
                  events={calendarEvents}
                  select={handleSelect}
                  eventDrop={handleEventDrop}
                  eventResize={handleEventResize}
                  eventClick={handleEventClick}
                  eventTimeFormat={{ hour: "numeric", minute: "2-digit", hour12: true }}
                  nowIndicator={false}
                  allDaySlot={false}
                />
              </div>

              <EnergyChart scenario={activeScenario} priorities={profile.priorities} />
            </>
          )}
        </main>
      </div>

      {/* Priority picker modal */}
      {calState.matches("pickingPriority") && calState.context.pendingSlot && (
        <PriorityPicker
          priorities={profile.priorities.sort((a, b) => a.order - b.order)}
          onConfirm={handlePriorityConfirm}
          onCancel={() => calSend({ type: "CANCEL" })}
        />
      )}
    </div>
  );
}

# Personal Priorities — Design Document

## 1. Project Overview

**Purpose:** A personal simulation tool that models a realistic year of daily life. It takes a
hardcoded baseline schedule of recurring activities, applies fuzzy timing and energy effects
drawn from probability distributions, and runs behavioral coping rules to produce a simulated
actual year. The result is a scrollable timeline that shows how a planned schedule holds up under
real-world unpredictability.

**This is a personal tool, not a general-purpose app.** The event types, schedule, deadlines, and
coping rules are hardcoded to reflect one person's specific life. There is no CRUD interface.

**Goals:**

- Model a year of life with realistic fuzziness in timing and energy effects
- Identify how often and under what conditions burnout occurs
- Validate that planned buffer time and coping rules handle the unexpected well
- Produce a visual timeline that feels realistic enough to cross-check against intuition

**Success Criteria:**

- Running the simulation produces a full year of plausible events and energy traces
- The timeline is navigable day-by-day and week-by-week
- Burnout events (any energy dimension hitting 0%) are visible and countable
- Re-running with the same seed produces identical results

---

## 2. Core Concepts

### Planned vs. Actual

- **Planned Events** — The baseline schedule: what is intended on any given day. A repeating
  weekly pattern with monthly and annual overrides. Stored as hardcoded TypeScript constants in
  `src/data/`.
- **Actual Events** — Simulation output. The planned schedule run through fuzzy distributions and
  coping rules. Start times deviate, durations vary, events get shortened or skipped, and Stress
  Events are inserted by the engine.

### The Four Energy Dimensions

Each dimension is tracked independently from 0–100% throughout the simulation. They influence
each other and affect the simulation's scheduling behavior.

| Dimension | What it represents                                                           |
| --------- | ---------------------------------------------------------------------------- |
| Physical  | Body energy — stamina, physical readiness                                    |
| Mental    | Cognitive energy — focus, decision-making capacity                           |
| Spiritual | Purpose/meaning energy — sense of groundedness and motivation                |
| Social    | Interpersonal energy — comfort with others, connection, relational bandwidth |

**Cross-dimension interactions:**

- Low Physical reduces the recovery rate of Mental Energy during rest events
- When any dimension drops below 20%, the probability of late starts and duration overruns
  increases for all event types
- When any dimension hits 0%, the simulation inserts a forced Recovery Event (rest/sit-down/nap)

### Fuzziness

Events are not specified with fixed times and durations. Instead, they carry probability
distribution parameters. At simulation time, actual values are sampled from those distributions
using a seeded PRNG, producing a different-but-plausible realization of the same schedule each
run.

**Supported distributions:**

| Distribution   | Parameters             | Typical use                                    |
| -------------- | ---------------------- | ---------------------------------------------- |
| `gaussian`     | mean, stddev           | Natural variation (sleep duration, work hours) |
| `uniform`      | min, max               | Equal chance across a window                   |
| `skewedNormal` | mean, stddev, skewness | Events that tend to run long more than short   |
| `fixed`        | value                  | Deterministic (a hard-scheduled anchor)        |

---

## 3. Event Types

Event Types are hardcoded TypeScript constants in `src/data/eventTypes.ts`. Each has a name,
category, priority level, color, fuzzy duration spec, and energy effects on each dimension. There
is no UI for editing them.

### Priority Levels

Priority governs which events get skipped or shortened first when coping rules fire.

| Level      | Meaning                                                        |
| ---------- | -------------------------------------------------------------- |
| `critical` | Never skipped (e.g. Work, Sleep, Hayley's Health)              |
| `high`     | Skipped last (e.g. Date Night, Church, Exercise)               |
| `medium`   | Skipped after Low (e.g. Shower, Meals, Routines)               |
| `low`      | First to be skipped or shortened (e.g. Shave, Clean up Dinner) |

### Defined Event Types

| Event Type               | Category        | Priority |
| ------------------------ | --------------- | -------- |
| Sleep                    | Rest            | critical |
| Shower                   | Morning Routine | medium   |
| Breakfast                | Meals           | medium   |
| Shave                    | Morning Routine | low      |
| Feed Cat                 | Household       | medium   |
| Exercise Cat             | Household       | medium   |
| Exercise                 | Health          | low      |
| Work                     | Work            | critical |
| Lunch                    | Meals           | medium   |
| Make Dinner              | Meals           | medium   |
| Eat Dinner               | Meals           | medium   |
| Clean Up Dinner          | Household       | low      |
| Plan Next Day            | Evening Routine | medium   |
| Relationship Discussion  | Evening Routine | high     |
| Piano Improv             | Personal        | low      |
| Hobby Time (Programming) | Personal        | medium   |
| Church Meetings          | Spiritual       | high     |
| Church Work              | Spiritual       | medium   |
| DnD Session              | Social          | high     |
| Family Dinner            | Social          | high     |
| Date Night               | Social          | critical |
| PTO                      | Work            | high     |
| Hayley's Health Event    | Family          | critical |
| Stress Event             | System          | —        |
| Recovery Event           | System          | —        |
| Low-Energy Break         | System          | —        |

### Recurring Calendar Pattern

The baseline schedule is a repeating weekly pattern with the following overrides:

| Pattern              | Events applied                                                           |
| -------------------- | ------------------------------------------------------------------------ |
| Every Sunday         | Church Meetings, Church Work                                             |
| Every other Saturday | DnD Session                                                              |
| Every Friday evening | Date Night (typical)                                                     |
| ~1× per month        | Family Dinner                                                            |
| 1–2× per month       | PTO                                                                      |
| ~9 days per month    | Hayley's Health Event (migraine day, assistance multiple times that day) |
| Utah / US holidays   | PTO substitute                                                           |

---

## 4. Energy Effects Model

### Effect Shape (Time Curve)

Each event type specifies how its energy effect is delivered over its duration. The curve
controls how the per-time-slot delta is weighted across the event.

| Curve       | Description                                         | Example                              |
| ----------- | --------------------------------------------------- | ------------------------------------ |
| `burst`     | Full effect delivered immediately at start          | Cold shower, espresso                |
| `linear`    | Even rate throughout                                | Work steadily draining Mental energy |
| `ramp-up`   | Slow start, accelerating rate                       | Long cardio session                  |
| `delayed`   | Near zero then grows (effect after event)           | Post-exercise endorphin lift         |
| `peak-fade` | Rises then falls over duration                      | Social event (engaging then tiring)  |
| `recovery`  | Logarithmic: large gains early, diminishing returns | Sleep                                |

### Flow Rate Distribution

The rate of energy change (units per hour) is itself fuzzy. Each effect on an event type
specifies a distribution rather than a fixed rate. The simulation samples from it once per event
instance.

```typescript
interface EnergyEffect {
  dimension: "physical" | "mental" | "spiritual" | "social";
  curve: TimeCurve;
  rateDistribution: DistributionSpec; // units/hour; negative = drain, positive = restore
}
```

**Example — Sleep:**

| Dimension | Curve      | Rate distribution                  |
| --------- | ---------- | ---------------------------------- |
| Physical  | `recovery` | `gaussian(mean=+8/hr, stddev=2)`   |
| Mental    | `recovery` | `gaussian(mean=+7/hr, stddev=1.5)` |
| Spiritual | `linear`   | `gaussian(mean=+1/hr, stddev=0.5)` |
| Social    | `linear`   | `fixed(0)`                         |

**Example — Work:**

| Dimension | Curve    | Rate distribution                  |
| --------- | -------- | ---------------------------------- |
| Physical  | `linear` | `gaussian(mean=-1/hr, stddev=0.5)` |
| Mental    | `linear` | `gaussian(mean=-5/hr, stddev=1.5)` |
| Spiritual | `linear` | `gaussian(mean=-1/hr, stddev=0.5)` |
| Social    | `linear` | `gaussian(mean=-2/hr, stddev=1)`   |

---

## 5. Fuzzy Event Specification

### Data Structures

```typescript
interface FuzzyTime {
  baseMins: number; // minutes from midnight
  offsetDistribution: DistributionSpec; // random offset added to baseMins
}

interface FuzzyDuration {
  distribution: DistributionSpec; // total duration in minutes
  minMins: number; // hard floor
  maxMins: number; // hard ceiling
}
```

**Example — Sleep:**

- Start time: `{ baseMins: 22*60, offsetDistribution: gaussian(mean=0, stddev=90) }`
  → Usually 10 pm, but anywhere from ~8 pm to midnight is common
- Duration: `{ distribution: gaussian(mean=480, stddev=45), minMins: 240, maxMins: 600 }`
  → Usually 8 hours, rarely under 4 or over 10

### Day Pattern

Planned events specify which days of the year they occur on via a `DayPattern`:

```typescript
type DayPattern =
  | { type: "weekdays"; days: (0 | 1 | 2 | 3 | 4 | 5 | 6)[] }
  | { type: "specificDate"; date: string } // ISO 8601
  | { type: "nthWeekdayOfMonth"; n: number; weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6 }
  | { type: "everyOtherWeekday"; weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6; startDate: string }
  | { type: "monthlyOnce" }
  | { type: "holiday" };
```

---

## 6. Deadline System

Deadlines are hard constraints anchored to fixed clock times. They are independent of events and
appear on their own row in the timeline visualization.

```typescript
interface Deadline {
  id: string;
  name: string;
  dayPattern: DayPattern;
  timeMins: number; // fixed time (minutes from midnight)
  condition: DeadlineCondition;
  penaltyScale: number; // 0.5–2.0; multiplies stress event severity
}

type DeadlineCondition =
  | { type: "beAt"; eventTypeId: string }
  | { type: "accumulatedHours"; eventTypeId: string; hours: number };
```

**Examples:**

- "Work Meeting at 10am" — `beAt: Work` by 10:00
- "6h Work complete by 4pm" — `accumulatedHours: Work, hours: 6` by 16:00

### When a Hard Deadline Is Missed

1. A `Stress Event` is inserted into Actual Events at the deadline time
2. Stress severity = `penaltyScale × (1 + deficitFactor)`, where `deficitFactor` increases the
   more depleted the current energy state is (already burnt out → worse stress spiral)
3. The Stress Event drains Mental and Physical energy over a multi-hour decay curve

---

## 7. Coping Rules (Behavioral Logic)

Rules are hardcoded TypeScript functions in `src/data/copingRules.ts`. They are evaluated by the
simulation engine at each decision point during event scheduling.

### Rule Catalog

```typescript
// Running 15+ min late for a Hard Deadline:
// 1. Skip the lowest-priority pending event in the current chain
// 2. If still late, shorten the current event to its minMins floor
// 3. If still late, insert a Rush modifier (stress penalty, no time savings)
rules.lateForDeadline = (state: SimState): ScheduleAction[] => { ... }

// Any energy dimension < 20% during a Work event:
// Insert a 30-minute Low-Energy Break (piano, reading, gaming, or walk —
// chosen based on which energy type is lowest)
rules.lowEnergyBreakAtWork = (state: SimState): ScheduleAction[] => { ... }

// Previous night's sleep duration < 6h:
// Morning Routine duration multiplied by 1.5
rules.shortSleepMorningPenalty = (state: SimState): ScheduleAction[] => { ... }

// Recovery Event trigger:
// Any dimension hits 0% — insert a 30-minute forced rest
rules.forceRecovery = (state: SimState): ScheduleAction[] => { ... }
```

### Rush Modifier

When the `lateForDeadline` rule cannot find enough time by skipping/shortening, a Rush modifier
is applied to the commute or transition to the deadline location. This inserts a `Stress Event`
of moderate severity (no time saved, but energy penalty incurred).

---

## 8. Simulation Engine

### Algorithm

The simulation runs a discrete-event simulation over 365 days using a seeded PRNG. Because the
computation is heavy (52,560 energy slots × 4 dimensions), it runs in a **Web Worker** to avoid
blocking the UI.

```
Initialize:
  - Set starting energy values (from config)
  - Seed PRNG
  - Set date to Jan 1

For each day (0–364):
  1. Collect planned events matching the day's DayPattern
  2. Sample actual start times and durations from fuzzy specs
  3. Check for collisions; apply coping rules to resolve them
  4. Check deadlines; evaluate conditions against actual schedule
  5. Insert Stress Events for missed deadlines
  6. Simulate energy trace through the day (15-min increments):
       a. Find active event for each 15-min slot
       b. Compute per-dimension delta using curve weighting × sampled rate
       c. Apply cross-dimension modifiers (low Physical → reduced Mental recovery)
       d. Check energy floors: insert Recovery Events if any dimension hits 0%
       e. Clamp all values to [0, 100]
  7. Carry energy state forward to next day

Output: SimulationResult
```

### Energy Simulation Detail (15-minute granularity)

The full year contains **52,560 time slots** (365 × 24 × 4 per hour). For each slot, the engine
computes an energy delta for each of the four dimensions based on the active event's effect curve
and sampled rate:

```
slotDelta[d] = sampleRate[d] × (15/60) × curveWeight(curve, slotIndexInEvent, totalSlots)
newEnergy[d] = clamp(energy[d] + slotDelta[d] + crossDimensionModifier, 0, 100)
```

### Simulation Configuration

Configurable inputs shown near the "Simulate My Year" button:

| Input                     | Default                                      |
| ------------------------- | -------------------------------------------- |
| Seed                      | Random (shown after run for reproducibility) |
| Starting Physical Energy  | 80%                                          |
| Starting Mental Energy    | 75%                                          |
| Starting Spiritual Energy | 70%                                          |
| Starting Social Energy    | 75%                                          |

---

## 9. Timeline Visualization

Built with **PixiJS v8** for high-performance canvas rendering. The timeline covers a full year
and is navigated by horizontal scrolling.

### Layout (6 rows, top to bottom)

```
┌────────────────────────────────────────────────────────────┐
│  Actual Energy Graph    (4 lines: Physical/Mental/         │
│                          Spiritual/Social)                  │
├────────────────────────────────────────────────────────────┤
│  Actual Events          (simulation output — labeled bars)  │
├────────────────────────────────────────────────────────────┤
│  Deadlines              (labeled vertical markers)          │
├────────────────────────────────────────────────────────────┤
│  Planned Events         (baseline — labeled bars)           │
├────────────────────────────────────────────────────────────┤
│  Planned Energy Graph   (4 lines, same color, faded)        │
├────────────────────────────────────────────────────────────┤
│  Timeline Axis          (day labels + hour tick marks)      │
└────────────────────────────────────────────────────────────┘
```

### Timeline Axis

```
| 12am | 1am | 2am | 3am | 4am | 5am | ... | 11pm |
               Monday, Jan 26
```

Day label is centered under the day's span. Hour ticks appear at each hour boundary.

### Navigation

- Horizontal scroll to move through the year
- Buttons: **Prev Day**, **Next Day**, **Prev Week**, **Next Week**
- Default view on load: first day of the simulated year

### Event Bar Rendering

Events appear as horizontal labeled bars in both the Actual and Planned rows:

```
|--- 8h Sleep ---| |--45m Morning Routine--| |--- 9h Work ---|
```

- Bar color: derived from the event type's dominant energy effect dimension
- Label and duration shown if the bar is wide enough to fit
- Overlapping actual events shown with a striped pattern
- Stress Events shown in rose red (`#F43F5E`) with a ⚡ icon
- Recovery Events shown in teal

### Deadline Markers

Deadlines row shows vertical dashed markers with labels above:

```
^ 10am Work Meeting                   ^ 4pm: 6h Work Done
```

Missed deadlines are colored red; met deadlines are colored green (evaluated post-simulation).

### Energy Line Graph

- 4 lines per graph:
  - Physical — amber `#F59E0B`
  - Mental — violet `#6C3BEB`
  - Spiritual — purple `#A855F7`
  - Social — emerald `#10B981`
- Y-axis: 0–100%
- Semi-transparent red fill below 20% on each line (danger zone)
- Planned graph: same colors, faded/dashed
- Actual graph: bright/solid

### Performance

PixiJS culls off-screen content automatically. The engine pre-computes all event and energy data
before rendering begins; the canvas only draws what is visible in the current viewport.

---

## 10. Additional Pages

### Home Page

Brief introduction and the "Simulate My Year" button. Shows the last simulation's seed and
summary stats if one has been run before.

### Event Types Page (read-only)

Lists all event types with:

- Name, category, priority badge
- Planned duration distribution (shown as a small labeled range: "usually 7–9h")
- Energy effects per dimension (color-coded bars showing expected hourly rate and curve type)

### Simulation Page

Contains the simulation controls (seed + starting energy sliders) above the 6-row PixiJS
timeline. The "Simulate My Year" button triggers the Web Worker run; a progress bar is shown
while computing. Once complete, the timeline renders.

### Simulation Summary (inline, below timeline)

- Total burnout days (any dimension hit 0%)
- Total stress events
- Total missed deadlines
- Weekly burnout frequency (burnout days per week on average)
- Per-dimension lows: lowest point reached and which day

---

## 11. Data Models

All hardcoded data lives in `src/data/`. Only simulation results and last-run config are
persisted to LocalStorage.

```typescript
// src/types/index.ts

export type EnergyDimension = "physical" | "mental" | "spiritual" | "social";

export type TimeCurve = "burst" | "linear" | "ramp-up" | "delayed" | "peak-fade" | "recovery";

export type DistributionSpec =
  | { type: "gaussian"; mean: number; stddev: number }
  | { type: "uniform"; min: number; max: number }
  | { type: "skewedNormal"; mean: number; stddev: number; skewness: number }
  | { type: "fixed"; value: number };

export interface EnergyEffect {
  dimension: EnergyDimension;
  curve: TimeCurve;
  rateDistribution: DistributionSpec; // units/hour; negative = drain
}

export interface EventType {
  id: string;
  name: string;
  category: string;
  priority: "critical" | "high" | "medium" | "low";
  color: string; // hex
  effects: EnergyEffect[];
  defaultDuration: FuzzyDuration;
}

export interface FuzzyTime {
  baseMins: number;
  offsetDistribution: DistributionSpec;
}

export interface FuzzyDuration {
  distribution: DistributionSpec; // minutes
  minMins: number;
  maxMins: number;
}

export type DayPattern =
  | { type: "weekdays"; days: (0 | 1 | 2 | 3 | 4 | 5 | 6)[] }
  | { type: "specificDate"; date: string }
  | { type: "nthWeekdayOfMonth"; n: number; weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6 }
  | { type: "everyOtherWeekday"; weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6; startDate: string }
  | { type: "monthlyOnce" }
  | { type: "holiday" };

export interface PlannedEvent {
  id: string;
  eventTypeId: string;
  dayPattern: DayPattern;
  plannedStart: FuzzyTime;
  plannedDuration: FuzzyDuration;
}

export interface Deadline {
  id: string;
  name: string;
  dayPattern: DayPattern;
  timeMins: number; // fixed
  condition: DeadlineCondition;
  penaltyScale: number; // 0.5–2.0
}

export type DeadlineCondition =
  | { type: "beAt"; eventTypeId: string }
  | { type: "accumulatedHours"; eventTypeId: string; hours: number };

// --- Simulation output ---

export interface ActualEvent {
  id: string;
  eventTypeId: string;
  dayIndex: number; // 0–364
  startMins: number; // minutes from midnight
  durationMins: number;
  wasDelayed: boolean;
  wasShortened: boolean;
  wasSkipped: boolean;
}

export interface SimulationConfig {
  seed: number;
  startingEnergy: Record<EnergyDimension, number>;
}

export interface SimulationResult {
  config: SimulationConfig;
  actualEvents: ActualEvent[];
  // energyTrace[slotIndex][dimensionIndex] — 52,560 × 4
  // slotIndex = dayIndex * 96 + quarterHourOfDay
  energyTrace: number[][];
  stressEvents: ActualEvent[];
  recoveryEvents: ActualEvent[];
  missedDeadlines: { deadlineId: string; dayIndex: number }[];
  summary: SimulationSummary;
}

export interface SimulationSummary {
  burnoutDays: number[];
  criticalLows: { dayIndex: number; dimension: EnergyDimension; minValue: number }[];
  totalStressEvents: number;
  totalMissedDeadlines: number;
  weeklyBurnoutFrequency: number;
}
```

---

## 12. Architecture

### Directory Structure

```
src/
  data/                     # Hardcoded constants — the "model" of one person's life
    eventTypes.ts           # All EventType definitions
    plannedEvents.ts        # Baseline year schedule (PlannedEvent records)
    deadlines.ts            # All Deadline definitions
    copingRules.ts          # Behavioral rule functions
  machines/
    appMachine.ts           # Routing: home | eventTypes | simulation
    simulationMachine.ts    # Seed, starting energy, run state, result storage
  components/
    timeline/               # PixiJS-backed 6-row timeline
      TimelineCanvas.tsx
      TimelineRow.tsx
      EventBars.tsx
      EnergyGraph.tsx
      DeadlineMarkers.tsx
      TimelineAxis.tsx
    eventTypes/             # Read-only Event Types list
    shared/                 # Button, Badge, Slider, ProgressBar, etc.
  pages/
    HomePage.tsx
    EventTypesPage.tsx
    SimulationPage.tsx
  services/
    simulation.ts           # Core simulation engine (pure function, runs in Web Worker)
    energyCalc.ts           # Curve weighting and cross-dimension modifiers
    distributions.ts        # Seeded PRNG + distribution samplers
    storage.ts              # Persist last SimulationResult to LocalStorage
  workers/
    simulation.worker.ts    # Web Worker wrapper for simulation.ts
  types/
    index.ts
```

### State Management

All application state lives in XState v5 machines. React components are purely presentational.

| Machine             | Responsibility                                                             |
| ------------------- | -------------------------------------------------------------------------- |
| `appMachine`        | Current view/route                                                         |
| `simulationMachine` | Config inputs, run progress, last `SimulationResult`, Web Worker lifecycle |

### Simulation as a Pure Function

```typescript
function simulate(
  plannedEvents: PlannedEvent[],
  deadlines: Deadline[],
  eventTypes: EventType[],
  rules: CopingRule[],
  config: SimulationConfig,
): SimulationResult;
```

Pure and deterministic given the same seed. Testable in isolation. Run inside a Web Worker.

### Data Flow

```
User clicks "Simulate My Year"
  → simulationMachine dispatches RUN event
  → Web Worker receives config + hardcoded data
  → simulate() runs, posts progress updates
  → simulationMachine receives SimulationResult
  → storage.ts persists result
  → TimelineCanvas re-renders from SimulationResult
```

---

## 13. UI/UX Guidelines

### Visual Style

Bold, purposeful, personal — the app is a private analysis tool, not a productivity product.

- **Color palette:** Primary: deep violet `#6C3BEB`. Amber `#F59E0B`. Emerald `#10B981`.
  Rose `#F43F5E`. Neutral: slate. Dark background (slate-900).
- **Typography:** Bold display font for headings; legible sans-serif for body.
- **Cards and surfaces:** Rounded corners (12px), subtle drop shadows.

### Energy Dimension Colors

| Dimension      | Color   | Hex       |
| -------------- | ------- | --------- |
| Physical       | Amber   | `#F59E0B` |
| Mental         | Violet  | `#6C3BEB` |
| Spiritual      | Purple  | `#A855F7` |
| Social         | Emerald | `#10B981` |
| Stress Event   | Rose    | `#F43F5E` |
| Recovery Event | Teal    | `#2DD4BF` |

### Accessibility

- Minimum contrast ratio 4.5:1 for all text
- All interactive controls keyboard-navigable
- Energy graph lines use both color and distinct line styles (solid, dashed, dotted, dash-dot)
  for color-blind accessibility
- `prefers-reduced-motion`: disable canvas scroll animations

### Responsive Strategy

Desktop-first. Minimum supported width: 1280px for the Simulation Page. Other pages are
responsive down to 768px.

---

## 14. Phase Plan

### Phase 0 — Foundation

- Clean up existing boilerplate
- Set up `src/types/index.ts` with all data models
- Set up `src/services/distributions.ts` (seeded PRNG using `seedrandom`; Gaussian, Uniform,
  SkewedNormal, Fixed samplers)
- Set up `src/services/storage.ts` for persisting `SimulationResult`

### Phase 1 — Data Layer

- Define all EventType records in `src/data/eventTypes.ts` with energy effects
- Define baseline PlannedEvent schedule in `src/data/plannedEvents.ts`
- Define Deadlines in `src/data/deadlines.ts`
- Write distribution sampler tests with fixed seeds

### Phase 2 — Simulation Engine

- Implement `src/services/simulation.ts`
- Implement energy curve weighting in `src/services/energyCalc.ts`
- Implement coping rules in `src/data/copingRules.ts`
- Web Worker wrapper (`src/workers/simulation.worker.ts`)
- Write simulation tests with fixed seeds (verify energy traces, stress event insertion)

### Phase 3 — Timeline Visualization

- PixiJS canvas scaffold with 6-row layout
- Timeline axis with day and hour labels; horizontal scroll + day/week navigation
- Planned Events and Actual Events bars with labels
- Deadline markers
- Energy line graphs (both Planned and Actual)

### Phase 4 — Pages & Polish

- Home Page with last simulation summary
- Event Types read-only page
- Simulation controls (seed + starting energy sliders + Simulate button)
- Simulation summary section below timeline
- UI polish, empty states, color refinement

---

## 15. Resolved Decisions

| #   | Decision                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **No CRUD.** All event types, schedules, deadlines, and rules are hardcoded TypeScript. There is no user-facing editor.                                                     |
| 2   | **Four energy dimensions.** Physical, Mental, Spiritual, Social — each tracked independently with cross-dimension interaction modifiers.                                    |
| 3   | **Fuzzy via distributions.** Each event's start time offset and duration are sampled from a named distribution (Gaussian, Uniform, SkewedNormal, Fixed) at simulation time. |
| 4   | **Seeded PRNG.** `seedrandom` library provides reproducible runs. Seed is shown after a run and can be re-entered to replay identically.                                    |
| 5   | **Hard deadlines as anchors.** Deadlines are fixed-time constraints. Missing them inserts a Stress Event whose severity scales with current energy state.                   |
| 6   | **Coping rules in TypeScript.** Behavioral rules (skip/shorten, low-energy break, rush penalty) are hardcoded functions, not a configuration language.                      |
| 7   | **Web Worker for simulation.** The 52,560-slot energy trace computation runs off the main thread with progress updates.                                                     |
| 8   | **PixiJS for timeline.** Canvas rendering handles a full year of event bars efficiently. Off-screen culling keeps performance smooth.                                       |
| 9   | **Starting energy configurable per run.** Four sliders near the Simulate button, one per dimension, default to (Physical 80%, Mental 75%, Spiritual 70%, Social 75%).       |
| 10  | **Energy floor = forced rest.** Any dimension hitting 0% causes the engine to insert a 30-minute Recovery Event.                                                            |

---

## 16. Open Questions

| #   | Question                                                                                                                                                                                 | Impact              |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1   | Should Hayley's Health Events be modeled as a single all-day modifier (raising duration variance on other events) or as discrete multi-instance assist events scattered through the day? | Simulation accuracy |
| 2   | Should the energy graph show absolute % or relative change from starting energy?                                                                                                         | Chart readability   |
| 3   | Should the simulation support a step-through mode (advance day by day, inspecting state) or always run to completion?                                                                    | UX / debugging      |
| 4   | What are the energy effects of PTO? (Presumably more restoring than a normal workday, but by how much?)                                                                                  | Data calibration    |
| 5   | Should Church Work and Church Meetings be a single combined Sunday block, or two separate events that can be independently skipped/shortened by coping rules?                            | Data modeling       |

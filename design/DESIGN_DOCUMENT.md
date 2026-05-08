# Personal Priorities — Design Document

## 1. Project Overview

**Purpose:** A single-page web application that helps people understand when their lifestyle is
causing burnout and build a reliable, stable plan for avoiding it. Users map their weekly
activities as time blocks on a calendar, assign each activity an energy-drain or energy-restore
rating, and immediately see whether their planned week ends with a net energy gain, neutral
balance, or accumulating deficit.

**Goals:**

- Make burnout visible before it happens, not after
- Let people compare what they _actually_ do against what they _want_ to do
- Provide an honest accounting of both time and energy, not just schedules

**Success Criteria:**

- A user can build a complete weekly scenario (time + energy) in under 15 minutes
- Warnings appear automatically when time overcommitment (>90%) or energy deficit is detected
- Data persists reliably across browser sessions without requiring an account
- Exporting and re-importing a profile produces an identical result

---

## 2. Target Audience

### Primary Persona — "The Overwhelmed Planner"

- 25–45 years old, professional or student
- Already has too many commitments, suspects burnout but cannot pinpoint the cause
- Wants a visual tool that mirrors reality, not an abstract productivity framework
- Desktop user, likely uses the app at home in the evening to reflect on the week

### Secondary Persona — "The Optimizer"

- Wants to design an ideal week or model a difficult future period (e.g. a big project sprint)
- Uses the "hypothetical scenario" feature to plan before committing
- May create multiple named scenarios and compare them

---

## 3. Feature List

### MVP (Phase 1 — full feature set)

| #   | Feature                                                                   | Priority |
| --- | ------------------------------------------------------------------------- | -------- |
| 1   | Multi-profile support with LocalStorage persistence                       | P0       |
| 2   | Priorities list per profile — preloaded defaults, fully CRUD + categories | P0       |
| 3   | Energy model — per-priority energy delta (%), color-coded blocks          | P0       |
| 4   | Drag-and-drop weekly calendar at 15-minute granularity                    | P0       |
| 5   | Energy line graph across the week                                         | P0       |
| 6   | Time utilization indicator + overcommitment warning (>90%)                | P0       |
| 7   | Energy deficit warning (<10% at any point; net drain at end of week)      | P0       |
| 8   | Named scenarios per profile (unlimited)                                   | P0       |
| 9   | Burnout risk score / summary card per scenario                            | P1       |
| 10  | Time-per-category breakdown (pie / bar chart)                             | P1       |
| 11  | Export profile as JSON                                                    | P1       |
| 12  | Import profile from JSON (merge or replace)                               | P1       |

### Future Phases

| Feature                                           | Notes                                          |
| ------------------------------------------------- | ---------------------------------------------- |
| Side-by-side scenario comparison                  | Overlay two scenarios on the same calendar     |
| Automated rebalancing suggestions                 | Detect the top energy drains and suggest trims |
| Weekly journal / tracking (did I follow my plan?) | Actual vs. planned tracking over real weeks    |
| Cloud sync / account system                       | Optional, only if demand warrants it           |
| Mobile-responsive layout                          | Desktop-first for MVP; mobile polish later     |

---

## 4. Architecture

### Directory Structure (extending the existing template)

```
src/
  machines/           # XState v5 state machines
    appMachine.ts     # Top-level routing and profile selection
    profileMachine.ts # Profile CRUD, priorities, categories
    scenarioMachine.ts# Scenario management, time block editing
    calendarMachine.ts# Drag-and-drop state, collision detection
  components/
    calendar/         # PixiJS-backed weekly calendar
    charts/           # Energy line graph, pie/bar charts
    priorities/       # Priority list and category editor
    profile/          # Profile cards, create/select forms
    shared/           # Button, Card, Badge, Modal, etc.
  pages/
    HomePage.tsx
    ProfileCreatePage.tsx
    ProfileOverviewPage.tsx
    PrioritiesPage.tsx
    ScenarioPage.tsx
  services/
    storage.ts        # LocalStorage read/write with versioned schema
    energyCalc.ts     # Energy simulation over a 7-day week
    timeCalc.ts       # Time utilization calculations
  types/
    index.ts          # All shared TypeScript interfaces
  App.tsx             # Root component, reads appMachine
design/
  DESIGN_DOCUMENT.md
```

### State Management

All application state lives in XState v5 machines. React components are purely presentational.

| Machine           | Responsibility                                       |
| ----------------- | ---------------------------------------------------- |
| `appMachine`      | Current view/route, active profile ID                |
| `profileMachine`  | Profile list, active profile, priorities, categories |
| `scenarioMachine` | Active scenario, time blocks, scenario CRUD          |
| `calendarMachine` | Drag state, hover position, snap-to-grid logic       |

### Routing

Client-side routing via machine state (no React Router required for MVP). The `appMachine`
tracks a `currentView` context value and the `App.tsx` root renders the correct page component.
Views: `home | createProfile | profileOverview | priorities | scenario`.

### Data Flow

```
User interaction
  → React component dispatches event to XState machine
  → Machine transitions and updates context
  → storage.ts persists updated context to LocalStorage
  → React component re-renders from machine state (useSelector)
```

---

## 5. Data Models

```typescript
// types/index.ts

export interface AppData {
  version: number; // schema version for future migrations
  profiles: Profile[];
}

export interface Profile {
  id: string;
  name: string;
  categories: Category[];
  priorities: Priority[];
  scenarios: Scenario[];
  createdAt: string; // ISO 8601
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface Priority {
  id: string;
  name: string;
  categoryId: string | null;
  energyDelta: number; // -100 to +100 per hour of activity
  // negative = draining, positive = restoring
  energyLabel: "very-draining" | "draining" | "neutral" | "restoring" | "very-restoring";
  order: number;
  isPreloaded: boolean; // preloaded defaults can be renamed/deleted but flagged
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  type: "actual" | "desired";
  timeBlocks: TimeBlock[];
  createdAt: string;
}

export interface TimeBlock {
  id: string;
  priorityId: string;
  day: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday
  startMinute: number; // minutes from midnight, multiple of 15
  durationMinutes: number; // multiple of 15
}
```

### Preloaded Priorities (defaults, organized by category)

Default categories and priorities are applied automatically when a new profile is created. The
global defaults are fixed (not user-configurable); however, once applied to a profile, the user
can freely rename, reorder, add, or delete both categories and priorities within that profile.

| Category        | Priorities                                                          |
| --------------- | ------------------------------------------------------------------- |
| Sleep & Rest    | Sleep, Nap                                                          |
| Meals           | Breakfast, Lunch, Dinner                                            |
| Household       | Dishes, Laundry, House Cleaning, Home Maintenance, Yard Maintenance |
| Work            | Job                                                                 |
| Health          | Exercise, Self-Care, Meditation                                     |
| Personal Growth | Religion, Hobby #1, Hobby #2                                        |

---

## 6. API & Integrations

No external API integrations. All data is local.

| Integration         | Details                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| LocalStorage        | Primary data store. Key: `personal-priorities-data`. Serialized as JSON with schema version.                                                                                   |
| JSON Export         | `Blob` download via `URL.createObjectURL`. Filename: `{profileName}-{date}.json`                                                                                               |
| JSON Import         | `FileReader` API. Validates schema version. **Import entirely replaces all LocalStorage data** — the user is warned that all existing profiles will be lost before confirming. |
| @fullcalendar/react | Weekly calendar view with built-in drag-and-drop and resize. MIT licensed.                                                                                                     |
| Recharts            | Energy line graph, time-per-category pie/bar charts. MIT licensed.                                                                                                             |

---

## 7. Authentication & Authorization

No authentication. All data is stored locally in the browser's LocalStorage. Profiles are
distinguished by locally-generated UUID. No server-side data at any point in Phase 1.

---

## 8. UI/UX Guidelines

### Visual Style

**Energetic & Motivational** — bold colors, confident typography, a sense of accomplishment and
agency. The app should feel like a personal coach, not a spreadsheet.

- **Color palette:** Primary accent: deep violet `#6C3BEB`. Secondary: bright amber `#F59E0B`.
  Success: emerald `#10B981`. Danger: rose `#F43F5E`. Neutral: slate.
- **Typography:** Bold display font for headings (e.g. Inter Black); legible sans-serif for body.
- **Cards & surfaces:** Slight drop shadows, rounded corners (12px). Dark-mode ready surface
  colors (slate-900 background).
- **Gamified elements:** Progress bars, burnout risk badge (color-coded medal style), satisfying
  snap-to-grid drag interactions.

### Energy Block Color Scale

Time blocks on the calendar are color-coded by `energyLabel`:

| Label            | Hex       | Meaning                 |
| ---------------- | --------- | ----------------------- |
| `very-draining`  | `#F43F5E` | Red — heavy drain       |
| `draining`       | `#FB923C` | Orange — moderate drain |
| `neutral`        | `#94A3B8` | Gray — no net effect    |
| `restoring`      | `#60A5FA` | Blue — mild restore     |
| `very-restoring` | `#34D399` | Green — strong restore  |

### Calendar UX

- Powered by **@fullcalendar/react** (weekly time-grid view, 15-minute snap, built-in drag and resize)
- 7-column layout (Sun–Sat), 24-hour rows, 15-minute snap grid
- Each time block is a FullCalendar event tied to a `TimeBlock` record; the color is driven by
  the priority's `energyLabel` using the scale below
- A priority can appear on multiple days as independent time blocks (e.g. Exercise on Mon/Wed/Fri);
  renaming the priority updates the label on all its blocks
- Blocks show an overlap indicator if two events occupy the same slot
- Energy line graph (Recharts `<LineChart>`) renders below the calendar, updating live as blocks
  are dragged or resized

### Accessibility

- Minimum contrast ratio 4.5:1 for all text
- All interactive elements keyboard-navigable
- ARIA labels on drag-and-drop handles
- `prefers-reduced-motion`: disable drag animations, keep snap

### Responsive Strategy

Desktop-first. Minimum supported width: 1024px for the calendar view. The profile list and
priorities pages are responsive down to 640px. A narrow-screen banner will suggest switching to
desktop for the calendar.

---

## 9. Energy Simulation

### Model

The app simulates one repeating 7-day week. Energy is calculated as a running total in 15-minute
increments across all 7 days (672 time slots). The simulation produces an array of 672 energy
values (0–100%) for the line graph.

**Rules:**

- Each scenario has a configurable **starting energy** (default: **80%**). This represents the
  user's real-world baseline at the start of the week — accounting for the fact that most people
  don't begin fully rested. Users can adjust this to model starting a week already fatigued.
- Each active time block contributes `(energyDelta / 60) × durationMinutes` to energy at its
  start slot, applied as a flat rate for the full duration (consistent delta per priority)
- Energy is clamped: `Math.min(100, Math.max(0, energy))`
- Gaps between blocks do not change energy (idle is neutral)
- End-of-week net: `energyAtSlot[671] - startingEnergy` — negative means draining week

**Note on energy delta simplicity:** The energy delta is a single consistent value per priority
(e.g. Sleep always restores +X% per hour). Users can model nuance by creating multiple variants
of the same activity (e.g. "Power Nap 15min (+10%)" vs. "Oversleeping 2hr (+0%)"). A future
version may model an S-curve (activity must reach a threshold before restoring, and overdoing it
diminishes returns), but this is out of scope for Phase 1.

### Warnings

| Condition                          | Warning                                                        |
| ---------------------------------- | -------------------------------------------------------------- |
| Energy dips below 10% at any point | "Your energy hits a critical low on [Day]"                     |
| Net weekly energy is negative      | "This week has a net energy drain — not sustainable long-term" |
| Time committed > 90% of 168 hrs    | "You've scheduled over 90% of your available time"             |
| Time committed > 100%              | "You've overcommitted your time — some blocks will overlap"    |

### Burnout Risk Score

A simple composite score (0–100) derived from:

- Net weekly energy delta (weighted 50%)
- Number of low-energy events (<10%) (weighted 30%)
- Time overcommitment ratio (weighted 20%)

Displayed as a badge: **Low risk** (green), **Moderate risk** (amber), **High risk** (red).

---

## 10. Phase Plan

### Phase 0 — Project Cleanup

- Run `npm run remove-template-examples` to remove hello world boilerplate
- Set up `src/types/index.ts` with all data models
- Set up `src/services/storage.ts` with versioned LocalStorage helpers

### Phase 1 — Core Data Layer

- Implement `appMachine`, `profileMachine`
- Profile create/select Home Page and Profile Create Page
- Priorities Page: preloaded defaults, CRUD, categories, energy delta editor with guide text

### Phase 2 — Calendar & Energy

- Implement `scenarioMachine`, `calendarMachine`
- Drag-and-drop weekly calendar via **@fullcalendar/react** (timeGrid week view)
- 15-minute snap grid, resize from bottom edge
- Energy line graph via **Recharts** `<LineChart>` below calendar
- Live energy simulation on every block change
- Starting energy setting per scenario (default 80%)

### Phase 3 — Warnings & Analytics

- Time utilization bar + overcommitment warnings
- Energy deficit warnings (inline on the graph)
- Burnout risk score card on Profile Overview
- Time-per-category pie/bar chart (Profile Overview dashboard)

### Phase 4 — Data Portability & Polish

- JSON export (per profile)
- JSON import (validate + merge)
- Profile Overview dashboard summary (scenario list, last modified, risk scores)
- UI polish: animations, color refinement, onboarding empty states

---

## 11. Resolved Decisions

| #   | Decision                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Categories:** Global defaults are fixed and applied at profile creation. Each profile's copy is then fully editable (rename, reorder, add, delete).                                                        |
| 2   | **Starting energy:** Configurable per scenario, defaulting to 80%. Capped at 100%. Allows modeling a week already starting fatigued.                                                                         |
| 3   | **Recurring blocks:** Each day's time block is independent and draggable. Renaming a priority updates the label on all its time blocks across all days.                                                      |
| 4   | **Import behavior:** Import entirely replaces all LocalStorage data. A confirmation dialog warns the user that all existing profiles will be permanently lost.                                               |
| 5   | **Energy delta:** Single flat rate per priority for Phase 1. Users model variation by creating separate priority entries (e.g. "Power Nap" vs. "Oversleeping"). S-curve modeling deferred to a future phase. |
| 6   | **Libraries:** **@fullcalendar/react** for the weekly calendar with drag-and-drop; **Recharts** for the energy line graph and pie/bar charts. PixiJS not used.                                               |

## 12. Open Questions

| #   | Question                                                                                                            | Impact            |
| --- | ------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | Should the starting energy setting (default 80%) be per-scenario or a profile-level default that scenarios inherit? | Scenario UX       |
| 2   | Should the energy line graph show absolute energy % or relative change from starting energy?                        | Chart readability |

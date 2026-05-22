/**
 * Baseline year schedule (PlannedEvent records).
 * Represents the intended weekly + monthly + annual patterns.
 * Simulation year: 2026, starting Jan 1 (Thursday).
 */

import type { PlannedEvent } from "../types";

// All days Mon–Fri = [1,2,3,4,5]
// All days = [0,1,2,3,4,5,6]
// Weekdays only = [1,2,3,4,5]

export const PLANNED_EVENTS: PlannedEvent[] = [
  // ─── DAILY ───────────────────────────────────────────────────────────────
  {
    id: "pe-sleep",
    eventTypeId: "sleep",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 22 * 60, // 10 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 90 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 480, stddev: 45 },
      minMins: 240,
      maxMins: 600,
    },
  },
  {
    id: "pe-shower",
    eventTypeId: "shower",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 7 * 60, // 7 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 15 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 15, stddev: 5 },
      minMins: 5,
      maxMins: 30,
    },
  },
  {
    id: "pe-breakfast",
    eventTypeId: "breakfast",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 7 * 60 + 30, // 7:30 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 15 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 20, stddev: 8 },
      minMins: 5,
      maxMins: 45,
    },
  },
  {
    id: "pe-feed-cat",
    eventTypeId: "feed-cat",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 7 * 60 + 10, // 7:10 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 10 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 10, stddev: 3 },
      minMins: 5,
      maxMins: 20,
    },
  },
  {
    id: "pe-exercise-cat",
    eventTypeId: "exercise-cat",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 7 * 60 + 50, // 7:50 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 10 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 15, stddev: 5 },
      minMins: 5,
      maxMins: 30,
    },
  },
  {
    id: "pe-make-dinner",
    eventTypeId: "make-dinner",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 17 * 60 + 30, // 5:30 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 45, stddev: 15, skewness: 1.5 },
      minMins: 15,
      maxMins: 90,
    },
  },
  {
    id: "pe-eat-dinner",
    eventTypeId: "eat-dinner",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 18 * 60 + 15, // 6:15 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 30, stddev: 10 },
      minMins: 15,
      maxMins: 60,
    },
  },
  {
    id: "pe-clean-up-dinner",
    eventTypeId: "clean-up-dinner",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 19 * 60, // 7 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 15 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 20, stddev: 8 },
      minMins: 5,
      maxMins: 45,
    },
  },
  {
    id: "pe-plan-next-day",
    eventTypeId: "plan-next-day",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    plannedStart: {
      baseMins: 21 * 60 + 30, // 9:30 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 20 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 15, stddev: 5 },
      minMins: 5,
      maxMins: 30,
    },
  },

  // ─── MORNING SHAVE (Mon/Wed/Fri/Sun) ─────────────────────────────────────
  {
    id: "pe-shave",
    eventTypeId: "shave",
    dayPattern: { type: "weekdays", days: [0, 1, 3, 5] }, // Sun/Mon/Wed/Fri
    plannedStart: {
      baseMins: 7 * 60 + 20, // 7:20 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 10 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 10, stddev: 3 },
      minMins: 5,
      maxMins: 20,
    },
  },

  // ─── EXERCISE (Mon/Wed/Fri) ───────────────────────────────────────────────
  {
    id: "pe-exercise",
    eventTypeId: "exercise",
    dayPattern: { type: "weekdays", days: [1, 3, 5] }, // Mon/Wed/Fri
    plannedStart: {
      baseMins: 6 * 60, // 6 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 60, stddev: 20, skewness: 1.5 },
      minMins: 15,
      maxMins: 120,
    },
  },

  // ─── WORK (weekdays, excluding holidays handled by simulation engine) ─────
  {
    id: "pe-work",
    eventTypeId: "work",
    dayPattern: { type: "weekdays", days: [1, 2, 3, 4, 5] }, // Mon–Fri
    plannedStart: {
      baseMins: 9 * 60, // 9 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 20 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 540, stddev: 45, skewness: 1 },
      minMins: 360,
      maxMins: 600,
    },
  },

  // ─── LUNCH (weekdays) ─────────────────────────────────────────────────────
  {
    id: "pe-lunch",
    eventTypeId: "lunch",
    dayPattern: { type: "weekdays", days: [1, 2, 3, 4, 5] },
    plannedStart: {
      baseMins: 12 * 60, // noon
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 30, stddev: 10 },
      minMins: 15,
      maxMins: 60,
    },
  },

  // ─── RELATIONSHIP DISCUSSION (Mon/Wed evenings) ───────────────────────────
  {
    id: "pe-relationship",
    eventTypeId: "relationship-discussion",
    dayPattern: { type: "weekdays", days: [1, 3] }, // Mon/Wed
    plannedStart: {
      baseMins: 20 * 60, // 8 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 30, stddev: 15, skewness: 2 },
      minMins: 10,
      maxMins: 120,
    },
  },

  // ─── PIANO IMPROV (Tue/Thu evenings) ─────────────────────────────────────
  {
    id: "pe-piano",
    eventTypeId: "piano-improv",
    dayPattern: { type: "weekdays", days: [2, 4] }, // Tue/Thu
    plannedStart: {
      baseMins: 20 * 60, // 8 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 30, stddev: 15 },
      minMins: 10,
      maxMins: 90,
    },
  },

  // ─── HOBBY TIME (Saturday) ────────────────────────────────────────────────
  {
    id: "pe-hobby",
    eventTypeId: "hobby-programming",
    dayPattern: { type: "weekdays", days: [6] }, // Saturday
    plannedStart: {
      baseMins: 10 * 60, // 10 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 60 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 90, stddev: 30 },
      minMins: 30,
      maxMins: 180,
    },
  },

  // ─── CHURCH MEETINGS (Sunday) ────────────────────────────────────────────
  {
    id: "pe-church-meetings",
    eventTypeId: "church-meetings",
    dayPattern: { type: "weekdays", days: [0] }, // Sunday
    plannedStart: {
      baseMins: 10 * 60, // 10 am
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 10 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 120, stddev: 15 },
      minMins: 90,
      maxMins: 180,
    },
  },

  // ─── CHURCH WORK (Sunday afternoon) ─────────────────────────────────────
  {
    id: "pe-church-work",
    eventTypeId: "church-work",
    dayPattern: { type: "weekdays", days: [0] }, // Sunday
    plannedStart: {
      baseMins: 13 * 60, // 1 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 60, stddev: 20 },
      minMins: 30,
      maxMins: 120,
    },
  },

  // ─── DND SESSION (every other Saturday, starting Jan 3, 2026) ────────────
  {
    id: "pe-dnd",
    eventTypeId: "dnd-session",
    dayPattern: {
      type: "everyOtherWeekday",
      weekday: 6, // Saturday
      startDate: "2026-01-03",
    },
    plannedStart: {
      baseMins: 15 * 60, // 3 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 240, stddev: 60, skewness: 1 },
      minMins: 120,
      maxMins: 360,
    },
  },

  // ─── FAMILY DINNER (~1× per month) ───────────────────────────────────────
  {
    id: "pe-family-dinner",
    eventTypeId: "family-dinner",
    dayPattern: { type: "monthlyOnce" },
    plannedStart: {
      baseMins: 18 * 60, // 6 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 120, stddev: 30, skewness: 1 },
      minMins: 60,
      maxMins: 240,
    },
  },

  // ─── DATE NIGHT (Friday evenings) ────────────────────────────────────────
  {
    id: "pe-date-night",
    eventTypeId: "date-night",
    dayPattern: { type: "weekdays", days: [5] }, // Friday
    plannedStart: {
      baseMins: 19 * 60, // 7 pm
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 30 },
    },
    plannedDuration: {
      distribution: { type: "gaussian", mean: 180, stddev: 30 },
      minMins: 90,
      maxMins: 300,
    },
  },

  // ─── PTO (1–2× per month; two separate monthlyOnce slots) ────────────────
  {
    id: "pe-pto-1",
    eventTypeId: "pto",
    dayPattern: { type: "monthlyOnce" },
    plannedStart: {
      baseMins: 9 * 60, // replaces Work start time
      offsetDistribution: { type: "fixed", value: 0 },
    },
    plannedDuration: {
      distribution: { type: "fixed", value: 480 },
      minMins: 480,
      maxMins: 480,
    },
  },
  {
    id: "pe-pto-2",
    eventTypeId: "pto",
    dayPattern: { type: "monthlyOnce" },
    plannedStart: {
      baseMins: 9 * 60,
      offsetDistribution: { type: "fixed", value: 0 },
    },
    plannedDuration: {
      distribution: { type: "fixed", value: 480 },
      minMins: 480,
      maxMins: 480,
    },
  },

  // ─── HAYLEY'S HEALTH EVENTS (~9 days/month ≈ 30% of days) ───────────────
  // Each occurrence involves 3 separate assistance instances throughout the day
  {
    id: "pe-hayleys-health-1",
    eventTypeId: "hayleys-health",
    dayPattern: { type: "probabilisticDaily", probability: 0.3 },
    plannedStart: {
      baseMins: 9 * 60, // morning instance
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 60 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 90, stddev: 30, skewness: 2 },
      minMins: 30,
      maxMins: 180,
    },
  },
  {
    id: "pe-hayleys-health-2",
    eventTypeId: "hayleys-health",
    dayPattern: { type: "probabilisticDaily", probability: 0.3 },
    plannedStart: {
      baseMins: 14 * 60, // afternoon instance
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 60 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 90, stddev: 30, skewness: 2 },
      minMins: 30,
      maxMins: 180,
    },
  },
  {
    id: "pe-hayleys-health-3",
    eventTypeId: "hayleys-health",
    dayPattern: { type: "probabilisticDaily", probability: 0.3 },
    plannedStart: {
      baseMins: 20 * 60, // evening instance
      offsetDistribution: { type: "gaussian", mean: 0, stddev: 60 },
    },
    plannedDuration: {
      distribution: { type: "skewedNormal", mean: 60, stddev: 30, skewness: 2 },
      minMins: 30,
      maxMins: 120,
    },
  },

  // ─── HOLIDAYS (PTO on US/Utah federal holidays) ───────────────────────────
  {
    id: "pe-holiday-pto",
    eventTypeId: "pto",
    dayPattern: { type: "holiday" },
    plannedStart: {
      baseMins: 9 * 60,
      offsetDistribution: { type: "fixed", value: 0 },
    },
    plannedDuration: {
      distribution: { type: "fixed", value: 480 },
      minMins: 480,
      maxMins: 480,
    },
  },
];

/**
 * US federal + Utah state holidays for 2026.
 * These are the ISO dates the `holiday` DayPattern matches against.
 */
export const HOLIDAYS_2026: ReadonlySet<string> = new Set([
  "2026-01-01", // New Year's Day
  "2026-01-19", // MLK Day (3rd Monday of January)
  "2026-02-16", // Presidents Day (3rd Monday of February)
  "2026-05-25", // Memorial Day (last Monday of May)
  "2026-06-19", // Juneteenth
  "2026-07-03", // Independence Day observed (Jul 4 = Saturday, observed Friday)
  "2026-07-24", // Pioneer Day (Utah)
  "2026-09-07", // Labor Day (1st Monday of September)
  "2026-10-12", // Columbus Day (2nd Monday of October)
  "2026-11-11", // Veterans Day
  "2026-11-26", // Thanksgiving (4th Thursday of November)
  "2026-12-25", // Christmas
]);

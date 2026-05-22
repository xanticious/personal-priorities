/**
 * All EventType definitions — hardcoded constants for one person's life model.
 * Colors are derived from the dominant energy-effect dimension.
 */

import type { EventType } from "../types";

// Energy dimension colors (for reference)
// Physical  → Amber   #F59E0B
// Mental    → Violet  #6C3BEB
// Spiritual → Purple  #A855F7
// Social    → Emerald #10B981
// System    → varies

export const EVENT_TYPES: EventType[] = [
  // ─── REST ────────────────────────────────────────────────────────────────
  {
    id: "sleep",
    name: "Sleep",
    category: "Rest",
    priority: "critical",
    color: "#F59E0B", // Physical dominant
    effects: [
      {
        dimension: "physical",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 8, stddev: 2 },
      },
      {
        dimension: "mental",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 7, stddev: 1.5 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 1, stddev: 0.5 },
      },
      {
        dimension: "social",
        curve: "linear",
        rateDistribution: { type: "fixed", value: 0 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 480, stddev: 45 },
      minMins: 240,
      maxMins: 600,
    },
  },

  // ─── MORNING ROUTINE ─────────────────────────────────────────────────────
  {
    id: "shower",
    name: "Shower",
    category: "Morning Routine",
    priority: "medium",
    color: "#60A5FA", // neutral blue
    effects: [
      {
        dimension: "physical",
        curve: "burst",
        rateDistribution: { type: "fixed", value: 5 },
      },
      {
        dimension: "mental",
        curve: "burst",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 15, stddev: 5 },
      minMins: 5,
      maxMins: 30,
    },
  },
  {
    id: "shave",
    name: "Shave",
    category: "Morning Routine",
    priority: "low",
    color: "#94A3B8", // neutral slate
    effects: [
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "fixed", value: -0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 10, stddev: 3 },
      minMins: 5,
      maxMins: 20,
    },
  },

  // ─── MEALS ───────────────────────────────────────────────────────────────
  {
    id: "breakfast",
    name: "Breakfast",
    category: "Meals",
    priority: "medium",
    color: "#FB923C", // orange for meals
    effects: [
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 1 },
      },
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 2, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 20, stddev: 8 },
      minMins: 5,
      maxMins: 45,
    },
  },
  {
    id: "lunch",
    name: "Lunch",
    category: "Meals",
    priority: "medium",
    color: "#FB923C",
    effects: [
      {
        dimension: "physical",
        curve: "burst",
        rateDistribution: { type: "gaussian", mean: 5, stddev: 1 },
      },
      {
        dimension: "mental",
        curve: "burst",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 30, stddev: 10 },
      minMins: 15,
      maxMins: 60,
    },
  },
  {
    id: "make-dinner",
    name: "Make Dinner",
    category: "Meals",
    priority: "medium",
    color: "#FB923C",
    effects: [
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -2, stddev: 0.5 },
      },
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "skewedNormal", mean: 45, stddev: 15, skewness: 1.5 },
      minMins: 15,
      maxMins: 90,
    },
  },
  {
    id: "eat-dinner",
    name: "Eat Dinner",
    category: "Meals",
    priority: "medium",
    color: "#FB923C",
    effects: [
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 4, stddev: 1 },
      },
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 2, stddev: 0.5 },
      },
      {
        dimension: "social",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 2, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 30, stddev: 10 },
      minMins: 15,
      maxMins: 60,
    },
  },

  // ─── HOUSEHOLD ───────────────────────────────────────────────────────────
  {
    id: "feed-cat",
    name: "Feed Cat",
    category: "Household",
    priority: "medium",
    color: "#10B981", // Social/Spiritual lift
    effects: [
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "fixed", value: 0.5 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "fixed", value: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 10, stddev: 3 },
      minMins: 5,
      maxMins: 20,
    },
  },
  {
    id: "exercise-cat",
    name: "Exercise Cat",
    category: "Household",
    priority: "medium",
    color: "#10B981",
    effects: [
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "fixed", value: 0.5 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "fixed", value: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 15, stddev: 5 },
      minMins: 5,
      maxMins: 30,
    },
  },
  {
    id: "clean-up-dinner",
    name: "Clean Up Dinner",
    category: "Household",
    priority: "low",
    color: "#94A3B8",
    effects: [
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.5 },
      },
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.3 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 20, stddev: 8 },
      minMins: 5,
      maxMins: 45,
    },
  },

  // ─── HEALTH ──────────────────────────────────────────────────────────────
  {
    id: "exercise",
    name: "Exercise",
    category: "Health",
    priority: "low",
    color: "#F59E0B", // Physical dominant
    effects: [
      {
        dimension: "physical",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 5, stddev: 2 },
      },
      {
        dimension: "mental",
        curve: "delayed",
        rateDistribution: { type: "gaussian", mean: 4, stddev: 1.5 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 2, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "skewedNormal", mean: 60, stddev: 20, skewness: 1.5 },
      minMins: 15,
      maxMins: 120,
    },
  },

  // ─── WORK ────────────────────────────────────────────────────────────────
  {
    id: "work",
    name: "Work",
    category: "Work",
    priority: "critical",
    color: "#6C3BEB", // Mental dominant
    effects: [
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.5 },
      },
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -5, stddev: 1.5 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.5 },
      },
      {
        dimension: "social",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -2, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "skewedNormal", mean: 540, stddev: 45, skewness: 1 },
      minMins: 360,
      maxMins: 600,
    },
  },
  {
    id: "pto",
    name: "PTO",
    category: "Work",
    priority: "high",
    color: "#10B981",
    effects: [
      {
        dimension: "physical",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 1 },
      },
      {
        dimension: "mental",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 4, stddev: 1 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 2, stddev: 0.5 },
      },
      {
        dimension: "social",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 1, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "fixed", value: 480 },
      minMins: 480,
      maxMins: 480,
    },
  },

  // ─── EVENING ROUTINE ─────────────────────────────────────────────────────
  {
    id: "plan-next-day",
    name: "Plan Next Day",
    category: "Evening Routine",
    priority: "medium",
    color: "#6C3BEB",
    effects: [
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -2, stddev: 0.5 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 1, stddev: 0.3 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 15, stddev: 5 },
      minMins: 5,
      maxMins: 30,
    },
  },
  {
    id: "relationship-discussion",
    name: "Relationship Discussion",
    category: "Evening Routine",
    priority: "high",
    color: "#10B981",
    effects: [
      {
        dimension: "social",
        curve: "peak-fade",
        rateDistribution: { type: "gaussian", mean: 4, stddev: 1.5 },
      },
      {
        dimension: "spiritual",
        curve: "peak-fade",
        rateDistribution: { type: "gaussian", mean: 2, stddev: 0.5 },
      },
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -2, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "skewedNormal", mean: 30, stddev: 15, skewness: 2 },
      minMins: 10,
      maxMins: 120,
    },
  },

  // ─── PERSONAL ────────────────────────────────────────────────────────────
  {
    id: "piano-improv",
    name: "Piano Improv",
    category: "Personal",
    priority: "low",
    color: "#A855F7",
    effects: [
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 2, stddev: 1 },
      },
      {
        dimension: "spiritual",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 6, stddev: 1.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 30, stddev: 15 },
      minMins: 10,
      maxMins: 90,
    },
  },
  {
    id: "hobby-programming",
    name: "Hobby Time (Programming)",
    category: "Personal",
    priority: "medium",
    color: "#A855F7",
    effects: [
      {
        dimension: "mental",
        curve: "ramp-up",
        rateDistribution: { type: "gaussian", mean: -3, stddev: 1 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 4, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 90, stddev: 30 },
      minMins: 30,
      maxMins: 180,
    },
  },

  // ─── SPIRITUAL ───────────────────────────────────────────────────────────
  {
    id: "church-meetings",
    name: "Church Meetings",
    category: "Spiritual",
    priority: "high",
    color: "#A855F7",
    effects: [
      {
        dimension: "spiritual",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 8, stddev: 2 },
      },
      {
        dimension: "social",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 1.5 },
      },
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 120, stddev: 15 },
      minMins: 90,
      maxMins: 180,
    },
  },
  {
    id: "church-work",
    name: "Church Work",
    category: "Spiritual",
    priority: "medium",
    color: "#A855F7",
    effects: [
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 1 },
      },
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -3, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 60, stddev: 20 },
      minMins: 30,
      maxMins: 120,
    },
  },

  // ─── SOCIAL ──────────────────────────────────────────────────────────────
  {
    id: "dnd-session",
    name: "DnD Session",
    category: "Social",
    priority: "high",
    color: "#10B981",
    effects: [
      {
        dimension: "social",
        curve: "peak-fade",
        rateDistribution: { type: "gaussian", mean: 6, stddev: 2 },
      },
      {
        dimension: "mental",
        curve: "peak-fade",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 1 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 2, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "skewedNormal", mean: 240, stddev: 60, skewness: 1 },
      minMins: 120,
      maxMins: 360,
    },
  },
  {
    id: "family-dinner",
    name: "Family Dinner",
    category: "Social",
    priority: "high",
    color: "#10B981",
    effects: [
      {
        dimension: "social",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 5, stddev: 2 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "skewedNormal", mean: 120, stddev: 30, skewness: 1 },
      minMins: 60,
      maxMins: 240,
    },
  },
  {
    id: "date-night",
    name: "Date Night",
    category: "Social",
    priority: "critical",
    color: "#F43F5E", // Rose — special / critical
    effects: [
      {
        dimension: "social",
        curve: "peak-fade",
        rateDistribution: { type: "gaussian", mean: 8, stddev: 2 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 4, stddev: 1 },
      },
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "gaussian", mean: 180, stddev: 30 },
      minMins: 90,
      maxMins: 300,
    },
  },

  // ─── FAMILY ──────────────────────────────────────────────────────────────
  {
    id: "hayleys-health",
    name: "Hayley's Health Event",
    category: "Family",
    priority: "critical",
    color: "#EC4899", // Pink — caregiving
    effects: [
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -3, stddev: 1 },
      },
      {
        dimension: "spiritual",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.5 },
      },
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -1, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "skewedNormal", mean: 120, stddev: 60, skewness: 2 },
      minMins: 60,
      maxMins: 360,
    },
  },

  // ─── SYSTEM ──────────────────────────────────────────────────────────────
  {
    id: "stress-event",
    name: "Stress Event",
    category: "System",
    priority: "system",
    color: "#F43F5E", // Rose
    effects: [
      {
        dimension: "mental",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -8, stddev: 2 },
      },
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: -3, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "fixed", value: 30 },
      minMins: 30,
      maxMins: 30,
    },
  },
  {
    id: "recovery-event",
    name: "Recovery Event",
    category: "System",
    priority: "system",
    color: "#2DD4BF", // Teal
    effects: [
      {
        dimension: "physical",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 4, stddev: 1 },
      },
      {
        dimension: "mental",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 3, stddev: 1 },
      },
    ],
    defaultDuration: {
      distribution: { type: "fixed", value: 30 },
      minMins: 30,
      maxMins: 30,
    },
  },
  {
    id: "low-energy-break",
    name: "Low-Energy Break",
    category: "System",
    priority: "system",
    color: "#2DD4BF",
    effects: [
      {
        dimension: "mental",
        curve: "recovery",
        rateDistribution: { type: "gaussian", mean: 5, stddev: 1.5 },
      },
      {
        dimension: "physical",
        curve: "linear",
        rateDistribution: { type: "gaussian", mean: 1, stddev: 0.5 },
      },
    ],
    defaultDuration: {
      distribution: { type: "fixed", value: 30 },
      minMins: 30,
      maxMins: 30,
    },
  },
];

export const EVENT_TYPE_MAP: ReadonlyMap<string, EventType> = new Map(
  EVENT_TYPES.map((et) => [et.id, et]),
);

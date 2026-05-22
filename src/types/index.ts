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
  rateDistribution: DistributionSpec; // units/hour; negative = drain, positive = restore
}

export interface EventType {
  id: string;
  name: string;
  category: string;
  priority: "critical" | "high" | "medium" | "low" | "system";
  color: string; // hex
  effects: EnergyEffect[];
  defaultDuration: FuzzyDuration;
}

export interface FuzzyTime {
  baseMins: number; // minutes from midnight
  offsetDistribution: DistributionSpec; // random offset added to baseMins
}

export interface FuzzyDuration {
  distribution: DistributionSpec; // total duration in minutes
  minMins: number; // hard floor
  maxMins: number; // hard ceiling
}

export type DayPattern =
  | { type: "weekdays"; days: (0 | 1 | 2 | 3 | 4 | 5 | 6)[] }
  | { type: "specificDate"; date: string } // ISO 8601
  | { type: "nthWeekdayOfMonth"; n: number; weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6 }
  | {
      type: "everyOtherWeekday";
      weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6;
      startDate: string;
    }
  | { type: "monthlyOnce" }
  | { type: "holiday" }
  /** Each day has `probability` chance of matching (0–1). Resolved by PRNG per-day. */
  | { type: "probabilisticDaily"; probability: number };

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
  timeMins: number; // fixed time (minutes from midnight)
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
  // energyTrace[slotIndex][dimensionIndex] — 35,040 × 4
  // slotIndex = dayIndex * 96 + quarterHourOfDay
  energyTrace: number[][];
  // plannedEnergyTrace — deterministic expected-value version of energy
  plannedEnergyTrace: number[][];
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

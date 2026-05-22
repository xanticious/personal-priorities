/**
 * Core simulation engine — pure function, deterministic given the same seed.
 * Designed to run inside a Web Worker.
 *
 * Simulates a full year (365 days) using 15-minute energy slots (96/day = 35,040 total).
 * slotIndex = dayIndex * 96 + quarterHourOfDay
 */

import type {
  PlannedEvent,
  Deadline,
  EventType,
  SimulationConfig,
  SimulationResult,
  ActualEvent,
  EnergyDimension,
  SimulationSummary,
  DayPattern,
} from "../types";
import { createPrng, sample, expectedValue } from "./distributions";
import { curveWeight, applyCrossDimensionModifier, SLOTS_PER_DAY } from "./energyCalc";
import { HOLIDAYS_2026 } from "../data/plannedEvents";
import {
  lateForDeadline,
  lowEnergyBreakAtWork,
  shortSleepMorningPenalty,
  forceRecovery,
  type CopingRuleState,
  type PriorityLevel,
} from "../data/copingRules";

// ─── Constants ───────────────────────────────────────────────────────────────

const TOTAL_DAYS = 365;
const TOTAL_SLOTS = TOTAL_DAYS * SLOTS_PER_DAY; // 35,040
const DIMENSIONS: EnergyDimension[] = ["physical", "mental", "spiritual", "social"];
const DIM_INDEX: Record<EnergyDimension, number> = {
  physical: 0,
  mental: 1,
  spiritual: 2,
  social: 3,
};

// 2026 is not a leap year
const DAYS_PER_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

// Jan 1, 2026 = Thursday = day-of-week 4
const JAN_1_DOW = 4;

// ─── Date helpers ─────────────────────────────────────────────────────────────

interface DayInfo {
  dayOfWeek: number; // 0=Sun, 1=Mon, …, 6=Sat
  month: number; // 0-based (0=Jan)
  dayOfMonth: number; // 1-based
  isoDate: string; // "2026-MM-DD"
}

function getDayInfo(dayIndex: number): DayInfo {
  const dayOfWeek = (JAN_1_DOW + dayIndex) % 7;
  let month = 0;
  for (let m = MONTH_STARTS.length - 1; m >= 0; m--) {
    if (dayIndex >= MONTH_STARTS[m]) {
      month = m;
      break;
    }
  }
  const dayOfMonth = dayIndex - MONTH_STARTS[month] + 1;
  const m = month + 1;
  const isoDate = `2026-${String(m).padStart(2, "0")}-${String(dayOfMonth).padStart(2, "0")}`;
  return { dayOfWeek, month, dayOfMonth, isoDate };
}

/** Convert "2026-MM-DD" → dayIndex (0-364), or -1 if out of range */
function isoToDayIndex(iso: string): number {
  const m = parseInt(iso.slice(5, 7), 10) - 1;
  const d = parseInt(iso.slice(8, 10), 10);
  if (m < 0 || m > 11) return -1;
  return MONTH_STARTS[m] + d - 1;
}

/** Is the given day the nth occurrence of weekday in its month? */
function isNthWeekdayOfMonth(dayInfo: DayInfo, n: number, weekday: number): boolean {
  if (dayInfo.dayOfWeek !== weekday) return false;
  const occurrence = Math.ceil(dayInfo.dayOfMonth / 7);
  return occurrence === n;
}

// ─── Monthly-once pre-picker ──────────────────────────────────────────────────

type MonthlyPickMap = Map<string, number[]>; // plannedEventId → [dayIndex per month Jan-Dec]

function precomputeMonthlyPicks(plannedEvents: PlannedEvent[], rng: () => number): MonthlyPickMap {
  const map: MonthlyPickMap = new Map();
  const monthlyEvents = plannedEvents.filter((pe) => pe.dayPattern.type === "monthlyOnce");

  for (const pe of monthlyEvents) {
    const picks: number[] = [];
    for (let m = 0; m < 12; m++) {
      const start = MONTH_STARTS[m];
      const len = DAYS_PER_MONTH[m];
      // Pick a weekday in this month (avoid Sun/Sat for PTO)
      const isPTO = pe.eventTypeId === "pto";
      const candidates: number[] = [];
      for (let d = 0; d < len; d++) {
        const di = start + d;
        const dow = (JAN_1_DOW + di) % 7;
        if (isPTO) {
          // PTO only on weekdays, not holidays
          const info = getDayInfo(di);
          if (dow >= 1 && dow <= 5 && !HOLIDAYS_2026.has(info.isoDate)) {
            candidates.push(di);
          }
        } else {
          candidates.push(di);
        }
      }
      if (candidates.length === 0) {
        picks.push(-1); // no valid day this month
      } else {
        picks.push(candidates[Math.floor(rng() * candidates.length)]);
      }
    }
    map.set(pe.id, picks);
  }
  return map;
}

// ─── Daily probabilistic pre-rolls ───────────────────────────────────────────

/** For each day, per-eventTypeId, whether probabilistic events fire. */
type DailyRollMap = Map<string, boolean[]>; // eventTypeId → boolean[365]

function precomputeDailyRolls(plannedEvents: PlannedEvent[], rng: () => number): DailyRollMap {
  const map: DailyRollMap = new Map();
  const probEvents = plannedEvents.filter((pe) => pe.dayPattern.type === "probabilisticDaily");
  const seenTypes = new Set<string>();
  for (const pe of probEvents) {
    if (seenTypes.has(pe.eventTypeId)) continue;
    seenTypes.add(pe.eventTypeId);
    const pattern = pe.dayPattern;
    if (pattern.type !== "probabilisticDaily") continue;
    const rolls: boolean[] = [];
    for (let d = 0; d < TOTAL_DAYS; d++) {
      rolls.push(rng() < pattern.probability);
    }
    map.set(pe.eventTypeId, rolls);
  }
  return map;
}

// ─── Day pattern matching ─────────────────────────────────────────────────────

function matchesDayPattern(
  pattern: DayPattern,
  dayIndex: number,
  dayInfo: DayInfo,
  monthlyPicks: MonthlyPickMap,
  dailyRolls: DailyRollMap,
  plannedEventId: string,
  eventTypeId: string,
): boolean {
  switch (pattern.type) {
    case "weekdays":
      return (pattern.days as number[]).includes(dayInfo.dayOfWeek);

    case "specificDate":
      return dayInfo.isoDate === pattern.date;

    case "nthWeekdayOfMonth":
      return isNthWeekdayOfMonth(dayInfo, pattern.n, pattern.weekday);

    case "everyOtherWeekday": {
      if (dayInfo.dayOfWeek !== pattern.weekday) return false;
      const startIdx = isoToDayIndex(pattern.startDate);
      if (startIdx < 0 || dayIndex < startIdx) return false;
      const weeksDiff = Math.floor((dayIndex - startIdx) / 7);
      return weeksDiff % 2 === 0;
    }

    case "monthlyOnce": {
      const picks = monthlyPicks.get(plannedEventId);
      if (!picks) return false;
      return picks[dayInfo.month] === dayIndex;
    }

    case "holiday":
      return HOLIDAYS_2026.has(dayInfo.isoDate);

    case "probabilisticDaily": {
      const rolls = dailyRolls.get(eventTypeId);
      if (!rolls) return false;
      return rolls[dayIndex];
    }
  }
}

// ─── Scheduled day event ─────────────────────────────────────────────────────

interface DayEvent {
  id: string; // unique instance id
  plannedEventId: string;
  eventTypeId: string;
  priority: PriorityLevel;
  startMins: number; // can be negative (carry-over from prev day)
  durationMins: number;
  minMins: number;
  wasDelayed: boolean;
  wasShortened: boolean;
  wasSkipped: boolean;
}

let _eventCounter = 0;
function nextEventId(): string {
  return `ae-${++_eventCounter}`;
}

// ─── Main simulation function ─────────────────────────────────────────────────

export function simulate(
  plannedEvents: PlannedEvent[],
  deadlines: Deadline[],
  eventTypes: EventType[],
  config: SimulationConfig,
  onProgress?: (percent: number) => void,
): SimulationResult {
  _eventCounter = 0;
  const rng = createPrng(config.seed);

  const eventTypeMap = new Map(eventTypes.map((et) => [et.id, et]));

  // Pre-compute monthly and probabilistic picks
  const monthlyPicks = precomputeMonthlyPicks(plannedEvents, rng);
  const dailyRolls = precomputeDailyRolls(plannedEvents, rng);

  // Pre-allocate energy trace (35,040 slots × 4 dimensions)
  const energyTrace: number[][] = Array.from({ length: TOTAL_SLOTS }, () => [0, 0, 0, 0]);

  // Running energy state
  const energy: Record<EnergyDimension, number> = { ...config.startingEnergy };

  const allActualEvents: ActualEvent[] = [];
  const stressEvents: ActualEvent[] = [];
  const recoveryEvents: ActualEvent[] = [];
  const missedDeadlines: { deadlineId: string; dayIndex: number }[] = [];

  // Carry-over sleep from previous night
  let carryOverSleepEndMins = 0; // how many minutes of sleep carry into the new day
  let prevSleepDurationMins = 480;

  for (let dayIndex = 0; dayIndex < TOTAL_DAYS; dayIndex++) {
    const dayInfo = getDayInfo(dayIndex);
    if (onProgress && dayIndex % 30 === 0) {
      onProgress(Math.round((dayIndex / TOTAL_DAYS) * 100));
    }

    // ─── Gather matching events for this day ───────────────────────────────
    const dayEvents: DayEvent[] = [];

    for (const pe of plannedEvents) {
      if (
        !matchesDayPattern(
          pe.dayPattern,
          dayIndex,
          dayInfo,
          monthlyPicks,
          dailyRolls,
          pe.id,
          pe.eventTypeId,
        )
      ) {
        continue;
      }

      const et = eventTypeMap.get(pe.eventTypeId);
      if (!et) continue;

      // Sample start time and duration
      const startOffset = Math.round(sample(rng, pe.plannedStart.offsetDistribution));
      let startMins = pe.plannedStart.baseMins + startOffset;

      let durationMins = Math.round(sample(rng, pe.plannedDuration.distribution));
      durationMins = Math.max(
        pe.plannedDuration.minMins,
        Math.min(pe.plannedDuration.maxMins, durationMins),
      );

      // Short sleep morning penalty for morning routine events
      const isMorningRoutine = et.category === "Morning Routine" || et.category === "Meals";
      if (isMorningRoutine && startMins < 10 * 60) {
        const copingState: CopingRuleState = {
          currentTimeMins: startMins,
          deadlineTimeMins: 0,
          pendingEvents: [],
          currentEvent: {
            plannedEventId: pe.id,
            eventTypeId: pe.eventTypeId,
            priority: et.priority as PriorityLevel,
            startMins,
            durationMins,
            minMins: pe.plannedDuration.minMins,
          },
          energy,
          previousSleepDurationMins: prevSleepDurationMins,
          activeEventTypeId: pe.eventTypeId,
        };
        const factor = shortSleepMorningPenalty(copingState);
        durationMins = Math.min(pe.plannedDuration.maxMins, Math.round(durationMins * factor));
      }

      dayEvents.push({
        id: nextEventId(),
        plannedEventId: pe.id,
        eventTypeId: pe.eventTypeId,
        priority: et.priority as PriorityLevel,
        startMins,
        durationMins,
        minMins: pe.plannedDuration.minMins,
        wasDelayed: false,
        wasShortened: false,
        wasSkipped: false,
      });
    }

    // ─── PTO replaces Work ────────────────────────────────────────────────
    const hasPTO = dayEvents.some((e) => e.eventTypeId === "pto");
    const schedule = hasPTO ? dayEvents.filter((e) => e.eventTypeId !== "work") : dayEvents;

    // ─── Apply coping rules for deadline pressure ─────────────────────────
    const dayDeadlines = deadlines.filter((dl) =>
      matchesDayPattern(dl.dayPattern, dayIndex, dayInfo, monthlyPicks, dailyRolls, dl.id, ""),
    );

    for (const dl of dayDeadlines) {
      const eventsForDl = schedule.filter(
        (e) =>
          !e.wasSkipped &&
          (dl.condition.type === "beAt"
            ? e.eventTypeId === dl.condition.eventTypeId
            : e.eventTypeId === dl.condition.eventTypeId),
      );

      if (eventsForDl.length === 0) continue;

      const targetEvent = eventsForDl[0];
      if (targetEvent.startMins <= dl.timeMins) continue; // on time

      const pendingBefore = schedule.filter(
        (e) => !e.wasSkipped && e.startMins < targetEvent.startMins && e.eventTypeId !== "sleep",
      );

      const copingState: CopingRuleState = {
        currentTimeMins: targetEvent.startMins,
        deadlineTimeMins: dl.timeMins,
        pendingEvents: pendingBefore.map((e) => ({
          plannedEventId: e.plannedEventId,
          eventTypeId: e.eventTypeId,
          priority: e.priority,
          startMins: e.startMins,
          durationMins: e.durationMins,
          minMins: e.minMins,
        })),
        currentEvent: {
          plannedEventId: targetEvent.plannedEventId,
          eventTypeId: targetEvent.eventTypeId,
          priority: targetEvent.priority,
          startMins: targetEvent.startMins,
          durationMins: targetEvent.durationMins,
          minMins: targetEvent.minMins,
        },
        energy,
        previousSleepDurationMins: prevSleepDurationMins,
        activeEventTypeId: targetEvent.eventTypeId,
      };

      const actions = lateForDeadline(copingState);
      for (const action of actions) {
        if (action.type === "skip") {
          const evt = schedule.find((e) => e.plannedEventId === action.eventId);
          if (evt) evt.wasSkipped = true;
        } else if (action.type === "shorten") {
          const evt = schedule.find((e) => e.plannedEventId === action.eventId);
          if (evt) {
            evt.durationMins = action.newDurationMins;
            evt.wasShortened = true;
          }
        } else if (action.type === "insertStress") {
          // Will be added to actual events
          const stressId = nextEventId();
          const stressEvt: ActualEvent = {
            id: stressId,
            eventTypeId: "stress-event",
            dayIndex,
            startMins: action.startMins,
            durationMins: action.durationMins,
            wasDelayed: false,
            wasShortened: false,
            wasSkipped: false,
          };
          stressEvents.push(stressEvt);
          allActualEvents.push(stressEvt);
          missedDeadlines.push({ deadlineId: dl.id, dayIndex });
        }
      }
    }

    // ─── Build final sorted schedule ──────────────────────────────────────
    const active = schedule.filter((e) => !e.wasSkipped);
    active.sort((a, b) => a.startMins - b.startMins);

    // Add carry-over sleep from previous night as a synthetic event
    // (negative startMins = minutes of previous day it started at - 1440)
    if (carryOverSleepEndMins > 0) {
      const carryEvt: DayEvent = {
        id: nextEventId(),
        plannedEventId: "pe-sleep-carryover",
        eventTypeId: "sleep",
        priority: "critical",
        startMins: -1, // started before midnight
        durationMins: carryOverSleepEndMins,
        minMins: 0,
        wasDelayed: false,
        wasShortened: false,
        wasSkipped: false,
      };
      active.unshift(carryEvt);
    }

    // ─── Simulate energy through the day ─────────────────────────────────
    // For each event, pre-sample rates once
    const sampledRates: Map<string, Record<EnergyDimension, number>> = new Map();
    for (const evt of active) {
      const et = eventTypeMap.get(evt.eventTypeId);
      if (!et) continue;
      const rates: Record<EnergyDimension, number> = {
        physical: 0,
        mental: 0,
        spiritual: 0,
        social: 0,
      };
      for (const effect of et.effects) {
        rates[effect.dimension] = sample(rng, effect.rateDistribution);
      }
      sampledRates.set(evt.id, rates);
    }

    let recoveryInserted = false;
    const lowEnergyBreaksInserted = new Set<number>(); // slot numbers where we already inserted

    for (let slot = 0; slot < SLOTS_PER_DAY; slot++) {
      const slotStartMins = slot * 15;

      // Find the active event at this slot
      const activeEvt = active.find(
        (e) =>
          !e.wasSkipped &&
          e.startMins <= slotStartMins &&
          e.startMins + e.durationMins > slotStartMins,
      );

      if (activeEvt) {
        const et = eventTypeMap.get(activeEvt.eventTypeId);
        const rates = sampledRates.get(activeEvt.id);
        if (et && rates) {
          const slotInEvent = Math.floor((slotStartMins - activeEvt.startMins) / 15);
          const totalSlotsInEvent = Math.ceil(activeEvt.durationMins / 15);

          for (const effect of et.effects) {
            const weight = curveWeight(effect.curve, slotInEvent, totalSlotsInEvent);
            const rawDelta = rates[effect.dimension] * (15 / 60) * weight;
            const modifiedDelta = applyCrossDimensionModifier(rawDelta, effect.dimension, energy);
            energy[effect.dimension] = Math.max(
              0,
              Math.min(100, energy[effect.dimension] + modifiedDelta),
            );
          }
        }

        // Check low-energy break during Work
        const copingStateBreak: CopingRuleState = {
          currentTimeMins: slotStartMins,
          deadlineTimeMins: 0,
          pendingEvents: [],
          currentEvent: {
            plannedEventId: activeEvt.plannedEventId,
            eventTypeId: activeEvt.eventTypeId,
            priority: activeEvt.priority,
            startMins: activeEvt.startMins,
            durationMins: activeEvt.durationMins,
            minMins: activeEvt.minMins,
          },
          energy,
          previousSleepDurationMins: prevSleepDurationMins,
          activeEventTypeId: activeEvt.eventTypeId,
        };

        const breakActions = lowEnergyBreakAtWork(copingStateBreak);
        if (breakActions.length > 0 && !lowEnergyBreaksInserted.has(slot)) {
          lowEnergyBreaksInserted.add(slot);
          for (const action of breakActions) {
            if (action.type === "insertLowEnergyBreak") {
              const breakEvt: ActualEvent = {
                id: nextEventId(),
                eventTypeId: "low-energy-break",
                dayIndex,
                startMins: action.startMins,
                durationMins: 30,
                wasDelayed: false,
                wasShortened: false,
                wasSkipped: false,
              };
              allActualEvents.push(breakEvt);
            }
          }
        }
      }

      // Check for energy floor hit → forced recovery
      if (!recoveryInserted) {
        const recoveryState: CopingRuleState = {
          currentTimeMins: slotStartMins,
          deadlineTimeMins: 0,
          pendingEvents: [],
          currentEvent: {
            plannedEventId: "",
            eventTypeId: "",
            priority: "low",
            startMins: 0,
            durationMins: 0,
            minMins: 0,
          },
          energy,
          previousSleepDurationMins: prevSleepDurationMins,
          activeEventTypeId: activeEvt?.eventTypeId ?? null,
        };

        const recoveryActions = forceRecovery(recoveryState);
        if (recoveryActions.length > 0) {
          recoveryInserted = true;
          const recEvt: ActualEvent = {
            id: nextEventId(),
            eventTypeId: "recovery-event",
            dayIndex,
            startMins: slotStartMins,
            durationMins: 30,
            wasDelayed: false,
            wasShortened: false,
            wasSkipped: false,
          };
          recoveryEvents.push(recEvt);
          allActualEvents.push(recEvt);

          // Apply recovery effect for 30 mins (2 slots)
          const recET = eventTypeMap.get("recovery-event");
          if (recET) {
            for (const effect of recET.effects) {
              const rate = sample(rng, effect.rateDistribution);
              energy[effect.dimension] = Math.min(100, energy[effect.dimension] + rate * 0.5); // 0.5h = 30 min
            }
          }
        }
      }

      // Record energy state at end of this slot
      const globalSlot = dayIndex * SLOTS_PER_DAY + slot;
      for (const dim of DIMENSIONS) {
        energyTrace[globalSlot][DIM_INDEX[dim]] = energy[dim];
      }
    }

    // ─── Record actual events from this day's schedule ────────────────────
    for (const evt of schedule) {
      // Skip sleep carry-over synthetic events
      if (evt.plannedEventId === "pe-sleep-carryover") continue;

      const actualEvent: ActualEvent = {
        id: evt.id,
        eventTypeId: evt.eventTypeId,
        dayIndex,
        startMins: Math.max(0, evt.startMins),
        durationMins: evt.durationMins,
        wasDelayed: evt.wasDelayed,
        wasShortened: evt.wasShortened,
        wasSkipped: evt.wasSkipped,
      };
      allActualEvents.push(actualEvent);

      // Track sleep for carry-over and prev duration
      if (evt.eventTypeId === "sleep" && !evt.wasSkipped) {
        prevSleepDurationMins = evt.durationMins;
        const endMins = evt.startMins + evt.durationMins;
        carryOverSleepEndMins = endMins > 1440 ? endMins - 1440 : 0;
      }
    }
  }

  onProgress?.(100);

  // ─── Compute planned energy trace (deterministic, expected-value run) ────
  const plannedEnergyTrace = computePlannedTrace(plannedEvents, eventTypes, config.startingEnergy);

  // ─── Compute summary ─────────────────────────────────────────────────────
  const summary = computeSummary(energyTrace, stressEvents, missedDeadlines);

  return {
    config,
    actualEvents: allActualEvents,
    energyTrace,
    plannedEnergyTrace,
    stressEvents,
    recoveryEvents,
    missedDeadlines,
    summary,
  };
}

function computeSummary(
  energyTrace: number[][],
  stressEvents: ActualEvent[],
  missedDeadlines: { deadlineId: string; dayIndex: number }[],
): SimulationSummary {
  const burnoutDaySet = new Set<number>();
  const criticalLows: SimulationSummary["criticalLows"] = [];
  const dimMins: Record<EnergyDimension, { value: number; day: number }> = {
    physical: { value: 100, day: 0 },
    mental: { value: 100, day: 0 },
    spiritual: { value: 100, day: 0 },
    social: { value: 100, day: 0 },
  };

  for (let slot = 0; slot < TOTAL_SLOTS; slot++) {
    const dayIndex = Math.floor(slot / SLOTS_PER_DAY);
    const vals = energyTrace[slot];
    for (let d = 0; d < 4; d++) {
      const dim = DIMENSIONS[d];
      const val = vals[d];
      if (val <= 0) burnoutDaySet.add(dayIndex);
      if (val < dimMins[dim].value) {
        dimMins[dim] = { value: val, day: dayIndex };
      }
    }
  }

  for (const dim of DIMENSIONS) {
    if (dimMins[dim].value < 20) {
      criticalLows.push({
        dayIndex: dimMins[dim].day,
        dimension: dim,
        minValue: Math.round(dimMins[dim].value * 10) / 10,
      });
    }
  }

  const burnoutDays = Array.from(burnoutDaySet).sort((a, b) => a - b);
  const weeklyBurnoutFrequency = burnoutDays.length / (TOTAL_DAYS / 7);

  return {
    burnoutDays,
    criticalLows,
    totalStressEvents: stressEvents.length,
    totalMissedDeadlines: missedDeadlines.length,
    weeklyBurnoutFrequency: Math.round(weeklyBurnoutFrequency * 100) / 100,
  };
}

// ─── Planned energy trace (deterministic, expected-value run) ─────────────────

/**
 * Compute a deterministic "ideal" energy trace using expected values for all
 * distributions. No PRNG, no stress/recovery events, no coping rules.
 * Used as the faded reference line in the planned energy graph.
 */
function computePlannedTrace(
  plannedEvents: PlannedEvent[],
  eventTypes: EventType[],
  startingEnergy: Record<EnergyDimension, number>,
): number[][] {
  const eventTypeMap = new Map(eventTypes.map((et) => [et.id, et]));
  const plannedTrace: number[][] = Array.from({ length: TOTAL_SLOTS }, () => [0, 0, 0, 0]);
  const energy: Record<EnergyDimension, number> = { ...startingEnergy };

  // Use a fixed seed for deterministic monthly picks
  const fixedRng = createPrng(42);
  const monthlyPicks = precomputeMonthlyPicks(plannedEvents, fixedRng);
  // For probabilistic events, use expected frequency (treat as always matching
  // but scale the rate by the probability)
  const nullRolls: DailyRollMap = new Map();

  for (let dayIndex = 0; dayIndex < TOTAL_DAYS; dayIndex++) {
    const dayInfo = getDayInfo(dayIndex);

    // Build a minimal schedule using expected start/duration
    const daySchedule: {
      eventTypeId: string;
      startMins: number;
      durationMins: number;
      probScale: number;
    }[] = [];

    for (const pe of plannedEvents) {
      const pattern = pe.dayPattern;
      let matches = false;
      let probScale = 1;

      if (pattern.type === "probabilisticDaily") {
        // Use probability as a fractional presence
        probScale = pattern.probability;
        matches = true;
      } else {
        matches = matchesDayPattern(
          pattern,
          dayIndex,
          dayInfo,
          monthlyPicks,
          nullRolls,
          pe.id,
          pe.eventTypeId,
        );
      }

      if (!matches) continue;

      const et = eventTypeMap.get(pe.eventTypeId);
      if (!et || et.priority === "system") continue;

      const startMins =
        pe.plannedStart.baseMins + expectedValue(pe.plannedStart.offsetDistribution);
      const rawDuration = expectedValue(pe.plannedDuration.distribution);
      const durationMins = Math.max(
        pe.plannedDuration.minMins,
        Math.min(pe.plannedDuration.maxMins, rawDuration),
      );

      daySchedule.push({ eventTypeId: pe.eventTypeId, startMins, durationMins, probScale });
    }

    // PTO replaces Work in planned trace
    const hasPTO = daySchedule.some((e) => e.eventTypeId === "pto");
    const activeSchedule = hasPTO
      ? daySchedule.filter((e) => e.eventTypeId !== "work")
      : daySchedule;

    for (let slot = 0; slot < SLOTS_PER_DAY; slot++) {
      const slotStartMins = slot * 15;

      for (const evt of activeSchedule) {
        if (evt.startMins <= slotStartMins && evt.startMins + evt.durationMins > slotStartMins) {
          const et = eventTypeMap.get(evt.eventTypeId);
          if (!et) continue;

          const slotInEvent = Math.floor((slotStartMins - evt.startMins) / 15);
          const totalSlotsInEvent = Math.ceil(evt.durationMins / 15);

          for (const effect of et.effects) {
            const rate = expectedValue(effect.rateDistribution);
            const weight = curveWeight(effect.curve, slotInEvent, totalSlotsInEvent);
            const rawDelta = rate * (15 / 60) * weight * evt.probScale;
            energy[effect.dimension] = Math.max(
              0,
              Math.min(100, energy[effect.dimension] + rawDelta),
            );
          }
        }
      }

      const globalSlot = dayIndex * SLOTS_PER_DAY + slot;
      for (const dim of DIMENSIONS) {
        plannedTrace[globalSlot][DIM_INDEX[dim]] = energy[dim];
      }
    }
  }

  return plannedTrace;
}

/**
 * Coping rules — hardcoded behavioral logic evaluated by the simulation engine
 * at each scheduling decision point.
 */

import type { EnergyDimension } from "../types";

export type PriorityLevel = "critical" | "high" | "medium" | "low" | "system";

export interface ScheduledEvent {
  plannedEventId: string;
  eventTypeId: string;
  priority: PriorityLevel;
  startMins: number;
  durationMins: number;
  minMins: number;
}

export type ScheduleAction =
  | { type: "keep"; eventId: string }
  | { type: "skip"; eventId: string }
  | { type: "shorten"; eventId: string; newDurationMins: number }
  | { type: "insertStress"; startMins: number; durationMins: number; severity: number }
  | { type: "insertRecovery"; startMins: number }
  | { type: "insertLowEnergyBreak"; startMins: number; lowestDimension: EnergyDimension };

export interface CopingRuleState {
  currentTimeMins: number;
  deadlineTimeMins: number;
  pendingEvents: ScheduledEvent[];
  currentEvent: ScheduledEvent;
  energy: Record<EnergyDimension, number>;
  previousSleepDurationMins: number;
  activeEventTypeId: string | null;
}

const PRIORITY_ORDER: PriorityLevel[] = ["low", "medium", "high", "critical", "system"];

function priorityRank(p: PriorityLevel): number {
  return PRIORITY_ORDER.indexOf(p);
}

/**
 * Running 15+ min late for a hard deadline:
 * 1. Skip the lowest-priority pending event
 * 2. If still late, shorten current event to its minMins floor
 * 3. If still late, insert a Rush stress penalty
 */
export function lateForDeadline(state: CopingRuleState): ScheduleAction[] {
  const { currentTimeMins, deadlineTimeMins, pendingEvents, currentEvent, energy } = state;
  const lateMins = currentTimeMins - deadlineTimeMins;
  if (lateMins < 15) return [];

  const actions: ScheduleAction[] = [];
  let savedMins = 0;

  // Step 1: Find the lowest-priority non-critical pending event and skip it
  const skippable = [...pendingEvents]
    .filter((e) => e.priority !== "critical" && e.priority !== "system")
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));

  for (const evt of skippable) {
    if (savedMins >= lateMins) break;
    actions.push({ type: "skip", eventId: evt.plannedEventId });
    savedMins += evt.durationMins;
  }

  if (savedMins >= lateMins) return actions;

  // Step 2: Shorten current event to minMins if possible
  const shortenBy = currentEvent.durationMins - currentEvent.minMins;
  if (shortenBy > 0) {
    actions.push({
      type: "shorten",
      eventId: currentEvent.plannedEventId,
      newDurationMins: currentEvent.minMins,
    });
    savedMins += shortenBy;
  }

  if (savedMins >= lateMins) return actions;

  // Step 3: Insert Rush stress event — no time saved, energy penalty applied
  const avgEnergy = (energy.physical + energy.mental + energy.spiritual + energy.social) / 4;
  const deficitFactor = Math.max(0, (50 - avgEnergy) / 50);
  const severity = 1 + deficitFactor;
  actions.push({
    type: "insertStress",
    startMins: currentTimeMins,
    durationMins: 30,
    severity,
  });

  return actions;
}

/**
 * Any energy dimension < 20% during a Work event:
 * Insert a 30-minute Low-Energy Break (picking the lowest dimension).
 */
export function lowEnergyBreakAtWork(state: CopingRuleState): ScheduleAction[] {
  const { activeEventTypeId, energy, currentTimeMins } = state;
  if (activeEventTypeId !== "work") return [];

  const anyLow = Object.values(energy).some((v) => v < 20);
  if (!anyLow) return [];

  const lowestDimension = (Object.entries(energy) as [EnergyDimension, number][]).reduce(
    (lowest, [dim, val]) => (val < lowest[1] ? [dim, val] : lowest),
    ["physical", 100] as [EnergyDimension, number],
  )[0];

  return [{ type: "insertLowEnergyBreak", startMins: currentTimeMins, lowestDimension }];
}

/**
 * Previous night's sleep < 6h:
 * Returns a factor to multiply morning routine durations by 1.5.
 * (Used externally by the scheduler when sampling morning routine durations.)
 */
export function shortSleepMorningPenalty(state: CopingRuleState): number {
  return state.previousSleepDurationMins < 360 ? 1.5 : 1.0;
}

/**
 * Any energy dimension hits 0%:
 * Insert a forced 30-minute Recovery Event.
 */
export function forceRecovery(state: CopingRuleState): ScheduleAction[] {
  const { energy, currentTimeMins } = state;
  const hitFloor = Object.values(energy).some((v) => v <= 0);
  if (!hitFloor) return [];
  return [{ type: "insertRecovery", startMins: currentTimeMins }];
}

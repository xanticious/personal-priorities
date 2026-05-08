import type { Scenario, Priority } from "../types";

/** Total 15-minute slots in a 7-day week */
export const TOTAL_SLOTS = 672; // 7 * 24 * 4

/** Number of slots per day */
export const SLOTS_PER_DAY = 96; // 24 * 4

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export interface EnergyPoint {
  /** Slot index 0–671 */
  slot: number;
  /** Energy value 0–100 */
  energy: number;
  /** Human-readable label (e.g. "Mon 6am") */
  label: string;
}

/**
 * Simulate a 7-day energy curve for a scenario.
 * Returns one data point per hour (168 points).
 */
export function simulateEnergy(scenario: Scenario, priorities: Priority[]): EnergyPoint[] {
  const deltas = new Float64Array(TOTAL_SLOTS);
  const priorityMap = new Map(priorities.map((p) => [p.id, p]));

  for (const block of scenario.timeBlocks) {
    const priority = priorityMap.get(block.priorityId);
    if (!priority) continue;

    const startSlot = block.day * SLOTS_PER_DAY + Math.floor(block.startMinute / 15);
    const numSlots = Math.ceil(block.durationMinutes / 15);
    // Energy delta is per hour; convert to per 15-min slot
    const deltaPerSlot = (priority.energyDelta / 60) * 15;

    for (let i = 0; i < numSlots; i++) {
      const slot = startSlot + i;
      if (slot < TOTAL_SLOTS) {
        deltas[slot] += deltaPerSlot;
      }
    }
  }

  // Build running energy, sampled hourly (every 4 slots)
  const points: EnergyPoint[] = [];
  let current = scenario.startingEnergy;

  for (let slot = 0; slot < TOTAL_SLOTS; slot++) {
    current = Math.min(100, Math.max(0, current + deltas[slot]));

    if (slot % 4 === 3) {
      // sample at end of each hour
      const hourIndex = Math.floor(slot / 4); // 0–167
      const day = Math.floor(hourIndex / 24);
      const hour = hourIndex % 24;
      const ampm = hour < 12 ? "am" : "pm";
      const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
      const label = hour % 6 === 0 ? `${DAY_NAMES[day]} ${displayHour}${ampm}` : "";
      points.push({ slot, energy: Math.round(current * 10) / 10, label });
    }
  }

  return points;
}

/** Net weekly energy change relative to starting energy */
export function netEnergyDelta(points: EnergyPoint[], startingEnergy: number): number {
  if (points.length === 0) return 0;
  return Math.round((points[points.length - 1]!.energy - startingEnergy) * 10) / 10;
}

/** Total scheduled minutes in a scenario */
export function totalScheduledMinutes(scenario: Scenario): number {
  return scenario.timeBlocks.reduce((sum, tb) => sum + tb.durationMinutes, 0);
}

/**
 * Converts a TimeBlock's day + startMinute into an ISO date-time string
 * using a fixed reference week (2024-01-07 = Sunday).
 */
export function timeBlockToDateStr(day: number, minute: number): string {
  const REF_SUNDAY_MS = Date.UTC(2024, 0, 7); // 2024-01-07 UTC
  const totalMs = REF_SUNDAY_MS + day * 86400000 + minute * 60000;
  const d = new Date(totalMs);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const min = String(d.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:${min}:00Z`;
}

/**
 * Converts a FullCalendar event Date back to { day, startMinute, durationMinutes }.
 * FullCalendar with timeZone="UTC" passes Date objects whose UTC fields match the
 * display time, so we read UTC values consistently.
 */
export function dateToTimeBlock(
  start: Date,
  end: Date,
): { day: number; startMinute: number; durationMinutes: number } {
  // With timeZone="UTC" FullCalendar uses UTC values for display times,
  // so getUTCDay() gives us the correct weekday (0=Sun).
  const day = start.getUTCDay();
  const startMinute = start.getUTCHours() * 60 + start.getUTCMinutes();
  const endMinute = end.getUTCHours() * 60 + end.getUTCMinutes();
  // Handle midnight-crossing (end on next day)
  const rawDuration = endMinute - startMinute;
  const durationMinutes = rawDuration <= 0 ? rawDuration + 1440 : rawDuration;
  return { day, startMinute, durationMinutes };
}

/**
 * Timeline layout constants shared across all drawing modules.
 */

import type { EnergyDimension } from "../../types";

export const PIXELS_PER_HOUR = 40;
export const PIXELS_PER_MIN = PIXELS_PER_HOUR / 60;
export const PIXELS_PER_DAY = PIXELS_PER_HOUR * 24; // 960
export const PIXELS_PER_SLOT = PIXELS_PER_MIN * 15; // 10

export const TOTAL_DAYS = 365;
export const TOTAL_WIDTH = TOTAL_DAYS * PIXELS_PER_DAY;

// Row layout (y offset and height)
export const ROWS = {
  energyActual: { y: 0, h: 80 },
  eventsActual: { y: 80, h: 60 },
  deadlines: { y: 140, h: 30 },
  eventsPlanned: { y: 170, h: 60 },
  energyPlanned: { y: 230, h: 60 },
  axis: { y: 290, h: 40 },
} as const;

export const TOTAL_HEIGHT = 330;

// Energy dimension colors (as hex numbers for PixiJS)
export const DIM_COLORS: Record<EnergyDimension, number> = {
  physical: 0xf59e0b, // amber
  mental: 0x6c3beb, // violet
  spiritual: 0xa855f7, // purple
  social: 0x10b981, // emerald
};

export const DIM_COLORS_STR: Record<EnergyDimension, string> = {
  physical: "#F59E0B",
  mental: "#6C3BEB",
  spiritual: "#A855F7",
  social: "#10B981",
};

export const DIMENSIONS: EnergyDimension[] = ["physical", "mental", "spiritual", "social"];

/** Convert dayIndex + startMins to absolute canvas X coordinate */
export function toX(dayIndex: number, startMins: number): number {
  return dayIndex * PIXELS_PER_DAY + startMins * PIXELS_PER_MIN;
}

/** Convert minutes-from-midnight to canvas X within a given day */
export function minsToX(dayIndex: number, mins: number): number {
  return dayIndex * PIXELS_PER_DAY + mins * PIXELS_PER_MIN;
}

/** Convert energy value (0–100) to canvas Y within a given row */
export function energyToY(rowY: number, rowH: number, value: number): number {
  return rowY + rowH * (1 - value / 100);
}

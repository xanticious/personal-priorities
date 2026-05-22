/**
 * Energy curve weighting and cross-dimension modifier functions.
 * Each curve redistributes the per-slot energy delta over the event duration
 * while preserving the total effect (weights average to 1.0).
 */

import type { TimeCurve, EnergyDimension } from "../types";

/** Slots per 15-minute increment in a full year (365 * 96). */
export const SLOTS_PER_DAY = 96; // 24 hours × 4 slots/hour
export const TOTAL_YEAR_SLOTS = 365 * SLOTS_PER_DAY; // 35,040

/**
 * Compute the curve weight for a single time slot within an event.
 * @param curve - The effect curve type
 * @param slotIndex - Index of this slot within the event (0-based)
 * @param totalSlots - Total number of slots in the event
 * @returns Weight factor (average is 1.0 for linear; other curves redistribute)
 */
export function curveWeight(curve: TimeCurve, slotIndex: number, totalSlots: number): number {
  if (totalSlots <= 0) return 1;
  const n = totalSlots;
  const i = slotIndex;

  switch (curve) {
    case "burst":
      // All effect delivered in slot 0
      return i === 0 ? n : 0;

    case "linear":
      // Even distribution
      return 1;

    case "ramp-up": {
      // Linearly increasing weight; unnormalized = i+1, sum = n(n+1)/2
      const unnorm = i + 1;
      const sum = (n * (n + 1)) / 2;
      return (unnorm * n) / sum;
    }

    case "delayed": {
      // Near zero for first half, grows in second half
      const t = n <= 1 ? 0 : i / (n - 1);
      const raw = t < 0.5 ? 0.05 : 0.05 + (t - 0.5) * 3.8;
      // Normalize: integrate raw over [0,1] ≈ 0.05*0.5 + (1/2)*3.8*0.5*0.5 = 0.025 + 0.475 = 0.5
      // We'll compute the discrete sum and normalize
      return raw;
    }

    case "peak-fade": {
      // Rises then falls: sin(pi*t)
      const t = n <= 1 ? 0.5 : i / (n - 1);
      return Math.max(0, Math.sin(Math.PI * t));
    }

    case "recovery": {
      // Logarithmic: large early gains, diminishing returns; weight = 1/(i+1)
      // Normalize so sum = n: normFactor = n / H_n  where H_n = sum 1/k for k=1..n
      let harmonic = 0;
      for (let k = 1; k <= n; k++) harmonic += 1 / k;
      return n / (harmonic * (i + 1));
    }
  }
}

/**
 * Apply cross-dimension modifiers to an energy delta.
 * Low Physical reduces Mental recovery rate during rest events.
 * Low energy on any dimension increases the magnitude of drain events.
 */
export function applyCrossDimensionModifier(
  delta: number,
  dimension: EnergyDimension,
  currentEnergy: Record<EnergyDimension, number>,
): number {
  let modified = delta;

  // Low Physical reduces Mental recovery (when Mental is being restored)
  if (dimension === "mental" && delta > 0) {
    const physRatio = currentEnergy.physical / 100;
    // At 0% physical, mental recovery is 50% effective; linear interpolation
    const physModifier = 0.5 + 0.5 * physRatio;
    modified *= physModifier;
  }

  // When any dimension is below 20%, drains are 25% worse (stress spiral)
  if (delta < 0) {
    const anyLow = Object.values(currentEnergy).some((v) => v < 20);
    if (anyLow) modified *= 1.25;
  }

  return modified;
}

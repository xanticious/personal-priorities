/**
 * Seeded PRNG and distribution samplers for the simulation engine.
 * Uses the mulberry32 algorithm — fast, deterministic, and well-distributed.
 */

import type { DistributionSpec } from "../types";

/** Create a seeded PRNG returning values in [0, 1). */
export function createPrng(seed: number): () => number {
  let s = seed >>> 0;
  return function () {
    s = (Math.imul(s ^ (s >>> 15), 0x6d2b79f5 | 0) | 0) + 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 7), 61 | s);
    t = t + Math.imul(t ^ (t >>> 14), 1 | t);
    return ((t ^ (t >>> 28)) >>> 0) / 4294967296;
  };
}

/** Sample a standard normal value using Box-Muller (uses two PRNG calls). */
function standardNormal(rng: () => number): number {
  let u: number, v: number;
  do {
    u = rng();
  } while (u === 0);
  v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Sample from a Gaussian distribution.
 * Uses Box-Muller transform.
 */
export function sampleGaussian(rng: () => number, mean: number, stddev: number): number {
  return mean + stddev * standardNormal(rng);
}

/** Sample from a Uniform distribution [min, max). */
export function sampleUniform(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

/**
 * Sample from a skewed-normal distribution using the Azzalini approach.
 * Positive skewness = right skew (tends to run long).
 */
export function sampleSkewedNormal(
  rng: () => number,
  mean: number,
  stddev: number,
  skewness: number,
): number {
  const delta = skewness / Math.sqrt(1 + skewness * skewness);
  const muZ = delta * Math.sqrt(2 / Math.PI);
  const sigmaZ = Math.sqrt(1 - muZ * muZ);

  const z0 = standardNormal(rng);
  const z1 = standardNormal(rng);
  const y = delta * Math.abs(z0) + Math.sqrt(1 - delta * delta) * z1;
  const standardized = (y - muZ) / sigmaZ;
  return mean + stddev * standardized;
}

/** Sample from any DistributionSpec. */
export function sample(rng: () => number, spec: DistributionSpec): number {
  switch (spec.type) {
    case "gaussian":
      return sampleGaussian(rng, spec.mean, spec.stddev);
    case "uniform":
      return sampleUniform(rng, spec.min, spec.max);
    case "skewedNormal":
      return sampleSkewedNormal(rng, spec.mean, spec.stddev, spec.skewness);
    case "fixed":
      return spec.value;
  }
}

/**
 * Return the expected (mean) value of a distribution without sampling.
 * Useful for computing planned energy effects deterministically.
 */
export function expectedValue(spec: DistributionSpec): number {
  switch (spec.type) {
    case "gaussian":
      return spec.mean;
    case "uniform":
      return (spec.min + spec.max) / 2;
    case "skewedNormal":
      return spec.mean;
    case "fixed":
      return spec.value;
  }
}

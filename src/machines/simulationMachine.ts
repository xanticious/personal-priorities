/**
 * Simulation machine — manages config inputs, Web Worker lifecycle,
 * progress tracking, and the last SimulationResult.
 */

import { setup, assign, fromCallback } from "xstate";
import type { SimulationConfig, SimulationResult, EnergyDimension } from "../types";
import { loadSimulationResult, saveSimulationResult } from "../services/storage";
import type { WorkerOutMessage } from "../workers/simulation.worker";

// ─── Context & Events ─────────────────────────────────────────────────────────

export interface SimulationMachineContext {
  config: SimulationConfig;
  progress: number; // 0–100
  result: SimulationResult | null;
  errorMessage: string | null;
}

type SimulationMachineEvent =
  | { type: "UPDATE_SEED"; seed: number }
  | { type: "UPDATE_ENERGY"; dimension: EnergyDimension; value: number }
  | { type: "RUN" }
  | { type: "PROGRESS"; percent: number }
  | { type: "RESULT"; result: SimulationResult }
  | { type: "ERROR"; message: string };

const DEFAULT_CONFIG: SimulationConfig = {
  seed: Math.floor(Math.random() * 0xffffffff),
  startingEnergy: {
    physical: 80,
    mental: 75,
    spiritual: 70,
    social: 75,
  },
};

function loadInitialConfig(): SimulationConfig {
  const saved = loadSimulationResult();
  if (saved) return saved.config;
  return { ...DEFAULT_CONFIG, seed: Math.floor(Math.random() * 0xffffffff) };
}

// ─── Worker actor ─────────────────────────────────────────────────────────────

/** Callback actor that spawns the simulation Web Worker. */
const simulationWorkerActor = fromCallback<SimulationMachineEvent, SimulationConfig>(
  ({ sendBack, input }) => {
    const worker = new Worker(new URL("../workers/simulation.worker.ts", import.meta.url), {
      type: "module",
    });

    worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
      const msg = event.data;
      if (msg.type === "PROGRESS") {
        sendBack({ type: "PROGRESS", percent: msg.percent });
      } else if (msg.type === "RESULT") {
        sendBack({ type: "RESULT", result: msg.result });
      } else if (msg.type === "ERROR") {
        sendBack({ type: "ERROR", message: msg.message });
      }
    };

    worker.onerror = (err) => {
      sendBack({ type: "ERROR", message: err.message });
    };

    worker.postMessage({ type: "RUN", config: input });

    return () => {
      worker.terminate();
    };
  },
);

// ─── Machine ─────────────────────────────────────────────────────────────────

export const simulationMachine = setup({
  types: {
    context: {} as SimulationMachineContext,
    events: {} as SimulationMachineEvent,
  },
  actors: {
    simulationWorker: simulationWorkerActor,
  },
}).createMachine({
  id: "simulation",
  initial: "idle",
  context: () => ({
    config: loadInitialConfig(),
    progress: 0,
    result: loadSimulationResult(),
    errorMessage: null,
  }),
  states: {
    idle: {
      on: {
        UPDATE_SEED: {
          actions: assign({
            config: ({ context, event }) => ({
              ...context.config,
              seed: event.seed,
            }),
          }),
        },
        UPDATE_ENERGY: {
          actions: assign({
            config: ({ context, event }) => ({
              ...context.config,
              startingEnergy: {
                ...context.config.startingEnergy,
                [event.dimension]: event.value,
              },
            }),
          }),
        },
        RUN: { target: "running" },
      },
    },

    running: {
      entry: assign({ progress: 0, errorMessage: null }),
      invoke: {
        id: "simulationWorker",
        src: "simulationWorker",
        input: ({ context }) => context.config,
      },
      on: {
        PROGRESS: {
          actions: assign({ progress: ({ event }) => event.percent }),
        },
        RESULT: {
          target: "done",
          actions: assign({ result: ({ event }) => event.result }),
        },
        ERROR: {
          target: "error",
          actions: assign({ errorMessage: ({ event }) => event.message }),
        },
      },
    },

    done: {
      entry: ({ context }) => {
        if (context.result) saveSimulationResult(context.result);
      },
      on: {
        UPDATE_SEED: {
          target: "idle",
          actions: assign({
            config: ({ context, event }) => ({
              ...context.config,
              seed: event.seed,
            }),
          }),
        },
        UPDATE_ENERGY: {
          target: "idle",
          actions: assign({
            config: ({ context, event }) => ({
              ...context.config,
              startingEnergy: {
                ...context.config.startingEnergy,
                [event.dimension]: event.value,
              },
            }),
          }),
        },
        RUN: { target: "running" },
      },
    },

    error: {
      on: {
        UPDATE_SEED: {
          target: "idle",
          actions: assign({
            config: ({ context, event }) => ({
              ...context.config,
              seed: event.seed,
            }),
          }),
        },
        RUN: { target: "running" },
      },
    },
  },
});

/**
 * Web Worker wrapper for the simulation engine.
 * Receives config + data, runs simulate(), posts progress and result.
 */

import type { SimulationConfig, SimulationResult } from "../types";
import { EVENT_TYPES } from "../data/eventTypes";
import { PLANNED_EVENTS } from "../data/plannedEvents";
import { DEADLINES } from "../data/deadlines";
import { simulate } from "../services/simulation";

export type WorkerInMessage = {
  type: "RUN";
  config: SimulationConfig;
};

export type WorkerOutMessage =
  | { type: "PROGRESS"; percent: number }
  | { type: "RESULT"; result: SimulationResult }
  | { type: "ERROR"; message: string };

self.onmessage = (event: MessageEvent<WorkerInMessage>) => {
  const { data } = event;
  if (data.type !== "RUN") return;

  try {
    const result = simulate(PLANNED_EVENTS, DEADLINES, EVENT_TYPES, data.config, (percent) => {
      const msg: WorkerOutMessage = { type: "PROGRESS", percent };
      self.postMessage(msg);
    });

    const resultMsg: WorkerOutMessage = { type: "RESULT", result };
    self.postMessage(resultMsg);
  } catch (err) {
    const errorMsg: WorkerOutMessage = {
      type: "ERROR",
      message: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(errorMsg);
  }
};

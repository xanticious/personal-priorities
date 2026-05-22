import { setup } from "xstate";

export type AppView = "home" | "eventTypes" | "simulation";

type AppMachineEvent = { type: "GO_EVENT_TYPES" } | { type: "GO_SIMULATION" } | { type: "GO_HOME" };

export const appMachine = setup({
  types: {
    events: {} as AppMachineEvent,
  },
}).createMachine({
  id: "app",
  initial: "home",
  states: {
    home: {
      on: {
        GO_EVENT_TYPES: { target: "eventTypes" },
        GO_SIMULATION: { target: "simulation" },
      },
    },
    eventTypes: {
      on: {
        GO_HOME: { target: "home" },
        GO_SIMULATION: { target: "simulation" },
      },
    },
    simulation: {
      on: {
        GO_HOME: { target: "home" },
        GO_EVENT_TYPES: { target: "eventTypes" },
      },
    },
  },
});

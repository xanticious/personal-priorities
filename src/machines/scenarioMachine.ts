import { setup, assign } from "xstate";

interface ScenarioMachineContext {
  activeScenarioId: string | null;
}

type ScenarioMachineEvent = { type: "SELECT_SCENARIO"; id: string } | { type: "DESELECT_SCENARIO" };

export const scenarioMachine = setup({
  types: {
    context: {} as ScenarioMachineContext,
    events: {} as ScenarioMachineEvent,
  },
}).createMachine({
  id: "scenario",
  initial: "idle",
  context: {
    activeScenarioId: null,
  },
  states: {
    idle: {
      on: {
        SELECT_SCENARIO: {
          actions: assign({
            activeScenarioId: ({ event }) => event.id,
          }),
        },
        DESELECT_SCENARIO: {
          actions: assign({ activeScenarioId: null }),
        },
      },
    },
  },
});

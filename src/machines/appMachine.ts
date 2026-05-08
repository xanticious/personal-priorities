import { setup } from "xstate";

export type AppView = "home" | "createProfile" | "profileOverview" | "priorities" | "scenario";

interface AppMachineContext {
  currentView: AppView;
}

type AppMachineEvent =
  | { type: "GO_CREATE_PROFILE" }
  | { type: "CANCEL_CREATE_PROFILE" }
  | { type: "PROFILE_CREATED" }
  | { type: "SELECT_PROFILE" }
  | { type: "GO_TO_PRIORITIES" }
  | { type: "BACK_TO_PROFILE_OVERVIEW" }
  | { type: "BACK_TO_HOME" }
  | { type: "GO_TO_SCENARIOS" };

export const appMachine = setup({
  types: {
    context: {} as AppMachineContext,
    events: {} as AppMachineEvent,
  },
}).createMachine({
  id: "app",
  initial: "home",
  context: {
    currentView: "home",
  },
  states: {
    home: {
      on: {
        GO_CREATE_PROFILE: { target: "createProfile" },
        SELECT_PROFILE: { target: "profileOverview" },
      },
    },
    createProfile: {
      on: {
        CANCEL_CREATE_PROFILE: { target: "home" },
        PROFILE_CREATED: { target: "profileOverview" },
      },
    },
    profileOverview: {
      on: {
        GO_TO_PRIORITIES: { target: "priorities" },
        GO_TO_SCENARIOS: { target: "scenario" },
        BACK_TO_HOME: { target: "home" },
      },
    },
    priorities: {
      on: {
        BACK_TO_PROFILE_OVERVIEW: { target: "profileOverview" },
      },
    },
    scenario: {
      on: {
        BACK_TO_PROFILE_OVERVIEW: { target: "profileOverview" },
      },
    },
  },
});

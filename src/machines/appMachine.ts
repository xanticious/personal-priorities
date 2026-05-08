import { setup } from "xstate";

export type AppView = "home" | "createProfile" | "profileOverview" | "priorities";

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
  | { type: "BACK_TO_HOME" };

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
        BACK_TO_HOME: { target: "home" },
      },
    },
    priorities: {
      on: {
        BACK_TO_PROFILE_OVERVIEW: { target: "profileOverview" },
      },
    },
  },
});

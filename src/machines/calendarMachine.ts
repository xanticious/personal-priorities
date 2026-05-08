import { setup, assign } from "xstate";
import type { TimeBlock } from "../types";

interface PendingSlot {
  day: TimeBlock["day"];
  startMinute: number;
  durationMinutes: number;
}

interface CalendarMachineContext {
  pendingSlot: PendingSlot | null;
}

type CalendarMachineEvent =
  | { type: "SELECT_SLOT"; day: TimeBlock["day"]; startMinute: number; durationMinutes: number }
  | { type: "CONFIRM" }
  | { type: "CANCEL" };

export const calendarMachine = setup({
  types: {
    context: {} as CalendarMachineContext,
    events: {} as CalendarMachineEvent,
  },
}).createMachine({
  id: "calendar",
  initial: "idle",
  context: {
    pendingSlot: null,
  },
  states: {
    idle: {
      on: {
        SELECT_SLOT: {
          target: "pickingPriority",
          actions: assign({
            pendingSlot: ({ event }) => ({
              day: event.day,
              startMinute: event.startMinute,
              durationMinutes: event.durationMinutes,
            }),
          }),
        },
      },
    },
    pickingPriority: {
      on: {
        CONFIRM: {
          target: "idle",
          actions: assign({ pendingSlot: null }),
        },
        CANCEL: {
          target: "idle",
          actions: assign({ pendingSlot: null }),
        },
      },
    },
  },
});

import { setup, assign } from "xstate";
import type { Profile, Priority, PrioritySchedule, Scenario, TimeBlock } from "../types";
import { loadAppData } from "../services/storage";
import { createDefaultProfile, deriveEnergyLabel } from "../services/defaults";

function generateId(): string {
  return crypto.randomUUID();
}

interface ProfileMachineContext {
  profiles: Profile[];
  activeProfileId: string | null;
}

type ProfileMachineEvent =
  | { type: "CREATE_PROFILE"; name: string }
  | { type: "SELECT_PROFILE"; id: string }
  | { type: "DELETE_PROFILE"; id: string }
  | { type: "UPDATE_PROFILE_NAME"; id: string; name: string }
  | {
      type: "ADD_PRIORITY";
      profileId: string;
      name: string;
      categoryId: string | null;
      energyDelta: number;
      schedule: PrioritySchedule;
    }
  | {
      type: "UPDATE_PRIORITY";
      profileId: string;
      priorityId: string;
      name: string;
      energyDelta: number;
      categoryId: string | null;
      schedule: PrioritySchedule;
    }
  | { type: "DELETE_PRIORITY"; profileId: string; priorityId: string }
  | {
      type: "MOVE_PRIORITY";
      profileId: string;
      priorityId: string;
      categoryId: string | null;
      direction: "up" | "down";
    }
  | { type: "ADD_CATEGORY"; profileId: string; name: string }
  | {
      type: "UPDATE_CATEGORY";
      profileId: string;
      categoryId: string;
      name: string;
    }
  | { type: "DELETE_CATEGORY"; profileId: string; categoryId: string }
  | {
      type: "CREATE_SCENARIO";
      profileId: string;
      name: string;
      description: string;
      scenarioType: "actual" | "desired";
    }
  | {
      type: "UPDATE_SCENARIO";
      profileId: string;
      scenarioId: string;
      name: string;
      description: string;
      scenarioType: "actual" | "desired";
      startingEnergy: number;
    }
  | { type: "DELETE_SCENARIO"; profileId: string; scenarioId: string }
  | {
      type: "ADD_TIME_BLOCK";
      profileId: string;
      scenarioId: string;
      priorityId: string;
      day: TimeBlock["day"];
      startMinute: number;
      durationMinutes: number;
    }
  | {
      type: "UPDATE_TIME_BLOCK";
      profileId: string;
      scenarioId: string;
      timeBlockId: string;
      day: TimeBlock["day"];
      startMinute: number;
      durationMinutes: number;
    }
  | { type: "DELETE_TIME_BLOCK"; profileId: string; scenarioId: string; timeBlockId: string };

function updateProfile(
  profiles: Profile[],
  profileId: string,
  updater: (p: Profile) => Profile,
): Profile[] {
  return profiles.map((p) => (p.id === profileId ? updater(p) : p));
}

function getMaxPriorityOrder(profile: Profile): number {
  if (profile.priorities.length === 0) return -1;
  return Math.max(...profile.priorities.map((p) => p.order));
}

function getMaxCategoryOrder(profile: Profile): number {
  if (profile.categories.length === 0) return -1;
  return Math.max(...profile.categories.map((c) => c.order));
}

const initialData = loadAppData();

export const profileMachine = setup({
  types: {
    context: {} as ProfileMachineContext,
    events: {} as ProfileMachineEvent,
  },
}).createMachine({
  id: "profile",
  initial: "idle",
  context: {
    profiles: initialData.profiles,
    activeProfileId: null,
  },
  states: {
    idle: {
      on: {
        CREATE_PROFILE: {
          actions: assign(({ context, event }) => {
            const newProfile = createDefaultProfile(event.name);
            return {
              profiles: [...context.profiles, newProfile],
              activeProfileId: newProfile.id,
            };
          }),
        },

        SELECT_PROFILE: {
          actions: assign({
            activeProfileId: ({ event }) => event.id,
          }),
        },

        DELETE_PROFILE: {
          actions: assign(({ context, event }) => ({
            profiles: context.profiles.filter((p) => p.id !== event.id),
            activeProfileId: context.activeProfileId === event.id ? null : context.activeProfileId,
          })),
        },

        UPDATE_PROFILE_NAME: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.id, (p) => ({
                ...p,
                name: event.name,
              })),
          }),
        },

        ADD_PRIORITY: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => {
                const newPriority: Priority = {
                  id: generateId(),
                  name: event.name,
                  categoryId: event.categoryId,
                  energyDelta: event.energyDelta,
                  energyLabel: deriveEnergyLabel(event.energyDelta),
                  order: getMaxPriorityOrder(p) + 1,
                  isPreloaded: false,
                  schedule: event.schedule,
                };
                return { ...p, priorities: [...p.priorities, newPriority] };
              }),
          }),
        },

        UPDATE_PRIORITY: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                priorities: p.priorities.map((pr) =>
                  pr.id === event.priorityId
                    ? {
                        ...pr,
                        name: event.name,
                        energyDelta: event.energyDelta,
                        energyLabel: deriveEnergyLabel(event.energyDelta),
                        categoryId: event.categoryId,
                        schedule: event.schedule,
                      }
                    : pr,
                ),
              })),
          }),
        },

        DELETE_PRIORITY: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                priorities: p.priorities.filter((pr) => pr.id !== event.priorityId),
              })),
          }),
        },

        MOVE_PRIORITY: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => {
                const grouped = p.priorities
                  .filter((pr) => pr.categoryId === event.categoryId)
                  .sort((a, b) => a.order - b.order);

                const idx = grouped.findIndex((pr) => pr.id === event.priorityId);
                if (idx === -1) return p;

                const swapIdx = event.direction === "up" ? idx - 1 : idx + 1;
                if (swapIdx < 0 || swapIdx >= grouped.length) return p;

                const current = grouped[idx]!;
                const swap = grouped[swapIdx]!;
                const currentOrder = current.order;
                const swapOrder = swap.order;

                return {
                  ...p,
                  priorities: p.priorities.map((pr) => {
                    if (pr.id === current.id) return { ...pr, order: swapOrder };
                    if (pr.id === swap.id) return { ...pr, order: currentOrder };
                    return pr;
                  }),
                };
              }),
          }),
        },

        ADD_CATEGORY: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                categories: [
                  ...p.categories,
                  {
                    id: generateId(),
                    name: event.name,
                    order: getMaxCategoryOrder(p) + 1,
                  },
                ],
              })),
          }),
        },

        UPDATE_CATEGORY: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                categories: p.categories.map((c) =>
                  c.id === event.categoryId ? { ...c, name: event.name } : c,
                ),
              })),
          }),
        },

        DELETE_CATEGORY: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                categories: p.categories.filter((c) => c.id !== event.categoryId),
                priorities: p.priorities.map((pr) =>
                  pr.categoryId === event.categoryId ? { ...pr, categoryId: null } : pr,
                ),
              })),
          }),
        },

        CREATE_SCENARIO: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => {
                const recurringBlocks: TimeBlock[] = [];
                for (const priority of p.priorities) {
                  if (priority.schedule.type === "recurring") {
                    for (const day of priority.schedule.days) {
                      recurringBlocks.push({
                        id: generateId(),
                        priorityId: priority.id,
                        day: day as TimeBlock["day"],
                        startMinute: priority.schedule.startMinute,
                        durationMinutes: priority.schedule.durationMinutes,
                      });
                    }
                  }
                }
                const newScenario: Scenario = {
                  id: generateId(),
                  name: event.name,
                  description: event.description,
                  type: event.scenarioType,
                  startingEnergy: 80,
                  timeBlocks: recurringBlocks,
                  createdAt: new Date().toISOString(),
                };
                return { ...p, scenarios: [...p.scenarios, newScenario] };
              }),
          }),
        },

        UPDATE_SCENARIO: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                scenarios: p.scenarios.map((s) =>
                  s.id === event.scenarioId
                    ? {
                        ...s,
                        name: event.name,
                        description: event.description,
                        type: event.scenarioType,
                        startingEnergy: event.startingEnergy,
                      }
                    : s,
                ),
              })),
          }),
        },

        DELETE_SCENARIO: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                scenarios: p.scenarios.filter((s) => s.id !== event.scenarioId),
              })),
          }),
        },

        ADD_TIME_BLOCK: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                scenarios: p.scenarios.map((s) =>
                  s.id === event.scenarioId
                    ? {
                        ...s,
                        timeBlocks: [
                          ...s.timeBlocks,
                          {
                            id: generateId(),
                            priorityId: event.priorityId,
                            day: event.day,
                            startMinute: event.startMinute,
                            durationMinutes: event.durationMinutes,
                          } satisfies TimeBlock,
                        ],
                      }
                    : s,
                ),
              })),
          }),
        },

        UPDATE_TIME_BLOCK: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                scenarios: p.scenarios.map((s) =>
                  s.id === event.scenarioId
                    ? {
                        ...s,
                        timeBlocks: s.timeBlocks.map((tb) =>
                          tb.id === event.timeBlockId
                            ? {
                                ...tb,
                                day: event.day,
                                startMinute: event.startMinute,
                                durationMinutes: event.durationMinutes,
                              }
                            : tb,
                        ),
                      }
                    : s,
                ),
              })),
          }),
        },

        DELETE_TIME_BLOCK: {
          actions: assign({
            profiles: ({ context, event }) =>
              updateProfile(context.profiles, event.profileId, (p) => ({
                ...p,
                scenarios: p.scenarios.map((s) =>
                  s.id === event.scenarioId
                    ? {
                        ...s,
                        timeBlocks: s.timeBlocks.filter((tb) => tb.id !== event.timeBlockId),
                      }
                    : s,
                ),
              })),
          }),
        },
      },
    },
  },
});

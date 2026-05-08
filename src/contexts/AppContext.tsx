import { createContext, useContext } from "react";
import type { ActorRefFrom } from "xstate";
import type { appMachine } from "../machines/appMachine";
import type { profileMachine } from "../machines/profileMachine";
import type { scenarioMachine } from "../machines/scenarioMachine";

export interface AppContextValue {
  appActorRef: ActorRefFrom<typeof appMachine>;
  profileActorRef: ActorRefFrom<typeof profileMachine>;
  scenarioActorRef: ActorRefFrom<typeof scenarioMachine>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within App");
  return ctx;
}

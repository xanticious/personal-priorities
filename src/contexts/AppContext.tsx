import { createContext, useContext } from "react";
import type { ActorRefFrom } from "xstate";
import type { appMachine } from "../machines/appMachine";
import type { simulationMachine } from "../machines/simulationMachine";

export interface AppContextValue {
  appActorRef: ActorRefFrom<typeof appMachine>;
  simulationActorRef: ActorRefFrom<typeof simulationMachine>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppContext.Provider");
  return ctx;
}

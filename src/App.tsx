import { useMachine } from "@xstate/react";
import { AppContext } from "./contexts/AppContext";
import { appMachine } from "./machines/appMachine";
import { simulationMachine } from "./machines/simulationMachine";
import { HomePage } from "./pages/HomePage";
import { EventTypesPage } from "./pages/EventTypesPage";
import { SimulationPage } from "./pages/SimulationPage";

export default function App() {
  const [, , appActorRef] = useMachine(appMachine);
  const [, , simulationActorRef] = useMachine(simulationMachine);

  const view = appActorRef.getSnapshot().value as string;

  return (
    <AppContext.Provider value={{ appActorRef, simulationActorRef }}>
      {view === "home" && <HomePage />}
      {view === "eventTypes" && <EventTypesPage />}
      {view === "simulation" && <SimulationPage />}
    </AppContext.Provider>
  );
}

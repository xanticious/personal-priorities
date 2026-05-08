import { useEffect } from "react";
import { useMachine, useSelector } from "@xstate/react";
import { AppContext } from "./contexts/AppContext";
import { appMachine } from "./machines/appMachine";
import { profileMachine } from "./machines/profileMachine";
import { scenarioMachine } from "./machines/scenarioMachine";
import { saveAppData } from "./services/storage";
import { HomePage } from "./pages/HomePage";
import { ProfileCreatePage } from "./pages/ProfileCreatePage";
import { ProfileOverviewPage } from "./pages/ProfileOverviewPage";
import { PrioritiesPage } from "./pages/PrioritiesPage";
import { ScenarioPage } from "./pages/ScenarioPage";

export default function App() {
  const [appState, , appActorRef] = useMachine(appMachine);
  const [, , profileActorRef] = useMachine(profileMachine);
  const [, , scenarioActorRef] = useMachine(scenarioMachine);

  const profiles = useSelector(profileActorRef, (s) => s.context.profiles);

  // Persist data to localStorage whenever profiles change
  useEffect(() => {
    saveAppData({ version: 1, profiles });
  }, [profiles]);

  const view = appState.value as string;

  return (
    <AppContext.Provider value={{ appActorRef, profileActorRef, scenarioActorRef }}>
      {view === "home" && <HomePage />}
      {view === "createProfile" && <ProfileCreatePage />}
      {view === "profileOverview" && <ProfileOverviewPage />}
      {view === "priorities" && <PrioritiesPage />}
      {view === "scenario" && <ScenarioPage />}
    </AppContext.Provider>
  );
}

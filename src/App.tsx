import { useEffect } from "react";
import { useMachine, useSelector } from "@xstate/react";
import { AppContext } from "./contexts/AppContext";
import { appMachine } from "./machines/appMachine";
import { profileMachine } from "./machines/profileMachine";
import { saveAppData } from "./services/storage";
import { HomePage } from "./pages/HomePage";
import { ProfileCreatePage } from "./pages/ProfileCreatePage";
import { ProfileOverviewPage } from "./pages/ProfileOverviewPage";
import { PrioritiesPage } from "./pages/PrioritiesPage";

export default function App() {
  const [appState, , appActorRef] = useMachine(appMachine);
  const [, , profileActorRef] = useMachine(profileMachine);

  const profiles = useSelector(profileActorRef, (s) => s.context.profiles);

  // Persist data to localStorage whenever profiles change
  useEffect(() => {
    saveAppData({ version: 1, profiles });
  }, [profiles]);

  const view = appState.value as string;

  return (
    <AppContext.Provider value={{ appActorRef, profileActorRef }}>
      {view === "home" && <HomePage />}
      {view === "createProfile" && <ProfileCreatePage />}
      {view === "profileOverview" && <ProfileOverviewPage />}
      {view === "priorities" && <PrioritiesPage />}
    </AppContext.Provider>
  );
}

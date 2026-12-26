import { useCallback, useEffect, useState } from "react";
import {
  getTrainingPath,
  getTrainingView,
} from "../navigation/routes";
import type { TrainingView } from "../navigation/routes";

export function useAppNavigation() {
  const [activeView, setActiveView] = useState<TrainingView>(() =>
    getTrainingView(window.location.pathname),
  );

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(getTrainingView(window.location.pathname));
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigateToView = useCallback((view: TrainingView) => {
    const nextPath = getTrainingPath(view);

    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }

    setActiveView(view);
  }, []);

  return { activeView, navigateToView };
}

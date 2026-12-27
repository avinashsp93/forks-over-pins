import { Box } from "@mui/material";
import { SignIn, SignUp } from "@clerk/react";
import { Header } from "./components/header/Header";
import { useAppNavigation } from "./hooks/useAppNavigation";
import { usePuzzleEngine } from "./hooks/usePuzzleEngine";
import { CheckmateTraining } from "./features/checkmates/CheckmateTraining";
import { VisionTraining } from "./features/vision/VisionTraining";
import "./App.css";

function App() {
  const path = window.location.pathname;
  if (path === "/sign-in") return <Box sx={{ display: "flex", justifyContent: "center", p: 3 }}><SignIn /></Box>;
  if (path === "/sign-up") return <Box sx={{ display: "flex", justifyContent: "center", p: 3 }}><SignUp /></Box>;
  const { activeView, navigateToView } = useAppNavigation();
  const puzzleEngine = usePuzzleEngine();

  return (
    <Box className="app-shell">
      <Header
        activeSet={puzzleEngine.activeSet}
        onSelectSet={(set) => {
          puzzleEngine.selectSet(set);
          navigateToView("checkmates");
        }}
        activeView={activeView}
        onSelectView={navigateToView}
      />
      <Box component="main" className="app-main">
        <>
          <CheckmateTraining activeView={activeView} engine={puzzleEngine} />
          <VisionTraining activeView={activeView} />
        </>
      </Box>
    </Box>
  );
}

export default App;

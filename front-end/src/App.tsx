import { Box } from "@mui/material";
import { Show, SignIn, SignUp } from "@clerk/react";
import { Header } from "./components/header/Header";
import { useAppNavigation } from "./hooks/useAppNavigation";
import { usePuzzleEngine } from "./hooks/usePuzzleEngine";
import { CheckmateTraining } from "./features/checkmates/CheckmateTraining";
import { VisionTraining } from "./features/vision/VisionTraining";
import "./App.css";

function AuthenticatedApp() {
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

function SignInLanding() {
  const isSignUp = window.location.pathname === "/sign-up";

  return (
    <Box className="auth-landing">
      <Box className="auth-landing__content">
        <Box className="auth-landing__brand">
          <Box
            component="img"
            src="/forks-over-pins-dark-mode.svg"
            alt="Forks Over Pins"
            className="auth-landing__logo"
          />
          <Box component="p" className="auth-landing__tagline">
            Sharpen your chess vision. Master every move.
          </Box>
        </Box>
        {isSignUp ? (
          <SignUp routing="hash" signInUrl="/sign-in" />
        ) : (
          <SignIn routing="hash" signUpUrl="/sign-up" />
        )}
      </Box>
    </Box>
  );
}

function App() {
  return (
    <>
      <Show when="signed-out">
        <SignInLanding />
      </Show>
      <Show when="signed-in">
        <AuthenticatedApp />
      </Show>
    </>
  );
}

export default App;

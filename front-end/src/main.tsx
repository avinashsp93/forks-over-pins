import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider } from "@clerk/react";
import { Alert, Box, CssBaseline, ThemeProvider } from "@mui/material";
import "./index.css";
import App from "./App";
import { theme } from "./theme";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {publishableKey ? (
        <ClerkProvider
          publishableKey={publishableKey}
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          signInFallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
        >
          <App />
        </ClerkProvider>
      ) : (
        <Box sx={{ maxWidth: 640, mx: "auto", mt: 8, px: 3 }}>
          <Alert severity="warning">
            Configure VITE_CLERK_PUBLISHABLE_KEY in front-end/.env.local to
            enable authentication.
          </Alert>
        </Box>
      )}
    </ThemeProvider>
  </StrictMode>,
);

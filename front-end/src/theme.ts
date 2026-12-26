import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#79563f",
      light: "#a78367",
      dark: "#543b2b",
      contrastText: "#fffaf4",
    },
    secondary: {
      main: "#94603e",
      light: "#bd916f",
      dark: "#6f452c",
      contrastText: "#fffaf4",
    },
    background: { default: "#f5f0e9", paper: "#fffaf4" },
    text: { primary: "#49372b", secondary: "#766555" },
    success: { main: "#357a52" },
    error: { main: "#b64b3e" },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
    button: { fontWeight: 700, textTransform: "none" },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: {
      styleOverrides: {
        root: { border: "1px solid rgba(121, 86, 63, 0.14)" },
      },
    },
  },
});

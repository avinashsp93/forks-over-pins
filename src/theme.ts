import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#2c3e50', contrastText: '#ffffff' },
    secondary: { main: '#c79216', contrastText: '#1f2933' },
    background: { default: '#edf1f5', paper: '#ffffff' },
    success: { main: '#27833e' },
    error: { main: '#c83d32' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
    button: { fontWeight: 700, textTransform: 'none' },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: {
      styleOverrides: {
        root: { border: '1px solid rgba(44, 62, 80, 0.12)' },
      },
    },
  },
});

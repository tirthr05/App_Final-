import { createTheme } from "@mui/material/styles";

const common = {
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: ["Inter", "system-ui", "Segoe UI", "Roboto", "Arial"].join(","),
  },
};

export function makeAuroraTheme(mode = "dark") {
  const isDark = mode === "dark";

  return createTheme({
    ...common,
    palette: {
      mode,
      primary: { main: isDark ? "#7C3AED" : "#5B21B6" },  // aurora purple
      secondary: { main: isDark ? "#22D3EE" : "#0891B2" }, // cyan
      background: {
        default: isDark ? "#070A12" : "#F7F8FC",
        paper: isDark ? "rgba(255,255,255,0.06)" : "#FFFFFF",
      },
      text: {
        primary: isDark ? "#EAF0FF" : "#0B1220",
        secondary: isDark ? "rgba(234,240,255,0.7)" : "rgba(11,18,32,0.65)",
      },
      divider: isDark ? "rgba(255,255,255,0.10)" : "rgba(11,18,32,0.12)",
    },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            backdropFilter: isDark ? "blur(10px)" : "none",
            border: `1px solid ${isDark ? "rgba(255,255,255,0.10)" : "rgba(11,18,32,0.10)"}`,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { textTransform: "none", borderRadius: 14, fontWeight: 650 },
        },
      },
      MuiTextField: {
        defaultProps: { variant: "outlined" },
      },
    },
  });
}
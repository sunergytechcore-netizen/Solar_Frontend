// src/theme/theme.js
import { createTheme, alpha } from "@mui/material/styles";
import { PALETTE, SHADOWS } from "./designTokens";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: PALETTE.primary,
      light: PALETTE.primaryLight,
      dark: PALETTE.primaryHover,
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: PALETTE.textPrimary,
      light: PALETTE.textSecondary,
      dark: "#0E1420",
      contrastText: "#FFFFFF",
    },
    background: {
      default: PALETTE.canvas,
      paper: PALETTE.surface,
    },
    success: {
      main: PALETTE.success,
      light: PALETTE.successBg,
      dark: "#357B56",
      contrastText: "#FFFFFF",
    },
    warning: {
      main: PALETTE.warning,
      light: PALETTE.warningBg,
      dark: "#A97132",
      contrastText: "#FFFFFF",
    },
    error: {
      main: PALETTE.error,
      light: PALETTE.errorBg,
      dark: "#A84E53",
      contrastText: "#FFFFFF",
    },
    info: {
      main: PALETTE.info,
      light: PALETTE.infoBg,
      dark: "#3D6FA8",
      contrastText: "#FFFFFF",
    },
    text: {
      primary: PALETTE.textPrimary,
      secondary: PALETTE.textMuted,
      disabled: PALETTE.textSubtle,
    },
    divider: PALETTE.border,
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontWeight: 700, fontSize: "2.25rem", letterSpacing: "-0.025em" },
    h2: { fontWeight: 700, fontSize: "1.875rem", letterSpacing: "-0.02em" },
    h3: { fontWeight: 700, fontSize: "1.625rem", letterSpacing: "-0.02em" },
    h4: { fontWeight: 700, fontSize: "1.5rem", letterSpacing: "-0.015em" },
    h5: { fontWeight: 700, fontSize: "1.25rem", letterSpacing: "-0.01em" },
    h6: { fontWeight: 600, fontSize: "1.05rem", letterSpacing: "-0.01em" },
    subtitle1: { fontWeight: 600, fontSize: "0.95rem" },
    subtitle2: { fontWeight: 600, fontSize: "0.875rem" },
    body1: { fontSize: "0.95rem", lineHeight: 1.5 },
    body2: { fontSize: "0.875rem", lineHeight: 1.45 },
    caption: { fontSize: "0.75rem" },
    button: { fontWeight: 600, textTransform: "none", letterSpacing: "0.005em" },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: PALETTE.canvas,
          color: PALETTE.textPrimary,
          fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif',
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        },
        "*::-webkit-scrollbar": {
          width: "6px",
          height: "6px",
        },
        "*::-webkit-scrollbar-track": {
          background: "transparent",
        },
        "*::-webkit-scrollbar-thumb": {
          background: "#CBD6E4",
          borderRadius: "999px",
        },
        "*::-webkit-scrollbar-thumb:hover": {
          background: "#AEBCCE",
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          textTransform: "none",
          borderRadius: 12,
          fontWeight: 600,
          boxShadow: "none",
          transition: "all 0.2s ease",
        },
        containedPrimary: {
          backgroundColor: PALETTE.primary,
          color: "#FFFFFF",
          "&:hover": {
            backgroundColor: PALETTE.primaryHover,
            boxShadow: `0 6px 16px ${alpha(PALETTE.primary, 0.24)}`,
          },
        },
        outlinedPrimary: {
          borderColor: PALETTE.primaryBorder,
          color: PALETTE.primary,
          backgroundColor: PALETTE.surface,
          "&:hover": {
            borderColor: PALETTE.primary,
            backgroundColor: PALETTE.primaryTint,
          },
        },
        textPrimary: {
          color: PALETTE.textMuted,
          "&:hover": {
            color: PALETTE.primary,
            backgroundColor: PALETTE.primaryTint,
          },
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: 18,
          backgroundColor: PALETTE.surface,
          border: `1px solid ${PALETTE.border}`,
          boxShadow: SHADOWS.card,
          backgroundImage: "none",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
        outlined: {
          borderColor: PALETTE.border,
        },
        elevation1: {
          boxShadow: SHADOWS.card,
          border: `1px solid ${PALETTE.border}`,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 999,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: PALETTE.surface,
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: PALETTE.borderStrong,
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: PALETTE.primaryLight,
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: PALETTE.primary,
            borderWidth: "1.5px",
          },
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          "& .MuiTableCell-head": {
            backgroundColor: PALETTE.surfaceSubtle,
            color: PALETTE.textSecondary,
            fontWeight: 600,
            fontSize: "0.78rem",
            letterSpacing: "0.02em",
            borderBottom: `1px solid ${PALETTE.border}`,
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${PALETTE.borderLight}`,
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          "&:hover": {
            backgroundColor: PALETTE.surfaceSubtle,
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 20,
          border: `1px solid ${PALETTE.border}`,
          boxShadow: SHADOWS.dropdown,
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          border: `1px solid ${PALETTE.border}`,
          boxShadow: SHADOWS.dropdown,
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: PALETTE.textPrimary,
          borderRadius: 8,
          fontSize: "0.75rem",
          fontWeight: 500,
        },
        arrow: {
          color: PALETTE.textPrimary,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: `1px solid ${PALETTE.sidebarBorder}`,
          boxShadow: "none",
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: PALETTE.border,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
          color: PALETTE.textMuted,
          "&.Mui-selected": {
            color: PALETTE.primary,
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: {
          backgroundColor: PALETTE.primary,
          height: 2.5,
          borderRadius: 999,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          backgroundColor: PALETTE.primaryTint,
        },
        bar: {
          borderRadius: 999,
          backgroundColor: PALETTE.primary,
        },
      },
    },
    MuiSkeleton: {
      defaultProps: {
        animation: "wave",
      },
      styleOverrides: {
        root: {
          backgroundColor: "#DCE5F0",
          "&::after": {
            background:
              "linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.72), transparent)",
          },
        },
        rounded: {
          borderRadius: 10,
        },
        text: {
          borderRadius: 6,
          transform: "none",
        },
      },
    },
  },
});

export default theme;

// src/theme/designTokens.js
// Single source of truth for Sunergy Tech UI colors, surfaces, radii, and shadows.

export const PALETTE = {
  // Brand (Soft Steel Blue matching reference UI)
  primary: "#4F7CC3",
  primaryHover: "#3E68AD",
  primaryDark: "#335894",
  primaryLight: "#7BA1DA",
  primarySoft: "#DCE8FA",
  primaryTint: "#EDF3FA",
  primaryBorder: "#D2E1F4",

  // Neutrals & Surfaces
  canvas: "#F1F5FA",
  sidebarBg: "#F4F7FC",
  sidebarBorder: "#E4ECF5",
  surface: "#FFFFFF",
  surfaceSubtle: "#F8FAFD",
  surfaceMuted: "#EEF3F9",
  border: "#E6ECF4",
  borderLight: "#EBF0F6",
  borderStrong: "#D5DFEB",

  // Typography
  textPrimary: "#141C2B",
  textSecondary: "#4A596D",
  textMuted: "#6C7A8E",
  textSubtle: "#94A2B5",

  // Semantic (Pastel-first harmonious tones)
  success: "#43976B",
  successBg: "#DDF3E6",
  successBorder: "#C3E8D3",

  warning: "#C98A45",
  warningBg: "#FDEED9",
  warningBorder: "#F5DCBC",

  error: "#C9686D",
  errorBg: "#FADCDD",
  errorBorder: "#F2C4C6",

  info: "#4E86C6",
  infoBg: "#DCEBFB",
  infoBorder: "#C3DCF7",

  // Accent pastel pairs for KPI badges & icons
  sky: "#5697C4",
  skyBg: "#DDF0FB",

  slate: "#5E7187",
  slateBg: "#E2E8F0",

  maroon: "#9F6268",
  maroonBg: "#F2DEE0",

  peach: "#BA756F",
  peachBg: "#F6E2DF",

  logoutBg: "#FBE9EC",
  logoutHoverBg: "#F6D9DE",
  logoutFg: "#C86A7A",
};

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 9999,
};

export const SHADOWS = {
  none: "none",
  card: "0 4px 18px rgba(30, 58, 95, 0.045)",
  cardHover: "0 10px 28px rgba(79, 124, 195, 0.12)",
  soft: "0 2px 10px rgba(30, 58, 95, 0.05)",
  dropdown: "0 16px 36px rgba(20, 28, 43, 0.12)",
  sidebar: "1px 0 16px rgba(30, 58, 95, 0.03)",
};

export const LAYOUT = {
  sidebarWidth: 256,
  sidebarCollapsedWidth: 74,
  mobileDrawerWidth: 272,
  topbarHeightDesktop: 68,
  topbarHeightMobile: 60,
};

export default PALETTE;

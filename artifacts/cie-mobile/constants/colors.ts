export type ThemeKey = "violet" | "ocean" | "rose" | "emerald" | "amber" | "midnight";

export interface ThemeTokens {
  text: string;
  tint: string;
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  high: string;
  highBg: string;
  medium: string;
  mediumBg: string;
  low: string;
  lowBg: string;
  border: string;
  input: string;
  tabBar: string;
  tabBarBorder: string;
}

function makeTheme(primary: string, primaryLight: string, bg: string): ThemeTokens {
  return {
    text: "#1C1917",
    tint: primary,
    background: bg,
    foreground: "#1C1917",
    card: "#FFFFFF",
    cardForeground: "#1C1917",
    primary,
    primaryForeground: "#FFFFFF",
    secondary: primaryLight,
    secondaryForeground: primary,
    muted: "#F5F5F4",
    mutedForeground: "#9CA3AF",
    accent: primaryLight,
    accentForeground: primary,
    destructive: "#EF4444",
    destructiveForeground: "#FFFFFF",
    high: "#EF4444",
    highBg: "#FEE2E2",
    medium: "#F59E0B",
    mediumBg: "#FEF3C7",
    low: "#22C55E",
    lowBg: "#DCFCE7",
    border: "#E7E5E4",
    input: "#E7E5E4",
    tabBar: "#FFFFFF",
    tabBarBorder: primaryLight,
  };
}

export interface ThemeMeta {
  name: string;
  swatch: string;
  tokens: ThemeTokens;
}

export const THEMES: Record<ThemeKey, ThemeMeta> = {
  violet:   { name: "Violet",   swatch: "#7C3AED", tokens: makeTheme("#7C3AED", "#F0EDFC", "#FAF8F3") },
  ocean:    { name: "Ocean",    swatch: "#0284C7", tokens: makeTheme("#0284C7", "#E0F2FE", "#F0F9FF") },
  rose:     { name: "Rose",     swatch: "#E11D48", tokens: makeTheme("#E11D48", "#FFE4E6", "#FFF1F2") },
  emerald:  { name: "Emerald",  swatch: "#059669", tokens: makeTheme("#059669", "#D1FAE5", "#F0FDF4") },
  amber:    { name: "Amber",    swatch: "#D97706", tokens: makeTheme("#D97706", "#FEF3C7", "#FFFBEB") },
  midnight: { name: "Midnight", swatch: "#1E3A5F", tokens: makeTheme("#1E3A5F", "#E2EAF4", "#F0F4F8") },
};

export const DEFAULT_THEME: ThemeKey = "violet";

const colors = {
  light: THEMES.violet.tokens,
  radius: 16,
};

export default colors;

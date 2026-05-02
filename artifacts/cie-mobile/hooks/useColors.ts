import { useContext } from "react";
import { ThemeContext } from "@/context/ThemeContext";
import { THEMES } from "@/constants/colors";
import colors from "@/constants/colors";

/**
 * Returns the design tokens for the currently selected theme.
 * Theme is persisted via ThemeContext / AsyncStorage.
 */
export function useColors() {
  const { themeKey } = useContext(ThemeContext);
  return { ...THEMES[themeKey].tokens, radius: colors.radius };
}

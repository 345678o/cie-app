import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEFAULT_THEME, ThemeKey } from "@/constants/colors";

interface ThemeContextValue {
  themeKey: ThemeKey;
  setTheme: (key: ThemeKey) => void;
}

const THEME_STORAGE_KEY = "@cie_theme";

export const ThemeContext = createContext<ThemeContextValue>({
  themeKey: DEFAULT_THEME,
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeKey, setThemeKey] = useState<ThemeKey>(DEFAULT_THEME);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then((val) => {
      if (val) setThemeKey(val as ThemeKey);
    });
  }, []);

  const setTheme = useCallback((key: ThemeKey) => {
    setThemeKey(key);
    AsyncStorage.setItem(THEME_STORAGE_KEY, key);
  }, []);

  return (
    <ThemeContext.Provider value={{ themeKey, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

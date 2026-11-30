import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { palettes, type Palette } from './tokens';

/** "system" follows the device setting until the person picks a theme in Settings. */
export type ThemeChoice = 'system' | 'light' | 'dark';
type Ctx = { c: Palette; scheme: 'light' | 'dark'; choice: ThemeChoice; setChoice: (t: ThemeChoice) => void };

const KEY = 'dm-theme';
const ThemeContext = createContext<Ctx>({
  c: palettes.light,
  scheme: 'light',
  choice: 'system',
  setChoice: () => {},
});

async function readChoice(): Promise<ThemeChoice | null> {
  try {
    const v = Platform.OS === 'web' ? window.localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
    return v === 'light' || v === 'dark' || v === 'system' ? v : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [choice, setChoiceState] = useState<ThemeChoice>('system');

  useEffect(() => {
    // Read after the first render: the web build is pre-rendered, so the first pass must match it.
    readChoice().then((v) => v && setChoiceState(v));
  }, []);

  const setChoice = useCallback((next: ThemeChoice) => {
    setChoiceState(next);
    try {
      if (Platform.OS === 'web') window.localStorage.setItem(KEY, next);
      else SecureStore.setItemAsync(KEY, next).catch(() => {});
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
  }, []);

  const scheme = choice === 'system' ? system : choice;
  const value = useMemo(() => ({ c: palettes[scheme], scheme, choice, setChoice }), [scheme, choice, setChoice]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

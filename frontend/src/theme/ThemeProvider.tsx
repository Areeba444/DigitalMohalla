import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { palettes, type Palette, type PaletteName } from './tokens';

/** "system" follows the device setting until the person picks a theme in Settings. */
export type ThemeChoice = 'system' | 'light' | 'dark';
export type ThemeOrigin = { x: number; y: number };
type Ctx = { c: Palette; palette: PaletteName; setPalette: (p: PaletteName) => void; scheme: 'light' | 'dark'; choice: ThemeChoice; setChoice: (t: ThemeChoice, origin?: ThemeOrigin) => void };

const KEY = 'dm-theme';
const ThemeContext = createContext<Ctx>({
  c: palettes.light,
  palette: 'rose',
  setPalette: () => {},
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
  const [palette, setPaletteState] = useState<PaletteName>('rose');
  useEffect(() => {
    if (Platform.OS === 'web') {
      Promise.resolve().then(() => {
        const saved = window.localStorage.getItem('dm-palette');
        if (saved === 'rose' || saved === 'moss') setPaletteState(saved);
      });
    } else {
      SecureStore.getItemAsync('dm-palette').then((saved) => {
        if (saved === 'rose' || saved === 'moss') setPaletteState(saved);
      }).catch(() => {});
    }
  }, []);
  const setPalette = useCallback((next: PaletteName) => {
    setPaletteState(next);
    try {
      if (Platform.OS === 'web') window.localStorage.setItem('dm-palette', next);
      else SecureStore.setItemAsync('dm-palette', next).catch(() => {});
    } catch { /* The choice still lasts for this visit. */ }
  }, []);

  useEffect(() => {
    // Read after the first render: the web build is pre-rendered, so the first pass must match it.
    readChoice().then((v) => v && setChoiceState(v));
    if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('dm-theme-vt')) {
      const style = document.createElement('style');
      style.id = 'dm-theme-vt';
      style.textContent = `
        html.dm-theme-swap::view-transition-old(root),
        html.dm-theme-swap::view-transition-new(root) {
          animation: none;
          mix-blend-mode: normal;
        }
        html.dm-theme-swap::view-transition-old(root) { z-index: 1; }
        html.dm-theme-swap::view-transition-new(root) {
          z-index: 2;
          animation: dm-oval-reveal 820ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes dm-oval-reveal {
          from { clip-path: ellipse(0px 0px at var(--tx, 90%) var(--ty, 32px)); }
          to   { clip-path: ellipse(170vmax 150vmax at var(--tx, 90%) var(--ty, 32px)); }
        }
        @media (prefers-reduced-motion: reduce) {
          html.dm-theme-swap::view-transition-new(root) { animation: none !important; }
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  const setChoice = useCallback((next: ThemeChoice, origin?: ThemeOrigin) => {
    const doc =
      Platform.OS === 'web' && typeof document !== 'undefined'
        ? (document as Document & { startViewTransition?: (cb: () => void | Promise<void>) => { finished: Promise<void> } })
        : null;

    if (doc?.startViewTransition && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const root = doc.documentElement;
      if (origin?.x || origin?.y) {
        root.style.setProperty('--tx', `${Math.round(origin.x)}px`);
        root.style.setProperty('--ty', `${Math.round(origin.y)}px`);
      }
      root.classList.add('dm-theme-swap');
      const vt = doc.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            setChoiceState(next);
            window.setTimeout(resolve, 16);
          }),
      );
      vt.finished.finally(() => root.classList.remove('dm-theme-swap'));
    } else {
      setChoiceState(next);
    }

    try {
      if (Platform.OS === 'web') window.localStorage.setItem(KEY, next);
      else SecureStore.setItemAsync(KEY, next).catch(() => {});
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
  }, []);

  const scheme = choice === 'system' ? system : choice;
  const value = useMemo(() => ({ c: palettes[palette][scheme], palette, setPalette, scheme, choice, setChoice }), [palette, scheme, choice, setPalette, setChoice]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

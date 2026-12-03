/**
 * Breakpoints from the prototype's CSS (prototype/css/app.css):
 *  - wide (>= 900 px): the desktop top bar replaces the phone tab bar;
 *  - twoCol (>= 1000 px): pages split into content plus a 380 px action panel, and the console
 *    gets its sidebar;
 *  - narrow gutters below 600 px.
 */
import { useWindowDimensions } from 'react-native';

export const PAGE = { sm: 760, md: 980, lg: 1200 } as const;
export const ASIDE = 380;
export const NAV_H = 64;

export function useLayout() {
  const { width, height } = useWindowDimensions();
  return {
    width,
    height,
    wide: width >= 900,
    twoCol: width >= 1000,
    gutter: width < 600 ? 16 : 20,
  };
}

/** How many grid columns fit, like CSS `repeat(auto-fill, minmax(min, 1fr))`. */
export function gridColumns(available: number, min: number, gap: number) {
  return Math.max(1, Math.floor((available + gap) / (min + gap)));
}

/**
 * Design tokens for Digital Mohalla, ported from the v3 prototype (`prototype/css/tokens.css`).
 * Rose Courtyard and Moss & Cream share the same semantic roles. Light and dark
 * are designed as tonal pairs; accents preserve their meaning across both palettes.
 *
 * Accent meanings (never decorative):
 *  green   enough evidence, success
 *  saffron review recommended, deadlines
 *  sky     not enough history yet (neutral, never red: NFR-U-01)
 *  coral   disputes, destructive actions
 *  violet  held for a moderator, "coming soon"
 */

export type Tone = 'green' | 'saffron' | 'coral' | 'sky' | 'violet' | 'neutral';

export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  surface3: string;
  text: string;
  text2: string;
  text3: string;
  border: string;
  border2: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  scrim: string;
  tone: Record<Tone, { solid: string; soft: string; ink: string }>;
};

const roseLight: Palette = {
  bg: '#F6EDE8', surface: '#FFF9F5', surface2: '#F4E4DD', surface3: '#EBD6CD',
  text: '#2D2925', text2: '#665A52', text3: '#786A61', border: '#E8D4CB', border2: '#CDAFA2',
  primary: '#905B4D', primaryPressed: '#764638', onPrimary: '#FFF9F5', scrim: 'rgba(45,41,37,0.45)',
  tone: {
    green: { solid: '#55704D', soft: '#E5EBDE', ink: '#405A39' },
    saffron: { solid: '#A77545', soft: '#F4E8D9', ink: '#76502C' },
    coral: { solid: '#A75C52', soft: '#F5DFDB', ink: '#8B423A' },
    sky: { solid: '#637F80', soft: '#E0EBE9', ink: '#466467' },
    violet: { solid: '#816F83', soft: '#EDE4EC', ink: '#66526A' },
    neutral: { solid: '#786A61', soft: '#F0E6DF', ink: '#665A52' },
  },
};
const roseDark: Palette = {
  bg: '#251F1D', surface: '#322A27', surface2: '#403430', surface3: '#4D3D37',
  text: '#F8EEE7', text2: '#D6BDB2', text3: '#BDA69B', border: '#594740', border2: '#765B50',
  primary: '#E6AD9A', primaryPressed: '#F1C1B0', onPrimary: '#251F1D', scrim: 'rgba(0,0,0,0.6)',
  tone: {
    green: { solid: '#A9C397', soft: '#344234', ink: '#BED7AF' },
    saffron: { solid: '#D5AA79', soft: '#493A2D', ink: '#E6C29B' },
    coral: { solid: '#E6AD9A', soft: '#4B3531', ink: '#F1C1B0' },
    sky: { solid: '#A5C7C3', soft: '#304042', ink: '#B8D7D3' },
    violet: { solid: '#C1AAC4', soft: '#403443', ink: '#D6BFDA' },
    neutral: { solid: '#BDA69B', soft: '#403430', ink: '#D6BDB2' },
  },
};
const mossLight: Palette = {
  bg: '#E9ECD9', surface: '#FAF8EC', surface2: '#F0F0DF', surface3: '#DFE4CE',
  text: '#26352C', text2: '#536254', text3: '#657466', border: '#D2DAC3', border2: '#B7C5A8',
  primary: '#55704D', primaryPressed: '#405A39', onPrimary: '#FAF8EC', scrim: 'rgba(38,53,44,0.45)',
  tone: {
    green: { solid: '#55704D', soft: '#DDE8D4', ink: '#405A39' },
    saffron: { solid: '#A77545', soft: '#F1E6D3', ink: '#76502C' },
    coral: { solid: '#A75C52', soft: '#F3E0D9', ink: '#8B423A' },
    sky: { solid: '#637F80', soft: '#DEEAE6', ink: '#466467' },
    violet: { solid: '#816F83', soft: '#EAE4E8', ink: '#66526A' },
    neutral: { solid: '#657466', soft: '#E4E9D8', ink: '#536254' },
  },
};
const mossDark: Palette = {
  bg: '#1B2922', surface: '#25362C', surface2: '#304537', surface3: '#3A5240',
  text: '#F1F1DF', text2: '#C0CEB9', text3: '#A9BDA2', border: '#405845', border2: '#59705A',
  primary: '#A9C397', primaryPressed: '#BED7AF', onPrimary: '#1B2922', scrim: 'rgba(0,0,0,0.6)',
  tone: {
    green: { solid: '#A9C397', soft: '#344A39', ink: '#C7DDB8' },
    saffron: { solid: '#D5AA79', soft: '#493E30', ink: '#E6C29B' },
    coral: { solid: '#E6AD9A', soft: '#4B3832', ink: '#F1C1B0' },
    sky: { solid: '#A5C7C3', soft: '#314A48', ink: '#C2DAD6' },
    violet: { solid: '#C1AAC4', soft: '#403C48', ink: '#D6BFDA' },
    neutral: { solid: '#A9BDA2', soft: '#304537', ink: '#C0CEB9' },
  },
};
export type PaletteName = 'rose' | 'moss';
export const palettes = {
  rose: { light: roseLight, dark: roseDark },
  moss: { light: mossLight, dark: mossDark },
  light: roseLight,
  dark: roseDark,
};

/** 4/8 spacing rhythm. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40 } as const;
export const radius = { xs: 8, sm: 12, md: 16, lg: 20, xl: 28, pill: 999 } as const;
/** Minimum touch target (44pt iOS, 48dp Android): every control is at least this tall. */
export const TAP = 48;
export const iconSize = { sm: 16, md: 20, lg: 24 } as const;

export const font = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
  mono: 'GeistMono_500Medium',
} as const;

/** Type scale: body is 16 with 1.5 line height; nothing user-facing is smaller than 12. */
export const type = {
  display: { fontFamily: font.bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  title: { fontFamily: font.semibold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  h2: { fontFamily: font.semibold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 },
  h3: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: font.medium, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  xs: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
  label: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  mono: { fontFamily: font.mono, fontSize: 13, lineHeight: 18 },
} as const;

export type TypeVariant = keyof typeof type;

/** Motion tokens (ms). Exits are faster than entrances. */
export const motion = { fast: 140, base: 240, slow: 420 } as const;

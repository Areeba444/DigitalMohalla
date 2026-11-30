/**
 * Design tokens for Digital Mohalla, ported from the v3 prototype (`prototype/css/tokens.css`).
 * Concept "Bazaar daylight": neutral surfaces, an emerald primary, and four accents that only
 * ever carry meaning. Light and dark are designed as a pair (dark is tonal, not inverted).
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

const light: Palette = {
  bg: '#F6F6F3',
  surface: '#FFFFFF',
  surface2: '#F1F1EE',
  surface3: '#E7E7E3',
  text: '#0D0F0E',
  text2: '#575B57',
  text3: '#6E726D',
  border: '#E6E6E2',
  border2: '#D4D4CF',
  primary: '#0F7B53',
  primaryPressed: '#0B6544',
  onPrimary: '#FFFFFF',
  scrim: 'rgba(13,15,14,0.45)',
  tone: {
    green: { solid: '#0F7B53', soft: '#E3F4EA', ink: '#0B6544' },
    saffron: { solid: '#F2A32A', soft: '#FDF0D8', ink: '#8A5300' },
    coral: { solid: '#EC6A52', soft: '#FCE6E1', ink: '#A33A27' },
    sky: { solid: '#2F7BEA', soft: '#E2EDFD', ink: '#1D5BB8' },
    violet: { solid: '#7B61F0', soft: '#ECE8FE', ink: '#5B43C8' },
    neutral: { solid: '#6E726D', soft: '#F1F1EE', ink: '#575B57' },
  },
};

const dark: Palette = {
  bg: '#0A0B0A',
  surface: '#121413',
  surface2: '#191C1A',
  surface3: '#232724',
  text: '#EDEFEC',
  text2: '#A5AAA5',
  text3: '#8A8F8A',
  border: '#232724',
  border2: '#323733',
  primary: '#34D399',
  primaryPressed: '#5EE0AA',
  onPrimary: '#04140C',
  scrim: 'rgba(0,0,0,0.6)',
  tone: {
    green: { solid: '#34D399', soft: 'rgba(52,211,153,0.13)', ink: '#6EE7B7' },
    saffron: { solid: '#F5B544', soft: 'rgba(245,181,68,0.14)', ink: '#F8C76B' },
    coral: { solid: '#F27B65', soft: 'rgba(242,123,101,0.14)', ink: '#F79B89' },
    sky: { solid: '#5B9BF5', soft: 'rgba(91,155,245,0.14)', ink: '#8DB8F8' },
    violet: { solid: '#9B87F5', soft: 'rgba(155,135,245,0.15)', ink: '#B6A7F8' },
    neutral: { solid: '#8A8F8A', soft: '#191C1A', ink: '#A5AAA5' },
  },
};

export const palettes = { light, dark };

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

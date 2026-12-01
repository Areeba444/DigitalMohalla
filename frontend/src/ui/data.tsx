/** Timeline, journey stepper, countdown, category artwork and toasts. */
import {
  Armchair,
  BookOpen,
  Bike,
  Camera,
  ChefHat,
  Clock,
  Drill,
  Gamepad2,
  Laptop,
  Package,
  PartyPopper,
  Shirt,
  Sprout,
  Tent,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Image } from 'expo-image';

import { API_URL } from '@/api/client';
import { JOURNEY } from '@/lib/copy';
import { timeLeft } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Tone } from '@/theme/tokens';

import { Icon, Row, T } from './core';

/* ---------------- Timeline ---------------- */
export type Step = {
  state: 'done' | 'now' | 'todo' | 'alert';
  title: string;
  detail?: string;
  code?: string;
};
export function Timeline({ steps }: { steps: Step[] }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="list">
      {steps.map((s, i) => {
        const col = s.state === 'done' ? c.primary : s.state === 'now' ? c.tone.saffron.solid : s.state === 'alert' ? c.tone.coral.solid : c.border2;
        return (
          <View
            key={i}
            style={{ flexDirection: 'row', gap: space.md }}
            accessible
            accessibilityLabel={`${s.title}${s.detail ? `. ${s.detail}` : ''}`}>
            <View style={{ alignItems: 'center', width: 18 }}>
              <View
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 7,
                  marginTop: 4,
                  backgroundColor: s.state === 'todo' ? c.surface : col,
                  borderWidth: 2,
                  borderColor: col,
                }}
              />
              {i < steps.length - 1 ? (
                <View
                  style={{
                    flex: 1,
                    width: 2,
                    backgroundColor: s.state === 'done' ? c.primary : c.border,
                    marginVertical: 2,
                  }}
                />
              ) : null}
            </View>
            <View
              style={{
                flex: 1,
                paddingBottom: i < steps.length - 1 ? space.lg : 0,
              }}>
              <T v="smallStrong" color={s.state === 'todo' ? 'text2' : 'text'}>
                {s.title}
              </T>
              {s.detail || s.code ? (
                <T v="xs" color="text3">
                  {s.detail}
                  {s.code ? `${s.detail ? ' · ' : ''}${s.code}` : ''}
                </T>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/* ---------------- Journey stepper (6 steps) ---------------- */
export function Journey({ step, alert, labels = true }: { step: number; alert?: boolean; labels?: boolean }) {
  const { c } = useTheme();
  if (step < 0) return null;
  return (
    <View
      accessible
      accessibilityLabel={step >= JOURNEY.length ? 'Loan complete' : `Step ${step + 1} of ${JOURNEY.length}: ${JOURNEY[step]}`}
      style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {JOURNEY.map((l, i) => (
          <View
            key={l}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              backgroundColor: i < step ? c.primary : i === step ? (alert ? c.tone.coral.solid : c.tone.saffron.solid) : c.surface3,
            }}
          />
        ))}
      </View>
      {labels ? (
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {JOURNEY.map((l, i) => (
            <T key={l} v="xs" color={i === step ? 'text' : 'text3'} numberOfLines={1} style={{ flex: 1, fontSize: 11 }}>
              {l}
            </T>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ---------------- Countdown chip (updates each minute) ---------------- */
export function Countdown({ until, prefix }: { until: string; prefix?: string }) {
  const { c } = useTheme();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const l = timeLeft(until, now);
  const tone: Tone = l.over ? 'neutral' : l.urgent ? 'coral' : 'saffron';
  return (
    <View
      accessibilityRole="timer"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: radius.pill,
        backgroundColor: c.tone[tone].soft,
        alignSelf: 'flex-start',
      }}>
      <Icon as={Clock} size={14} tone={tone} />
      <T v="xs" color={tone}>
        {prefix ? `${prefix} ` : ''}
        {l.text}
      </T>
    </View>
  );
}

/* ---------------- Category artwork ----------------
   Items have no photo field in the API, so cards show an icon tile for the category instead of
   made-up photos. The tile's tint is decorative; the category name is always written next to it. */
const CAT_ART: [RegExp, LucideIcon, Tone][] = [
  [/tool|drill|hardware|diy/i, Drill, 'saffron'],
  [/garden|plant/i, Sprout, 'green'],
  [/kitchen|cook|utensil|deg|pot/i, ChefHat, 'coral'],
  [/electr|gadget|computer|laptop/i, Laptop, 'sky'],
  [/camera|photo/i, Camera, 'violet'],
  [/book|study|educ/i, BookOpen, 'sky'],
  [/camp|outdoor|travel/i, Tent, 'green'],
  [/sport|bike|cycle|fitness/i, Bike, 'saffron'],
  [/furnit|chair|table/i, Armchair, 'violet'],
  [/cloth|dress|wear/i, Shirt, 'coral'],
  [/event|party|wedding|decor/i, PartyPopper, 'violet'],
  [/game|toy/i, Gamepad2, 'sky'],
  [/repair|appliance|machine/i, Wrench, 'neutral'],
];
export function categoryArt(name: string | null | undefined): [LucideIcon, Tone] {
  const hit = CAT_ART.find(([re]) => re.test(name ?? ''));
  return hit ? [hit[1], hit[2]] : [Package, 'green'];
}
export function ItemArt({
  category,
  title,
  size = 64,
  rounded = radius.md,
  fill,
}: {
  category?: string | null;
  title?: string;
  size?: number;
  rounded?: number;
  fill?: boolean;
}) {
  const { c } = useTheme();
  const [I, tone] = categoryArt(`${category ?? ''} ${title ?? ''}`);
  return (
    <View
      aria-hidden
      style={{
        width: fill ? '100%' : size,
        height: fill ? undefined : size,
        aspectRatio: fill ? 16 / 10 : undefined,
        borderRadius: rounded,
        backgroundColor: c.tone[tone].soft,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      <Icon as={I} size={fill ? 56 : Math.round(size * 0.45)} tone={tone} />
    </View>
  );
}

/** A listing photo from the API (relative signed link, so the API host is added), or the category
 *  artwork when the item has none. `ratio` is width / height, e.g. 4 / 3 like the prototype cards. */
export function ItemPhoto({
  url,
  category,
  title,
  ratio = 4 / 3,
  rounded = radius.md,
  width,
  overlay,
}: {
  url?: string | null;
  category?: string | null;
  title?: string;
  ratio?: number;
  rounded?: number;
  width?: number | `${number}%`;
  overlay?: ReactNode;
}) {
  const { c } = useTheme();
  const [I, tone] = categoryArt(`${category ?? ''} ${title ?? ''}`);
  const src = url ? (url.startsWith('http') ? url : `${API_URL}${url}`) : null;
  return (
    <View
      style={{
        width: width ?? '100%',
        aspectRatio: ratio,
        borderRadius: rounded,
        overflow: 'hidden',
        backgroundColor: src ? c.surface2 : c.tone[tone].soft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {src ? (
        <Image
          source={{ uri: src }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          contentFit="cover"
          transition={150}
          accessibilityLabel={title ? `Photo of ${title}` : 'Item photo'}
        />
      ) : (
        <View aria-hidden style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Icon as={I} size={48} tone={tone} />
        </View>
      )}
      {overlay ? (
        <View
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            right: 10,
            flexDirection: 'row',
            gap: 6,
          }}>
          {overlay}
        </View>
      ) : null}
    </View>
  );
}

/* ---------------- Toasts ---------------- */
type ToastMsg = { id: number; text: string; tone: Tone };
const ToastCtx = createContext<(text: string, tone?: Tone) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastHost({ children }: { children: ReactNode }) {
  const [list, setList] = useState<ToastMsg[]>([]);
  const n = useRef(0);
  const show = useCallback((text: string, tone: Tone = 'green') => {
    const id = ++n.current;
    setList((l) => [...l.slice(-2), { id, text, tone }]);
    AccessibilityInfo.announceForAccessibility?.(text);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4200);
  }, []);
  const value = useMemo(() => show, [show]);
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <ToastStack list={list} />
    </ToastCtx.Provider>
  );
}

function ToastStack({ list }: { list: ToastMsg[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: insets.bottom + 96,
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.lg,
      }}>
      {list.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </View>
  );
}

function ToastItem({ t }: { t: ToastMsg }) {
  const { c, scheme } = useTheme();
  const [y] = useState(() => new Animated.Value(16));
  useEffect(() => {
    Animated.spring(y, {
      toValue: 0,
      useNativeDriver: Platform.OS !== 'web',
      friction: 8,
    }).start();
  }, [y]);
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={{
        transform: [{ translateY: y }],
        maxWidth: 520,
        width: '100%',
        backgroundColor: scheme === 'dark' ? c.surface3 : '#0D0F0E',
        borderRadius: radius.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
      }}>
      <Row gap={space.sm}>
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: c.tone[t.tone].solid,
          }}
        />
        <T v="smallStrong" style={{ color: '#F4F5F3', flex: 1 }}>
          {t.text}
        </T>
      </Row>
    </Animated.View>
  );
}

/** The prototype's `itemHead`: a small card with the item's photo, title and one line of context,
 *  shown at the top of every loan screen's side panel. */
export function ItemHead({ title, sub, url, category }: { title: string; sub?: string; url?: string | null; category?: string | null }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 14,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.surface,
      }}>
      <ItemPhoto url={url} category={category} title={title} width={60} ratio={1} rounded={14} />
      <View style={{ flex: 1, gap: 2 }}>
        <T v="bodyStrong" numberOfLines={2}>
          {title}
        </T>
        {sub ? (
          <T v="small" color="text2" numberOfLines={2}>
            {sub}
          </T>
        ) : null}
      </View>
    </View>
  );
}

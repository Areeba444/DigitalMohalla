/**
 * Core primitives. Every colour comes from the theme palette (never a raw hex in a screen),
 * every control is at least 48dp tall, and every pressable shows pressed feedback without
 * changing its layout bounds.
 */
import type { LucideIcon } from 'lucide-react-native';
import { memo, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { font, iconSize, radius, space, TAP, type, type Tone, type TypeVariant } from '@/theme/tokens';

/* ---------------- Text ---------------- */
type TProps = TextProps & {
  v?: TypeVariant;
  color?: 'text' | 'text2' | 'text3' | 'primary' | 'onPrimary' | Tone;
  center?: boolean;
  style?: StyleProp<TextStyle>;
};
export function T({ v = 'body', color = 'text', center, style, ...rest }: TProps) {
  const { c } = useTheme();
  const col =
    color === 'text' || color === 'text2' || color === 'text3' || color === 'primary' || color === 'onPrimary' ? c[color] : c.tone[color].ink;
  return <Text maxFontSizeMultiplier={1.6} style={[type[v], { color: col }, center && { textAlign: 'center' }, style]} {...rest} />;
}

/* ---------------- Icon ---------------- */
export function Icon({ as: I, size = 'md', color, tone }: { as: LucideIcon; size?: keyof typeof iconSize | number; color?: string; tone?: Tone }) {
  const { c } = useTheme();
  const px = typeof size === 'number' ? size : iconSize[size];
  return <I size={px} strokeWidth={1.9} color={color ?? (tone ? c.tone[tone].ink : c.text2)} aria-hidden />;
}

/** A soft square with an icon: the prototype's `tone()` chip. Decorative unless labelled. */
export function ToneIcon({ icon, tone = 'green', size = 40 }: { icon: LucideIcon; tone?: Tone; size?: number }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 3.2,
        backgroundColor: c.tone[tone].soft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon as={icon} size={Math.round(size * 0.5)} tone={tone} />
    </View>
  );
}

/* ---------------- Layout helpers ---------------- */
export function Row({
  children,
  gap = space.md,
  align = 'center',
  justify,
  wrap,
  style,
  ...rest
}: Omit<ViewProps, 'style'> & {
  children: ReactNode;
  gap?: number;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      {...rest}
      style={[
        {
          flexDirection: 'row',
          alignItems: align,
          justifyContent: justify,
          gap,
          flexWrap: wrap ? 'wrap' : 'nowrap',
        },
        style,
      ]}>
      {children}
    </View>
  );
}
export function Stack({ children, gap = space.md, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{children}</View>;
}
export function Divider({ inset = 0 }: { inset?: number }) {
  const { c } = useTheme();
  return <View style={{ height: 1, backgroundColor: c.border, marginVertical: inset }} />;
}

/* ---------------- Card ---------------- */
export function Card({
  children,
  tone,
  pad = space.lg,
  style,
  onPress,
  accessibilityLabel,
  elevated,
  hoverable,
}: {
  children: ReactNode;
  tone?: Tone | 'muted';
  pad?: number;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  elevated?: boolean;
  hoverable?: boolean;
}) {
  const { c, scheme } = useTheme();
  const bg = tone === 'muted' ? c.surface2 : tone ? c.tone[tone].soft : c.surface;
  const webTransition =
    Platform.OS === 'web'
      ? ({
          transitionProperty: 'transform, box-shadow, border-color, background-color',
          transitionDuration: '200ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        } as ViewStyle)
      : null;
  const baseShadow =
    !tone && scheme === 'light'
      ? Platform.select({
          web: {
            boxShadow: elevated ? '0 1px 2px rgba(13,15,14,.04), 0 8px 24px -10px rgba(13,15,14,.12)' : '0 1px 2px rgba(13,15,14,.05)',
          } as ViewStyle,
          default: elevated
            ? {
                elevation: 2,
                shadowColor: '#000',
                shadowOpacity: 0.08,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
              }
            : {},
        })
      : null;
  const base: ViewStyle = {
    backgroundColor: bg,
    borderRadius: radius.lg,
    padding: pad,
    borderWidth: tone ? 0 : 1,
    borderColor: c.border,
    ...baseShadow,
    ...webTransition,
  };
  if (!onPress && !hoverable) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      android_ripple={onPress ? { color: c.surface3 } : undefined}
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return [
          base,
          hovered && Platform.OS === 'web'
            ? ({
                transform: [{ translateY: -1.5 }],
                borderColor: c.border2,
                boxShadow:
                  scheme === 'light'
                    ? '0 6px 18px -8px rgba(13,15,14,.12), 0 2px 4px rgba(13,15,14,.04)'
                    : '0 8px 20px -8px rgba(0,0,0,.38)',
              } as ViewStyle)
            : null,
          state.pressed && onPress
            ? {
                backgroundColor: tone ? bg : c.surface2,
                transform: [{ scale: 0.985 }],
              }
            : null,
          style,
        ];
      }}>
      {children}
    </Pressable>
  );
}

/* ---------------- Buttons ---------------- */
type BtnKind = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
type BtnProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  kind?: BtnKind;
  icon?: LucideIcon;
  loading?: boolean;
  block?: boolean;
  size?: 'lg' | 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
};
export const Button = memo(function Button({ label, kind = 'primary', icon, loading, block, size = 'md', disabled, style, ...rest }: BtnProps) {
  const { c } = useTheme();
  const off = disabled || loading;
  const spec: Record<BtnKind, { bg: string; pressed: string; fg: string; border?: string }> = {
    primary: { bg: c.primary, pressed: c.primaryPressed, fg: c.onPrimary },
    secondary: {
      bg: c.surface,
      pressed: c.surface2,
      fg: c.text,
      border: c.border2,
    },
    ghost: { bg: 'transparent', pressed: c.surface2, fg: c.text },
    danger: {
      bg: c.tone.coral.solid,
      pressed: c.tone.coral.ink,
      fg: '#FFFFFF',
    },
    soft: { bg: c.tone.green.soft, pressed: c.surface3, fg: c.tone.green.ink },
  };
  const s = spec[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      android_ripple={{ color: c.surface3 }}
      hitSlop={size === 'sm' ? 6 : 0}
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return [
          {
            minHeight: size === 'sm' ? 38 : size === 'lg' ? 52 : TAP - 2,
            paddingHorizontal: size === 'sm' ? space.md : size === 'lg' ? 22 : 18,
            borderRadius: size === 'sm' ? 10 : size === 'lg' ? 14 : radius.sm,
            backgroundColor: state.pressed || hovered ? s.pressed : s.bg,
            transform: state.pressed
              ? [{ scale: 0.97 }]
              : hovered && !off && Platform.OS === 'web'
                ? [{ translateY: -1.5 }]
                : [{ scale: 1 }],
            ...(Platform.OS === 'web'
              ? ({
                  boxShadow:
                    kind === 'primary'
                      ? hovered && !off
                        ? `inset 0 1px 0 rgba(255,255,255,.18), 0 10px 22px -8px ${c.primary}`
                        : `inset 0 1px 0 rgba(255,255,255,.15), 0 6px 16px -8px ${c.primary}`
                      : kind === 'secondary'
                        ? hovered && !off
                          ? '0 4px 12px rgba(13,15,14,.08)'
                          : '0 1px 2px rgba(13,15,14,.05)'
                        : undefined,
                  transitionProperty: 'transform, background-color, box-shadow',
                  transitionDuration: '180ms',
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                } as ViewStyle)
              : null),
            borderWidth: s.border ? 1 : 0,
            borderColor: s.border,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: space.sm,
            opacity: off && !loading ? 0.45 : 1,
            alignSelf: block ? 'stretch' : 'flex-start',
          },
          style,
        ];
      }}
      {...rest}>
      {loading ? <ActivityIndicator color={s.fg} size="small" /> : icon ? <Icon as={icon} size="sm" color={s.fg} /> : null}
      <Text
        style={[
          type.smallStrong,
          {
            color: s.fg,
            fontSize: size === 'sm' ? 14 : size === 'lg' ? 16 : 15,
          },
        ]}
        numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
});

export function IconButton({
  icon,
  label,
  onPress,
  badge,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  onPress: (e: GestureResponderEvent) => void;
  badge?: boolean;
  tone?: Tone;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      android_ripple={{ color: c.surface3, borderless: true }}
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return {
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: state.pressed || hovered ? c.surface2 : 'transparent',
          transform: state.pressed ? [{ scale: 0.92 }] : hovered && Platform.OS === 'web' ? [{ scale: 1.06 }] : [{ scale: 1 }],
          ...(Platform.OS === 'web' ? ({ transitionDuration: '150ms' } as ViewStyle) : null),
        };
      }}>
      <Icon as={icon} color={tone ? c.tone[tone].ink : c.text} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 9,
            right: 10,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: c.tone.coral.solid,
            borderWidth: 2,
            borderColor: c.bg,
          }}
        />
      ) : null}
    </Pressable>
  );
}

/** A full-width tappable row, e.g. a settings or menu entry. */
export function ListRow({
  icon,
  tone = 'neutral',
  title,
  sub,
  right,
  onPress,
  chevron = true,
}: {
  icon?: LucideIcon;
  tone?: Tone;
  title: string;
  sub?: string;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
}) {
  const { c } = useTheme();
  const body = (
    <Row gap={space.md}>
      {icon ? <ToneIcon icon={icon} tone={tone} size={38} /> : null}
      <View style={{ flex: 1 }}>
        <T v="bodyStrong" numberOfLines={2}>
          {title}
        </T>
        {sub ? (
          <T v="small" color="text2" numberOfLines={3}>
            {sub}
          </T>
        ) : null}
      </View>
      {right}
      {onPress && chevron ? <ChevronGlyph /> : null}
    </Row>
  );
  if (!onPress)
    return (
      <View
        style={{
          minHeight: TAP,
          paddingVertical: space.md,
          justifyContent: 'center',
        }}>
        {body}
      </View>
    );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
      android_ripple={{ color: c.surface3 }}
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return {
          minHeight: TAP + 8,
          paddingVertical: space.md,
          paddingHorizontal: space.sm,
          marginHorizontal: -space.sm,
          borderRadius: radius.sm,
          justifyContent: 'center',
          backgroundColor: state.pressed || hovered ? c.surface2 : 'transparent',
          transform: hovered && Platform.OS === 'web' ? [{ translateX: 2 }] : undefined,
          ...(Platform.OS === 'web' ? ({ transitionDuration: '150ms' } as ViewStyle) : null),
        };
      }}>
      {body}
    </Pressable>
  );
}

function ChevronGlyph() {
  const { c } = useTheme();
  return (
    <Text
      style={{
        color: c.text3,
        fontSize: 22,
        fontFamily: font.regular,
        marginTop: -2,
      }}>
      ›
    </Text>
  );
}

/* ---------------- Badges and status ---------------- */
export function Badge({ label, tone = 'neutral', icon, outline }: { label: string; tone?: Tone; icon?: LucideIcon; outline?: boolean }) {
  const { c } = useTheme();
  const t = c.tone[tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: radius.pill,
        backgroundColor: outline ? 'transparent' : t.soft,
        borderWidth: outline ? 1 : 0,
        borderColor: c.border2,
      }}>
      {icon ? <Icon as={icon} size={14} color={outline ? c.text2 : t.ink} /> : null}
      <Text style={[type.xs, { color: outline ? c.text2 : t.ink }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Coloured dot plus text, so colour is never the only signal. */
export function Status({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const { c } = useTheme();
  return (
    <Row gap={6}>
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: c.tone[tone].solid,
        }}
      />
      <T v="xs" color={tone === 'neutral' ? 'text2' : tone}>
        {label}
      </T>
    </Row>
  );
}

export function Avatar({ name, size = 40, tone = 'neutral' }: { name: string; size?: number; tone?: Tone }) {
  const { c } = useTheme();
  const initials = name
    .replace(/\(.*\)/, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <View
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tone === 'neutral' ? c.surface3 : c.tone[tone].soft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text
        style={{
          fontFamily: font.semibold,
          fontSize: size * 0.38,
          color: tone === 'neutral' ? c.text2 : c.tone[tone].ink,
        }}>
        {initials || '?'}
      </Text>
    </View>
  );
}

/** Key and value rows, used for technical details and summaries. */
export function KV({ rows }: { rows: [string, ReactNode][] }) {
  const { c } = useTheme();
  return (
    <View>
      {rows.map(([k, v], i) => (
        <View
          key={k}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: space.lg,
            paddingVertical: 10,
            borderTopWidth: i ? 1 : 0,
            borderTopColor: c.border,
          }}>
          <T v="small" color="text2" style={{ flexShrink: 0, maxWidth: '45%' }}>
            {k}
          </T>
          {typeof v === 'string' || typeof v === 'number' ? (
            <T v="smallStrong" style={{ flex: 1, textAlign: 'right' }} selectable>
              {v}
            </T>
          ) : (
            <View style={{ flex: 1, alignItems: 'flex-end' }}>{v}</View>
          )}
        </View>
      ))}
    </View>
  );
}

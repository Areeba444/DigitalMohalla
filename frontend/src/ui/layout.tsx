/**
 * Screen scaffolding: safe areas, a back bar, the large page title, pull to refresh,
 * a sticky bottom dock for the primary action, and the loading, empty and error states.
 */
import { router } from 'expo-router';
import { ArrowLeft, CircleAlert, X } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { font, motion, radius, space, type Tone } from '@/theme/tokens';

import { Button, Card, IconButton, Row, T, ToneIcon } from './core';
import { ConsoleSidebar } from './ConsoleSidebar';
import { Logo } from './Logo';
import { ASIDE, PAGE, useLayout } from './responsive';
import type { LucideIcon } from 'lucide-react-native';

/** Readable content width on tablets and the web; phones use the full width. */
export const CONTENT_MAX = PAGE.md;

export function goBack(fallback: string = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}

type ScreenProps = {
  title?: string;
  sub?: string;
  eyebrow?: ReactNode;
  /** Show a back control (default true for stacked screens). */
  back?: boolean;
  backFallback?: string;
  /** Text of the desktop back link, e.g. "Activity" (prototype `.back`). */
  backLabel?: string;
  right?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
  /** Primary actions: the phone dock, or the top of the action panel on wide screens. */
  footer?: ReactNode;
  /** Right-hand panel (prototype `.two-col .aside`, 380 px from 1000 px; below the content on phones). */
  aside?: ReactNode;
  /** Shown above the action card in the desktop aside (the prototype's item header). */
  asideHead?: ReactNode;
  /** Heading and note for the desktop action card. */
  footerTitle?: string;
  footerNote?: string;
  /** Page width on wide screens: sm 760, md 980, lg 1200 (prototype `.wrap-*`). */
  size?: keyof typeof PAGE;
  /** Moderator/admin console: adds the console sidebar from 1000 px. */
  console?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Set false for screens that render their own list (FlatList). */
  scroll?: boolean;
  /** Extra space below content when a floating tab bar covers it. */
  bottomInset?: number;
  contentStyle?: StyleProp<ViewStyle>;
};

export function Screen({
  title,
  sub,
  eyebrow,
  back = true,
  backFallback,
  backLabel,
  right,
  headerRight,
  children,
  footer,
  aside,
  asideHead,
  footerTitle,
  footerNote,
  size,
  console: inConsole,
  onRefresh,
  refreshing = false,
  scroll = true,
  bottomInset = 0,
  contentStyle,
}: ScreenProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { wide, twoCol, gutter } = useLayout();
  const split = twoCol && !!(aside || asideHead);
  const width = PAGE[size ?? (aside || asideHead ? 'lg' : 'sm')];
  const topPadding = (back || headerRight) && !wide ? space.sm : space.lg;

  const head = (
    <View
      style={{
        gap: 6,
        marginBottom: wide ? space.x3 - 4 : space.xl,
        paddingTop: wide ? space.xl : 0,
      }}>
      {wide && back ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => goBack(backFallback)}
          style={(st) => {
            const hovered = (st as { hovered?: boolean }).hovered;
            return {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              alignSelf: 'flex-start',
              height: 36,
              paddingLeft: 12,
              paddingRight: 16,
              marginBottom: 8,
              borderRadius: 99,
              borderWidth: 1,
              borderColor: hovered ? c.border2 : c.border,
              backgroundColor: hovered || st.pressed ? c.surface2 : c.surface,
              ...(Platform.OS === 'web'
                ? ({
                    transform: hovered ? [{ translateX: -2 }] : undefined,
                    transitionProperty: 'transform, background-color, border-color',
                    transitionDuration: '160ms',
                  } as ViewStyle)
                : null),
            };
          }}>
          <ArrowLeft size={15} color={c.text} />
          <T v="smallStrong" color="text">
            {backLabel ?? 'Back'}
          </T>
        </Pressable>
      ) : null}
      {eyebrow}
      <Row align="flex-end" justify="space-between" gap={space.md} wrap>
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 240, minWidth: 0, gap: 6 }}>
          {title ? (
            <T
              v="title"
              accessibilityRole="header"
              style={
                wide
                  ? {
                      fontSize: 38,
                      lineHeight: 44,
                      letterSpacing: -1.3,
                      fontFamily: font.bold,
                    }
                  : null
              }>
              {title}
            </T>
          ) : null}
          {sub ? (
            <T v="body" color="text2" style={{ maxWidth: 640 }}>
              {sub}
            </T>
          ) : null}
        </View>
        {right}
      </Row>
    </View>
  );

  const asideBody = (
    <View style={{ gap: space.md }}>
      {asideHead}
      {split && footer ? (
        <Card elevated style={{ gap: space.sm }}>
          {footerTitle ? <T v="h3">{footerTitle}</T> : null}
          {footerNote ? (
            <T v="small" color="text2" style={{ marginBottom: 6 }}>
              {footerNote}
            </T>
          ) : null}
          {footer}
        </Card>
      ) : null}
      {aside}
    </View>
  );

  const main = (
    <View
      style={[
        {
          width: '100%',
          maxWidth: width,
          alignSelf: 'center',
          paddingHorizontal: gutter,
        },
        !scroll && { flex: 1 },
        contentStyle,
      ]}>
      {title || sub || right || (wide && back) ? head : null}
      {split ? (
        <View
          style={{
            flexDirection: 'row',
            gap: space.x3,
            alignItems: 'flex-start',
          }}>
          <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
          <View
            style={[
              { width: ASIDE },
              Platform.OS === 'web'
                ? ({
                    position: 'sticky',
                    top: space.xl,
                  } as unknown as ViewStyle)
                : null,
            ]}>
            {asideBody}
          </View>
        </View>
      ) : (
        <>
          {!split && asideHead ? <View style={{ marginBottom: space.lg }}>{asideHead}</View> : null}
          {children}
          {aside ? <View style={{ marginTop: space.xl }}>{aside}</View> : null}
          {wide && footer ? (
            <View
              style={{
                marginTop: space.xl,
                gap: space.sm,
                width: '100%',
                maxWidth: 440,
              }}>
              {footer}
            </View>
          ) : null}
        </>
      )}
    </View>
  );

  const scrolled = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingTop: topPadding,
        paddingBottom: space.x4 + bottomInset + (wide ? 40 : 0),
      }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} /> : undefined
      }>
      {main}
    </ScrollView>
  ) : (
    <View style={{ flex: 1, paddingTop: topPadding }}>{main}</View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {!wide ? (
        <View style={{ paddingTop: insets.top, backgroundColor: c.bg }}>
          {back || headerRight ? (
            <View
              style={{
                height: 52,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: space.sm,
                width: '100%',
              }}>
              {back ? <IconButton icon={ArrowLeft} label="Back" onPress={() => goBack(backFallback)} /> : <View />}
              <View pointerEvents="none" style={{ position: 'absolute', left: '50%', marginLeft: -13 }}>
                <Logo size={26} />
              </View>
              <Row gap={2}>{headerRight}</Row>
            </View>
          ) : null}
        </View>
      ) : null}
      {inConsole && twoCol ? (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <ConsoleSidebar />
          <View style={{ flex: 1 }}>{scrolled}</View>
        </View>
      ) : (
        scrolled
      )}
      {footer && !wide ? <Dock>{footer}</Dock> : null}
    </KeyboardAvoidingView>
  );
}

/** Sticky action area at the bottom of a screen (respects the gesture area). */
export function Dock({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: c.border,
        backgroundColor: c.surface,
        paddingTop: space.md,
        paddingBottom: Math.max(insets.bottom, space.md),
        paddingHorizontal: space.lg,
      }}>
      <View
        style={{
          width: '100%',
          maxWidth: CONTENT_MAX,
          alignSelf: 'center',
          gap: space.sm,
        }}>
        {children}
      </View>
    </View>
  );
}

export function Section({ title, action, children, gap = space.md }: { title?: string; action?: ReactNode; children: ReactNode; gap?: number }) {
  return (
    <View style={{ marginTop: space.xxl, gap }}>
      {title || action ? (
        <Row justify="space-between" wrap>
          {title ? (
            <T v="h2" accessibilityRole="header">
              {title}
            </T>
          ) : (
            <View />
          )}
          {action}
        </Row>
      ) : null}
      {children}
    </View>
  );
}

/* ---------------- States ---------------- */
export function Empty({
  icon,
  tone = 'neutral',
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  tone?: Tone;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <View
      style={{
        alignItems: 'center',
        paddingVertical: space.x4,
        paddingHorizontal: space.lg,
        gap: space.md,
      }}>
      <ToneIcon icon={icon} tone={tone} size={64} />
      <T v="h2" center>
        {title}
      </T>
      {text ? (
        <T v="body" color="text2" center style={{ maxWidth: 420 }}>
          {text}
        </T>
      ) : null}
      {action ? <View style={{ marginTop: space.sm }}>{action}</View> : null}
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const msg = error instanceof Error ? error.message : 'Something went wrong.';
  return (
    <Empty
      icon={CircleAlert}
      tone="coral"
      title="Couldn't load this"
      text={msg}
      action={onRetry ? <Button label="Try again" kind="secondary" onPress={onRetry} /> : undefined}
    />
  );
}

/** Shimmer-free skeleton blocks: reserve space so nothing jumps when data arrives. */
export function Skeleton({
  h = 16,
  w = '100%',
  r = radius.sm,
  style,
}: {
  h?: number;
  w?: number | `${number}%`;
  r?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const [o] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    let reduce = false;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => (reduce = v));
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, {
          toValue: 1,
          duration: 700,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(o, {
          toValue: 0.55,
          duration: 700,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    const t = setTimeout(() => !reduce && loop.start(), 50);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [o]);
  return (
    <Animated.View
      style={[
        {
          height: h,
          width: w,
          borderRadius: r,
          backgroundColor: c.surface3,
          opacity: o,
        },
        style,
      ]}
    />
  );
}

export function SkeletonList({ n = 4, h = 84 }: { n?: number; h?: number }) {
  return (
    <View style={{ gap: space.md }} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: n }, (_, i) => (
        <Skeleton key={i} h={h} r={radius.lg} />
      ))}
    </View>
  );
}

/* ---------------- Bottom sheet (modal dialog) ---------------- */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={{ flex: 1, backgroundColor: c.scrim }} onPress={onClose} accessibilityLabel="Close" />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: c.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            paddingHorizontal: space.xl,
            paddingTop: space.md,
            paddingBottom: Math.max(insets.bottom, space.xl),
            maxHeight: '88%',
            width: '100%',
            maxWidth: CONTENT_MAX,
            alignSelf: 'center',
          }}>
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: c.border2,
              marginBottom: space.md,
            }}
          />
          <Row justify="space-between" style={{ marginBottom: space.md }}>
            <T v="h2" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </T>
            <IconButton icon={X} label="Close" onPress={onClose} />
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.lg, paddingBottom: space.sm }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---------------- Result (success) screen body ---------------- */
export function Done({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  const { c } = useTheme();
  const [s] = useState(() => new Animated.Value(0.6));
  useEffect(() => {
    Animated.spring(s, {
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web',
      friction: 6,
      tension: 120,
    }).start();
  }, [s]);
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.x3, gap: space.md }} accessibilityLiveRegion="polite">
      <Animated.View
        style={{
          width: 84,
          height: 84,
          borderRadius: 42,
          backgroundColor: c.tone.green.soft,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: s }],
        }}>
        <T style={{ fontSize: 40, lineHeight: 44, color: c.tone.green.ink }}>✓</T>
      </Animated.View>
      <T v="title" center accessibilityRole="header">
        {title}
      </T>
      {text ? (
        <T v="body" color="text2" center style={{ maxWidth: 440 }}>
          {text}
        </T>
      ) : null}
      {children ? <View style={{ alignSelf: 'stretch', marginTop: space.lg, gap: space.sm }}>{children}</View> : null}
    </View>
  );
}

export { motion };

/* ---------------- Grids (prototype `.grid-4` and `.bento`) ---------------- */

/** Auto-fill grid: as many columns of at least `min` px as fit, like CSS `repeat(auto-fill, minmax)`. */
export function Grid({ min = 200, gap = 14, children }: { min?: number; gap?: number; children: ReactNode[] }) {
  const [w, setW] = useState(0);
  const cols = w ? Math.max(1, Math.floor((w + gap) / (min + gap))) : 1;
  const cell = w ? (w - gap * (cols - 1)) / cols : undefined;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {children.map((ch, i) => (
        <View key={i} style={{ width: cell ?? '100%' }}>
          {ch}
        </View>
      ))}
    </View>
  );
}

/** Bento: a span-4 card takes two thirds and a span-2 card one third from 1100 px, half width from
 *  760 px (span-4 stays full), and everything is full width on phones. */
export function Bento({ gap = 14, children }: { gap?: number; children: [4 | 2, ReactNode][] }) {
  const [w, setW] = useState(0);
  const width = (span: 4 | 2) => {
    if (!w || w < 760) return w || '100%';
    if (w < 1100) return span === 4 ? w : (w - gap) / 2;
    return span === 4 ? ((w - 2 * gap) / 3) * 2 + gap : (w - 2 * gap) / 3;
  };
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {children.map(([span, ch], i) => (
        <View key={i} style={{ width: width(span) as number }}>
          {ch}
        </View>
      ))}
    </View>
  );
}

/** Confirmation dialog for high-consequence actions (pause, delete, publish, etc.). */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Yes',
  cancelLabel = 'No, cancel',
  danger,
  loading,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { c } = useTheme();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        onPress={onCancel}
        style={{
          flex: 1,
          backgroundColor: 'rgba(13,15,14,0.45)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: space.lg,
        }}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 400,
            backgroundColor: c.surface,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: c.border,
            padding: space.xl,
            gap: space.md,
          }}>
          <T v="h3">{title}</T>
          <T v="small" color="text2">
            {message}
          </T>
          <Row gap={space.sm} justify="flex-end" style={{ marginTop: space.sm }}>
            <Button label={cancelLabel} kind="secondary" size="sm" disabled={loading} onPress={onCancel} />
            <Button
              label={confirmLabel}
              kind={danger ? 'danger' : 'primary'}
              size="sm"
              loading={loading}
              onPress={onConfirm}
            />
          </Row>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

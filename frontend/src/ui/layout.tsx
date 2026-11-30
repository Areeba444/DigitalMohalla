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
import { motion, radius, space, type Tone } from '@/theme/tokens';

import { Button, IconButton, Row, T, ToneIcon } from './core';
import type { LucideIcon } from 'lucide-react-native';

/** Readable content width on tablets and the web; phones use the full width. */
export const CONTENT_MAX = 760;

export function goBack(fallback: string = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}

type ScreenProps = {
  title?: string;
  sub?: string;
  eyebrow?: ReactNode;
  /** Show a back arrow (default true for stacked screens). */
  back?: boolean;
  backFallback?: string;
  right?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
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
  right,
  headerRight,
  children,
  footer,
  onRefresh,
  refreshing = false,
  scroll = true,
  bottomInset = 0,
  contentStyle,
}: ScreenProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const head = (
    <View style={{ gap: 6, marginBottom: space.xl }}>
      {eyebrow}
      <Row align="flex-start" justify="space-between" gap={space.md}>
        <View style={{ flex: 1, gap: 6 }}>
          {title ? (
            <T v="title" accessibilityRole="header">
              {title}
            </T>
          ) : null}
          {sub ? (
            <T v="body" color="text2">
              {sub}
            </T>
          ) : null}
        </View>
        {right}
      </Row>
    </View>
  );
  const body = (
    <View style={[{ width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', paddingHorizontal: space.lg }, !scroll && { flex: 1 }, contentStyle]}>
      {title || sub || right ? head : null}
      {children}
    </View>
  );
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
              maxWidth: CONTENT_MAX + space.lg,
              alignSelf: 'center',
            }}>
            {back ? <IconButton icon={ArrowLeft} label="Back" onPress={() => goBack(backFallback)} /> : <View />}
            <Row gap={2}>{headerRight}</Row>
          </View>
        ) : null}
      </View>
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: back || headerRight ? space.sm : space.lg, paddingBottom: space.x4 + bottomInset }}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} /> : undefined
          }>
          {body}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{body}</View>
      )}
      {footer ? <Dock>{footer}</Dock> : null}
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
      <View style={{ width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', gap: space.sm }}>{children}</View>
    </View>
  );
}

export function Section({ title, action, children, gap = space.md }: { title?: string; action?: ReactNode; children: ReactNode; gap?: number }) {
  return (
    <View style={{ marginTop: space.xxl, gap }}>
      {title || action ? (
        <Row justify="space-between">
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
    <View style={{ alignItems: 'center', paddingVertical: space.x4, paddingHorizontal: space.lg, gap: space.md }}>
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
export function Skeleton({ h = 16, w = '100%', r = radius.sm, style }: { h?: number; w?: number | `${number}%`; r?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const [o] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    let reduce = false;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => (reduce = v));
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(o, { toValue: 0.55, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    const t = setTimeout(() => !reduce && loop.start(), 50);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [o]);
  return <Animated.View style={[{ height: h, width: w, borderRadius: r, backgroundColor: c.surface3, opacity: o }, style]} />;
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
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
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
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.border2, marginBottom: space.md }} />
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
    Animated.spring(s, { toValue: 1, useNativeDriver: Platform.OS !== 'web', friction: 6, tension: 120 }).start();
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

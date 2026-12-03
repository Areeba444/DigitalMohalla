import { router } from 'expo-router';
import { Moon, ShieldCheck, Sun } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

import { Icon, Row, T } from './core';
import { BetaCurve } from './evidence';
import { Logo } from './Logo';
import { useLayout } from './responsive';

/**
 * The prototype's `authShell`: the form on the left (brand and theme toggle on top, a 420 px column
 * in the middle) and, from 980 px, a panel on the right. The prototype shows a stock photo there;
 * we show the product's own evidence curve instead of a picture of people who don't exist.
 */
export function AuthShell({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow?: ReactNode;
  title: string;
  sub?: string;
  backFallback?: string;
  children: ReactNode;
}) {
  const { c, scheme, setChoice } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useLayout();
  const split = width >= 980;
  return (
    <KeyboardAvoidingView style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 20,
          paddingBottom: insets.bottom + 48,
          paddingHorizontal: 20,
        }}
        keyboardShouldPersistTaps="handled">
        <Row justify="space-between">
          <Pressable
            onPress={() => router.replace('/welcome')}
            accessibilityRole="link"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Logo size={30} />
            <T
              style={{
                fontFamily: font.bold,
                fontSize: 16.5,
                letterSpacing: -0.4,
                color: c.text,
              }}>
              Digital Mohalla
            </T>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle dark mode"
            onPress={() => setChoice(scheme === 'dark' ? 'light' : 'dark')}
            style={{
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon as={scheme === 'dark' ? Sun : Moon} size={18} />
          </Pressable>
        </Row>
        <View
          style={{
            width: '100%',
            maxWidth: 420,
            alignSelf: 'center',
            marginVertical: 'auto',
            paddingTop: 32,
          }}>
          {eyebrow}
          <T
            accessibilityRole="header"
            style={{
              marginTop: eyebrow ? 16 : 0,
              fontFamily: font.bold,
              fontSize: 32,
              lineHeight: 38,
              letterSpacing: -1.3,
              color: c.text,
            }}>
            {title}
          </T>
          {sub ? (
            <T v="body" color="text2" style={{ marginTop: 8, marginBottom: 32 }}>
              {sub}
            </T>
          ) : (
            <View style={{ height: 24 }} />
          )}
          {children}
        </View>
      </ScrollView>
      {split ? (
        <View
          style={{
            flex: 1,
            margin: 12,
            borderRadius: 28,
            overflow: 'hidden',
            backgroundColor: c.tone.green.soft,
            justifyContent: 'flex-end',
            padding: 24,
          }}>
          <Svg
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
            width="100%"
            height="100%"
            pointerEvents="none">
            <Defs>
              <Pattern id="ag" width={48} height={48} patternUnits="userSpaceOnUse">
                <Path d="M48 0H0V48" fill="none" stroke={c.tone.green.solid} strokeOpacity={0.15} strokeWidth={1} />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#ag)" />
          </Svg>
          <View style={{ position: 'absolute', top: '18%', left: 40, right: 40 }}>
            <BetaCurve mean={0.82} low={0.68} high={0.92} tone="green" height={180} />
          </View>
          <View
            style={{
              padding: 22,
              borderRadius: 20,
              backgroundColor: 'rgba(10,11,10,0.55)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.15)',
            }}>
            <T
              style={{
                color: '#fff',
                fontFamily: font.semibold,
                fontSize: 19,
                lineHeight: 27,
                letterSpacing: -0.3,
              }}>
              “Before every handover, you see what the evidence says and how sure it is. Never one score.”
            </T>
            <Row gap={8} style={{ marginTop: 16 }}>
              <ShieldCheck size={16} color="#fff" />
              <T v="small" style={{ color: 'rgba(255,255,255,0.8)' }}>
                How Digital Mohalla decides · decision support, not a guarantee
              </T>
            </Row>
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

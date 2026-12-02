import { router } from 'expo-router';
import {
  ArrowRight,
  Bot,
  CalendarDays,
  Camera,
  ChartNoAxesColumn,
  CheckCircle2,
  Eye,
  EyeOff,
  Gavel,
  Hand,
  HeartHandshake,
  Lock,
  MapPinCheck,
  MessagesSquare,
  Moon,
  PiggyBank,
  Play,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Undo2,
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, FadeInLeft, FadeInRight, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { font, type Tone } from '@/theme/tokens';
import { Badge, Button, Card, Icon, Row, T, ToneIcon } from '@/ui/core';
import { ItemPhoto, Journey } from '@/ui/data';
import { BetaCurve } from '@/ui/evidence';
import { Segmented } from '@/ui/form';
import { Bento, Grid } from '@/ui/layout';
import { Logo } from '@/ui/Logo';
import { PAGE, useLayout } from '@/ui/responsive';

const STEPS: [LucideIcon, Tone, string, string][] = [
  [MapPinCheck, 'green', 'Join your mohalla', 'One-time boundary check + invite. Your exact address is never stored.'],
  [Hand, 'saffron', 'Ask to borrow', 'Pick dates. The lender sees an evidence report, never a star rating.'],
  [Camera, 'sky', 'Handover checklist', 'Both confirm condition with photos before the loan starts.'],
  [Undo2, 'violet', 'Return & close', 'Compare with handover photos. Edge cases go to a neighbour-moderator.'],
];

/** Example evidence shapes for the demo panel (illustrative, not real people). */
const DEMO = {
  new: {
    tone: 'sky' as Tone,
    label: 'Not enough history',
    t: 'A new neighbour',
    d: 'No verified loans yet, so the range is wide. That is not a negative finding: safeguards are suggested instead.',
    mean: 0.5,
    low: 0.1,
    high: 0.9,
  },
  some: {
    tone: 'saffron' as Tone,
    label: 'Review recommended',
    t: 'Some evidence',
    d: 'A few verified loans. The estimate is narrowing, and a moderator can look if anything is unusual.',
    mean: 0.72,
    low: 0.45,
    high: 0.9,
  },
  lots: {
    tone: 'green' as Tone,
    label: 'Sufficient evidence',
    t: 'Lots of evidence',
    d: 'Many verified loans on time and as described. The range is narrow, so we are fairly sure.',
    mean: 0.88,
    low: 0.8,
    high: 0.94,
  },
};

const MODULES: [LucideIcon, Tone, string, string, string][] = [
  [MessagesSquare, 'violet', 'Community forum', 'Ask neighbours and find local recommendations.', 'Coming soon'],
  [CalendarDays, 'sky', 'Events', 'Cleanups and meetups with RSVP and QR check-in.', 'Coming soon'],
  [Bot, 'saffron', 'Mohalla assistant', 'Cited answers in English or Roman Urdu.', 'Coming soon'],
  [Store, 'coral', 'Local vendors', 'Verified tailors, electricians, and tutors nearby.', 'Coming soon'],
  [PiggyBank, 'green', 'Kameti', 'Clear rotation tracking. No money moves in-app.', 'Later'],
];

type RevealVariant = 'up' | 'left' | 'right' | 'zoom' | 'pop';

const REVEAL_FROM: Record<RevealVariant, string> = {
  up: 'translateY(24px)',
  left: 'translateX(-28px)',
  right: 'translateX(28px)',
  zoom: 'scale(0.95)',
  pop: 'scale(0.92) translateY(14px)',
};

/** Reveals its children when scrolled into view on web, or via Reanimated on native. */
function ScrollReveal({
  children,
  variant = 'up',
  delay = 0,
  style,
}: {
  children: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const ref = useRef<View>(null);
  const [shown, setShown] = useState(Platform.OS !== 'web');

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = ref.current as unknown as HTMLElement | null;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -4% 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  if (Platform.OS !== 'web') {
    const entering =
      variant === 'left'
        ? FadeInLeft.duration(480).delay(delay)
        : variant === 'right'
          ? FadeInRight.duration(480).delay(delay)
          : variant === 'zoom' || variant === 'pop'
            ? ZoomIn.duration(480).delay(delay)
            : FadeInDown.duration(480).delay(delay);
    return (
      <Animated.View entering={entering} style={style}>
        {children}
      </Animated.View>
    );
  }

  return (
    <View
      ref={ref}
      style={[
        style,
        {
          opacity: shown ? 1 : 0,
          transform: shown ? 'none' : REVEAL_FROM[variant],
          transitionProperty: 'opacity, transform',
          transitionDuration: '650ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          transitionDelay: `${delay}ms`,
        } as unknown as ViewStyle,
      ]}>
      {children}
    </View>
  );
}

function StatCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const { c } = useTheme();
  const ref = useRef<View>(null);
  const [val, setVal] = useState(Platform.OS !== 'web' || target === 0 ? target : 0);

  useEffect(() => {
    if (Platform.OS !== 'web' || target === 0) return;
    const node = ref.current as unknown as HTMLElement | null;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVal(target);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (t: number) => {
          const p = Math.min(1, (t - t0) / 850);
          setVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.2 },
    );
    io.observe(node);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [target]);

  return (
    <View ref={ref}>
      <T style={{ fontFamily: font.bold, fontSize: 30, lineHeight: 34, color: c.primary }}>
        {val}
        {suffix}
      </T>
    </View>
  );
}

/** The prototype's landing page (`#/welcome`): public nav, centred hero on a grid, a product
 *  showcase, how it works, the evidence demo, the modules bento, principles and a closing call. */
export default function Welcome() {
  const { c, scheme, setChoice } = useTheme();
  const insets = useSafeAreaInsets();
  const { wide, gutter, width } = useLayout();
  const [demo, setDemo] = useState<keyof typeof DEMO>('new');
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [moduleFilter, setModuleFilter] = useState<'all' | 'live' | 'soon'>('all');
  const d = DEMO[demo];
  const h1 = Math.max(42, Math.min(80, width * 0.07));
  const wrap = {
    width: '100%' as const,
    maxWidth: PAGE.lg,
    alignSelf: 'center' as const,
    paddingHorizontal: gutter,
  };
  const h2 = (eyebrow: string, title: string, sub?: string) => (
    <View style={{ alignItems: 'center', marginBottom: 32 }}>
      <T v="label" color="primary">
        {eyebrow}
      </T>
      <T
        accessibilityRole="header"
        center
        style={{
          marginTop: 8,
          fontFamily: font.bold,
          fontSize: wide ? 40 : 29,
          lineHeight: wide ? 46 : 34,
          letterSpacing: -1.4,
          color: c.text,
        }}>
        {title}
      </T>
      {sub ? (
        <T v="body" color="text2" center style={{ marginTop: 12, maxWidth: 540 }}>
          {sub}
        </T>
      ) : null}
    </View>
  );
  const section = (children: ReactNode, id?: string) => (
    <View nativeID={id} style={[wrap, { marginTop: wide ? 120 : 72 }]}>
      {children}
    </View>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom + 32,
      }}>
      {/* public nav */}
      <Row justify="space-between" style={[wrap, { height: 64 }]}>
        <Row gap={10}>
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
        </Row>
        <Row gap={wide ? 8 : 4}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle dark mode"
            onPress={(e) =>
              setChoice(scheme === 'dark' ? 'light' : 'dark', {
                x: e?.nativeEvent?.pageX ?? 0,
                y: e?.nativeEvent?.pageY ?? 0,
              })
            }
            style={{
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon as={scheme === 'dark' ? Sun : Moon} size={18} />
          </Pressable>
          <Button label="Log in" kind="ghost" size="sm" onPress={() => router.push('/login')} />
          <Button label="Get started" size="sm" onPress={() => router.push('/register')} />
        </Row>
      </Row>

      {/* hero */}
      <View style={{ position: 'relative' }}>
        <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%" pointerEvents="none">
          <Defs>
            <Pattern id="g" width={48} height={48} patternUnits="userSpaceOnUse">
              <Path d="M48 0H0V48" fill="none" stroke={c.border} strokeWidth={1} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#g)" opacity={0.7} />
        </Svg>
        <ScrollReveal
          variant="up"
          style={[
            wrap,
            {
              alignItems: 'center',
              paddingTop: wide ? 72 : 40,
              paddingBottom: 32,
            },
          ]}>
          <Pressable
            onPress={() => router.push('/register')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              padding: 4,
              paddingRight: 12,
              borderRadius: 99,
              borderWidth: 1,
              borderColor: c.border2,
              backgroundColor: c.surface,
            }}>
            <Badge label="New" icon={Sparkles} tone="green" />
            <T v="xs" color="text2">
              Iteration 2 · synthetic demo data
            </T>
            <Icon as={ArrowRight} size={13} />
          </Pressable>
          <T
            accessibilityRole="header"
            center
            style={{
              marginTop: 18,
              maxWidth: h1 * 8.5,
              fontFamily: font.bold,
              fontSize: h1,
              lineHeight: h1 * 1.02,
              letterSpacing: -h1 * 0.055,
              color: c.text,
            }}>
            Borrow from neighbours, with visible evidence.
          </T>
          <T
            center
            style={{
              marginTop: 20,
              maxWidth: 540,
              fontSize: wide ? 18 : 16,
              lineHeight: wide ? 27 : 24,
              color: c.text2,
              fontFamily: font.regular,
            }}>
            Lend and borrow everyday items nearby. Honest evidence reports, no star ratings, and people handle the edge cases.
          </T>
          <Row gap={10} wrap justify="center" style={{ marginTop: 28 }}>
            <Button label="Join your mohalla" icon={ArrowRight} size="lg" onPress={() => router.push('/register')} />
            <Button label="Log in to the demo" icon={Play} kind="secondary" size="lg" onPress={() => router.push('/login')} />
          </Row>
          <Row gap={6} style={{ marginTop: 16 }}>
            <Icon as={Lock} size={13} />
            <T v="xs" color="text3">
              No house numbers · No location trails · No single trust score
            </T>
          </Row>
        </ScrollReveal>
      </View>

      {/* showcase */}
      <ScrollReveal variant="zoom" delay={100} style={[wrap, { maxWidth: 1100 + gutter * 2, marginTop: wide ? 24 : 8 }]}>
        <View
          style={{
            borderRadius: 28,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
            padding: 10,
            boxShadow: '0 24px 60px rgba(0,0,0,0.12)',
          }}>
          <View
            style={{
              borderRadius: 20,
              backgroundColor: c.surface2,
              padding: 10,
              gap: 10,
              flexDirection: wide ? 'row' : 'column',
            }}>
            <Card hoverable pad={0} style={{ flex: wide ? 1.3 : undefined, overflow: 'hidden' }}>
              <ItemPhoto category="Kitchen" title="Large deg" ratio={16 / 10} rounded={0} />
              <Row justify="space-between" style={{ padding: 16 }}>
                <View>
                  <T v="bodyStrong">Large deg for 40 guests</T>
                  <T v="xs" color="text2">
                    Example listing · Rs 1,500 deposit
                  </T>
                </View>
                <Badge label="Example" tone="violet" />
              </Row>
            </Card>
            <Card hoverable style={{ flex: wide ? 1 : undefined, gap: 12 }}>
              <T v="smallStrong">Request from a new neighbour</T>
              <Badge label="Not enough history" icon={Eye} tone="sky" />
              <BetaCurve mean={0.5} low={0.12} high={0.88} tone="sky" height={110} />
            </Card>
            <Card hoverable style={{ flex: wide ? 1 : undefined, gap: 12 }}>
              <T v="smallStrong">Every loan, step by step</T>
              <T v="small" color="text2">
                Requested, accepted, handed over, returned. Both sides confirm each step.
              </T>
              <Journey step={2} />
            </Card>
          </View>
        </View>
      </ScrollReveal>

      {/* key stats strip */}
      <ScrollReveal variant="pop" delay={80} style={[wrap, { maxWidth: 920 + gutter * 2, marginTop: 20 }]}>
        <View
          style={{
            flexDirection: wide ? 'row' : 'column',
            gap: 12,
            justifyContent: 'center',
          }}>
          {(
            [
              [4, '', 'Verified handover steps'],
              [100, '%', 'Human-reviewed restrictions'],
              [0, '', 'Exact addresses stored'],
            ] as const
          ).map(([val, suf, lbl]) => (
            <Card key={lbl} hoverable style={{ flex: wide ? 1 : undefined, alignItems: 'center', paddingVertical: 18 }}>
              <StatCounter target={val} suffix={suf} />
              <T v="xs" color="text2" style={{ marginTop: 4 }} center>
                {lbl}
              </T>
            </Card>
          ))}
        </View>
      </ScrollReveal>

      {section(
        <>
          {h2('How it works', 'Four simple steps')}
          <Grid min={230} gap={16}>
            {STEPS.map(([icon, tone, t, dd], i) => (
              <ScrollReveal key={t} variant="left" delay={i * 90} style={{ flex: 1 }}>
                <StepCard
                  index={i}
                  icon={icon}
                  tone={tone}
                  title={t}
                  detail={dd}
                  selected={activeStep === i}
                  onToggle={() => setActiveStep((prev) => (prev === i ? null : i))}
                />
              </ScrollReveal>
            ))}
          </Grid>
        </>,
        'how',
      )}

      {section(
        <Card pad={wide ? 44 : 22}>
          <View
            style={{
              flexDirection: wide ? 'row' : 'column',
              gap: 36,
              alignItems: wide ? 'center' : 'stretch',
            }}>
            <ScrollReveal variant="left" style={{ flex: 1 }}>
              <T v="label" color="primary">
                Evidence, not stars
              </T>
              <T
                style={{
                  marginTop: 10,
                  fontFamily: font.bold,
                  fontSize: wide ? 36 : 27,
                  lineHeight: wide ? 42 : 32,
                  letterSpacing: -1.3,
                  color: c.text,
                }}>
                Honest uncertainty, not a score.
              </T>
              <T v="body" color="text2" style={{ marginTop: 14 }}>
                Star ratings hide how little history exists. We show the full evidence curve instead:
              </T>
              <View style={{ marginTop: 14, gap: 10 }}>
                {(
                  [
                    ['Wide curve', 'for new neighbours with little history'],
                    ['Narrow curve', 'as verified, on-time loans add up'],
                    ['Human review', 'whenever something looks unusual'],
                  ] as const
                ).map(([lead, rest]) => (
                  <Row key={lead} gap={10} align="center">
                    <CheckCircle2 size={16} color={c.primary} />
                    <T v="small" color="text2" style={{ flex: 1 }}>
                      <T v="smallStrong" color="text">
                        {lead}
                      </T>{' '}
                      {rest}
                    </T>
                  </Row>
                ))}
              </View>
              <View style={{ marginTop: 22 }}>
                <Segmented
                  label="Example evidence"
                  value={demo}
                  onChange={setDemo}
                  options={[
                    ['new', 'New neighbour'],
                    ['some', 'Some evidence'],
                    ['lots', 'Lots of evidence'],
                  ]}
                />
              </View>
            </ScrollReveal>
            <ScrollReveal variant="right" delay={90} style={{ flex: 1 }}>
              <Card hoverable elevated style={{ flex: 1 }}>
                <Animated.View key={demo} entering={FadeInDown.duration(260)}>
                  <Badge label={d.label} tone={d.tone} />
                  <T v="h3" style={{ marginTop: 16 }}>
                    {d.t}
                  </T>
                  <T v="small" color="text2" style={{ marginTop: 4, marginBottom: 8 }}>
                    {d.d}
                  </T>
                  <BetaCurve mean={d.mean} low={d.low} high={d.high} tone={d.tone} height={130} />
                </Animated.View>
              </Card>
            </ScrollReveal>
          </View>
        </Card>,
      )}

      {section(
        <ScrollReveal variant="zoom">
          <Card
            pad={wide ? 44 : 24}
            style={{
              borderColor: c.border2,
              backgroundColor: c.surface,
            }}>
            <View
              style={{
                flexDirection: wide ? 'row' : 'column',
                gap: 32,
                alignItems: wide ? 'center' : 'stretch',
              }}>
              <View style={{ flex: 1.15 }}>
                <Row gap={8}>
                  <ToneIcon icon={HeartHandshake} tone="green" size={34} />
                  <T v="label" color="primary">
                    Our mission
                  </T>
                </Row>
                <T
                  style={{
                    marginTop: 14,
                    fontFamily: font.bold,
                    fontSize: wide ? 36 : 27,
                    lineHeight: wide ? 42 : 32,
                    letterSpacing: -1.3,
                    color: c.text,
                  }}>
                  Bringing back the mohalla we grew up in.
                </T>
                <T v="body" color="text2" style={{ marginTop: 14 }}>
                  Modern life moved us behind closed doors. Neighbours on the same street rarely know each other, even while every home buys the
                  same ladder, drill, or deg for one afternoon.
                </T>
                <T v="body" color="text2" style={{ marginTop: 10 }}>
                  Digital Mohalla rebuilds that everyday bond: a trusted local circle where asking a neighbour, lending a hand, and showing up for
                  your street feel natural again.
                </T>
              </View>
              <View style={{ flex: 0.85, gap: 12 }}>
                {(
                  [
                    [Hand, 'saffron', 'Help a neighbour out', 'Put idle tools and household items to work down the street.'],
                    [UsersRound, 'green', 'Know your street again', 'Connect with verified people living in your own block.'],
                    [ShieldCheck, 'sky', 'Show up with confidence', 'Clear handovers and human moderation protect everyone.'],
                  ] as const
                ).map(([ic, tn, title, sub]) => (
                  <Card key={title} pad={16} style={{ backgroundColor: c.surface2, borderColor: c.border }}>
                    <Row gap={12} align="center">
                      <ToneIcon icon={ic} tone={tn} size={36} />
                      <View style={{ flex: 1 }}>
                        <T v="smallStrong">{title}</T>
                        <T v="xs" color="text2" style={{ marginTop: 2 }}>
                          {sub}
                        </T>
                      </View>
                    </Row>
                  </Card>
                ))}
              </View>
            </View>
          </Card>
        </ScrollReveal>,
        'mission',
      )}

      {section(
        <>
          {h2('Platform', 'Built for your whole neighbourhood', 'Lending, trust and moderation are live today. Community modules arrive next.')}
          <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center', marginBottom: 24 }}>
            <Segmented
              label="Filter modules"
              value={moduleFilter}
              onChange={setModuleFilter}
              options={[
                ['all', 'All modules'],
                ['live', 'Live now'],
                ['soon', 'Coming next'],
              ]}
            />
          </View>
          <ScrollReveal variant="pop" delay={60}>
            <Animated.View key={moduleFilter} entering={FadeInDown.duration(240)}>
              <Bento>
                {(
                  [
                    [
                      4,
                      'Live',
                      <ModuleCard
                        key="b"
                        icon={Hand}
                        tone="green"
                        title="Borrow and lend"
                        text="Search your mohalla, pick dates, and track every handover to return."
                        tag="Live"
                        featured
                        onPress={() => router.push('/login')}
                      />,
                    ],
                    [
                      2,
                      'Live',
                      <ModuleCard
                        key="t"
                        icon={ShieldCheck}
                        tone="green"
                        title="Trust and safety"
                        text="Evidence reports, safeguards, reviews and disputes."
                        tag="Live"
                        onPress={() => router.push('/login')}
                      />,
                    ],
                    ...MODULES.map(
                      ([icon, tone, t, dd, tag]) =>
                        [2, tag, <ModuleCard key={t} icon={icon} tone={tone} title={t} text={dd} tag={tag} />] as [
                          2,
                          string,
                          ReactNode,
                        ],
                    ),
                    [
                      4,
                      'Later',
                      <ModuleCard
                        key="i"
                        icon={ChartNoAxesColumn}
                        tone="sky"
                        title="Neighbourhood insights"
                        text="Community responsiveness and activity, with custom weights and zero safety rankings."
                        tag="Later"
                      />,
                    ],
                    [
                      2,
                      'Live',
                      <ModuleCard
                        key="m"
                        icon={Gavel}
                        tone="neutral"
                        title="Moderation"
                        text="Neighbour-moderators decide with the full evidence trail."
                        tag="Live"
                        onPress={() => router.push('/login')}
                      />,
                    ],
                  ] as const
                )
                  .filter(([, tag]) =>
                    moduleFilter === 'all' ? true : moduleFilter === 'live' ? tag === 'Live' : tag !== 'Live',
                  )
                  .map(([span, , node]) => [span, node] as [2 | 4, ReactNode])}
              </Bento>
            </Animated.View>
          </ScrollReveal>
        </>,
        'modules',
      )}

      {section(
        <ScrollReveal variant="up">
          <Grid min={320} gap={16}>
            {(
              [
                [EyeOff, 'Privacy first', 'Boundary verified once. Exact spots shared only after both agree.'],
                [UsersRound, 'People decide', 'Automated flags only assist. Moderators always make the final call.'],
                [ScrollText, 'Full audit trail', 'Every step is append-only, so disputes rely on facts.'],
              ] as const
            ).map(([icon, t, dd]) => (
              <PrincipleCard key={t} icon={icon} title={t} detail={dd} />
            ))}
          </Grid>
        </ScrollReveal>,
      )}

      {section(
        <ScrollReveal
          variant="zoom"
          style={{
            borderRadius: 24,
            backgroundColor: c.text,
            padding: wide ? 64 : 32,
            alignItems: 'center',
          }}>
          <T
            center
            style={{
              fontFamily: font.bold,
              fontSize: wide ? 44 : 29,
              lineHeight: wide ? 50 : 34,
              letterSpacing: -1.8,
              color: c.bg,
            }}>
            Your neighbours already have what you need.
          </T>
          <T
            center
            style={{
              marginTop: 12,
              color: c.bg,
              opacity: 0.7,
              fontFamily: font.regular,
              fontSize: 16,
            }}>
            Join your mohalla in about two minutes.
          </T>
          <Row gap={10} wrap justify="center" style={{ marginTop: 24 }}>
            <Button label="Get started" size="lg" onPress={() => router.push('/register')} />
            <Pressable
              onPress={() => router.push('/login')}
              style={{
                height: 52,
                paddingHorizontal: 22,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: 'rgba(127,127,127,0.4)',
                justifyContent: 'center',
              }}>
              <T v="bodyStrong" style={{ color: c.bg }}>
                Log in
              </T>
            </Pressable>
          </Row>
        </ScrollReveal>,
      )}

      <Row
        justify="space-between"
        wrap
        gap={12}
        style={[
          wrap,
          {
            marginTop: 48,
            paddingVertical: 24,
            borderTopWidth: 1,
            borderTopColor: c.border,
          },
        ]}>
        <Row gap={8}>
          <Logo size={22} />
          <T v="xs" color="text2">
            Digital Mohalla · FAST-NUCES FYP F26-188 · synthetic demo data
          </T>
        </Row>
        <T v="xs" color="text3">
          Decision support, not a guarantee.
        </T>
      </Row>
    </ScrollView>
  );
}

function interactiveCardStyle(
  active: boolean,
  borderCol: string,
  bgCol: string,
  height: number,
  padding: number,
  scheme: 'light' | 'dark',
): ViewStyle {
  return {
    flex: 1,
    minHeight: height,
    padding,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: borderCol,
    backgroundColor: bgCol,
    ...(Platform.OS === 'web'
      ? ({
          transform: active ? [{ translateY: -2 }] : undefined,
          boxShadow: active
            ? scheme === 'light'
              ? '0 8px 20px -10px rgba(13,15,14,.14)'
              : '0 8px 20px -10px rgba(0,0,0,.4)'
            : '0 1px 2px rgba(13,15,14,.05)',
          transitionProperty: 'transform, box-shadow, border-color, background-color',
          transitionDuration: '220ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        } as ViewStyle)
      : null),
  };
}

function StepCard({
  index,
  icon,
  tone,
  title,
  detail,
  selected,
  onToggle,
}: {
  index: number;
  icon: LucideIcon;
  tone: Tone;
  title: string;
  detail: string;
  selected: boolean;
  onToggle: () => void;
}) {
  const { c, scheme } = useTheme();
  const [hovered, setHovered] = useState(false);
  const active = hovered || selected;

  return (
    <Pressable
      onPress={onToggle}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={[
        interactiveCardStyle(active, active ? c.primary : c.border, active ? c.surface2 : c.surface, 178, 20, scheme),
        { justifyContent: 'flex-start' },
      ]}>
      <Row justify="space-between">
        <ToneIcon icon={icon} tone={tone} />
        <T v="xs" color={active ? 'primary' : 'text3'} style={{ fontFamily: font.mono }}>
          0{index + 1}
        </T>
      </Row>
      <View style={{ marginTop: 14 }}>
        <T v="h3">{title}</T>
        <View
          style={
            Platform.OS === 'web'
              ? ({
                  marginTop: 6,
                  opacity: active ? 1 : 0,
                  transform: active ? 'translateY(0px)' : 'translateY(5px)',
                  transitionProperty: 'opacity, transform',
                  transitionDuration: '220ms',
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                } as unknown as ViewStyle)
              : { marginTop: 6, opacity: active ? 1 : 0 }
          }>
          <T v="small" color="text2">
            {detail}
          </T>
        </View>
      </View>
    </Pressable>
  );
}

function ModuleCard({
  icon,
  tone,
  title,
  text,
  tag,
  featured,
  onPress,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  text: string;
  tag: string;
  featured?: boolean;
  onPress?: () => void;
}) {
  const { c, scheme } = useTheme();
  const [hovered, setHovered] = useState(false);
  const borderCol = hovered ? (tag === 'Live' ? c.primary : c.border2) : c.border;
  const bgCol = featured ? c.tone.green.soft : hovered ? c.surface2 : c.surface;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${title}. ${text}`}
      style={[
        interactiveCardStyle(hovered, borderCol, bgCol, featured ? 220 : 164, featured ? 24 : 20, scheme),
        { justifyContent: 'space-between' },
      ]}>
      <Row justify="space-between">
        <ToneIcon icon={icon} tone={tone} />
        <Badge label={tag} tone={tag === 'Live' ? 'green' : 'violet'} />
      </Row>
      <View style={{ marginTop: 16 }}>
        <T v={featured ? 'h2' : 'h3'}>{title}</T>
        <T v="small" color="text2" style={{ marginTop: 8, maxWidth: featured ? 460 : undefined }}>
          {text}
        </T>
        {onPress ? (
          <Row gap={4} style={{ marginTop: 10, opacity: hovered ? 1 : 0.72 }}>
            <T v="xs" color="primary" style={{ fontFamily: font.semibold }}>
              Open in demo
            </T>
            <Icon as={ArrowRight} size={13} color={c.primary} />
          </Row>
        ) : null}
      </View>
    </Pressable>
  );
}

function PrincipleCard({ icon, title, detail }: { icon: LucideIcon; title: string; detail: string }) {
  const { c, scheme } = useTheme();
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const revealed = hovered || pinned;

  return (
    <Pressable
      onPress={() => setPinned((v) => !v)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={[
        interactiveCardStyle(revealed, revealed ? c.primary : c.border, revealed ? c.surface2 : c.surface, 168, 22, scheme),
        { overflow: 'hidden', position: 'relative' },
      ]}>
      {/* Resting layer: centered icon */}
      <View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
          },
          Platform.OS === 'web'
            ? ({
                opacity: revealed ? 0 : 1,
                transform: revealed ? 'scale(0.88)' : 'scale(1)',
                transitionProperty: 'opacity, transform',
                transitionDuration: '220ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              } as unknown as ViewStyle)
            : { opacity: revealed ? 0 : 1 },
        ]}>
        <ToneIcon icon={icon} tone="neutral" size={54} />
      </View>

      {/* Revealed layer: icon + title + detail (always mounted, zero layout shift) */}
      <View
        style={
          Platform.OS === 'web'
            ? ({
                opacity: revealed ? 1 : 0,
                transform: revealed ? 'translateY(0px)' : 'translateY(6px)',
                transitionProperty: 'opacity, transform',
                transitionDuration: '220ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              } as unknown as ViewStyle)
            : { opacity: revealed ? 1 : 0 }
        }>
        <ToneIcon icon={icon} tone="green" size={38} />
        <T v="h3" style={{ marginTop: 12 }}>
          {title}
        </T>
        <T v="small" color="text2" style={{ marginTop: 6 }}>
          {detail}
        </T>
      </View>
    </Pressable>
  );
}

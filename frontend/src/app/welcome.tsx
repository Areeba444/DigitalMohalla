import { router } from 'expo-router';
import {
  ArrowRight,
  Bot,
  CalendarDays,
  Camera,
  ChartNoAxesColumn,
  Eye,
  EyeOff,
  Gavel,
  Hand,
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
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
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
  [
    MapPinCheck,
    'green',
    'Join your mohalla',
    'Prove you live there with a one-time location check and an invitation. We keep the result, never the location.',
  ],
  [Hand, 'saffron', 'Ask to borrow', 'Pick dates. The lender gets an evidence report, not a star rating.'],
  [Camera, 'sky', 'Hand over with a checklist', 'Both of you confirm the condition with photos. The loan starts only when both agree.'],
  [Undo2, 'violet', 'Return and close', 'Compare with the handover record. Problems go to a neighbour-moderator, never to an algorithm.'],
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
  [MessagesSquare, 'violet', 'Community forum', 'Ask, recommend, find lost things. Best answers rise.', 'Coming soon'],
  [CalendarDays, 'sky', 'Events', 'Cleanups, workshops and celebrations with RSVP and QR check-in.', 'Coming soon'],
  [Bot, 'saffron', 'Mohalla assistant', 'Cited answers from community rules and posts, in English or Roman Urdu.', 'Coming soon'],
  [Store, 'coral', 'Local vendors', 'Verified tailors, electricians and tutors nearby.', 'Coming soon'],
  [PiggyBank, 'green', 'Kameti', 'Savings circles with a clear rotation. Record only, money never moves in the app.', 'Later'],
];

/** The prototype's landing page (`#/welcome`): public nav, centred hero on a grid, a product
 *  showcase, how it works, the evidence demo, the modules bento, principles and a closing call. */
export default function Welcome() {
  const { c, scheme, setChoice } = useTheme();
  const insets = useSafeAreaInsets();
  const { wide, gutter, width } = useLayout();
  const [demo, setDemo] = useState<keyof typeof DEMO>('new');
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
            onPress={() => setChoice(scheme === 'dark' ? 'light' : 'dark')}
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
        <View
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
            Borrow from your street, with evidence.
          </T>
          <T
            center
            style={{
              marginTop: 22,
              maxWidth: 600,
              fontSize: wide ? 19 : 17,
              lineHeight: wide ? 29 : 26,
              color: c.text2,
              fontFamily: font.regular,
            }}>
            Digital Mohalla lets verified neighbours lend and borrow everyday things. Every request comes with an honest evidence report, and
            uncertain cases go to a person.
          </T>
          <Row gap={10} wrap justify="center" style={{ marginTop: 30 }}>
            <Button label="Join your mohalla" icon={ArrowRight} size="lg" onPress={() => router.push('/register')} />
            <Button label="Log in to the demo" icon={Play} kind="secondary" size="lg" onPress={() => router.push('/login')} />
          </Row>
          <Row gap={6} style={{ marginTop: 16 }}>
            <Icon as={Lock} size={13} />
            <T v="xs" color="text3">
              No house numbers. No location trails. No single trust score.
            </T>
          </Row>
        </View>
      </View>

      {/* showcase */}
      <View style={[wrap, { maxWidth: 1100 + gutter * 2, marginTop: wide ? 24 : 8 }]}>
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
            <Card pad={0} style={{ flex: wide ? 1.3 : undefined, overflow: 'hidden' }}>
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
            <Card style={{ flex: wide ? 1 : undefined, gap: 12 }}>
              <T v="smallStrong">Request from a new neighbour</T>
              <Badge label="Not enough history" icon={Eye} tone="sky" />
              <BetaCurve mean={0.5} low={0.12} high={0.88} tone="sky" height={110} />
            </Card>
            <Card style={{ flex: wide ? 1 : undefined, gap: 12 }}>
              <T v="smallStrong">Every loan, step by step</T>
              <T v="small" color="text2">
                Requested, accepted, handed over, returned. Both sides confirm each step.
              </T>
              <Journey step={2} />
            </Card>
          </View>
        </View>
      </View>

      {section(
        <>
          {h2('How it works', 'From request to return in four steps')}
          <Grid min={230} gap={16}>
            {STEPS.map(([icon, tone, t, dd], i) => (
              <Card key={t}>
                <Row justify="space-between">
                  <ToneIcon icon={icon} tone={tone} />
                  <T v="xs" color="text3" style={{ fontFamily: font.mono }}>
                    0{i + 1}
                  </T>
                </Row>
                <T v="h3" style={{ marginTop: 16 }}>
                  {t}
                </T>
                <T v="small" color="text2" style={{ marginTop: 8 }}>
                  {dd}
                </T>
              </Card>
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
            <View style={{ flex: 1 }}>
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
                See how sure we are, not just a number.
              </T>
              <T v="body" color="text2" style={{ marginTop: 16 }}>
                A star average hides how little we know about a new neighbour. Digital Mohalla shows the whole shape of the evidence: flat when
                there's no history, narrow when there's plenty. Unusual activity is checked separately, and uncertain cases go to a moderator.
              </T>
              <View style={{ marginTop: 24 }}>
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
            </View>
            <Card elevated style={{ flex: 1 }}>
              <Badge label={d.label} tone={d.tone} />
              <T v="h3" style={{ marginTop: 16 }}>
                {d.t}
              </T>
              <T v="small" color="text2" style={{ marginTop: 4, marginBottom: 8 }}>
                {d.d}
              </T>
              <BetaCurve mean={d.mean} low={d.low} high={d.high} tone={d.tone} height={130} />
            </Card>
          </View>
        </Card>,
      )}

      {section(
        <>
          {h2(
            'Everything your mohalla needs',
            'One app for the whole neighbourhood',
            'Lending, trust and moderation are live in this iteration. The rest of the platform is designed and arriving next.',
          )}
          <Bento>
            {[
              [
                4,
                <Card key="b" pad={0} style={{ overflow: 'hidden', minHeight: 260 }}>
                  <View
                    style={{
                      flex: 1,
                      padding: 24,
                      justifyContent: 'flex-end',
                      backgroundColor: c.tone.green.soft,
                      minHeight: 260,
                    }}>
                    <Badge label="Live" tone="green" />
                    <T
                      style={{
                        marginTop: 8,
                        fontFamily: font.bold,
                        fontSize: 24,
                        letterSpacing: -0.7,
                        color: c.text,
                      }}>
                      Borrow and lend
                    </T>
                    <T v="body" color="text2" style={{ maxWidth: 460 }}>
                      Search your mohalla, request dates and track every loan from handover to return.
                    </T>
                  </View>
                </Card>,
              ],
              [
                2,
                <ModuleCard
                  key="t"
                  icon={ShieldCheck}
                  tone="green"
                  title="Trust and safety"
                  text="Evidence reports, safeguards, reviews and disputes."
                  tag="Live"
                />,
              ],
              ...MODULES.map(
                ([icon, tone, t, dd, tag]) => [2, <ModuleCard key={t} icon={icon} tone={tone} title={t} text={dd} tag={tag} />] as [2, ReactNode],
              ),
              [
                4,
                <ModuleCard
                  key="i"
                  icon={ChartNoAxesColumn}
                  tone="sky"
                  title="Neighbourhood insights"
                  text="How responsive and active a community is, with weights you choose. Safety rankings are excluded on purpose."
                  tag="Later"
                />,
              ],
              [
                2,
                <ModuleCard
                  key="m"
                  icon={Gavel}
                  tone="neutral"
                  title="Moderation"
                  text="Neighbour-moderators decide with the full evidence trail."
                  tag="Live"
                />,
              ],
            ]}
          </Bento>
        </>,
        'modules',
      )}

      {section(
        <Grid min={320} gap={16}>
          {(
            [
              [
                EyeOff,
                'Privacy first',
                "We store whether you're in the boundary, never where you are. Exact meeting spots are shared only after both people agree.",
              ],
              [UsersRound, 'People decide', "Machines flag, neighbours decide. Restricting anyone always needs a moderator's written reason."],
              [ScrollText, 'Every step recorded', 'Each change is an append-only event, so disputes are settled on facts, not memory.'],
            ] as const
          ).map(([icon, t, dd]) => (
            <Card key={t}>
              <ToneIcon icon={icon} tone="neutral" />
              <T v="h3" style={{ marginTop: 16 }}>
                {t}
              </T>
              <T v="small" color="text2" style={{ marginTop: 8 }}>
                {dd}
              </T>
            </Card>
          ))}
        </Grid>,
      )}

      {section(
        <View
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
        </View>,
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

function ModuleCard({ icon, tone, title, text, tag }: { icon: LucideIcon; tone: Tone; title: string; text: string; tag: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <Row justify="space-between">
        <ToneIcon icon={icon} tone={tone} />
        <Badge label={tag} tone={tag === 'Live' ? 'green' : 'violet'} />
      </Row>
      <T v="h3" style={{ marginTop: 16 }}>
        {title}
      </T>
      <T v="small" color="text2" style={{ marginTop: 8 }}>
        {text}
      </T>
    </Card>
  );
}

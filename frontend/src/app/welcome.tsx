import { router } from 'expo-router';
import { Eye, Lock, Scale, ShieldCheck, Sprout } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Badge, Button, Card, Row, Stack, T, ToneIcon } from '@/ui/core';
import { BetaCurve } from '@/ui/evidence';
import { CONTENT_MAX } from '@/ui/layout';
import { Logo } from '@/ui/Logo';

/** Landing screen for signed-out visitors. */
export default function Welcome() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.x4 }}>
      <View style={{ width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', paddingHorizontal: space.lg, gap: space.xl }}>
        <Row gap={space.sm}>
          <Logo size={30} />
          <T v="h3">Digital Mohalla</T>
        </Row>
        <Stack gap={space.md} style={{ marginTop: space.lg }}>
          <Badge label="Synthetic demo data only" tone="violet" />
          <T v="display" accessibilityRole="header">
            Borrow from your neighbours, with the evidence in plain sight.
          </T>
          <T v="body" color="text2">
            Lend a drill, borrow a deg for a dawat. Before every handover you see what the evidence says, how sure it is, and what
            would make it safer. Never a single score.
          </T>
        </Stack>
        <Card elevated>
          <Row justify="space-between" style={{ marginBottom: space.sm }}>
            <T v="h3">What a lender sees</T>
            <Badge label="Review recommended" icon={Eye} tone="saffron" />
          </Row>
          <BetaCurve mean={0.78} low={0.52} high={0.93} tone="saffron" height={110} />
        </Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {(
            [
              [ShieldCheck, 'green', 'Evidence, not scores', 'A range that shows how sure the estimate is, with plain reasons.'],
              [Sprout, 'sky', 'New is not negative', 'No history means "not enough history yet", never a red mark.'],
              [Scale, 'coral', 'People decide disputes', 'Moderators from your mohalla decide, always with a written reason.'],
              [Lock, 'violet', 'Approximate location only', 'Your exact location is checked once and never stored.'],
            ] as const
          ).map(([icon, tone, t, d]) => (
            <Card key={t} style={{ flexBasis: '46%', flexGrow: 1, gap: space.sm }}>
              <ToneIcon icon={icon} tone={tone} />
              <T v="h3">{t}</T>
              <T v="small" color="text2">
                {d}
              </T>
            </Card>
          ))}
        </View>
        <Stack gap={space.sm}>
          <Button label="Get started" block onPress={() => router.push('/register')} />
          <Button label="Log in" kind="secondary" block onPress={() => router.push('/login')} />
        </Stack>
        <View style={{ backgroundColor: c.surface2, borderRadius: radius.md, padding: space.md }}>
          <T v="xs" color="text2" center>
            FAST-NUCES final year project F26-188. Decision support, not a guarantee.
          </T>
        </View>
      </View>
    </ScrollView>
  );
}

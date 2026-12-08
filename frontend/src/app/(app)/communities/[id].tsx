import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { CircleCheck, Hourglass, KeyRound, Lock, MapPin, ScrollText, ShieldQuestion } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useCommunities, useJoin, useLocationChallenge, type JoinIn, type JoinOut } from '@/api/hooks';
import { LOCALITY, MEMBERSHIP } from '@/lib/copy';
import { space } from '@/theme/tokens';
import { Badge, Button, Card, Icon, Row, Stack, T, ToneIcon } from '@/ui/core';
import { Timeline } from '@/ui/data';
import { Field, FormError } from '@/ui/form';
import { Empty, ErrorView, Screen, Section, SkeletonList } from '@/ui/layout';

/** Each fix must be a fresh reading. By default expo-location's web code accepts any cached position
 *  (maximumAge Infinity) and its Android code one up to 2 s old, so fixes taken a second apart came
 *  back as the same reading and failed the server's "spread in time" / "frozen" checks (INCONCLUSIVE).
 *  maximumAge 0 (web) and timeInterval 0 (Android max update age) ask for a new reading each time. */
const FRESH_FIX = { accuracy: Location.Accuracy.High, timeInterval: 0, maximumAge: 0 } as Location.LocationOptions;
const MIN_GAP_MS = 2500; // three fixes then span more than the server's min_span_s (2 s)
const REPEAT_RETRIES = 3; // if a fix still repeats the previous timestamp, wait and read again
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** W9, W10, A3/A4: join a community. The app asks for a one-time challenge, takes a few fresh location
 *  fixes a few seconds apart and sends them once; they are never stored (NFR-PR-01). The server checks
 *  the challenge and that the fixes look like a real phone before the geofence rule (A11 hardening).
 *  An invitation code can stand in or add to it. The result is VERIFIED, INCONCLUSIVE or CONFLICTING;
 *  nothing is ever auto-rejected: unclear results go to a moderator. */
export default function JoinCommunity() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const list = useCommunities();
  const join = useJoin(id);
  const challenge = useLocationChallenge(id);
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'intro' | 'locating'>('intro');
  const [result, setResult] = useState<JoinOut | null>(null);
  const [usedLocation, setUsedLocation] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const cm = list.data?.find((x) => x.id === id);

  if (list.isLoading)
    return (
      <Screen>
        <SkeletonList n={3} />
      </Screen>
    );
  if (!cm) return <Screen>{<ErrorView error={list.error ?? new Error('Community not found.')} onRetry={list.refetch} />}</Screen>;

  const send = async (useLocation: boolean) => {
    setErr(null);
    const body: JoinIn = { invitation_code: code.trim() || null, permission_refused: false };
    setUsedLocation(useLocation);
    if (useLocation) {
      setStep('locating');
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!perm.granted) body.permission_refused = true;
        else {
          const ch = await challenge.mutateAsync().catch(() => null);
          const fixes: NonNullable<JoinIn['fixes']> = [];
          let prev: number | null = null;
          for (let i = 0; i < (ch?.min_fixes ?? 1); i++) {
            if (i > 0) await sleep(Math.max(ch?.interval_ms ?? 1000, MIN_GAP_MS));
            let pos = await Location.getCurrentPositionAsync(FRESH_FIX);
            for (let t = 0; prev !== null && pos.timestamp <= prev && t < REPEAT_RETRIES; t++) {
              await sleep(1000);
              pos = await Location.getCurrentPositionAsync(FRESH_FIX);
            }
            prev = pos.timestamp;
            fixes.push({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy_m: pos.coords.accuracy ?? 9999,
              mock_provider: !!pos.mocked,
              at: new Date(pos.timestamp).toISOString(),
            });
          }
          // Without a challenge (server unreachable for it) one fix is sent; a moderator then decides.
          if (ch) Object.assign(body, { challenge: ch.challenge, fixes });
          else body.fix = fixes[0];
        }
      } catch {
        body.permission_refused = true;
      }
    } else if (!body.invitation_code) {
      return setErr('Enter an invitation code, or use the location check.');
    } else body.permission_refused = true;
    join.mutate(body, {
      onSuccess: setResult,
      onError: (e) => {
        setStep('intro');
        setErr(e.message);
      },
    });
  };

  if (result) {
    const loc = LOCALITY[result.locality.outcome];
    const [mLabel, mTone] = MEMBERSHIP[result.status] ?? [result.status, 'neutral'];
    const approved = result.status === 'APPROVED';
    return (
      <Screen back={false}>
        <Empty
          icon={approved ? CircleCheck : result.locality.outcome === 'VERIFIED' ? Hourglass : ShieldQuestion}
          tone={approved ? 'green' : loc.tone}
          title={approved ? `Welcome to ${cm.name}` : loc.title}
          text={result.locality.message}
        />
        <Card>
          <Row justify="space-between" wrap gap={space.sm}>
            <T v="h3">Your membership</T>
            <Badge label={mLabel} tone={mTone} />
          </Row>
          <Row wrap gap={6} style={{ marginTop: space.sm }}>
            <Badge label={`Locality: ${result.locality.outcome.toLowerCase()}`} tone={loc.tone} />
            {result.locality.invitation_used ? <Badge label="Invitation used" icon={KeyRound} tone="green" /> : null}
          </Row>
          <T v="xs" color="text3" style={{ marginTop: space.md }}>
            {usedLocation ? 'Your location was checked once and not stored. Only the outcome is kept.' : 'No location was shared. Only the invitation was used.'}
          </T>
        </Card>
        {!approved ? (
          <Card style={{ marginTop: space.lg }}>
            <Timeline
              steps={[
                { state: 'done', title: 'Request to join sent' },
                { state: 'now', title: `A ${cm.name} moderator reviews it`, detail: 'Always with a written reason. Unclear location is never an automatic no.' },
                { state: 'todo', title: "You're told the result", detail: 'In your notifications' },
              ]}
            />
          </Card>
        ) : null}
        <Stack gap={space.sm} style={{ marginTop: space.xl }}>
          <Button label={approved ? 'Start borrowing' : 'Back to Community'} block onPress={() => router.replace(approved ? '/borrow' : '/community')} />
        </Stack>
      </Screen>
    );
  }

  return (
    <Screen title={cm.name} sub={`${cm.member_count} members · ${cm.join_policy === 'OPEN' ? 'open to join' : 'a moderator approves new members'}`} backFallback="/communities">
      <Stack gap={space.lg}>
        {cm.rules ? (
          <Card>
            <Row gap={space.sm} style={{ marginBottom: space.sm }}>
              <Icon as={ScrollText} />
              <T v="h3">Community rules</T>
            </Row>
            <T v="body">{cm.rules}</T>
          </Card>
        ) : null}

        <Section title="1. Location check" gap={space.md}>
          <Card style={{ gap: space.md }}>
            <Row gap={space.md} align="flex-start">
              <ToneIcon icon={MapPin} tone="green" />
              <View style={{ flex: 1, gap: 4 }}>
                <T v="smallStrong">Are you inside {cm.name}?</T>
                <T v="small" color="text2">
                  {cm.has_boundary
                    ? 'Your phone shares one location reading, checked against the community boundary, then discarded.'
                    : 'This community has no boundary set, so the location check will come back unclear and go to a moderator. An invitation helps.'}
                </T>
              </View>
            </Row>
            <Row gap={space.sm} align="flex-start">
              <Icon as={Lock} size={16} tone="violet" />
              <T v="xs" color="text2" style={{ flex: 1 }}>
                Never stored, never shown to anyone. No address and no CNIC are ever asked for.
              </T>
            </Row>
          </Card>
        </Section>

        <Section title="2. Invitation (optional)" gap={space.md}>
          <Field label="Invitation code" value={code} onChangeText={setCode} autoCapitalize="characters" help="From a neighbour who is already a member. Codes last 7 days." />
        </Section>

        <FormError>{err}</FormError>
        <Button label={step === 'locating' || join.isPending ? 'Checking…' : 'Check my location and join'} icon={MapPin} block loading={step === 'locating' || join.isPending} onPress={() => send(true)} />
        <Button label="Join with the invitation code only" kind="secondary" block disabled={!code.trim() || join.isPending} onPress={() => send(false)} />
        <T v="xs" color="text3" center>
          The result is one of three: confirmed, unclear, or conflicting. Unclear and conflicting results go to a moderator; nobody is rejected
          automatically.
        </T>
      </Stack>
    </Screen>
  );
}

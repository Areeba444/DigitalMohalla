import { CircleAlert, KeyRound, MapPin, UserCheck } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { ApiError } from '@/api/client';
import { useMembershipDecision, useMembershipQueue, type MembershipQueue } from '@/api/hooks';
import { LOCALITY, MEMBERSHIP } from '@/lib/copy';
import { ago } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Avatar, Badge, Button, Card, Row, Stack, T } from '@/ui/core';
import { ConsoleTabs } from '@/ui/ConsoleTabs';
import { useToast } from '@/ui/data';
import { Field, FormError, OptionCards } from '@/ui/form';
import { Empty, ErrorView, Screen, Sheet, SkeletonList } from '@/ui/layout';

type Kind = 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED' | 'REVERSED';

/** W11, A4: join requests for your community. Only coarse locality signals are shown, never a
 *  coordinate. Every decision needs a reason; a second decision on the same request is refused (409). */
export default function Members() {
  const q = useMembershipQueue();
  const decide = useMembershipDecision();
  const toast = useToast();
  const [sel, setSel] = useState<MembershipQueue | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [reason, setReason] = useState('');
  const forbidden = q.error instanceof ApiError && q.error.status === 403;
  const close = () => {
    setSel(null);
    setKind(null);
    setReason('');
    decide.reset();
  };
  const decided = sel && (sel.status === 'APPROVED' || sel.status === 'REJECTED');

  return (
    <Screen
      size="lg"
      console
      title="Join requests"
      sub="Decide who joins your mohalla. Unclear location is never an automatic no."
      scroll={false}
      backFallback="/console">
      <ConsoleTabs active="members" />
      {forbidden ? (
        <Empty icon={UserCheck} tone="neutral" title="For moderators only" text="You're not a moderator of any community." />
      ) : (
        <FlatList
          data={q.data ?? []}
          keyExtractor={(x) => x.membership_id}
          contentContainerStyle={{ gap: space.md, paddingBottom: space.xl }}
          onRefresh={q.refetch}
          refreshing={q.isRefetching}
          ListEmptyComponent={
            q.isLoading ? (
              <SkeletonList n={3} />
            ) : q.error ? (
              <ErrorView error={q.error} onRetry={q.refetch} />
            ) : (
              <Empty icon={UserCheck} tone="green" title="No join requests" text="New requests to join appear here." />
            )
          }
          renderItem={({ item: m }) => {
            const loc = LOCALITY[m.locality_outcome ?? ''];
            const [ml, mt] = MEMBERSHIP[m.status] ?? [m.status, 'neutral' as const];
            return (
              <Card onPress={() => setSel(m)} accessibilityLabel={`${m.applicant_name}, ${ml}`}>
                <Row gap={space.md} align="flex-start">
                  <Avatar name={m.applicant_name} size={44} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <Row justify="space-between" gap={space.sm}>
                      <T v="h3" style={{ flex: 1 }}>
                        {m.applicant_name}
                      </T>
                      <Badge label={ml} tone={mt} />
                    </Row>
                    <T v="xs" color="text2">
                      {m.community_name} · asked {ago(m.requested_at)}
                    </T>
                    <Row wrap gap={6}>
                      <Badge label={`Locality: ${(m.locality_outcome ?? 'none').toLowerCase()}`} icon={MapPin} tone={loc?.tone ?? 'neutral'} />
                      {m.invitation_used ? <Badge label="Invitation" icon={KeyRound} tone="green" /> : null}
                      {m.permission_refused ? <Badge label="Location not shared" tone="neutral" /> : null}
                      {m.mock_provider_detected ? <Badge label="Mock location app" icon={CircleAlert} tone="coral" /> : null}
                      {m.duplicate_suspected ? <Badge label="Possible duplicate account" icon={CircleAlert} tone="coral" /> : null}
                      {m.boundary_signal ? <Badge label={m.boundary_signal.replace(/_/g, ' ').toLowerCase()} outline /> : null}
                    </Row>
                  </View>
                </Row>
              </Card>
            );
          }}
        />
      )}
      <Sheet open={!!sel} onClose={close} title={sel ? `${sel.applicant_name}` : ''}>
        {sel ? (
          <Stack gap={space.md}>
            <T v="small" color="text2">
              Signals are a guide, not a verdict. A mock-location flag or a possible duplicate is a reason to look closer, not proof.
            </T>
            <OptionCards<Kind>
              label="Decision"
              columns={1}
              value={kind}
              onChange={setKind}
              options={
                decided
                  ? [
                      {
                        key: 'REVERSED',
                        title: 'Reverse the earlier decision',
                        sub: 'Both decisions stay in the audit log',
                      },
                    ]
                  : [
                      {
                        key: 'APPROVED',
                        title: 'Approve',
                        sub: 'They can borrow and lend in this community',
                      },
                      {
                        key: 'INFO_REQUESTED',
                        title: 'Ask for more',
                        sub: 'For example, an invitation from a member',
                      },
                      {
                        key: 'REJECTED',
                        title: 'Reject',
                        sub: 'They are told the outcome and the reason',
                      },
                    ]
              }
            />
            <Field label="Reason (required)" value={reason} onChangeText={setReason} multiline max={500} />
            <FormError>{decide.error?.message}</FormError>
            <Button
              label="Record decision"
              block
              disabled={!kind || reason.trim().length < 5}
              loading={decide.isPending}
              onPress={() =>
                kind &&
                decide.mutate(
                  {
                    id: sel.membership_id,
                    body: { kind, reason: reason.trim() },
                  },
                  {
                    onSuccess: (r) => (toast(`Recorded: ${(MEMBERSHIP[r.status]?.[0] ?? r.status).toLowerCase()}`), close()),
                  },
                )
              }
            />
          </Stack>
        ) : null}
      </Sheet>
    </Screen>
  );
}

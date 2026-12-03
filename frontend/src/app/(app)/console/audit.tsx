import { Eye, ScrollText, ShieldAlert, ShieldCheck, ShieldOff, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { ApiError } from '@/api/client';
import { useAudit, useUnmask, type AuditEntry, type AuditFilters } from '@/api/hooks';
import { stamp } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Badge, Button, Card, Icon, KV, Row, Stack, T, ToneIcon } from '@/ui/core';
import { ConsoleTabs } from '@/ui/ConsoleTabs';
import { useToast } from '@/ui/data';
import { Chips, Field, FormError } from '@/ui/form';
import { Empty, ErrorView, Screen, Sheet, SkeletonList } from '@/ui/layout';

const PAGE = 30;
const show = (v: unknown) => (v == null ? '—' : typeof v === 'string' ? v : JSON.stringify(v));

/** W21, I6, M-05: the tamper-evident audit log. Identities are masked by default; unmasking needs
 *  a purpose and is itself logged. Each row's hash is re-checked on read. */
export default function Audit() {
  const [result, setResult] = useState<'SUCCESS' | 'REJECTED' | null>(null);
  const [action, setAction] = useState('');
  const [actor, setActor] = useState('');
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<AuditEntry | null>(null);
  const [purpose, setPurpose] = useState('');
  const f: AuditFilters = {
    result,
    action: action.trim() || null,
    actor: actor.trim() || null,
    limit: PAGE,
    offset,
  };
  const q = useAudit(f);
  const resetFilters = () => {
    setResult(null);
    setAction('');
    setActor('');
    setOffset(0);
  };
  const unmask = useUnmask();
  const toast = useToast();
  const forbidden = q.error instanceof ApiError && q.error.status === 403;
  const page = q.data;

  return (
    <Screen
      size="lg"
      console
      title="Audit log"
      sub="Every decision, rejected command and data view, hash-chained."
      scroll={false}
      backFallback="/console">
      <ConsoleTabs active="audit" />
      {forbidden ? (
        <Empty icon={ShieldOff} tone="neutral" title="For platform admins" text="The full audit log is only open to admins." />
      ) : (
        <FlatList
          data={page?.entries ?? []}
          keyExtractor={(e) => `${e.source}-${e.id}`}
          contentContainerStyle={{ gap: space.sm, paddingBottom: space.xl }}
          onRefresh={q.refetch}
          refreshing={q.isRefetching}
          ListHeaderComponent={
            <Stack gap={space.md} style={{ marginBottom: space.sm }}>
              {page && page.tampered > 0 ? (
                <Card tone="coral">
                  <Row gap={space.md} align="flex-start">
                    <ToneIcon icon={ShieldAlert} tone="coral" />
                    <T v="small" style={{ flex: 1 }}>
                      {page.tampered} entr
                      {page.tampered === 1 ? 'y fails' : 'ies fail'} the hash check on this page. The record may have been changed outside the app.
                    </T>
                  </Row>
                </Card>
              ) : page ? (
                <Badge label="Every entry on this page passes the hash check" icon={ShieldCheck} tone="green" />
              ) : null}
              {page?.concentration.length ? (
                <Card tone="saffron" style={{ gap: space.sm }}>
                  <Row gap={space.sm}>
                    <Icon as={TriangleAlert} tone="saffron" />
                    <T v="smallStrong">Decision concentration</T>
                  </Row>
                  {page.concentration.map((x) => (
                    <T key={`${x.moderator}${x.member}`} v="small">
                      {x.moderator} → {x.member}: {x.decisions} decisions ({Math.round(x.share * 100)}%)
                    </T>
                  ))}
                  <T v="xs" color="text2">
                    One moderator deciding most cases about one member is worth a second look. It's a prompt, not a finding.
                  </T>
                </Card>
              ) : null}
              <Chips
                label="Result"
                value={result}
                onChange={(k) => (setResult(k), setOffset(0))}
                options={[
                  ['SUCCESS', 'Succeeded'],
                  ['REJECTED', 'Rejected'],
                ]}
              />
              <Row gap={space.sm}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Action"
                    value={action}
                    onChangeText={(t) => (setAction(t), setOffset(0))}
                    autoCapitalize="none"
                    placeholder="e.g. decision"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Actor" value={actor} onChangeText={(t) => (setActor(t), setOffset(0))} autoCapitalize="none" />
                </View>
              </Row>
            </Stack>
          }
          ListEmptyComponent={
            q.isLoading ? (
              <SkeletonList n={5} h={72} />
            ) : q.error ? (
              <ErrorView error={q.error} onRetry={q.refetch} />
          ) : (
            <Empty
              icon={ScrollText}
              title="No entries"
              text="Nothing matches these filters."
              action={<Button label="Clear filters" kind="secondary" onPress={resetFilters} />}
            />
          )
          }
          renderItem={({ item: e }) => (
            <Card onPress={() => setOpen(e)} pad={space.md} accessibilityLabel={`${e.action}, ${e.outcome}, ${stamp(e.occurred_at)}`}>
              <Row justify="space-between" gap={space.sm}>
                <T v="smallStrong" style={{ flex: 1 }} numberOfLines={1}>
                  {e.action}
                </T>
                <Badge label={e.outcome.toLowerCase()} tone={e.outcome === 'REJECTED' ? 'coral' : 'green'} />
              </Row>
              <T v="small" color="text2" numberOfLines={2} style={{ marginTop: 2 }}>
                {e.summary}
              </T>
              <Row justify="space-between" style={{ marginTop: 6 }}>
                <T v="xs" color="text3">
                  {stamp(e.occurred_at)} · {e.category}
                </T>
                <Row gap={6}>
                  {e.masked ? <Badge label="Masked" tone="neutral" /> : null}
                  {!e.hash_valid ? <Badge label="Hash mismatch" tone="coral" /> : null}
                </Row>
              </Row>
            </Card>
          )}
          ListFooterComponent={
            page ? (
              <Row justify="space-between" style={{ marginTop: space.sm }}>
                <Button label="Newer" kind="secondary" size="sm" disabled={offset === 0} onPress={() => setOffset(Math.max(0, offset - PAGE))} />
                <T v="xs" color="text2">
                  {offset + 1}–{offset + page.entries.length}
                </T>
                <Button label="Older" kind="secondary" size="sm" disabled={page.entries.length < PAGE} onPress={() => setOffset(offset + PAGE)} />
              </Row>
            ) : null
          }
        />
      )}
      <Sheet open={!!open} onClose={() => (setOpen(null), setPurpose(''), unmask.reset())} title={open?.action ?? ''}>
        {open ? (
          <Stack gap={space.md}>
            <KV
              rows={[
                ['When', stamp(open.occurred_at)],
                ['Actor', open.actor ?? '—'],
                ['Authorisation', open.authorisation],
                ['Target', `${open.target_type} · ${open.target_id}`],
                ['Outcome', open.outcome],
                ['Hash', open.hash_valid ? 'Valid' : 'Mismatch'],
                ['Before', show(open.previous_value)],
                ['After', show(open.new_value)],
                ...(open.reason ? ([['Reason', open.reason]] as [string, string][]) : []),
              ]}
            />
            {open.masked ? (
              <Card tone="muted" style={{ gap: space.sm }}>
                <Row gap={space.sm}>
                  <Icon as={Eye} />
                  <T v="smallStrong">Unmask identities</T>
                </Row>
                <Field
                  label="Purpose"
                  value={purpose}
                  onChangeText={setPurpose}
                  multiline
                  help="At least 10 characters. Your unmasking is itself written to the log."
                />
                <FormError>{unmask.error?.message}</FormError>
                <Button
                  label="Unmask this entry"
                  block
                  disabled={purpose.trim().length < 10}
                  loading={unmask.isPending}
                  onPress={() =>
                    unmask.mutate(
                      {
                        source: open.source as 'event' | 'audit',
                        id: open.id,
                        purpose: purpose.trim(),
                      },
                      {
                        onSuccess: (e) => (setOpen(e), setPurpose(''), toast('Unmasked. This view is logged.')),
                      },
                    )
                  }
                />
              </Card>
            ) : null}
          </Stack>
        ) : null}
      </Sheet>
    </Screen>
  );
}

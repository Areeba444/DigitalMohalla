/** Pieces shared by the loan screens: condition reports, the event timeline, the item header. */
import { Camera, CircleCheck, CircleX, TriangleAlert, Wallet } from 'lucide-react-native';
import { View } from 'react-native';

import type { EventRow, Report } from '@/api/hooks';
import { CHECKS } from '@/lib/checklist';
import { eventLabel } from '@/lib/copy';
import { firstName, stamp } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { Badge, Card, Icon, Row, Stack, T } from './core';
import { ItemArt, Timeline, type Step } from './data';

export function ItemHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <Card pad={space.md}>
      <Row gap={space.md}>
        <ItemArt title={title} size={52} />
        <Stack gap={2} style={{ flex: 1 }}>
          <T v="h3" numberOfLines={2}>
            {title}
          </T>
          <T v="small" color="text2">
            {sub}
          </T>
        </Stack>
      </Row>
    </Card>
  );
}

/** Checklist entries may be booleans or text; show each as a ticked or flagged line. */
export function checklistLines(checklist: unknown): [string, boolean, string | null][] {
  if (!checklist || typeof checklist !== 'object') return [];
  const known = Object.fromEntries(CHECKS);
  return Object.entries(checklist as Record<string, unknown>).map(([k, v]) => {
    const label = known[k] ?? k.replace(/_/g, ' ').replace(/^\w/, (m) => m.toUpperCase());
    if (typeof v === 'boolean') return [label, v, null];
    if (typeof v === 'string') return [label, !/changed|damag|missing|no$/i.test(v), v];
    return [label, !!v, null];
  });
}

export function ReportCard({ r, who }: { r: Report; who: string }) {
  const { c } = useTheme();
  const lines = checklistLines(r.checklist);
  return (
    <Card>
      <Row justify="space-between" wrap gap={space.sm} style={{ marginBottom: space.sm }}>
        <T v="h3" style={{ flex: 1 }}>
          {who === 'Your' ? 'Your' : `${firstName(who)}'s`} {r.phase === 'HANDOVER' ? 'handover' : 'return'} {r.reporter_role === 'LENDER' ? 'checklist' : 'confirmation'}
        </T>
        <Badge label={r.condition_agreed ? 'Matches' : 'Disagreement recorded'} tone={r.condition_agreed ? 'green' : 'coral'} icon={r.condition_agreed ? CircleCheck : TriangleAlert} />
      </Row>
      <T v="xs" color="text3">
        {stamp(r.created_at)}
      </T>
      {lines.length ? (
        <View style={{ marginTop: space.sm }}>
          {lines.map(([l, ok, v]) => (
            <Row key={l} gap={space.sm} style={{ paddingVertical: 5 }} align="flex-start">
              <Icon as={ok ? CircleCheck : CircleX} size={18} tone={ok ? 'green' : 'coral'} />
              <T v="small" style={{ flex: 1 }}>
                {l}
                {v && v !== 'true' ? `: ${v}` : ''}
              </T>
            </Row>
          ))}
        </View>
      ) : null}
      <Row wrap gap={space.sm} style={{ marginTop: space.sm }}>
        {r.deposit_received != null ? <Badge label={r.deposit_received ? 'Deposit recorded' : 'No deposit recorded'} icon={Wallet} tone={r.deposit_received ? 'green' : 'neutral'} /> : null}
        <Badge label={`${r.photos ?? 0} photo${r.photos === 1 ? '' : 's'}`} icon={Camera} tone="neutral" />
        {r.reduced_evidence ? <Badge label="Reduced evidence: no photos" tone="saffron" /> : null}
      </Row>
      {r.notes ? (
        <View style={{ marginTop: space.md, padding: space.md, borderRadius: 12, backgroundColor: c.surface2 }}>
          <T v="small">
            <T v="smallStrong">Note: </T>“{r.notes}”
          </T>
        </View>
      ) : null}
    </Card>
  );
}

/** The loan's real event log (GET /transactions/{id}/events), oldest first. */
export function EventTimeline({ events, next }: { events: EventRow[]; next?: Step[] }) {
  const steps: Step[] = [...events]
    .sort((a, b) => a.stream_seq - b.stream_seq)
    .map((e) => ({
      state: ['dispute_opened', 'no_show', 'request_declined', 'request_expired'].includes(e.event_type) ? 'alert' : 'done',
      title: eventLabel(e.event_type),
      detail: stamp(e.occurred_at),
      code: e.event_type,
    }));
  return <Timeline steps={[...steps, ...(next ?? [])]} />;
}

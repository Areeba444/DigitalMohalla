import { useLocalSearchParams } from 'expo-router';
import { Gavel, MessageSquareText, RotateCcw, Scale } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useAppealDecision, useCase, useDecide, useInformationRequest, useReversal, type DecisionIn } from '@/api/hooks';
import { caseStatus, DISPUTE_REASON, HOLD, safeguardText, TRIGGER } from '@/lib/copy';
import { periodText, stamp } from '@/lib/format';
import { caseCode, decisionOptions, disputeStage, possessionOptions, priorityLabel } from '@/lib/moderation';
import { space } from '@/theme/tokens';
import { Badge, Button, Card, KV, Row, Stack, Status, T } from '@/ui/core';
import { Countdown, useToast } from '@/ui/data';
import { EvidencePanel } from '@/ui/evidence';
import { Field, FormError, OptionCards, Segmented } from '@/ui/form';
import { ErrorView, Screen, Section, Sheet, SkeletonList } from '@/ui/layout';
import { EventTimeline, ReportCard } from '@/ui/loan';

/** W7, W19, W20: one case for a moderator. Names are shown here (ModeratorCaseOut), never in the queue.
 *  Only decisions that fit the case's stage are offered; the server refuses the others too. */
export default function ModCase() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useCase(id);
  const decide = useDecide();
  const ask = useInformationRequest();
  const appealDecision = useAppealDecision();
  const reversal = useReversal();
  const toast = useToast();
  const [sheet, setSheet] = useState<null | 'decide' | 'ask' | 'appeal' | { reverse: string }>(null);
  const [opt, setOpt] = useState<string | null>(null);
  const [poss, setPoss] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [safeguards, setSafeguards] = useState('');
  const [to, setTo] = useState<'BORROWER' | 'LENDER' | 'BOTH'>('BOTH');
  const [question, setQuestion] = useState('');
  const [appealResult, setAppealResult] = useState<'UPHELD' | 'OVERTURNED'>('UPHELD');

  if (q.isLoading)
    return (
      <Screen size="lg" console backFallback="/console">
        <SkeletonList n={3} h={140} />
      </Screen>
    );
  const d = q.data;
  if (!d)
    return (
      <Screen size="lg" console backFallback="/console">
        {<ErrorView error={q.error} onRetry={q.refetch} />}
      </Screen>
    );

  const c = d.case;
  const t = TRIGGER[c.trigger_type] ?? TRIGGER.DISPUTE;
  const [sl, st] = caseStatus(c.status);
  const openCase = c.status === 'OPEN' || c.status === 'AWAITING_INFORMATION';
  const options = openCase ? decisionOptions(d.state, d.hold_reason) : [];
  const isDispute = d.state === 'DISPUTED';
  const stage = disputeStage(d.events);
  const possessions = isDispute ? possessionOptions(stage) : [];
  const chosen = options.find((o) => o.key === opt);
  const what = c.trigger_type === 'DISPUTE' ? (DISPUTE_REASON[c.dispute_reason ?? '']?.label ?? 'Dispute') : (HOLD[d.hold_reason ?? ''] ?? t.label);
  const reset = () => {
    setSheet(null);
    setReason('');
    setOpt(null);
    setPoss(null);
    setSafeguards('');
    setQuestion('');
  };

  const submitDecision = () => {
    if (!chosen) return;
    const body: DecisionIn = {
      kind: chosen.kind,
      reason: reason.trim(),
      at_fault: chosen.at_fault ?? null,
      possession: isDispute ? (poss as DecisionIn['possession']) : null,
      safeguards:
        chosen.kind === 'SAFEGUARDS_IMPOSED'
          ? safeguards
              .split(/\n|,/)
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
    };
    decide.mutate({ caseId: c.id, body }, { onSuccess: () => (toast('Decision recorded'), reset()) });
  };
  const decisionReady =
    !!chosen && reason.trim().length >= 10 && (!isDispute || !!poss) && (chosen.kind !== 'SAFEGUARDS_IMPOSED' || !!safeguards.trim());

  return (
    <Screen
      size="lg"
      console
      backFallback="/console"
      eyebrow={<Badge label={`${caseCode({ id: c.id, trigger_type: c.trigger_type })} · ${t.label}`} icon={t.icon} tone={t.tone} />}
      title={`${what}: ${d.item_title}`}
      sub={`${d.borrower_name} borrowing from ${d.lender_name} · ${periodText(d.requested_period, { backBy: false })}`}
      right={<Status label={sl} tone={st} />}
      onRefresh={q.refetch}
      refreshing={q.isRefetching}
      asideHead={
        <Card>
          <KV
            rows={[
              ['Priority', `${priorityLabel(c.priority)} (from the case type)`],
              ['Loan state', d.state ?? '—'],
              ['Opened', stamp(c.opened_at)],
              ...(c.raised_by_role ? ([['Raised by', c.raised_by_role.toLowerCase()]] as [string, string][]) : []),
              ...(c.closed_at ? ([['Closed', stamp(c.closed_at)]] as [string, string][]) : []),
            ]}
          />
          {c.reason ? (
            <T v="body" style={{ marginTop: space.md }}>
              “{c.reason}”
            </T>
          ) : null}
        </Card>
      }
      footerTitle={openCase || c.status === 'APPEALED' ? 'Your decision' : undefined}
      footerNote={openCase ? 'Every decision needs a written reason. Either side can appeal within 7 days.' : undefined}
      footer={
        openCase || c.status === 'APPEALED' ? (
          <Stack gap={space.sm}>
            {c.status === 'APPEALED' ? <Button label="Decide the appeal" icon={Gavel} block onPress={() => setSheet('appeal')} /> : null}
            {options.length ? <Button label="Decide" icon={Gavel} block onPress={() => setSheet('decide')} /> : null}
            {openCase && isDispute ? (
              <Button label="Ask for information" icon={MessageSquareText} kind="secondary" block onPress={() => setSheet('ask')} />
            ) : null}
          </Stack>
        ) : undefined
      }>
      <Stack gap={space.lg}>
        {d.information_request && openCase ? (
          <Card tone="sky" style={{ gap: space.sm }}>
            <Row justify="space-between" wrap gap={space.sm}>
              <T v="h3">Asked {d.information_request.to.toLowerCase()}</T>
              <Countdown until={d.information_request.deadline} />
            </Row>
            <T v="body">“{d.information_request.question}”</T>
          </Card>
        ) : null}

        {(d.statements ?? []).length ? (
          <Section title="Statements" gap={space.sm}>
            {(d.statements ?? []).map((s) => (
              <Card key={s.id}>
                <Row justify="space-between">
                  <T v="smallStrong">
                    {s.author_name} · {s.author_role.toLowerCase()}
                  </T>
                  <T v="xs" color="text3">
                    {stamp(s.created_at)}
                  </T>
                </Row>
                <T v="body" style={{ marginTop: space.sm }}>
                  {s.statement}
                </T>
              </Card>
            ))}
          </Section>
        ) : null}

        {d.decisions.length ? (
          <Section title="Decisions" gap={space.sm}>
            {d.decisions.map((x) => (
              <Card key={x.id} style={{ gap: space.sm }}>
                <Row justify="space-between" wrap gap={space.sm}>
                  <Badge
                    label={x.kind.replace(/_/g, ' ').toLowerCase()}
                    tone={x.kind === 'REVERSAL' ? 'coral' : x.kind.startsWith('APPEAL') ? 'violet' : 'green'}
                    icon={Scale}
                  />
                  <T v="xs" color="text3">
                    {x.decider_role.toLowerCase()} · {stamp(x.decided_at)}
                  </T>
                </Row>
                <T v="body">“{x.reason}”</T>
                {(x.safeguards ?? []).length ? (
                  <T v="small" color="text2">
                    Safeguards: {(x.safeguards ?? []).map(safeguardText).join(', ')}
                  </T>
                ) : null}
                {x.kind !== 'REVERSAL' ? (
                  <Button label="Reverse this decision" icon={RotateCcw} kind="ghost" size="sm" onPress={() => setSheet({ reverse: x.id })} />
                ) : null}
              </Card>
            ))}
          </Section>
        ) : null}

        {d.assessment ? (
          <Section title="Evidence at the time" gap={space.sm}>
            <EvidencePanel a={d.assessment} name={d.borrower_name.split(' ')[0]} moderator />
          </Section>
        ) : null}

        {d.reports.length ? (
          <Section title="Condition reports" gap={space.sm}>
            {d.reports.map((r, i) => (
              <ReportCard key={i} r={r} who={r.reporter_role === 'LENDER' ? d.lender_name : d.borrower_name} />
            ))}
          </Section>
        ) : null}

        <Section title="Loan events" gap={space.sm}>
          <Card>
            <EventTimeline events={d.events} />
          </Card>
        </Section>
        <T v="xs" color="text3" center>
          Every decision, question and view of this case is written to the tamper-evident audit log.
        </T>
      </Stack>

      <Sheet open={sheet === 'decide'} onClose={reset} title="Decide this case">
        <OptionCards
          label="Decision"
          columns={1}
          value={opt}
          onChange={setOpt}
          options={options.map((o) => ({
            key: o.key,
            title: o.label,
            sub: o.help,
          }))}
        />
        {isDispute ? (
          <View style={{ gap: space.sm }}>
            <T v="label">Where is the item now?</T>
            <OptionCards
              label="Where is the item now?"
              columns={1}
              value={poss}
              onChange={setPoss}
              options={possessions.map((p) => ({
                key: p.value,
                title: p.label,
                sub: p.description,
              }))}
            />
            <T v="xs" color="text3">
              Only what fits the stage the dispute was raised from ({stage?.toLowerCase().replace('_', ' ') ?? 'unknown'}).
            </T>
          </View>
        ) : null}
        {chosen?.kind === 'SAFEGUARDS_IMPOSED' ? (
          <Field label="Safeguards" value={safeguards} onChangeText={setSafeguards} multiline help="One per line. The lender sees them." />
        ) : null}
        <Field
          label="Reason (required)"
          value={reason}
          onChangeText={setReason}
          multiline
          max={1000}
          help="Both parties see it. At least a sentence."
        />
        <FormError>{decide.error?.message}</FormError>
        <Button label="Record decision" block disabled={!decisionReady} loading={decide.isPending} onPress={submitDecision} />
      </Sheet>

      <Sheet open={sheet === 'ask'} onClose={reset} title="Ask for information">
        <Segmented
          label="Ask"
          value={to}
          onChange={setTo}
          options={[
            ['BORROWER', d.borrower_name.split(' ')[0]],
            ['LENDER', d.lender_name.split(' ')[0]],
            ['BOTH', 'Both'],
          ]}
        />
        <Field
          label="Question"
          value={question}
          onChangeText={setQuestion}
          multiline
          max={1000}
          help="They have 72 hours to reply. With no reply, the case goes ahead with what's there."
        />
        <FormError>{ask.error?.message}</FormError>
        <Button
          label="Send question"
          block
          disabled={question.trim().length < 5}
          loading={ask.isPending}
          onPress={() =>
            ask.mutate({ caseId: c.id, body: { to, question: question.trim() } }, { onSuccess: () => (toast('Question sent'), reset()) })
          }
        />
      </Sheet>

      <Sheet open={sheet === 'appeal'} onClose={reset} title="Decide the appeal">
        <T v="body" color="text2">
          You must not have made the first decision; the server checks this. Both decisions stay in the log.
        </T>
        <Segmented
          label="Result"
          value={appealResult}
          onChange={setAppealResult}
          options={[
            ['UPHELD', 'Uphold'],
            ['OVERTURNED', 'Overturn'],
          ]}
        />
        <Field label="Reason (required)" value={reason} onChangeText={setReason} multiline max={1000} />
        <FormError>{appealDecision.error?.message}</FormError>
        <Button
          label={appealResult === 'UPHELD' ? 'Uphold the decision' : 'Overturn the decision'}
          block
          disabled={reason.trim().length < 10}
          loading={appealDecision.isPending}
          onPress={() =>
            appealDecision.mutate(
              {
                caseId: c.id,
                body: { result: appealResult, reason: reason.trim() },
              },
              {
                onSuccess: (r) => (
                  toast(r.flagged_outcomes ? `Appeal decided · ${r.flagged_outcomes} outcome(s) flagged` : 'Appeal decided'),
                  reset()
                ),
              },
            )
          }
        />
      </Sheet>

      <Sheet open={typeof sheet === 'object' && sheet !== null} onClose={reset} title="Reverse this decision?">
        <T v="body" color="text2">
          The original decision stays in the log; the evidence it produced is flagged and stops counting. The loan itself is never rewound.
        </T>
        <Field label="Reason (required)" value={reason} onChangeText={setReason} multiline max={1000} />
        <FormError>{reversal.error?.message}</FormError>
        <Button
          label="Reverse decision"
          kind="danger"
          block
          disabled={reason.trim().length < 10}
          loading={reversal.isPending}
          onPress={() =>
            typeof sheet === 'object' &&
            sheet &&
            reversal.mutate(
              { caseId: sheet.reverse, body: { reason: reason.trim() } },
              {
                onSuccess: (r) => (toast(`Reversed · ${r.flagged_outcomes} outcome(s) flagged`), reset()),
              },
            )
          }
        />
      </Sheet>
    </Screen>
  );
}

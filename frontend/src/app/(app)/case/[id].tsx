import { router, useLocalSearchParams } from 'expo-router';
import { Eye, Lock, MessageSquareText, RotateCcw, Scale } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useAppeal, useDispute, useLoanCommand, useNotifications, useStatement } from '@/api/hooks';
import { caseStatus, DISPUTE_REASON, HOLD } from '@/lib/copy';
import { firstName, periodText, stamp } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Avatar, Badge, Button, Card, Row, Stack, Status, T, ToneIcon } from '@/ui/core';
import { Countdown, useToast } from '@/ui/data';
import { Field, FormError } from '@/ui/form';
import { Empty, ErrorView, Screen, Section, Sheet, SkeletonList } from '@/ui/layout';
import { EventTimeline, ReportCard } from '@/ui/loan';

const APPEAL_DAYS = 7; // engine config moderation_i4.appeal_window_days

/** A party's view of a dispute (GET /transactions/{id}/dispute): progress, the moderator's question
 *  and the reply (W18), statements, withdrawal, and the decision with an appeal (W20). */
export default function CaseView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useDispute(id);
  const inbox = useNotifications();
  const cmd = useLoanCommand(id);
  const statement = useStatement(id);
  const appeal = useAppeal(id);
  const toast = useToast();
  const [reply, setReply] = useState('');
  const [why, setWhy] = useState('');
  const [withdraw, setWithdraw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (q.isLoading)
    return (
      <Screen size="lg" backFallback="/activity">
        <SkeletonList n={3} />
      </Screen>
    );
  const d = q.data;
  if (!d)
    return (
      <Screen size="lg" backFallback="/activity">
        {q.error && 'status' in q.error && (q.error as { status: number }).status === 404 ? (
          <Empty
            icon={Scale}
            tone="neutral"
            title="No case for this loan"
            text="Nothing has been reported about it."
            action={<Button label="Back to the loan" onPress={() => router.replace(`/request/${id}`)} />}
          />
        ) : (
          <ErrorView error={q.error} onRetry={q.refetch} />
        )}
      </Screen>
    );

  const c = d.case;
  const [stLabel, stTone] = caseStatus(c.status);
  const mine = d.your_role ?? '';
  const other = firstName(mine === 'LENDER' ? d.borrower_name : d.lender_name);
  const raisedByMe = c.raised_by_role === mine;
  const ir = d.information_request;
  const openCase = c.status === 'OPEN' || c.status === 'AWAITING_INFORMATION';
  // A question is open for me until its deadline, unless I've already answered it.
  const askedAt = ir ? new Date(ir.deadline).getTime() - 72 * 3_600_000 : 0;
  const answered = (d.statements ?? []).some((s) => s.author_role === mine && new Date(s.created_at).getTime() >= askedAt);
  const askedMe = openCase && !!ir && (ir.to === 'BOTH' || ir.to === mine) && new Date(ir.deadline) > new Date() && !answered;
  const decided = c.status === 'DECIDED' || c.status === 'CLOSED';
  const closedAt = c.closed_at ? new Date(c.closed_at) : null;
  const appealUntil = closedAt ? new Date(closedAt.getTime() + APPEAL_DAYS * 86_400_000) : null;
  // Decision notices for this loan, newest first. Appeal and reversal notices carry the reason.
  const notes = (inbox.data?.notifications ?? [])
    .filter((n) => String((n.payload as Record<string, unknown>).transaction_id ?? '') === id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const appealDone = notes.some((n) => n.type === 'appeal_upheld' || n.type === 'appeal_overturned');
  const canAppeal = decided && !appealDone && !!appealUntil && appealUntil > new Date();
  const decisionNote = notes.find((n) => ['dispute_resolved', 'appeal_upheld', 'appeal_overturned', 'decision_reversed'].includes(n.type));
  const decisionReason = decisionNote ? String((decisionNote.payload as Record<string, unknown>).reason ?? '') : '';
  const what = c.trigger_type === 'DISPUTE' ? (DISPUTE_REASON[c.dispute_reason ?? '']?.label ?? 'Dispute') : (HOLD[c.hold_reason ?? ''] ?? 'Review');

  const run = async (fn: () => Promise<unknown>, ok: string, after?: () => void) => {
    setErr(null);
    setBusy(true);
    try {
      await fn();
      toast(ok);
      after?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      size="lg"
      backFallback="/activity"
      backLabel="Activity"
      aside={
        <View style={{ gap: space.md }}>
          {!decided ? (
            <Card tone="muted">
              <Row gap={space.md} align="flex-start">
                <ToneIcon icon={Lock} tone="saffron" size={34} />
                <View style={{ flex: 1 }}>
                  <T v="smallStrong">Loan paused</T>
                  <T v="xs" color="text2">
                    Nothing moves forward until a decision with a written reason.
                  </T>
                </View>
              </Row>
            </Card>
          ) : null}
          <Card>
            <T v="smallStrong">Who can see this</T>
            <T v="xs" color="text2" style={{ marginTop: 4 }}>
              Both of you and your community's moderators. A moderator who is part of the loan can't decide it.
            </T>
          </Card>
        </View>
      }
      eyebrow={<Badge label={`Case · ${what}`} tone="coral" icon={Scale} />}
      title={raisedByMe ? `You reported: ${what.toLowerCase()}` : `${other} reported a problem`}
      sub={`${d.item_title} · ${periodText(d.requested_period, { backBy: false })}`}
      right={<Status label={stLabel} tone={stTone} />}
      onRefresh={q.refetch}
      refreshing={q.isRefetching}>
      <Stack gap={space.lg}>
        {askedMe && ir ? (
          <Card style={{ gap: space.md, borderWidth: 1.5 }}>
            <Row justify="space-between" wrap gap={space.sm}>
              <Row gap={space.sm}>
                <Avatar name="Moderator" size={32} tone="violet" />
                <T v="h3">A moderator asked you</T>
              </Row>
              <Countdown until={ir.deadline} />
            </Row>
            <T v="body">“{ir.question}”</T>
            <T v="xs" color="saffron">
              Reply by {stamp(ir.deadline)}. With no reply, the case goes ahead with what's there.
            </T>
            <Field label="Your statement" value={reply} onChangeText={setReply} multiline max={2000} />
            <FormError>{statement.error?.message}</FormError>
            <Button
              label="Send statement"
              block
              disabled={!reply.trim()}
              loading={statement.isPending}
              onPress={() =>
                statement.mutate({ caseId: c.id, statement: reply.trim() }, { onSuccess: () => (setReply(''), toast('Statement sent')) })
              }
            />
          </Card>
        ) : null}

        {decided ? (
          <Card tone="green" style={{ gap: space.sm }}>
            <Row gap={space.md}>
              <ToneIcon icon={Scale} tone="green" />
              <View style={{ flex: 1 }}>
                <T v="h3">The moderator decided</T>
                {closedAt ? (
                  <T v="xs" color="text2">
                    {stamp(closedAt.toISOString())} · recorded in the audit log
                  </T>
                ) : null}
              </View>
            </Row>
            {decisionReason ? (
              <T v="body">“{decisionReason}”</T>
            ) : (
              <T v="small" color="text2">
                It was made with a written reason, kept in the case record. If you disagree, you can appeal below.
              </T>
            )}
          </Card>
        ) : null}

        {c.status === 'APPEALED' ? (
          <Card tone="violet">
            <T v="h3">Appeal under review</T>
            <T v="small" color="text2" style={{ marginTop: 4 }}>
              A second moderator, who wasn't part of the first decision, upholds or overturns it. Both decisions stay in the log.
            </T>
          </Card>
        ) : null}

        {canAppeal ? (
          <Card style={{ gap: space.md }}>
            <Row justify="space-between" wrap gap={space.sm}>
              <T v="h3">Appeal to a second moderator</T>
              {appealUntil ? <Countdown until={appealUntil.toISOString()} /> : null}
            </Row>
            <T v="small" color="text2">
              One appeal per case, within {APPEAL_DAYS} days. If it's overturned, the loan's outcome is re-evaluated.
            </T>
            <Field
              label="Why should it be looked at again?"
              value={why}
              onChangeText={setWhy}
              multiline
              max={1000}
              error={why && why.trim().length < 20 ? 'Say why in a sentence or two.' : null}
            />
            <FormError>{appeal.error?.message}</FormError>
            <Button
              label="Send appeal"
              block
              disabled={why.trim().length < 20}
              loading={appeal.isPending}
              onPress={() => appeal.mutate({ caseId: c.id, reason: why.trim() }, { onSuccess: () => (setWhy(''), toast('Appeal sent')) })}
            />
          </Card>
        ) : null}

        {!decided && c.status !== 'APPEALED' && c.status !== 'WITHDRAWN' ? (
          <Card tone="muted">
            <Row gap={space.md} align="flex-start">
              <ToneIcon icon={Lock} tone="saffron" size={32} />
              <View style={{ flex: 1, gap: 2 }}>
                <T v="smallStrong">Loan paused</T>
                <T v="small" color="text2">
                  Nothing moves forward until a decision with a written reason.{' '}
                  {raisedByMe ? `${other} has 72 hours to give their side.` : 'You can give your side when a moderator asks.'}
                </T>
              </View>
            </Row>
          </Card>
        ) : null}

        {c.reason ? (
          <Section title="What was reported" gap={space.sm}>
            <Card>
              <T v="body">{c.reason}</T>
              <T v="xs" color="text3" style={{ marginTop: space.sm }}>
                Opened {stamp(c.opened_at)}
              </T>
            </Card>
          </Section>
        ) : null}

        {(d.statements ?? []).length ? (
          <Section title="Statements" gap={space.sm}>
            {(d.statements ?? []).map((s) => (
              <Card key={s.id}>
                <Row justify="space-between">
                  <T v="smallStrong">
                    {s.author_name}{' '}
                    <T v="small" color="text3">
                      · {s.author_role.toLowerCase()}
                    </T>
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

        {d.reports.length ? (
          <Section title="Condition reports" gap={space.sm}>
            {d.reports.map((r, i) => (
              <ReportCard key={i} r={r} who={r.reporter_role === 'LENDER' ? d.lender_name : d.borrower_name} />
            ))}
          </Section>
        ) : null}

        <Section title="Progress" gap={space.sm}>
          <Card>
            <EventTimeline
              events={d.events}
              next={
                decided || c.status === 'WITHDRAWN'
                  ? []
                  : [
                      {
                        state: 'todo',
                        title: 'A moderator reviews both sides',
                        detail: 'They may ask either of you a question',
                      },
                      {
                        state: 'todo',
                        title: 'Decision with a written reason',
                        detail: `Either side can appeal within ${APPEAL_DAYS} days`,
                      },
                    ]
              }
            />
          </Card>
        </Section>

        <Card tone="muted">
          <Row gap={space.md} align="flex-start">
            <ToneIcon icon={Eye} tone="neutral" size={32} />
            <T v="small" color="text2" style={{ flex: 1 }}>
              Both of you and your community's moderators can see this. A moderator who is part of the loan can't decide it.
            </T>
          </Row>
        </Card>

        <FormError>{err}</FormError>
        {d.available_actions.includes('withdraw_dispute') ? (
          <Button label="Withdraw report" icon={RotateCcw} kind="secondary" block onPress={() => setWithdraw(true)} />
        ) : !decided && !raisedByMe ? (
          <T v="xs" color="text3" center>
            Only the person who raised a dispute can withdraw it.
          </T>
        ) : null}
        <Button label="See the loan" icon={MessageSquareText} kind="ghost" block onPress={() => router.push(`/request/${id}`)} />
      </Stack>

      <Sheet open={withdraw} onClose={() => setWithdraw(false)} title="Withdraw your report?">
        <T v="body" color="text2">
          The case closes as withdrawn and the loan goes back to where it was, so it can finish normally.
        </T>
        <FormError>{err}</FormError>
        <Button
          label="Withdraw"
          block
          loading={busy}
          onPress={() => run(cmd.withdrawDispute, 'Report withdrawn. Loan restored.', () => (setWithdraw(false), router.replace(`/request/${id}`)))}
        />
        <Button label="Keep it open" kind="ghost" block onPress={() => setWithdraw(false)} />
      </Sheet>
    </Screen>
  );
}

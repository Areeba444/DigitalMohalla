import { router, useLocalSearchParams } from 'expo-router';
import {
  CalendarPlus,
  CalendarRange,
  Check,
  Flag,
  Gem,
  Handshake,
  Lock,
  PackageCheck,
  Scale,
  ShieldCheck,
  Star,
  Undo2,
  UserX,
} from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ApiError } from '@/api/client';
import { useLoanCommand } from '@/api/hooks';
import { useLoan } from '@/api/loan';
import { ENDED, HOLD, journeyStep, safeguardText } from '@/lib/copy';
import { roleLabel } from '@/ui/cards';
import { firstName, periodDays, periodText } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { font, space } from '@/theme/tokens';
import { Avatar, Badge, Button, Card, Icon, Row, Stack, Status, T, ToneIcon } from '@/ui/core';
import { Countdown, ItemHead, Journey, useToast } from '@/ui/data';
import { EvidencePanel } from '@/ui/evidence';
import { Chips, Field, FormError } from '@/ui/form';
import { Empty, ErrorView, Screen, Section, Sheet, SkeletonList } from '@/ui/layout';
import { EventTimeline, ReportCard } from '@/ui/loan';
import { StateExplainer } from '@/ui/StateExplainer';

const DECLINE_REASONS: [string, string][] = [
  ['Not free then', 'Not free then'],
  ['Needs repair', 'Needs repair'],
  ['Lending only to people I know', 'Lending only to people I know'],
];

/** One loan, for either party: W1/W2 (lender decides), the journey, counter-offers, extensions,
 *  reports and the event log. Buttons come only from `available_actions` (HCI constraint 3). */
export default function Loan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = useLoan(id);
  const { c } = useTheme();
  const cmd = useLoanCommand(id);
  const toast = useToast();
  const [sheet, setSheet] = useState<null | 'accept' | 'decline' | 'cancel' | 'extDecline'>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const r = L.r;
  if (L.q.isLoading)
    return (
      <Screen backFallback="/activity">
        <SkeletonList n={3} h={140} />
      </Screen>
    );
  if (!r) return <Screen backFallback="/activity">{<ErrorView error={L.q.error} onRetry={L.refetch} />}</Screen>;

  const lend = L.isLender;
  const other = firstName(L.other);
  const due = L.due;
  const state = r.state ?? '';
  const [label, tone] = roleLabel(state, r.your_role);
  const run = async (key: string, fn: () => Promise<unknown>, ok: string, after?: () => void) => {
    setErr(null);
    setBusy(key);
    try {
      await fn();
      toast(ok);
      setSheet(null);
      after?.();
    } catch (e) {
      setErr(
        e instanceof ApiError && e.status === 409 && key === 'accept'
          ? 'These dates were booked a moment ago by another accepted request, so this one could not go through. Nothing was double-booked.'
          : e instanceof Error
            ? e.message
            : 'Something went wrong.',
      );
    } finally {
      setBusy(null);
    }
  };

  const title = lend && state === 'ASSESSED' ? `${other} wants to borrow your ${r.item_title}` : r.item_title;
  const sub = `${lend ? `Lending to ${L.other}` : `Borrowing from ${L.other}`} · ${periodText(L.period)} · ${periodDays(L.period)} days`;

  /* ---------- primary actions from available_actions ---------- */
  const actions: React.ReactNode[] = [];
  if (L.can('accept') && !L.counterPending) {
    actions.push(<Button key="acc" label="Accept" icon={Check} block onPress={() => setSheet('accept')} />);
    actions.push(
      <Row key="dec" gap={space.sm}>
        <Button label="Decline" kind="secondary" style={{ flex: 1 }} block onPress={() => setSheet('decline')} />
        <Button
          label="Suggest dates"
          icon={CalendarRange}
          kind="secondary"
          style={{ flex: 1 }}
          block
          onPress={() => router.push(`/request/${id}/counter`)}
        />
      </Row>,
    );
  }
  if (L.can('handover_checklist'))
    actions.push(
      <Button key="hc" label="Record the handover checklist" icon={Handshake} block onPress={() => router.push(`/request/${id}/handover`)} />,
    );
  if (L.can('handover_confirm'))
    actions.push(
      <Button key="hf" label={`Confirm the handover from ${other}`} icon={Handshake} block onPress={() => router.push(`/request/${id}/handover`)} />,
    );
  if (L.can('initiate_return')) {
    actions.push(<Button key="ir" label="I'm returning it" icon={Undo2} block onPress={() => router.push(`/request/${id}/return`)} />);
    if (!L.extensionPending)
      actions.push(
        <Button key="ex" label="Ask for more days" icon={CalendarPlus} kind="secondary" block onPress={() => router.push(`/request/${id}/extend`)} />,
      );
  }
  if (L.can('return_checklist'))
    actions.push(
      <Button key="rc" label="Check it and record the return" icon={PackageCheck} block onPress={() => router.push(`/request/${id}/return`)} />,
    );
  if (L.can('return_confirm'))
    actions.push(
      <Button key="rf" label={`Confirm ${other}'s return report`} icon={PackageCheck} block onPress={() => router.push(`/request/${id}/return`)} />,
    );
  if (state === 'COMPLETED' || L.can('review'))
    actions.push(<Button key="rv" label={`Review ${other}`} icon={Star} block onPress={() => router.push(`/request/${id}/review`)} />);
  if (L.can('cancel') && !L.counterPending)
    actions.push(<Button key="cx" label="Cancel the request" kind="ghost" block onPress={() => setSheet('cancel')} />);
  if (L.can('raise_dispute'))
    actions.push(<Button key="rd" label="Report a problem" icon={Flag} kind="ghost" block onPress={() => router.push(`/request/${id}/report`)} />);
  if (state === 'DISPUTED' || L.hadDispute)
    actions.push(
      <Button
        key="cs"
        label="Open the case"
        icon={Scale}
        kind={state === 'DISPUTED' ? 'primary' : 'secondary'}
        block
        onPress={() => router.push(`/case/${id}`)}
      />,
    );

  /* ---------- what happens next, in plain words ---------- */
  const next = (() => {
    switch (state) {
      case 'REQUEST_CREATED':
      case 'LOCALITY_CHECKED':
        return ['Being checked', 'Your membership is confirmed and an evidence report is prepared for the lender.'];
      case 'HELD_FOR_REVIEW':
        return [
          'A moderator checks this first',
          `${HOLD[r.hold_reason ?? ''] ?? 'A routine human check'}. It isn't a rejection, and ${lend ? "you haven't" : `${other} hasn't`} seen it yet.`,
        ];
      case 'ASSESSED':
        return lend
          ? [
              'Your decision',
              `Read the evidence below, then accept, decline or suggest other dates. With no reply the request expires and ${other} is told.`,
            ]
          : ['Waiting for the lender', `${other} sees an evidence report about this loan and decides. Requests don't block dates until accepted.`];
      case 'ACCEPTED':
        return lend
          ? [
              'Handover next',
              `Meet ${other}, check the item together and record the checklist${r.deposit_required ? ' and the deposit' : ''}. ${other} then confirms.`,
            ]
          : L.can('handover_confirm')
            ? ['Confirm the handover', `${other} recorded the item's condition. Check it matches what's in front of you.`]
            : ['Handover next', `When you meet, ${other} records the item's condition and you confirm it here.`];
      case 'ACTIVE':
        return lend
          ? ['Out on loan', `Due back ${due}. ${other} gets a reminder 24 hours before.`]
          : ['Enjoy it', `Return it by ${due}. You get a reminder 24 hours before. Late returns are reminded, then go to a moderator.`];
      case 'RETURN_INITIATED':
        return lend
          ? ['Check the item', `${other} is returning it. Compare it with the handover checklist and record what you find.`]
          : ['Being returned', `${other} checks it against the handover checklist, then you confirm their report.`];
      case 'COMPLETED':
        return ['Loan complete', 'It now counts as verified history for both of you. Reviews stay open for 14 days.'];
      case 'DISPUTED':
        return [
          'Paused while a moderator reviews',
          'Nothing moves forward until a decision with a written reason. Either side can appeal within 7 days.',
        ];
      case 'NO_SHOW':
        return [
          "The handover didn't happen",
          "It wasn't confirmed within the grace period, so the booking closed and the dates were released. A no-show is recorded on the loan, not as a judgement of either person.",
        ];
      case 'DECLINED':
        return [
          'Declined',
          lend ? 'The dates stay free for others.' : `${other} declined this request. You can ask for other dates or another item.`,
        ];
      case 'CANCELLED':
        return ['Cancelled', 'Nothing was booked.'];
      case 'EXPIRED':
        return ['Expired', 'There was no reply within 72 hours, so nothing was booked.'];
      default:
        return [label, ''];
    }
  })();

  return (
    <Screen
      backFallback="/activity"
      backLabel="Activity"
      title={title}
      sub={sub}
      asideHead={
        <ItemHead
          title={r.item_title}
          url={L.item?.photos?.[0]}
          category={L.item?.category_name}
          sub={lend ? 'Your listing' : `From ${L.other}${r.deposit_required ? '' : ' · no deposit'}`}
        />
      }
      footerTitle={lend && state === 'ASSESSED' ? 'Your decision' : next[0]}
      footerNote={lend && state === 'ASSESSED' ? `You have 72 hours from the request. With no reply it expires and ${other} is told.` : undefined}
      aside={
        state === 'ASSESSED' ? (
          <Card tone="muted">
            <T v="small" color="text2">
              Requests don't block dates until {lend ? 'you accept' : `${other} accepts`} one.
            </T>
          </Card>
        ) : undefined
      }
      right={L.replyBy ? <Countdown until={L.replyBy} /> : undefined}
      onRefresh={L.refetch}
      refreshing={L.q.isRefetching}
      footer={actions.length ? <Stack gap={space.sm}>{actions}</Stack> : undefined}>
      <Stack gap={space.lg}>
        <StateExplainer state={state} role={r.your_role === 'LENDER' ? 'LENDER' : 'BORROWER'} />
        <Row justify="space-between" wrap gap={space.sm}>
          <Status label={label} tone={tone} />
          <Badge label={lend ? 'You lend' : 'You borrow'} outline />
        </Row>
        {!ENDED.has(state) && state !== 'HELD_FOR_REVIEW' ? (
          <View style={{ marginTop: space.lg }}>
            <Journey step={journeyStep(state)} alert={state === 'DISPUTED'} />
          </View>
        ) : null}
        <FormError>{!sheet ? err : null}</FormError>

        {L.counterPending ? (
          lend ? (
            <Card tone="sky">
              <T v="h3">You suggested new dates</T>
              <T v="small" color="text2" style={{ marginTop: 4 }}>
                {L.counterPeriod ? `${periodText(L.counterPeriod, { backBy: false })}. ` : ''}
                {other} can take them, keep their own, or cancel.
              </T>
            </Card>
          ) : (
            <Card tone="sky" style={{ gap: space.md }}>
              <Row gap={space.md}>
                <ToneIcon icon={CalendarRange} tone="sky" />
                <View style={{ flex: 1 }}>
                  <T v="h3">{other} suggested new dates</T>
                  <T v="small" color="text2">
                    You asked for {periodText(r.requested_period, { backBy: false })}
                  </T>
                </View>
              </Row>
              {L.counterPeriod ? <T v="title">{periodText(L.counterPeriod, { backBy: false })}</T> : null}
              <T v="xs" color="text2">
                Taking them books a fresh evidence report for the new dates. Keeping yours lets {other} still accept or decline them.
              </T>
              <Button
                label="Take the new dates"
                icon={Check}
                block
                loading={busy === 'ca'}
                onPress={() => run('ca', cmd.counterAccept, 'New dates taken')}
              />
              <Row gap={space.sm}>
                <Button
                  label="Keep my dates"
                  kind="secondary"
                  style={{ flex: 1 }}
                  block
                  loading={busy === 'cd'}
                  onPress={() => run('cd', cmd.counterDecline, 'You kept your dates')}
                />
                <Button label="Cancel request" kind="ghost" style={{ flex: 1 }} block onPress={() => setSheet('cancel')} />
              </Row>
            </Card>
          )
        ) : null}

        {L.extensionPending ? (
          lend ? (
            <Card tone="sky" style={{ gap: space.md }}>
              <Row gap={space.md}>
                <ToneIcon icon={CalendarPlus} tone="sky" />
                <View style={{ flex: 1 }}>
                  <T v="h3">{other} asks to keep it longer</T>
                  <T v="small" color="text2">
                    {L.extensionDue ? `Back by ${L.extensionDue} instead of ${due}` : `Currently due ${due}`}
                  </T>
                </View>
              </Row>
              <T v="xs" color="text2">
                An extension can't run into another accepted booking; the server checks that for you.
              </T>
              <Row gap={space.sm}>
                <Button
                  label="Approve"
                  icon={Check}
                  style={{ flex: 1 }}
                  block
                  loading={busy === 'ea'}
                  onPress={() => run('ea', cmd.extensionApprove, 'Extension approved')}
                />
                <Button label="Decline" kind="secondary" style={{ flex: 1 }} block onPress={() => setSheet('extDecline')} />
              </Row>
            </Card>
          ) : (
            <Card tone="sky">
              <T v="h3">More days requested</T>
              <T v="small" color="text2" style={{ marginTop: 4 }}>
                {other} decides. Your due date stays {due} until then.
              </T>
            </Card>
          )
        ) : null}

        {lend ? (
          <Card pad={24}>
            <Row gap={space.md}>
              <Avatar name={L.other} size={56} />
              <View style={{ flex: 1 }}>
                <T
                  style={{
                    fontFamily: font.semibold,
                    fontSize: 21,
                    letterSpacing: -0.4,
                    color: c.text,
                  }}>
                  {L.other}
                </T>
                <T v="small" color="text2">
                  {state === 'ASSESSED' ? `Wants to borrow your ${r.item_title}` : `Borrowing your ${r.item_title}`}
                </T>
              </View>
            </Row>
            {r.message ? (
              <T
                style={{
                  marginTop: 20,
                  fontSize: 18,
                  lineHeight: 27,
                  letterSpacing: -0.2,
                  color: c.text,
                  fontFamily: font.regular,
                }}>
                “{r.message}”
              </T>
            ) : null}
          </Card>
        ) : null}

        {lend && r.assessment ? (
          <Section title="Evidence report" gap={space.md}>
            <EvidencePanel a={r.assessment} name={other} extraSafeguards={(r.moderator_safeguards ?? []).map(safeguardText)} />
          </Section>
        ) : null}
        {lend && !r.assessment && state === 'HELD_FOR_REVIEW' ? (
          <Empty
            icon={Gem}
            tone="violet"
            title="With a moderator"
            text="You'll see the request and its evidence report once a moderator clears it."
            action={<Button label="Back to Activity" onPress={() => router.replace('/activity')} />}
          />
        ) : null}

        {!lend && ['ASSESSED', 'ACCEPTED', 'ACTIVE'].includes(state) ? (
          <Card tone="muted">
            <Row gap={space.md} align="flex-start">
              <Icon as={ShieldCheck} tone="green" />
              <View style={{ flex: 1, gap: 4 }}>
                <T v="smallStrong">What {other} sees</T>
                <T v="small" color="text2">
                  An evidence report about this loan, never a single score about you.
                </T>
                <Button label="See my evidence" kind="ghost" size="sm" onPress={() => router.push('/evidence')} />
              </View>
            </Row>
          </Card>
        ) : null}
        {!lend && (r.moderator_safeguards ?? []).length ? (
          <Card tone="saffron">
            <T v="smallStrong">Safeguards set by a moderator</T>
            {(r.moderator_safeguards ?? []).map((s) => (
              <T key={safeguardText(s)} v="small" style={{ marginTop: 4 }}>
                • {safeguardText(s)}
              </T>
            ))}
          </Card>
        ) : null}

        {r.reports.length ? (
          <Section title="Condition reports" gap={space.md}>
            {[...r.reports]
              .sort((a, b) => a.created_at.localeCompare(b.created_at))
              .map((rep, i) => (
                <ReportCard
                  key={i}
                  r={rep}
                  who={rep.reporter_role === r.your_role ? 'Your' : rep.reporter_role === 'LENDER' ? r.lender_name : r.borrower_name}
                />
              ))}
          </Section>
        ) : null}

        {state === 'DISPUTED' ? (
          <Card tone="muted">
            <Row gap={space.md} align="flex-start">
              <Icon as={Lock} tone="saffron" />
              <T v="small" style={{ flex: 1 }}>
                The loan is paused. Nobody can move it forward until a moderator decides.
              </T>
            </Row>
          </Card>
        ) : null}
        {state === 'NO_SHOW' ? (
          <Empty
            icon={UserX}
            tone="neutral"
            title="Dates released"
            text="Think it's wrong? Report it within 7 days of the loan ending."
            action={<Button label="Report it" icon={Flag} kind="danger" onPress={() => router.push(`/request/${id}/report`)} />}
          />
        ) : null}

        <Section title="Timeline" gap={space.md}>
          <Card>
            {L.eventsQ.isLoading ? <SkeletonList n={1} h={80} /> : <EventTimeline events={L.events} />}
            <T v="xs" color="text3" style={{ marginTop: space.md }}>
              From the loan's tamper-evident event log.
            </T>
          </Card>
        </Section>
      </Stack>

      {/* ---------- confirmation sheets ---------- */}
      <Sheet open={sheet === 'accept'} onClose={() => setSheet(null)} title={`Accept ${other}'s request?`}>
        <T v="body" color="text2">
          {periodText(r.requested_period)} will be booked for your {r.item_title}. Any other request for overlapping dates is then declined with
          “dates taken”.
        </T>
        {r.assessment?.safeguards?.length ? (
          <Card tone="muted">
            <T v="smallStrong">Safeguards for this loan</T>
            {r.assessment.safeguards.map((s, i) => (
              <T key={i} v="small" style={{ marginTop: 4 }}>
                • {safeguardText(s)}
              </T>
            ))}
            <T v="xs" color="text3" style={{ marginTop: 6 }}>
              Suggested by the engine (rule {r.assessment.rule_fired}). Recording the deposit and the checklist is part of the handover.
            </T>
          </Card>
        ) : null}
        <FormError>{err}</FormError>
        <Button label="Accept request" block loading={busy === 'accept'} onPress={() => run('accept', cmd.accept, `You're lending to ${other}`)} />
        <Button label="Not yet" kind="ghost" block onPress={() => setSheet(null)} />
      </Sheet>

      <Sheet
        open={sheet === 'decline' || sheet === 'extDecline'}
        onClose={() => setSheet(null)}
        title={sheet === 'decline' ? `Decline ${other}'s request?` : 'Decline the extension?'}>
        <T v="body" color="text2">
          {sheet === 'decline' ? `${other} is told the request was declined. A reason is optional.` : `${other} is told the due date stays ${due}.`}
        </T>
        {sheet === 'decline' ? (
          <Chips
            label="Quick reasons"
            value={DECLINE_REASONS.some(([k]) => k === reason) ? reason : null}
            onChange={(k) => setReason(k ?? '')}
            options={DECLINE_REASONS}
          />
        ) : null}
        <Field label="Reason (optional)" value={reason} onChangeText={setReason} multiline max={200} />
        <FormError>{err}</FormError>
        <Button
          label="Decline"
          kind="danger"
          block
          loading={busy === 'decline'}
          onPress={() =>
            sheet === 'decline'
              ? run('decline', () => cmd.decline(reason.trim()), 'Request declined')
              : run('decline', () => cmd.extensionDecline(reason.trim()), 'Extension declined')
          }
        />
        <Button label="Go back" kind="ghost" block onPress={() => setSheet(null)} />
      </Sheet>

      <Sheet open={sheet === 'cancel'} onClose={() => setSheet(null)} title="Cancel your request?">
        <T v="body" color="text2">
          {other} is told you no longer need it. You can always ask again.
        </T>
        <FormError>{err}</FormError>
        <Button
          label="Cancel request"
          kind="danger"
          block
          loading={busy === 'cancel'}
          onPress={() => run('cancel', cmd.cancel, 'Request cancelled')}
        />
        <Button label="Keep it" kind="ghost" block onPress={() => setSheet(null)} />
      </Sheet>
    </Screen>
  );
}

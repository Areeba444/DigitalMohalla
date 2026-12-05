import { router, useLocalSearchParams } from 'expo-router';
import { Check, Flag, Smartphone } from 'lucide-react-native';
import { useState } from 'react';

import { useLoanCommand, useLoanPhoto } from '@/api/hooks';
import { useLoan } from '@/api/loan';
import { CHECKS } from '@/lib/checklist';
import { firstName } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Button, Card, Row, Stack, T } from '@/ui/core';
import { Timeline, useToast } from '@/ui/data';
import { CheckRow, Field, FormError } from '@/ui/form';
import { Done, Empty, ErrorView, Screen, Section, Sheet, SkeletonList } from '@/ui/layout';
import { ItemHeader, ReportCard } from '@/ui/loan';
import { PhotoPicker } from '@/ui/photos';
import { Stepper, type Step } from '@/ui/Stepper';

/** W3a (lender checklist, deposit, photos: W17) and W3b (borrower confirms). Disagreeing records it
 *  and the loan stays ACCEPTED (UC-B7 3a). */
export default function Handover() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = useLoan(id);
  const cmd = useLoanCommand(id);
  const photo = useLoanPhoto(id);
  const toast = useToast();
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [deposit, setDeposit] = useState(false);
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const [photos, setPhotos] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const r = L.r;
  if (L.q.isLoading)
    return (
      <Screen>
        <SkeletonList n={3} />
      </Screen>
    );
  if (!r) return <Screen>{<ErrorView error={L.q.error} onRetry={L.refetch} />}</Screen>;
  const other = firstName(L.other);
  const due = L.due;
  const call = async (fn: () => Promise<unknown>, after: () => void) => {
    setErr(null);
    setBusy(true);
    try {
      await fn();
      after();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  if (doneMsg)
    return (
      <Screen back={false}>
        <Done
          title={doneMsg}
          text={
            L.isLender
              ? `${other} sees your checklist${photos ? ' and photos' : ''}. The loan starts when they confirm.`
              : `Return it to ${L.other} by ${due}. You get a reminder 24 hours before.`
          }
        />
        {L.isLender ? (
          <Card>
            <Timeline
              steps={[
                {
                  state: 'done',
                  title: 'Checklist recorded',
                  detail: photos ? `${photos} photo${photos > 1 ? 's' : ''}` : 'Reduced evidence: no photos',
                  code: 'condition report · HANDOVER',
                },
                {
                  state: 'now',
                  title: `${other} confirms`,
                  detail: 'A reminder goes out if they haven’t within 24 hours',
                },
                {
                  state: 'todo',
                  title: `Borrowed until ${due}`,
                  code: 'handover_confirmed',
                },
              ]}
            />
          </Card>
        ) : null}
        <Button label="Back to the loan" block style={{ marginTop: space.xl }} onPress={() => router.replace(`/request/${id}`)} />
      </Screen>
    );

  /* ---------------- Lender: checklist, deposit, notes, then photos ---------------- */
  if (L.isLender) {
    if (!L.can('handover_checklist') && !saved)
      return (
        <Screen>
          <Empty
            icon={Smartphone}
            tone="sky"
            title={`Waiting for ${other}`}
            text="The handover checklist is recorded. The loan starts when they confirm it."
            action={<Button label="Back to the loan" onPress={() => router.replace(`/request/${id}`)} />}
          />
        </Screen>
      );
    const allTicked = CHECKS.every(([k]) => checks[k]);
    const ready = allTicked && (!r.deposit_required || deposit);

    const handoverSteps: Step[] = [
      {
        key: 'checklist',
        title: 'Condition checklist',
        description: 'Check each item with the borrower present',
        status: saved ? 'completed' : allTicked ? 'current' : 'pending' as const,
        tone: 'green' as const,
      },
      {
        key: 'deposit',
        title: r.deposit_required ? 'Deposit received' : 'No deposit needed',
        description: r.deposit_required ? 'Confirm you received the deposit in person' : 'This loan has no deposit',
        status: r.deposit_required ? (deposit ? 'completed' : (saved ? 'current' : 'pending')) : 'completed' as const,
        tone: 'saffron' as const,
      },
      {
        key: 'notes',
        title: 'Notes recorded',
        description: 'Any damage or details noted for both parties',
        status: saved ? 'completed' : 'pending' as const,
        tone: 'sky' as const,
      },
      {
        key: 'photos',
        title: 'Photos (optional)',
        description: 'Add photos of the item condition',
        status: saved ? (photos > 0 ? 'completed' : 'current') : 'pending' as const,
        tone: 'violet' as const,
      },
      {
        key: 'send',
        title: 'Send to borrower',
        description: 'Borrower confirms to start the loan',
        status: saved && !doneMsg ? 'current' : doneMsg ? 'completed' : 'pending' as const,
        tone: 'green' as const,
      },
    ];

    return (
      <Screen
        backLabel="Loan"
        size="md"
        asideHead={<ItemHeader title={r.item_title} url={L.item?.photos?.[0]} category={L.item?.category_name} sub={`${L.other} · back by ${due}`} />}
        footerTitle="Ready?"
        title={`Check the ${r.item_title} with ${other}`}
        sub={`${other} sees exactly what you record, and you both compare against it at return.`}
        footer={
          <>
            <FormError>{err}</FormError>
            {!saved ? (
              <Button
                label={ready ? 'Save checklist' : `Tick every check${r.deposit_required ? ' and the deposit' : ''}`}
                block
                disabled={!ready}
                loading={busy}
                onPress={() =>
                  call(
                    () =>
                      cmd.handoverChecklist({
                        checklist: Object.fromEntries(CHECKS.map(([k]) => [k, true])),
                        deposit_received: r.deposit_required ? deposit : null,
                        notes: notes.trim() || null,
                      }),
                    () => {
                      setSaved(true);
                      toast('Checklist saved. Add photos, or finish without them.');
                    },
                  )
                }
              />
            ) : (
              <Button label={photos ? `Send to ${other}` : `Send to ${other} without photos`} block onPress={() => setDoneMsg(`Sent to ${other}`)} />
            )}
          </>
        }>
        <Stepper steps={handoverSteps} compact showDescription />
        <Section title="1. Condition checklist">
          <Card pad={space.md}>
            {CHECKS.map(([k, l]) => (
              <CheckRow key={k} label={l} checked={!!checks[k]} disabled={saved} onChange={(v) => setChecks((s) => ({ ...s, [k]: v }))} />
            ))}
          </Card>
          {r.deposit_required ? (
            <Card pad={space.md}>
              <CheckRow
                label="I received the deposit in person"
                sub="Recorded only. No money moves through the app."
                checked={deposit}
                disabled={saved}
                onChange={setDeposit}
              />
            </Card>
          ) : null}
          <Field
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
            max={500}
            editable={!saved}
            placeholder="e.g. small scratch on the side, already there"
          />
        </Section>
        <Section title="2. Photos">
          <Card style={{ opacity: saved ? 1 : 0.55 }}>
            <T v="small" color="text2" style={{ marginBottom: space.md }}>
              {saved ? 'A suggested safeguard. Whole item, a close-up and the accessories work well.' : 'Added after the checklist is saved.'}
            </T>
            {saved ? <PhotoPicker upload={(uri) => photo.mutateAsync({ uri, purpose: 'HANDOVER' })} onChange={setPhotos} /> : null}
          </Card>
        </Section>
      </Screen>
    );
  }

  /* ---------------- Borrower: confirm the lender's checklist ---------------- */
  const lenderReport = L.report('HANDOVER', 'LENDER');
  if (!lenderReport || !L.can('handover_confirm'))
    return (
      <Screen>
        <Empty
          icon={Smartphone}
          tone="sky"
          title={lenderReport ? 'Already confirmed' : `Waiting for ${other}'s checklist`}
          text={lenderReport ? 'Your confirmation is recorded.' : `When you meet, ${other} records the condition. You'll confirm it here.`}
          action={<Button label="Back to the loan" onPress={() => router.replace(`/request/${id}`)} />}
        />
      </Screen>
    );

    const confirmSteps: Step[] = [
      {
        key: 'review',
        title: 'Review lender\'s checklist',
        description: 'Check the condition report the lender recorded',
        status: 'completed' as const,
        tone: 'green' as const,
      },
      {
        key: 'confirm',
        title: 'Confirm condition',
        description: 'Verify the item matches the checklist in front of you',
        status: mismatch ? 'blocked' : 'current' as const,
        tone: mismatch ? 'coral' : 'green' as const,
      },
      {
        key: 'start',
        title: 'Loan starts',
        description: 'The loan becomes active and the return date is set',
        status: 'pending' as const,
        tone: 'green' as const,
      },
    ];

  return (
    <Screen
      backLabel="Loan"
      size="md"
      asideHead={<ItemHeader title={r.item_title} url={L.item?.photos?.[0]} category={L.item?.category_name} sub={`From ${L.other}`} />}
      title={`Confirm the ${r.item_title} from ${other}`}
      sub="Check it matches what's in front of you."
      footer={
        <>
          <FormError>{err}</FormError>
          <Button
            label="It matches. Start the loan"
            icon={Check}
            block
            loading={busy && !mismatch}
            onPress={() =>
              call(
                () =>
                  cmd.handoverConfirm({
                    condition_agreed: true,
                    notes: notes.trim() || null,
                  }),
                () => setDoneMsg(`Enjoy the ${r.item_title}`),
              )
            }
          />
          <Button label="Something doesn't match" kind="ghost" block onPress={() => setMismatch(true)} />
        </>
      }>
      <Stack gap={space.lg}>
        <Stepper steps={confirmSteps} compact showDescription />
        <ReportCard r={lenderReport} who={L.other} />
        <Card tone="muted">
          <Row justify="space-between">
            <T v="small" color="text2">
              Deposit
            </T>
            <T v="smallStrong">{r.deposit_required ? (lenderReport.deposit_received ? 'Recorded' : 'Not recorded yet') : 'None'}</T>
          </Row>
          <Row justify="space-between" style={{ marginTop: space.sm }}>
            <T v="small" color="text2">
              Back by
            </T>
            <T v="smallStrong">{due}</T>
          </Row>
        </Card>
        <Field label="Your notes (optional)" value={notes} onChangeText={setNotes} multiline max={500} />
      </Stack>
      <Sheet open={mismatch} onClose={() => setMismatch(false)} title="What doesn't match?">
        <T v="body" color="text2">
          Your disagreement is recorded and the loan doesn't start. Sort it out with {other}, or report it to a moderator.
        </T>
        <Field label="What's different?" value={notes} onChangeText={setNotes} multiline max={500} />
        <FormError>{err}</FormError>
        <Button
          label="Record disagreement"
          block
          loading={busy}
          disabled={!notes.trim()}
          onPress={() =>
            call(
              () =>
                cmd.handoverConfirm({
                  condition_agreed: false,
                  notes: notes.trim(),
                }),
              () => {
                setMismatch(false);
                toast("Disagreement recorded. The loan hasn't started.", 'saffron');
                router.replace(`/request/${id}`);
              },
            )
          }
        />
        <Button label="Report it instead" icon={Flag} kind="secondary" block onPress={() => router.replace(`/request/${id}/report`)} />
      </Sheet>
    </Screen>
  );
}

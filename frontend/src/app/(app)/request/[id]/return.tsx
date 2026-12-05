import { router, useLocalSearchParams } from 'expo-router';
import { Check, CircleCheck, Flag, Smartphone, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useLoanCommand, useLoanPhoto } from '@/api/hooks';
import { useLoan } from '@/api/loan';
import { CHECKS } from '@/lib/checklist';
import { firstName, fromISO, weekdayDayMonth } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Badge, Button, Card, Row, Stack, T, ToneIcon } from '@/ui/core';
import { useToast } from '@/ui/data';
import { Field, FormError, Segmented } from '@/ui/form';
import { Done, Empty, ErrorView, Screen, Section, Sheet, SkeletonList } from '@/ui/layout';
import { checklistLines, ItemHeader, ReportCard } from '@/ui/loan';
import { PhotoPicker } from '@/ui/photos';
import { Stepper, type Step } from '@/ui/Stepper';

/** B8 return: the borrower starts it, the lender records the return checklist (W4), and the borrower
 *  confirms that report (POST /return/confirm), which completes the loan. */
export default function Return() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = useLoan(id);
  const cmd = useLoanCommand(id);
  const photo = useLoanPhoto(id);
  const toast = useToast();
  const [rows, setRows] = useState<Record<string, 'same' | 'changed'>>({});
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [disagree, setDisagree] = useState(false);
  const [done, setDone] = useState<null | 'started' | 'checked' | 'completed'>(null);
  const [changedSaved, setChangedSaved] = useState(false);

  const r = L.r;
  if (L.q.isLoading)
    return (
      <Screen>
        <SkeletonList n={3} />
      </Screen>
    );
  if (!r) return <Screen>{<ErrorView error={L.q.error} onRetry={L.refetch} />}</Screen>;
  const other = firstName(L.other);
  const due = L.dueEnd ? fromISO(L.dueEnd) : null;
  const late = !!due && new Date() > due;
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
  const back = <Button label="Back to the loan" block style={{ marginTop: space.xl }} onPress={() => router.replace(`/request/${id}`)} />;

  if (done === 'started')
    return (
      <Screen back={false}>
        <Done title={`${other} has been told`} text={`Once ${other} records the return checklist, you'll be asked to confirm it.`} />
        <Card>
          <T v="h3">Photos of how you're returning it (optional)</T>
          <T v="small" color="text2" style={{ marginVertical: space.sm }}>
            They're added to the loan record and protect you too.
          </T>
          <PhotoPicker upload={(uri) => photo.mutateAsync({ uri, purpose: 'RETURN' })} />
        </Card>
        {back}
      </Screen>
    );
  if (done === 'checked')
    return (
      <Screen back={false}>
        {changedSaved ? (
          <Empty
            icon={TriangleAlert}
            tone="coral"
            title="Difference recorded"
            text={`The loan can't complete normally. Talk to ${other} first, or report it so a moderator decides. Reporting pauses the loan.`}
            action={<Button label="Report damage" icon={Flag} kind="danger" onPress={() => router.replace(`/request/${id}/report`)} />}
          />
        ) : (
          <Done title={`Waiting for ${other} to confirm`} text="Your return report is saved. The loan completes when they confirm it." />
        )}
        <Card>
          <T v="h3">Return photos (optional)</T>
          <View style={{ marginTop: space.sm }}>
            <PhotoPicker upload={(uri) => photo.mutateAsync({ uri, purpose: 'RETURN' })} />
          </View>
        </Card>
        {back}
      </Screen>
    );
  if (done === 'completed')
    return (
      <Screen back={false}>
        <Done title="Loan complete" text={`Thanks! It's now part of your verified history. You can review ${other} for 14 days.`} />
        <Stack gap={space.sm}>
          <Button label={`Review ${other}`} block onPress={() => router.replace(`/request/${id}/review`)} />
          <Button label="Back to the loan" kind="ghost" block onPress={() => router.replace(`/request/${id}`)} />
        </Stack>
      </Screen>
    );

  /* ---------------- Borrower starts the return ---------------- */
  if (L.can('initiate_return')) {
    const returnSteps = [
      {
        key: 'initiate',
        title: 'Tell lender it\'s coming back',
        description: 'Notify the lender you\'re returning the item',
        status: 'current' as const,
        tone: 'saffron' as const,
      },
      {
        key: 'handover',
        title: 'Meet & hand over',
        description: 'Give the item to the lender in person',
        status: 'pending' as const,
        tone: 'green' as const,
      },
      {
        key: 'checklist',
        title: 'Lender checks condition',
        description: 'Lender compares with handover checklist',
        status: 'pending' as const,
        tone: 'sky' as const,
      },
      {
        key: 'confirm',
        title: 'You confirm report',
        description: 'Review and confirm the lender\'s return report',
        status: 'pending' as const,
        tone: 'green' as const,
      },
      {
        key: 'complete',
        title: 'Loan complete',
        description: 'Reviews open for 14 days',
        status: 'pending' as const,
        tone: 'green' as const,
      },
    ];

    return (
      <Screen
        backLabel="Loan"
        title={`Return the ${r.item_title}`}
        sub={late ? 'Late. Starting the return now stops the automatic escalation.' : `On time. Due ${due ? weekdayDayMonth(due) : ''}.`}
        footer={
          <>
            <FormError>{err}</FormError>
            <Button
              label={`Tell ${other} it's coming back`}
              block
              loading={busy}
              onPress={() => call(cmd.initiateReturn, () => setDone('started'))}
            />
          </>
        }>
        <Stepper steps={returnSteps} showDescription />
      </Screen>
    );
  }

  /* ---------------- Lender: return checklist ---------------- */
  if (L.can('return_checklist')) {
    const handover = L.report('HANDOVER', 'LENDER');
    const changed = CHECKS.filter(([k]) => rows[k] === 'changed').length;

    const lenderReturnSteps: Step[] = [
      {
        key: 'handover',
        title: 'Review handover record',
        description: 'Compare current condition with handover checklist',
        status: 'completed' as const,
        tone: 'green' as const,
      },
      {
        key: 'checklist',
        title: 'Complete return checklist',
        description: 'Mark each item as Same or Changed',
        status: 'current' as const,
        tone: 'saffron' as const,
      },
      {
        key: 'notes',
        title: 'Add notes (optional)',
        description: 'Record any details about changes',
        status: 'pending' as const,
        tone: 'sky' as const,
      },
      {
        key: 'save',
        title: changed > 0 ? 'Save changes' : 'Save: everything matches',
        description: changed > 0 ? 'Borrower will be notified of changes' : 'Borrower confirms to complete loan',
        status: 'pending' as const,
        tone: changed > 0 ? 'coral' : 'green' as const,
      },
    ];

    return (
      <Screen
        backLabel="Loan"
        size="md"
        asideHead={
          <ItemHeader
            title={r.item_title}
            url={L.item?.photos?.[0]}
            category={L.item?.category_name}
            sub={`Returned by ${L.other}${late ? ' · late' : ' · on time'}`}
          />
        }
        footerTitle="Ready?"
        title={`Check the ${r.item_title} from ${other}`}
        sub="Tap “Changed” for anything that isn't as it was at handover."
        footer={
          <>
            <FormError>{err}</FormError>
            <Button
              label={changed ? `Save: ${changed} thing${changed > 1 ? 's' : ''} changed` : 'Save: everything matches'}
              kind={changed ? 'danger' : 'primary'}
              block
              loading={busy}
              onPress={() =>
                call(
                  () =>
                    cmd.returnConfirm({
                      condition_agreed: changed === 0,
                      checklist: Object.fromEntries(CHECKS.map(([k]) => [k, rows[k] !== 'changed'])),
                      notes: notes.trim() || null,
                    }),
                  () => {
                    setChangedSaved(changed > 0);
                    setDone('checked');
                  },
                )
              }
            />
          </>
        }>
        <Stepper steps={lenderReturnSteps} showDescription />
        {handover ? (
          <Section title="At handover">
            <ReportCard r={handover} who="Your" />
          </Section>
        ) : null}
        <Section title="Now">
          <Card>
            {CHECKS.map(([k, l], i) => (
              <View
                key={k}
                style={{
                  gap: space.sm,
                  paddingVertical: space.md,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: 'transparent',
                }}>
                <Row justify="space-between">
                  <T v="smallStrong" style={{ flex: 1 }}>
                    {l}
                  </T>
                  {handover && checklistLines(handover.checklist).length ? <Badge label="OK at handover" icon={CircleCheck} tone="green" /> : null}
                </Row>
                <Segmented
                  label={l}
                  value={rows[k] ?? 'same'}
                  onChange={(v) => setRows((s) => ({ ...s, [k]: v }))}
                  options={[
                    ['same', 'Same'],
                    ['changed', 'Changed'],
                  ]}
                />
              </View>
            ))}
          </Card>
          <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline max={500} />
          {changed ? (
            <Card tone="coral">
              <Row gap={space.md} align="flex-start">
                <ToneIcon icon={TriangleAlert} tone="coral" size={32} />
                <T v="small" style={{ flex: 1 }}>
                  Recording a difference means the loan can't complete normally. Talk to {other} first, or report it so a moderator decides.
                </T>
              </Row>
            </Card>
          ) : null}
        </Section>
      </Screen>
    );
  }

  /* ---------------- Borrower confirms the lender's return report ---------------- */
  const ret = L.report('RETURN', 'LENDER');
  if (L.can('return_confirm') && ret) {
    const confirmReturnSteps: Step[] = [
      {
        key: 'review',
        title: 'Review lender\'s return report',
        description: 'Check the condition report the lender recorded',
        status: 'completed' as const,
        tone: 'green' as const,
      },
      {
        key: 'confirm',
        title: 'Confirm & complete',
        description: 'Verify it matches and complete the loan',
        status: disagree ? 'blocked' : 'current' as const,
        tone: disagree ? 'coral' : 'green' as const,
      },
      {
        key: 'complete',
        title: 'Loan complete',
        description: 'Reviews open for 14 days',
        status: 'pending' as const,
        tone: 'green' as const,
      },
    ];

    return (
      <Screen
        backLabel="Loan"
        size="md"
        asideHead={<ItemHeader title={r.item_title} url={L.item?.photos?.[0]} category={L.item?.category_name} sub={`Lent to ${L.other}`} />}
        title={`${other} checked the ${r.item_title}`}
        sub="Confirm their report to complete the loan."
        footer={
          <>
            <FormError>{err}</FormError>
            <Button
              label="Confirm and complete"
              icon={Check}
              block
              loading={busy && !disagree}
              onPress={() =>
                call(
                  () => cmd.returnConfirm({ condition_agreed: true }),
                  () => setDone('completed'),
                )
              }
            />
            <Button label="I don't agree" kind="ghost" block onPress={() => setDisagree(true)} />
          </>
        }>
        <Stepper steps={confirmReturnSteps} showDescription />
        <ReportCard r={ret} who={L.other} />
        <Sheet open={disagree} onClose={() => setDisagree(false)} title="Don't agree with the report?">
          <T v="body" color="text2">
            Your disagreement is recorded and the loan can't complete until it's sorted. Say what's different, then report it if needed.
          </T>
          <Field label="What's different?" value={notes} onChangeText={setNotes} multiline max={500} />
          <FormError>{err}</FormError>
          <Button
            label="Record disagreement"
            block
            disabled={!notes.trim()}
            loading={busy}
            onPress={() =>
              call(
                () =>
                  cmd.returnConfirm({
                    condition_agreed: false,
                    notes: notes.trim(),
                  }),
                () => {
                  setDisagree(false);
                  toast('Disagreement recorded', 'saffron');
                  router.replace(`/request/${id}/report`);
                },
              )
            }
          />
        </Sheet>
      </Screen>
    );
  }

  return (
    <Screen>
      <Empty
        icon={Smartphone}
        tone="sky"
        title={L.isLender ? `Waiting for ${other}` : `Waiting for ${other} to check it`}
        text="Nothing to do here right now."
        action={<Button label="Back to the loan" onPress={() => router.replace(`/request/${id}`)} />}
      />
    </Screen>
  );
}

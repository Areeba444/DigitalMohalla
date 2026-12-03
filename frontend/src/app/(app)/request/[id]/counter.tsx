import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useItem, useLoanCommand } from '@/api/hooks';
import { useLoan } from '@/api/loan';
import { addDays, firstName, fromISO, parsePeriod, periodText, toISO } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Button, Card, T } from '@/ui/core';
import { useToast } from '@/ui/data';
import { Field, FormError, RangeCalendar } from '@/ui/form';
import { ErrorView, Screen, SkeletonList } from '@/ui/layout';
import { ItemHeader } from '@/ui/loan';

/** ADR-0015, W14: the lender suggests other dates. The borrower can take them (re-assessed), keep theirs, or cancel. */
export default function Counter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = useLoan(id);
  const item = useItem(L.r?.item_id ?? '');
  const cmd = useLoanCommand(id);
  const toast = useToast();
  const [start, setStart] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (L.q.isLoading)
    return (
      <Screen>
        <SkeletonList n={2} h={200} />
      </Screen>
    );
  if (!L.r) return <Screen>{<ErrorView error={L.q.error} onRetry={L.refetch} />}</Screen>;
  const other = firstName(L.other);
  const end = start ? toISO(addDays(fromISO(last ?? start), 1)) : null;
  const blocked = (item.data?.booked_periods ?? [])
    .map(parsePeriod)
    .filter(Boolean)
    .map((p) => [p!.start, p!.end] as [string, string]);

  const send = async () => {
    if (!start || !end) return;
    setErr(null);
    setBusy(true);
    try {
      await cmd.counterOffer({
        start_date: start,
        end_date: end,
        message: message.trim() || null,
      });
      toast(`New dates sent to ${other}`);
      router.replace(`/request/${id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      backLabel="Loan"
      title="Suggest other dates"
      sub={`${other} can take your dates, keep their own, or cancel. They have 72 hours to answer.`}
      footer={
        <>
          <FormError>{err}</FormError>
          <Button
            label={start ? `Suggest ${periodText(`[${start},${end})`, { backBy: false })}` : 'Pick the days'}
            block
            disabled={!start}
            loading={busy}
            onPress={send}
          />
        </>
      }>
      <ItemHeader
        title={L.r.item_title}
        url={L.item?.photos?.[0]}
        category={L.item?.category_name}
        sub={`${other} asked for ${periodText(L.r.requested_period, { backBy: false })}`}
      />
      <Card style={{ marginTop: space.lg }}>
        <RangeCalendar
          start={start}
          lastDay={last}
          blocked={blocked}
          onChange={(a, b) => {
            setStart(a);
            setLast(b);
          }}
        />
      </Card>
      <Field
        label="Message (optional)"
        value={message}
        onChangeText={setMessage}
        multiline
        max={500}
        placeholder="We're using it on the 14th. Does the 17th work?"
        style={{ marginTop: space.lg }}
      />
      <T v="xs" color="text3" style={{ marginTop: space.sm }}>
        If {other} takes the new dates, a fresh evidence report is prepared, because loan length feeds the assessment.
      </T>
    </Screen>
  );
}

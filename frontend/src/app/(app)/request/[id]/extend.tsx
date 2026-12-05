import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useItem, useLoanCommand } from '@/api/hooks';
import { useLoan } from '@/api/loan';
import { addDays, firstName, fromISO, parsePeriod, toISO, weekdayDayMonth } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Button, Card, Row, T } from '@/ui/core';
import { useToast } from '@/ui/data';
import { Field, FormError, RangeCalendar } from '@/ui/form';
import { ErrorView, Screen, SkeletonList } from '@/ui/layout';

/** W13, B8: ask for more days. new_due_date is exclusive ("back by"). One pending request at a time. */
export default function Extend() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = useLoan(id);
  const item = useItem(L.r?.item_id ?? '');
  const cmd = useLoanCommand(id);
  const toast = useToast();
  const [day, setDay] = useState<string | null>(null);
  const [reason, setReason] = useState('');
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
  const p = parsePeriod(L.r.requested_period);
  const due = L.dueEnd ? fromISO(L.dueEnd) : new Date();
  // Other people's bookings, not this loan's own period, limit how far it can move.
  const blocked = (item.data?.booked_periods ?? [])
    .map(parsePeriod)
    .filter((x) => x && x.start !== p?.start)
    .map((x) => [x!.start, x!.end] as [string, string]);
  const extra = day ? Math.round((fromISO(day).getTime() - due.getTime()) / 86_400_000) : 0;

  const send = async () => {
    if (!day) return;
    setErr(null);
    setBusy(true);
    try {
      await cmd.extension({ new_due_date: day, reason: reason.trim() || null });
      toast(`Asked ${other} for more days`);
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
      title="Ask for more days"
      sub={`Due back ${weekdayDayMonth(due)}. ${other} decides, and the due date stays the same until then.`}
      footer={
        <>
          <FormError>{err}</FormError>
          <Button
            label={day && extra > 0 ? `Ask ${other} for ${extra} more day${extra > 1 ? 's' : ''}` : 'Pick a later return day'}
            block
            disabled={!day || extra <= 0}
            loading={busy}
            onPress={send}
          />
        </>
      }>
      <Card>
        <T v="small" color="text2" style={{ marginBottom: space.sm }}>
          Tap the new day it comes back.
        </T>
        <RangeCalendar single start={day} lastDay={day} minDate={addDays(due, 1)} blocked={blocked} onChange={(a) => setDay(a)} />
      </Card>
      {day ? (
        <Card tone="muted" style={{ marginTop: space.lg }}>
          <Row justify="space-between">
            <T v="small" color="text2">
              New return day
            </T>
            <T v="smallStrong">
              {weekdayDayMonth(fromISO(day))} (+{extra} day
              {extra === 1 ? '' : 's'})
            </T>
          </Row>
        </Card>
      ) : null}
      <Field label="Reason (optional)" value={reason} onChangeText={setReason} multiline max={500} style={{ marginTop: space.lg }} />
      <T v="xs" color="text3" style={{ marginTop: space.sm }}>
        Keep it past {toISO(due) === day ? 'the due date' : weekdayDayMonth(due)} only if {other} approves. You're told either way.
      </T>
    </Screen>
  );
}

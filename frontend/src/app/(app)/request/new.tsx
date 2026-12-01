import { router, useLocalSearchParams } from 'expo-router';
import { Gem, Info } from 'lucide-react-native';
import { useMemo, useState } from 'react';

import { useCreateRequest, useItem, type CommandResult } from '@/api/hooks';
import { HOLD } from '@/lib/copy';
import { addDays, firstName, fromISO, parsePeriod, periodText, rs, toISO } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Button, Card, Icon, KV, Row, Stack, T } from '@/ui/core';
import { ItemHead, Timeline } from '@/ui/data';
import { Field, FormError, RangeCalendar } from '@/ui/form';
import { Done, Empty, ErrorView, Screen, Skeleton } from '@/ui/layout';

/** B5: request to borrow. end_date is exclusive ("back by"). Answers ASSESSED or HELD_FOR_REVIEW. */
export default function NewRequest() {
  const { item } = useLocalSearchParams<{ item: string }>();
  const q = useItem(item);
  const create = useCreateRequest();
  const [start, setStart] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<CommandResult | null>(null);
  const blocked = useMemo(
    () =>
      (q.data?.booked_periods ?? [])
        .map(parsePeriod)
        .filter(Boolean)
        .map((p) => [p!.start, p!.end] as [string, string]),
    [q.data?.booked_periods],
  );

  if (q.isLoading)
    return (
      <Screen>
        <Skeleton h={320} r={20} />
      </Screen>
    );
  const it = q.data;
  if (!it) return <Screen>{<ErrorView error={q.error} onRetry={q.refetch} />}</Screen>;

  const end = start ? toISO(addDays(fromISO(last ?? start), 1)) : null;
  const period = start && end ? `[${start},${end})` : null;

  if (result) {
    const held = result.state === 'HELD_FOR_REVIEW';
    return (
      <Screen back={false}>
        {held ? (
          <Empty
            icon={Gem}
            tone="violet"
            title="A moderator checks this first"
            text={`${HOLD[result.hold_reason ?? ''] ?? 'This request needs a quick human check'}. This is routine and isn't a rejection. ${firstName(it.owner_name)} hasn't seen it yet.`}
            action={<Button label="Back to the item" onPress={() => router.replace(`/item/${it.id}`)} />}
          />
        ) : (
          <Done
            title={`Sent to ${firstName(it.owner_name)}`}
            text={`${firstName(it.owner_name)} sees an evidence report about this loan and has 72 hours to reply. You'll get a notification either way.`}
          />
        )}
        <Card>
          <Timeline
            steps={[
              {
                state: 'done',
                title: 'Request sent',
                detail: periodText(period),
              },
              {
                state: 'done',
                title: 'Membership confirmed',
                detail: 'From your saved locality result',
              },
              held
                ? {
                    state: 'now',
                    title: 'With a moderator',
                    detail: 'They clear it, add safeguards or restrict it, always with a written reason',
                  }
                : { state: 'done', title: 'Evidence report prepared' },
              {
                state: held ? 'todo' : 'now',
                title: `${firstName(it.owner_name)} decides`,
                detail: 'Within 72 hours',
              },
            ]}
          />
        </Card>
        <Stack gap={space.sm} style={{ marginTop: space.xl }}>
          <Button label="See the request" block onPress={() => router.replace(`/request/${result.transaction_id}`)} />
          <Button label="Back to search" kind="ghost" block onPress={() => router.replace('/borrow')} />
        </Stack>
      </Screen>
    );
  }

  return (
    <Screen
      title="Request to borrow"
      sub="Pick the days you need it. Tap the first day, then the last."
      backFallback={`/item/${it.id}`}
      backLabel={it.title}
      size="md"
      asideHead={
        <ItemHead
          title={it.title}
          url={it.photos?.[0]}
          category={it.category_name}
          sub={`From ${it.owner_name} · ${it.deposit_amount ? `${rs(it.deposit_amount)} deposit` : 'no deposit'}`}
        />
      }
      footerTitle="Your request"
      footerNote={`${firstName(it.owner_name)} gets it with an evidence report. Nothing is charged.`}
      footer={
        <>
          <FormError>{create.error?.message}</FormError>
          <Button
            label={start ? `Send request · ${periodText(period, { backBy: false })}` : 'Pick your dates'}
            block
            disabled={!start}
            loading={create.isPending}
            onPress={() =>
              start &&
              end &&
              create.mutate(
                {
                  item_id: it.id,
                  start_date: start,
                  end_date: end,
                  message: message.trim() || null,
                },
                { onSuccess: setResult },
              )
            }
          />
        </>
      }>
      <Card>
        <T v="h3">When do you need it?</T>
        <T v="small" color="text2" style={{ marginTop: 4, marginBottom: 14 }}>
          Tap the day you collect it, then the day it comes back.
        </T>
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
      {start ? (
        <Card tone="muted" style={{ marginTop: space.lg }}>
          <KV
            rows={[
              ['Dates', periodText(period, { backBy: false })],
              ['Back by', end ? fromISO(end).toDateString() : ''],
              ['Deposit', rs(it.deposit_amount)],
            ]}
          />
        </Card>
      ) : null}
      <Stack style={{ marginTop: space.lg }}>
        <Field
          label="Message to the lender (optional)"
          value={message}
          onChangeText={setMessage}
          multiline
          max={500}
          placeholder="Hi! It's for my sister's mehndi on Saturday."
        />
        <Row gap={space.sm} align="flex-start">
          <Icon as={Info} size={16} />
          <T v="xs" color="text2" style={{ flex: 1 }}>
            The lender sees an evidence report about this loan, not a score about you. No history yet just means “not enough history”, never a
            negative mark.
          </T>
        </Row>
      </Stack>
    </Screen>
  );
}

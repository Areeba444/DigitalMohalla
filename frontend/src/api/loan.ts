/**
 * Everything one loan screen needs, derived from GET /requests/{id}, its event stream and the inbox.
 *
 * The API doesn't expose pending counter-offers or extensions as fields, and EventOut carries no
 * payload, so:
 *  - "pending" = the latest of counter_offered / counter_accepted / counter_declined is counter_offered
 *    (same for extension_requested / _approved / _declined);
 *  - the proposed dates come from the matching notification's payload (proposed_period, new_due).
 */
import { useMemo } from 'react';

import { fromISO, parsePeriod, weekdayDayMonth } from '@/lib/format';

import { useEvents, useItem, useNotifications, useRequest, type EventRow, type Report } from './hooks';

const RESPONSE_WINDOW_H = 72; // engine config scheduler_b13.request_response_window_hours

function latest(events: EventRow[], types: string[]) {
  return [...events].filter((e) => types.includes(e.event_type)).sort((a, b) => b.stream_seq - a.stream_seq)[0];
}

export function useLoan(id: string) {
  const req = useRequest(id);
  const ev = useEvents(id);
  const inbox = useNotifications();
  const item = useItem(req.data?.item_id ?? '');

  const derived = useMemo(() => {
    const events = ev.data ?? [];
    const r = req.data;
    /* An approved extension moves the booking but not `requested_period`, so the live due date comes
       from the item's booked period that starts on this loan's first day. */
    const asked = parsePeriod(r?.requested_period);
    const booked = (item.data?.booked_periods ?? []).map(parsePeriod).find((p) => p && asked && p.start === asked.start);
    const period = booked && asked && booked.end !== asked.end ? `[${booked.start},${booked.end})` : (r?.requested_period ?? '');
    const dueEnd = (booked ?? asked)?.end ?? null;
    const due = dueEnd ? weekdayDayMonth(fromISO(dueEnd)) : '';
    const notes = inbox.data?.notifications ?? [];
    const forThis = (type: string) =>
      notes.filter((n) => n.type === type && String((n.payload as Record<string, unknown>).transaction_id ?? '') === id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

    const counterLast = latest(events, ['counter_offered', 'counter_accepted', 'counter_declined']);
    const counterPending = r?.state === 'ASSESSED' && counterLast?.event_type === 'counter_offered';
    const counterNote = forThis('counter_offered');
    const counterPeriod = counterNote ? String((counterNote.payload as Record<string, unknown>).proposed_period ?? '') : null;

    const extLast = latest(events, ['extension_requested', 'extension_approved', 'extension_declined']);
    const extensionPending = r?.state === 'ACTIVE' && extLast?.event_type === 'extension_requested';
    const extNote = forThis('extension_requested');
    const newDue = extNote ? String((extNote.payload as Record<string, unknown>).new_due ?? '') : '';
    const extensionDue = /^\d{4}-\d{2}-\d{2}/.test(newDue) ? weekdayDayMonth(fromISO(newDue)) : newDue || null;

    const created = latest(events, ['request_created']);
    const assessed = latest(events, ['assessment_generated', 'counter_offered']);
    const replyBy =
      r?.state === 'ASSESSED' && (assessed ?? created)
        ? new Date(new Date((assessed ?? created)!.occurred_at).getTime() + RESPONSE_WINDOW_H * 3_600_000).toISOString()
        : null;

    const report = (phase: string, role: string): Report | undefined =>
      (r?.reports ?? []).filter((x) => x.phase === phase && x.reporter_role === role).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

    const hadDispute = events.some((e) => e.event_type === 'dispute_opened');
    return { events, counterPending, counterPeriod, extensionPending, extensionDue, replyBy, report, hadDispute, period, dueEnd, due };
  }, [ev.data, req.data, inbox.data, item.data, id]);

  return {
    q: req,
    r: req.data,
    eventsQ: ev,
    ...derived,
    item: item.data,
    isLender: req.data?.your_role === 'LENDER',
    other: req.data ? (req.data.your_role === 'LENDER' ? req.data.borrower_name : req.data.lender_name) : '',
    can: (a: string) => (req.data?.available_actions ?? []).includes(a),
    refetch: () => {
      req.refetch();
      ev.refetch();
      inbox.refetch();
      item.refetch();
    },
  };
}

// Dates, periods and copy helpers. Input / expected / actual is the assertion itself.
import { ASSURANCE, journeyStep, noteView, safeguardText } from '@/lib/copy';
import { addDays, fromISO, parsePeriod, periodDays, periodText, rs, timeLeft, toISO } from '@/lib/format';
import { loanColumn } from '@/ui/cards';

describe('periods from the API (PostgreSQL range text, end exclusive)', () => {
  const tstz = '["2026-10-23 00:00:00+00","2026-10-26 00:00:00+00")';
  it('parses tstzrange and daterange text', () => {
    expect(parsePeriod(tstz)).toEqual({ start: '2026-10-23', end: '2026-10-26' });
    expect(parsePeriod('[2026-10-23,2026-10-26)')).toEqual({ start: '2026-10-23', end: '2026-10-26' });
    expect(parsePeriod(null)).toBeNull();
    expect(parsePeriod('garbage')).toBeNull();
  });
  it('shows the last day borrowed and the back-by day', () => {
    expect(periodText(tstz)).toBe('23–25 Oct · back by 26 Oct');
    expect(periodText(tstz, { backBy: false })).toBe('23–25 Oct');
    expect(periodDays(tstz)).toBe(3);
  });
  it('a one-day loan reads as one day', () => {
    expect(periodText('[2026-10-23,2026-10-24)', { backBy: false })).toBe('23 Oct');
  });
  it('round-trips local calendar dates without a time-zone shift', () => {
    expect(toISO(fromISO('2026-03-01'))).toBe('2026-03-01');
    expect(toISO(addDays(fromISO('2026-02-28'), 1))).toBe('2026-03-01');
  });
});

describe('money and deadlines', () => {
  it('formats deposits', () => {
    expect(rs(0)).toBe('No deposit');
    expect(rs(2500)).toBe('Rs 2,500');
  });
  it('counts down to a deadline', () => {
    const now = new Date('2026-11-30T10:00:00Z');
    expect(timeLeft('2026-11-30T11:30:00Z', now)).toEqual({ text: '1h 30m left', urgent: true, over: false });
    expect(timeLeft('2026-12-02T12:00:00Z', now).text).toBe('2d 2h left');
    expect(timeLeft('2026-11-30T09:00:00Z', now).over).toBe(true);
  });
});

describe('plain-language copy', () => {
  it('never shows "not enough history" in red (NFR-U-01)', () => {
    expect(ASSURANCE.INSUFFICIENT_EVIDENCE.tone).toBe('sky');
    expect(ASSURANCE.INSUFFICIENT_EVIDENCE.label).toBe('Not enough history yet');
  });
  it('builds notification sentences from type and payload, with a link to the loan', () => {
    const n = noteView('request_received', { transaction_id: 't1', item_title: 'Power Drill' });
    expect(n.title).toBe('New request for your Power Drill');
    expect(n.href).toBe('/request/t1');
    const ask = noteView('information_requested', { transaction_id: 't1', question: 'Where was it stored?' });
    expect(ask.href).toBe('/case/t1');
    expect(noteView('something_new', { transaction_id: 't9' }).href).toBe('/request/t9');
  });
  it('reads safeguards whether they are objects or strings', () => {
    expect(safeguardText({ code: 'DEPOSIT_RECORD', label: 'Record the deposit' })).toBe('Record the deposit');
    expect(safeguardText('Meet in daylight')).toBe('Meet in daylight');
    expect(safeguardText(null)).toBe('');
  });
  it('places each state on the six-step journey', () => {
    expect(journeyStep('ASSESSED')).toBe(0);
    expect(journeyStep('ACTIVE')).toBe(3);
    expect(journeyStep('COMPLETED')).toBe(6);
    expect(journeyStep('DECLINED')).toBe(-1);
  });
});

describe('activity board columns', () => {
  it('puts what needs you first', () => {
    expect(loanColumn({ state: 'ASSESSED', your_role: 'LENDER' })).toBe('action');
    expect(loanColumn({ state: 'ASSESSED', your_role: 'BORROWER' })).toBe('waiting');
    expect(loanColumn({ state: 'ACTIVE', your_role: 'BORROWER' })).toBe('active');
    expect(loanColumn({ state: 'RETURN_INITIATED', your_role: 'LENDER' })).toBe('action');
    expect(loanColumn({ state: 'DISPUTED', your_role: 'BORROWER' })).toBe('action');
    expect(loanColumn({ state: 'COMPLETED', your_role: 'LENDER' })).toBe('done');
    expect(loanColumn({ state: 'HELD_FOR_REVIEW', your_role: 'BORROWER' })).toBe('waiting');
  });
});

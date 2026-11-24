/** Dates, periods and money. Pure functions, no React. */

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const pad = (n: number) => String(n).padStart(2, '0');
/** Local calendar date as yyyy-mm-dd (what the API's date fields expect). */
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Parses yyyy-mm-dd as a local calendar date (never shifted by the time zone). */
export function fromISO(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export const dayMonth = (d: Date) => `${d.getDate()} ${MON[d.getMonth()]}`;
export const weekdayDayMonth = (d: Date) => `${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;

/**
 * Lending periods arrive as PostgreSQL range text, e.g. `["2026-10-23 00:00:00+00","2026-10-26 00:00:00+00")`
 * or `[2026-10-23,2026-10-26)`. The upper bound is exclusive: the item is back on that day.
 */
export function parsePeriod(p: string | null | undefined): { start: string; end: string } | null {
  if (!p) return null;
  const m = p.match(/\d{4}-\d{2}-\d{2}/g);
  return m && m.length >= 2 ? { start: m[0], end: m[1] } : null;
}

/** "14–16 Oct · back by 17 Oct". */
export function periodText(p: string | null | undefined, { backBy = true } = {}): string {
  const r = parsePeriod(p);
  if (!r) return '';
  const s = fromISO(r.start);
  const e = fromISO(r.end);
  const last = addDays(e, -1);
  const span =
    s.getMonth() === last.getMonth()
      ? sameDay(s, last)
        ? dayMonth(s)
        : `${s.getDate()}–${dayMonth(last)}`
      : `${dayMonth(s)} – ${dayMonth(last)}`;
  return backBy ? `${span} · back by ${dayMonth(e)}` : span;
}

export function periodDays(p: string | null | undefined): number {
  const r = parsePeriod(p);
  if (!r) return 0;
  return Math.round((fromISO(r.end).getTime() - fromISO(r.start).getTime()) / 86_400_000);
}

export const rs = (n: number | null | undefined) =>
  n ? `Rs ${Math.round(Number(n)).toLocaleString('en-US')}` : 'No deposit';

/** "Just now", "5 min ago", "3 h ago", "2 d ago", then a date. */
export function ago(iso: string, now = new Date()): string {
  const m = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${Math.floor(m)} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} h ago`;
  if (m < 10080) return `${Math.floor(m / 1440)} d ago`;
  return dayMonth(new Date(iso));
}

/** "13 Oct, 6:04 pm". */
export function stamp(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  return `${dayMonth(d)}, ${h % 12 || 12}:${pad(d.getMinutes())} ${h < 12 ? 'am' : 'pm'}`;
}

/** Time left until a deadline, for countdown chips. */
export function timeLeft(iso: string, now = new Date()): { text: string; urgent: boolean; over: boolean } {
  const m = Math.floor((new Date(iso).getTime() - now.getTime()) / 60_000);
  if (m <= 0) return { text: "Time's up", urgent: true, over: true };
  const text = m < 60 ? `${m}m left` : m < 1440 ? `${Math.floor(m / 60)}h ${m % 60}m left` : `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h left`;
  return { text, urgent: m < 120, over: false };
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const firstName = (n: string) => n.replace(/\(.*\)/, '').trim().split(/\s+/)[0] ?? n;

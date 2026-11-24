/**
 * API values in plain words, with the icon and tone each one uses. Ported from the prototype's
 * `core.js` maps and kept in one place so every screen says the same thing.
 * Rule: "not enough history" is sky (neutral), never red; disputes are coral; holds are violet.
 */
import {
  AlarmClock,
  BellRing,
  CalendarPlus,
  CalendarRange,
  CircleCheck,
  CircleHelp,
  CircleX,
  Eye,
  FileDiff,
  Gem,
  Hammer,
  Handshake,
  Hourglass,
  MapPinOff,
  MessageSquareText,
  PackageX,
  Radar,
  Scale,
  ServerCrash,
  ShieldCheck,
  Sprout,
  Star,
  TimerOff,
  UserCheck,
  UserX,
  type LucideIcon,
} from 'lucide-react-native';

import type { Tone } from '@/theme/tokens';

import { dayMonth, fromISO, periodText } from './format';

export const ASSURANCE: Record<string, { label: string; icon: LucideIcon; tone: Tone }> = {
  SUFFICIENT_EVIDENCE: { label: 'Enough evidence', icon: ShieldCheck, tone: 'green' },
  REVIEW_RECOMMENDED: { label: 'Review recommended', icon: Eye, tone: 'saffron' },
  INSUFFICIENT_EVIDENCE: { label: 'Not enough history yet', icon: Sprout, tone: 'sky' },
  ACTIVE_DISPUTE: { label: 'Open dispute', icon: Scale, tone: 'coral' },
};

/** Lifecycle state as the person sees it, plus the tone of its status dot. */
export const LIFECYCLE: Record<string, [string, Tone]> = {
  REQUEST_CREATED: ['Sent', 'sky'],
  LOCALITY_CHECKED: ['Being checked', 'sky'],
  HELD_FOR_REVIEW: ['With a moderator', 'violet'],
  ASSESSED: ['Waiting for the lender', 'saffron'],
  ACCEPTED: ['Accepted · handover next', 'green'],
  ACTIVE: ['Borrowed', 'green'],
  RETURN_INITIATED: ['Being returned', 'sky'],
  RETURNED: ['Returned', 'green'],
  COMPLETED: ['Completed', 'neutral'],
  DECLINED: ['Declined', 'neutral'],
  CANCELLED: ['Cancelled', 'neutral'],
  EXPIRED: ['Expired', 'neutral'],
  NO_SHOW: ['No-show', 'neutral'],
  DISPUTED: ['Disputed · paused', 'coral'],
};
export const lifecycle = (s: string | null | undefined) => LIFECYCLE[s ?? ''] ?? [s ?? 'Unknown', 'neutral' as Tone];
export const ENDED = new Set(['COMPLETED', 'DECLINED', 'CANCELLED', 'EXPIRED', 'NO_SHOW', 'RETURNED']);

/** Six-step journey used by the steppers. */
export const JOURNEY = ['Requested', 'Accepted', 'Handover', 'Borrowed', 'Returned', 'Done'];
export function journeyStep(state: string | null | undefined): number {
  switch (state) {
    case 'REQUEST_CREATED':
    case 'LOCALITY_CHECKED':
    case 'HELD_FOR_REVIEW':
    case 'ASSESSED':
      return 0;
    case 'ACCEPTED':
      return 2;
    case 'ACTIVE':
      return 3;
    case 'RETURN_INITIATED':
    case 'RETURNED':
      return 4;
    case 'COMPLETED':
      return 6;
    default:
      return -1;
  }
}

export const POLICY: Record<string, string> = {
  PROCEED: 'Fine to lend',
  PROCEED_WITH_SAFEGUARDS: 'Lend with the safeguards below',
  REQUEST_VERIFICATION: 'Take a closer look before lending',
  RESTRICT_HIGH_VALUE: 'High value: a moderator checks first',
  ESCALATE: 'Sent to a moderator',
};

export const HOLD: Record<string, string> = {
  locality_inconclusive: 'Locality result unclear',
  locality_conflict: 'Locality result conflicts with the community',
  manipulation_risk: 'Unusual rating pattern, two signals',
  high_value_low_confidence: 'High value, weak or dissimilar evidence',
  engine_failure: "The assessment didn't finish",
};

export const RISK: Record<number, string> = {
  1: 'No notable signals',
  2: 'Something to monitor',
  3: 'Extra verification advised',
  4: 'Moderator review',
};

export const CONDITION: Record<string, string> = { NEW: 'New', GOOD: 'Good', FAIR: 'Fair', WORN: 'Worn' };
export const CONDITION_TONE: Record<string, Tone> = { NEW: 'green', GOOD: 'green', FAIR: 'saffron', WORN: 'neutral' };
export const BAND: Record<string, string> = { LOW: 'Up to Rs 5,000', MEDIUM: 'Rs 5,001 to 15,000', HIGH: 'Over Rs 15,000' };
export const BAND_SHORT: Record<string, string> = { LOW: 'Low value', MEDIUM: 'Medium value', HIGH: 'High value' };

export const DISPUTE_REASON: Record<string, { label: string; icon: LucideIcon }> = {
  DAMAGE: { label: 'Damage', icon: Hammer },
  NON_RETURN: { label: 'Not returned', icon: PackageX },
  CONDITION_MISMATCH: { label: "Condition doesn't match", icon: FileDiff },
  NO_SHOW: { label: 'No-show', icon: UserX },
  OTHER: { label: 'Something else', icon: CircleHelp },
};

export const TRIGGER: Record<string, { label: string; icon: LucideIcon; tone: Tone }> = {
  DISPUTE: { label: 'Dispute', icon: Scale, tone: 'coral' },
  MANIPULATION_FLAG: { label: 'Unusual activity', icon: Radar, tone: 'violet' },
  HIGH_VALUE_LOW_CONFIDENCE: { label: 'High value', icon: Gem, tone: 'violet' },
  LOCALITY_HOLD: { label: 'Locality', icon: MapPinOff, tone: 'violet' },
  ENGINE_FAILURE: { label: 'Engine failure', icon: ServerCrash, tone: 'neutral' },
};

export const CASE_STATUS: Record<string, [string, Tone]> = {
  OPEN: ['Open', 'saffron'],
  AWAITING_INFORMATION: ['Waiting for a reply', 'sky'],
  DECIDED: ['Decided', 'green'],
  APPEALED: ['Appealed', 'violet'],
  REVERSED: ['Reversed', 'coral'],
  WITHDRAWN: ['Withdrawn', 'neutral'],
  CLOSED: ['Closed', 'neutral'],
};
export const caseStatus = (s: string) => CASE_STATUS[s] ?? [s, 'neutral' as Tone];

export const LOCALITY: Record<string, { title: string; tone: Tone }> = {
  VERIFIED: { title: 'Locality confirmed', tone: 'green' },
  INCONCLUSIVE: { title: 'A moderator will take a look', tone: 'sky' },
  CONFLICTING: { title: 'A moderator will review this', tone: 'violet' },
};

export const MEMBERSHIP: Record<string, [string, Tone]> = {
  APPROVED: ['Member', 'green'],
  PENDING: ['Waiting for a moderator', 'saffron'],
  INFO_REQUESTED: ['Moderator asked for more', 'sky'],
  REJECTED: ['Not approved', 'neutral'],
  REVERSED: ['Reversed', 'neutral'],
  SUSPENDED: ['Suspended', 'coral'],
};

export const ROLE_DIMENSIONS: Record<string, [string, string][]> = {
  // ReviewIn rates the *other* party; keys follow engine config reviews_d1.dimensions.
  BORROWER: [
    ['punctuality', 'On time'],
    ['care_for_item', 'Care for the item'],
    ['communication', 'Communication'],
    ['follow_terms', 'Followed the terms'],
  ],
  LENDER: [
    ['condition_accuracy', 'Item as described'],
    ['fair_terms', 'Fair terms'],
    ['responsiveness', 'Responsiveness'],
    ['dispute_fairness', 'Fairness if something went wrong'],
  ],
};

/** Plain words for lifecycle events in the loan timeline (GET /transactions/{id}/events). */
export const EVENT: Record<string, string> = {
  request_created: 'Request sent',
  locality_checked: 'Membership confirmed',
  held_for_review: 'Sent to a moderator',
  moderator_cleared: 'Cleared by a moderator',
  assessment_generated: 'Evidence report prepared',
  request_accepted: 'Accepted',
  request_declined: 'Declined',
  request_cancelled: 'Cancelled',
  request_expired: 'Expired with no reply',
  counter_offered: 'New dates suggested',
  counter_accepted: 'New dates taken',
  counter_declined: 'Original dates kept',
  handover_confirmed: 'Handover confirmed · loan started',
  no_show: 'Closed as a no-show',
  extension_requested: 'More days requested',
  extension_approved: 'Extension approved',
  extension_declined: 'Extension declined',
  reminder_sent: 'Reminder sent',
  return_initiated: 'Return started',
  return_confirmed: 'Return confirmed',
  transaction_closed: 'Completed',
  dispute_opened: 'Problem reported · loan paused',
  dispute_withdrawn: 'Report withdrawn',
  dispute_resolved: 'Decided by a moderator',
};
export const eventLabel = (t: string) => EVENT[t] ?? t.replace(/_/g, ' ');

/* ---------------- Notifications: GET /notifications -> { type, payload } ---------------- */
type P = Record<string, unknown>;
const s = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const item = (p: P) => s(p.item_title) || 'your item';

export type NoteView = { title: string; body: string; icon: LucideIcon; tone: Tone; href: string | null };

export function noteView(type: string, p: P): NoteView {
  const txn = s(p.transaction_id);
  const loan = txn ? `/request/${txn}` : null;
  const kase = txn ? `/case/${txn}` : null;
  const table: Record<string, Omit<NoteView, 'href'> & { href?: string | null }> = {
    request_received: { title: `New request for your ${item(p)}`, body: 'Read the evidence report and reply within 72 hours', icon: BellRing, tone: 'saffron' },
    request_accepted: { title: 'Request accepted', body: `${item(p)}. Plan the handover`, icon: CircleCheck, tone: 'green' },
    request_declined: { title: 'Request declined', body: `${item(p)}${p.reason ? `: ${s(p.reason)}` : ''}`, icon: CircleX, tone: 'neutral' },
    request_expired: { title: 'Request expired', body: `${item(p)}: no reply within 72 hours`, icon: TimerOff, tone: 'neutral' },
    counter_offered: { title: 'New dates suggested', body: `${item(p)}${p.proposed_period ? `: ${periodText(s(p.proposed_period), { backBy: false })}` : ''}`, icon: CalendarRange, tone: 'sky' },
    counter_accepted: { title: 'Your suggested dates were taken', body: item(p), icon: CalendarRange, tone: 'green' },
    counter_declined: { title: 'They kept their original dates', body: item(p), icon: CalendarRange, tone: 'neutral' },
    handover_reminder: { title: 'Handover today', body: `${item(p)}. Confirm it when you collect`, icon: Handshake, tone: 'saffron' },
    confirmation_reminder: { title: 'Please confirm the handover', body: item(p), icon: Handshake, tone: 'saffron' },
    return_reminder: { title: 'Due back soon', body: item(p), icon: AlarmClock, tone: 'sky' },
    return_due_today: { title: 'Your item is due back today', body: item(p), icon: AlarmClock, tone: 'sky' },
    confirm_return_reminder: { title: 'Please confirm the return', body: item(p), icon: AlarmClock, tone: 'saffron' },
    extension_requested: { title: 'More days requested', body: `${item(p)}${p.new_due ? `, until ${dayMonth(fromISO(s(p.new_due)))}` : ''}`, icon: CalendarPlus, tone: 'sky' },
    extension_decided: { title: 'Extension approved', body: item(p), icon: CalendarPlus, tone: 'green' },
    extension_declined: { title: 'Extension declined', body: `${item(p)}. The due date stays the same`, icon: CalendarPlus, tone: 'neutral' },
    review_received: { title: 'You have a new review', body: "It's part of your profile now", icon: Star, tone: 'green' },
    dispute_opened: { title: 'A problem was reported', body: `${item(p)}. The loan is paused`, icon: Scale, tone: 'coral', href: kase },
    case_opened: { title: 'New case in your community', body: s(p.trigger).replace(/_/g, ' ').toLowerCase() || 'Open the case queue', icon: Scale, tone: 'violet', href: '/console' },
    information_requested: { title: 'A moderator asked you a question', body: p.question ? `“${s(p.question)}”` : 'Reply within 72 hours', icon: MessageSquareText, tone: 'coral', href: kase },
    info_requested: { title: 'A moderator asked you a question', body: p.question ? `“${s(p.question)}”` : 'Reply within 72 hours', icon: MessageSquareText, tone: 'coral', href: kase },
    information_received: { title: 'A party answered', body: 'Open the case to read it', icon: MessageSquareText, tone: 'sky', href: '/console' },
    info_received: { title: 'A party answered', body: 'Open the case to read it', icon: MessageSquareText, tone: 'sky', href: '/console' },
    dispute_resolved: { title: 'The moderator decided', body: `${item(p)}. You can appeal within 7 days`, icon: Scale, tone: 'green', href: kase },
    appeal_filed: { title: 'The other party appealed', body: 'A second moderator reviews the decision', icon: Scale, tone: 'violet', href: kase },
    appeal_to_decide: { title: 'An appeal needs a second moderator', body: 'You were not part of the first decision', icon: Scale, tone: 'violet', href: '/console' },
    appeal_decided: { title: 'Appeal decided', body: s(p.result) ? `Result: ${s(p.result).toLowerCase()}` : 'Open the case', icon: Scale, tone: 'green', href: kase },
    appeal_upheld: { title: 'Appeal decided: decision upheld', body: p.reason ? `“${s(p.reason)}”` : 'The first decision stands', icon: Scale, tone: 'neutral', href: kase },
    appeal_overturned: { title: 'Appeal decided: decision overturned', body: p.reason ? `“${s(p.reason)}”` : "The loan's outcome is re-evaluated", icon: Scale, tone: 'green', href: kase },
    decision_reversed: { title: 'A decision was reversed', body: p.reason ? `“${s(p.reason)}”` : 'The evidence it produced no longer counts', icon: Scale, tone: 'coral', href: kase },
    dispute_withdrawn: { title: 'Report withdrawn', body: `${item(p)}. The loan carries on`, icon: Scale, tone: 'neutral', href: loan },
    no_show: { title: "The handover didn't happen", body: `${item(p)}. Closed as a no-show and the dates were released`, icon: UserX, tone: 'neutral' },
    information_deadline_passed: { title: 'The reply deadline passed', body: 'The case goes ahead with what is there', icon: TimerOff, tone: 'neutral', href: kase },
    info_deadline_passed: { title: 'The reply deadline passed', body: 'The case goes ahead with what is there', icon: TimerOff, tone: 'neutral', href: kase },
    membership_auto_approved: { title: `Welcome to ${s(p.community_name) || 'the community'}`, body: 'You can borrow and lend now', icon: UserCheck, tone: 'green', href: '/borrow' },
    membership_reversed: { title: 'Membership update', body: p.reason ? `“${s(p.reason)}”` : 'A moderator reversed a decision', icon: UserCheck, tone: 'neutral', href: '/communities' },
    listing_expired: { title: 'Listing expired', body: `${item(p)}. Renew it from My listings`, icon: PackageX, tone: 'neutral', href: '/listings' },
    membership_decided: { title: s(p.status) === 'APPROVED' ? `Welcome to ${s(p.community_name) || 'the community'}` : 'Membership update', body: s(p.status) ? `Status: ${s(p.status).toLowerCase().replace(/_/g, ' ')}` : '', icon: UserCheck, tone: 'green', href: '/communities' },
    membership_request: { title: 'New join request', body: s(p.community_name) || 'Open join requests', icon: UserCheck, tone: 'saffron', href: '/console/members' },
    membership_requested: { title: 'New join request', body: s(p.community_name) || 'Open join requests', icon: UserCheck, tone: 'saffron', href: '/console/members' },
    member_joined: { title: 'A new neighbour joined', body: s(p.community_name), icon: UserCheck, tone: 'green', href: null },
  };
  const v = table[type];
  if (!v) return { title: type.replace(/_/g, ' '), body: item(p), icon: Hourglass, tone: 'neutral', href: loan };
  return { ...v, href: v.href === undefined ? loan : v.href };
}

/** Safeguards arrive as `{ code, label }` objects (engine) or plain strings (moderator input). */
export function safeguardText(s: unknown): string {
  if (typeof s === 'string') return s;
  if (s && typeof s === 'object') {
    const o = s as { label?: unknown; code?: unknown };
    return String(o.label ?? o.code ?? '');
  }
  return '';
}

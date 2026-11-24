/** Item and loan cards, memoised for lists. */
import { router } from 'expo-router';
import { Bell, MapPin, ShieldCheck } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MyRequest } from '@/api/hooks';
import { useNotifications } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { ASSURANCE, BAND_SHORT, CONDITION, ENDED, HOLD, journeyStep, lifecycle } from '@/lib/copy';
import { firstName, periodText, rs } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Tone } from '@/theme/tokens';

import { Avatar, Badge, IconButton, Row, Status, T } from './core';
import { ItemArt, Journey } from './data';
import { CONTENT_MAX } from './layout';
import { Logo } from './Logo';

export type ItemCardData = {
  id: string;
  title: string;
  category?: string | null;
  deposit: number;
  owner: string;
  condition?: string | null;
  valueBand?: string;
  community?: string | null;
  sameCommunity?: boolean;
  reason?: string | null;
  available?: boolean | null;
  lender?: { label: string; tone: Tone } | null;
};

/** Grid/list card for an item. `wide` is the list layout used by search results. */
export const ItemCard = memo(function ItemCard({ it, onPress, wide }: { it: ItemCardData; onPress: () => void; wide?: boolean }) {
  const { c } = useTheme();
  const label = `${it.title}, ${rs(it.deposit)}, lent by ${it.owner}${it.reason ? `. ${it.reason}` : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: c.surface3 }}
      style={({ pressed }) => ({
        flex: 1,
        backgroundColor: pressed ? c.surface2 : c.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: c.border,
        overflow: 'hidden',
        flexDirection: wide ? 'row' : 'column',
        padding: wide ? space.md : 0,
        gap: wide ? space.md : 0,
      })}>
      {wide ? <ItemArt category={it.category} title={it.title} size={72} /> : <ItemArt category={it.category} title={it.title} fill rounded={0} />}
      <View style={{ flex: 1, padding: wide ? 0 : space.md, gap: 4 }}>
        <T v="h3" numberOfLines={2}>
          {it.title}
        </T>
        <Row gap={4}>
          <MapPin size={13} color={c.text3} />
          <T v="xs" color="text2" numberOfLines={1} style={{ flex: 1 }}>
            {[it.sameCommunity === false ? it.community : it.community ? 'Your mohalla' : null, it.condition ? CONDITION[it.condition] : it.valueBand ? BAND_SHORT[it.valueBand] : null]
              .filter(Boolean)
              .join(' · ') || it.category}
          </T>
        </Row>
        {it.reason ? (
          <T v="xs" color="text2" numberOfLines={2}>
            {it.reason}
          </T>
        ) : null}
        <Row justify="space-between" gap={space.sm} style={{ marginTop: 4 }}>
          <Row gap={6} style={{ flex: 1 }}>
            <Avatar name={it.owner} size={22} />
            <T v="xs" color="text2" numberOfLines={1} style={{ flexShrink: 1 }}>
              {firstName(it.owner)}
            </T>
            {it.lender ? <Status label={it.lender.label} tone={it.lender.tone} /> : null}
          </Row>
          <T v="smallStrong">{rs(it.deposit)}</T>
        </Row>
        {it.available === false ? <Badge label="Booked for those dates" tone="neutral" /> : null}
      </View>
    </Pressable>
  );
});

/** Which column of the activity board a loan belongs to. */
export function loanColumn(r: Pick<MyRequest, 'state' | 'your_role'>): 'action' | 'waiting' | 'active' | 'done' {
  const s = r.state ?? '';
  const lender = r.your_role === 'LENDER';
  if (ENDED.has(s)) return 'done';
  if (s === 'DISPUTED') return 'action';
  if (lender && (s === 'ASSESSED' || s === 'ACCEPTED' || s === 'RETURN_INITIATED')) return 'action';
  if (!lender && s === 'ACTIVE') return 'active';
  if (lender && s === 'ACTIVE') return 'active';
  if (!lender && (s === 'ACCEPTED' || s === 'RETURN_INITIATED')) return 'action';
  return 'waiting';
}

/** The lifecycle label from the viewer's side, e.g. a lender sees "Your decision", not "Waiting for the lender". */
export function roleLabel(state: string | null | undefined, role: string | null | undefined): [string, Tone] {
  const lender = role === 'LENDER';
  if (state === 'ASSESSED' && lender) return ['Your decision', 'saffron'];
  if (state === 'ACCEPTED') return [lender ? 'Handover: record the checklist' : 'Handover next', 'green'];
  if (state === 'RETURN_INITIATED' && lender) return ['Being returned: check it', 'saffron'];
  if (state === 'ACTIVE' && lender) return ['Lent out', 'green'];
  return lifecycle(state);
}

export const LoanCard = memo(function LoanCard({ r }: { r: MyRequest }) {
  const { c } = useTheme();
  const [label, tone] = roleLabel(r.state, r.your_role);
  const step = journeyStep(r.state);
  const ended = ENDED.has(r.state ?? '');
  const a = ASSURANCE[r.assurance_state ?? ''];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${r.title}, ${r.your_role === 'LENDER' ? 'lent to' : 'borrowing from'} ${r.counterpart_name}. ${label}`}
      onPress={() => router.push(r.state === 'DISPUTED' ? `/case/${r.id}` : `/request/${r.id}`)}
      android_ripple={{ color: c.surface3 }}
      style={({ pressed }) => ({
        backgroundColor: pressed ? c.surface2 : c.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: c.border,
        padding: space.md,
        gap: space.md,
      })}>
      <Row gap={space.md} align="flex-start">
        <ItemArt title={r.title} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="h3" numberOfLines={1}>
            {r.title}
          </T>
          <T v="xs" color="text2" numberOfLines={1}>
            {r.your_role === 'LENDER' ? 'To' : 'From'} {r.counterpart_name} · {periodText(r.requested_period, { backBy: false })}
          </T>
        </View>
      </Row>
      {!ended ? <Journey step={step} alert={r.state === 'DISPUTED'} labels={false} /> : null}
      <Row justify="space-between" wrap gap={space.sm}>
        <Status label={label} tone={tone} />
        {r.state === 'HELD_FOR_REVIEW' && r.hold_reason ? (
          <T v="xs" color="violet">
            {HOLD[r.hold_reason] ?? r.hold_reason}
          </T>
        ) : a && r.your_role === 'LENDER' && r.state === 'ASSESSED' ? (
          <Badge label={a.label} icon={a.icon} tone={a.tone} />
        ) : null}
      </Row>
    </Pressable>
  );
});

/** Top bar on the tab screens: brand, notification bell with unread dot, account. */
export function TopBar({ title }: { title?: string }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, canModerate } = useAuth();
  const n = useNotifications();
  const unread = n.data?.unread_count ?? 0;
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg }}>
      <Row
        justify="space-between"
        style={{ height: 56, paddingHorizontal: space.lg, width: '100%', maxWidth: CONTENT_MAX + space.x3, alignSelf: 'center' }}>
        <Row gap={space.sm}>
          <Logo size={26} />
          <T v="h3">{title ?? 'Digital Mohalla'}</T>
        </Row>
        <Row gap={2}>
          {canModerate ? <IconButton icon={ShieldCheck} label="Moderator console" onPress={() => router.push('/console')} /> : null}
          <IconButton icon={Bell} label={`Notifications, ${unread} unread`} badge={unread > 0} onPress={() => router.push('/notifications')} />
          <Pressable accessibilityRole="button" accessibilityLabel="Your account" onPress={() => router.push('/profile')} hitSlop={6} style={{ marginLeft: 4 }}>
            <Avatar name={user?.name ?? '?'} size={36} tone="green" />
          </Pressable>
        </Row>
      </Row>
    </View>
  );
}

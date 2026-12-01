/** Item and loan cards, memoised for lists. */
import { router } from 'expo-router';
import { Bell, MapPin, ShieldCheck, Sparkles } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MyRequest } from '@/api/hooks';
import { useNotifications } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { ASSURANCE, BAND_SHORT, CONDITION, ENDED, HOLD, journeyStep, lifecycle } from '@/lib/copy';
import { firstName, periodText, rs } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space, type Tone } from '@/theme/tokens';

import { Avatar, Badge, IconButton, Row, Status, T } from './core';
import { ItemPhoto, Journey } from './data';
import { CONTENT_MAX } from './layout';
import { useLayout } from './responsive';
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
  photo?: string | null;
};

/**
 * Item card in the prototype's two forms: the grid card (`.item`: an unboxed 4:3 photo with the
 * title, place and deposit below) and, with `wide`, the search-result row (`resultRow`: photo left,
 * details, badges and the plain-words reason).
 */
export const ItemCard = memo(function ItemCard({ it, onPress, wide }: { it: ItemCardData; onPress: () => void; wide?: boolean }) {
  const { c } = useTheme();
  const label = `${it.title}, ${rs(it.deposit)}, lent by ${it.owner}${it.reason ? `. ${it.reason}` : ''}`;
  const place = [
    it.sameCommunity === false ? it.community : 'Your mohalla',
    it.condition ? CONDITION[it.condition] : it.valueBand ? BAND_SHORT[it.valueBand] : null,
  ]
    .filter(Boolean)
    .join(' · ');
  if (!wide)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={(st) => ({
          flex: 1,
          transform: [{ scale: st.pressed ? 0.98 : 1 }],
          opacity: (st as { hovered?: boolean }).hovered ? 0.92 : 1,
        })}>
        <ItemPhoto url={it.photo} category={it.category} title={it.title} />
        <View style={{ paddingTop: 12, paddingHorizontal: 2, gap: 3 }}>
          <T
            style={{
              fontFamily: font.semibold,
              fontSize: 15.5,
              lineHeight: 20,
              color: c.text,
            }}
            numberOfLines={2}>
            {it.title}
          </T>
          <Row gap={6}>
            <MapPin size={14} color={c.text2} />
            <T
              style={{
                fontSize: 13.5,
                lineHeight: 18,
                color: c.text2,
                fontFamily: font.regular,
                flex: 1,
              }}
              numberOfLines={1}>
              {place}
            </T>
          </Row>
          <Row justify="space-between" gap={space.sm} style={{ marginTop: 5 }}>
            <Row gap={6} style={{ flex: 1 }}>
              <Avatar name={it.owner} size={22} />
              <T v="xs" color="text2" numberOfLines={1} style={{ flexShrink: 1 }}>
                {firstName(it.owner)}
              </T>
              {it.lender ? (
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: c.tone[it.lender.tone].solid,
                  }}
                  accessibilityLabel={it.lender.label}
                />
              ) : null}
            </Row>
            <T style={{ fontFamily: font.semibold, fontSize: 13, color: c.text }}>{it.deposit ? rs(it.deposit) : 'No deposit'}</T>
          </Row>
        </View>
      </Pressable>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: c.surface3 }}
      style={(st) => ({
        backgroundColor: c.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: (st as { hovered?: boolean }).hovered ? c.border2 : c.border,
        padding: 12,
        flexDirection: 'row',
        gap: 16,
        transform: [{ scale: st.pressed ? 0.99 : 1 }],
      })}>
      <ItemPhoto url={it.photo} category={it.category} title={it.title} width={132} ratio={1.2} rounded={14} />
      <View style={{ flex: 1, gap: 6, paddingVertical: 4 }}>
        <T
          style={{
            fontFamily: font.semibold,
            fontSize: 16,
            lineHeight: 21,
            color: c.text,
          }}
          numberOfLines={2}>
          {it.title}
        </T>
        <T v="small" color="text2" numberOfLines={1}>
          {[it.category, it.condition ? CONDITION[it.condition] : null, it.deposit ? `${rs(it.deposit)} deposit` : 'No deposit']
            .filter(Boolean)
            .join(' · ')}
        </T>
        <Row wrap gap={6}>
          {it.lender ? <Badge label={it.lender.label} tone={it.lender.tone} /> : null}
          {it.sameCommunity === false && it.community ? <Badge label={it.community} icon={MapPin} outline /> : null}
          {it.available === false ? (
            <Badge label="Booked on your dates" tone="saffron" />
          ) : it.available ? (
            <Badge label="Free on your dates" tone="green" />
          ) : null}
        </Row>
        {it.reason ? (
          <Row gap={6} align="flex-start" style={{ marginTop: 'auto' }}>
            <Sparkles size={13} color={c.text2} />
            <T v="xs" color="text2" numberOfLines={2} style={{ flex: 1 }}>
              {it.reason}
            </T>
          </Row>
        ) : null}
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
        borderRadius: 16,
        borderWidth: 1,
        borderColor: c.border,
        padding: 12,
        gap: 12,
      })}>
      <Row gap={12} align="flex-start">
        <ItemPhoto title={r.title} width={54} ratio={1} rounded={12} />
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
  const { wide } = useLayout();
  if (wide) return null; // the desktop SiteNav replaces it
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg }}>
      <Row
        justify="space-between"
        style={{
          height: 56,
          paddingHorizontal: space.lg,
          width: '100%',
          maxWidth: CONTENT_MAX + space.x3,
          alignSelf: 'center',
        }}>
        <Row gap={space.sm}>
          <Logo size={26} />
          <T v="h3">{title ?? 'Digital Mohalla'}</T>
        </Row>
        <Row gap={2}>
          {canModerate ? <IconButton icon={ShieldCheck} label="Moderator console" onPress={() => router.push('/console')} /> : null}
          <IconButton icon={Bell} label={`Notifications, ${unread} unread`} badge={unread > 0} onPress={() => router.push('/notifications')} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Your account"
            onPress={() => router.push('/profile')}
            hitSlop={6}
            style={{ marginLeft: 4 }}>
            <Avatar name={user?.name ?? '?'} size={36} tone="green" />
          </Pressable>
        </Row>
      </Row>
    </View>
  );
}

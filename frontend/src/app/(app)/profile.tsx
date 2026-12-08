import { router } from 'expo-router';
import { Bell, FlaskConical, LayoutDashboard, LogOut, Package, ScrollText, ShieldCheck, TimerReset, UsersRound } from 'lucide-react-native';

import { useNotifications } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { useTheme, type ThemeChoice } from '@/theme/ThemeProvider';
import { space, type PaletteName } from '@/theme/tokens';
import { Avatar, Badge, Button, Card, Icon, ListRow, Row, Stack, T } from '@/ui/core';
import { Segmented } from '@/ui/form';
import { Screen, Section } from '@/ui/layout';

/** Account, shortcuts, appearance and sign-out. */
export default function Profile() {
  const { user, role, canModerate, signOut } = useAuth();
  const { choice, setChoice, palette, setPalette } = useTheme();
  const n = useNotifications();
  const admin = role === 'ADMIN';
  return (
    <Screen size="lg" backFallback="/">
      <Card>
        <Row gap={space.lg}>
          <Avatar name={user?.name ?? '?'} size={64} tone="green" />
          <Stack gap={4} style={{ flex: 1 }}>
            <T v="title">{user?.name}</T>
            <T v="small" color="text2" selectable>
              {user?.email}
            </T>
            <Row gap={6} wrap>
              <Badge label={admin ? 'Platform admin' : 'Resident'} tone={admin ? 'violet' : 'green'} />
              {canModerate && !admin ? <Badge label="Moderator" tone="violet" icon={ShieldCheck} /> : null}
            </Row>
          </Stack>
        </Row>
      </Card>

      <Section title="You">
        <Card pad={space.md}>
          <ListRow
            icon={ShieldCheck}
            tone="sky"
            title="My evidence"
            sub="What others see about your loans"
            onPress={() => router.push('/evidence')}
          />
          <ListRow icon={Package} tone="saffron" title="My listings" sub="Drafts, live and paused" onPress={() => router.push('/listings')} />
          <ListRow
            icon={Bell}
            tone="coral"
            title="Notifications"
            sub={n.data?.unread_count ? `${n.data.unread_count} unread` : 'All caught up'}
            onPress={() => router.push('/notifications')}
          />
          <ListRow icon={UsersRound} tone="green" title="Communities" sub="Join, or invite a neighbour" onPress={() => router.push('/communities')} />
        </Card>
      </Section>

      <Section title={canModerate ? 'Consoles' : 'Moderator tools'}>
        <Card pad={space.md}>
          <ListRow
            icon={LayoutDashboard}
            tone="violet"
            title="Moderator console"
            sub={canModerate ? 'Cases, holds and join requests' : 'Only for community moderators. You see cases from communities you moderate.'}
            onPress={() => router.push('/console')}
          />
          {admin ? (
            <>
              <ListRow
                icon={ScrollText}
                tone="neutral"
                title="Audit log"
                sub="Filters, masking, tamper checks"
                onPress={() => router.push('/console/audit')}
              />
              <ListRow
                icon={TimerReset}
                tone="neutral"
                title="Scheduled jobs"
                sub="Reminders, expiry, overdue escalation"
                onPress={() => router.push('/console/jobs')}
              />
            </>
          ) : null}
        </Card>
      </Section>

      <Section title="Appearance">
        <Segmented<PaletteName>
          label="Colour palette"
          value={palette}
          onChange={setPalette}
          options={[
            ['rose', 'Rose courtyard'],
            ['moss', 'Moss & cream'],
          ]}
        />
        <Segmented<ThemeChoice>
          label="Theme"
          value={choice}
          onChange={setChoice}
          options={[
            ['system', 'System'],
            ['light', 'Light'],
            ['dark', 'Dark'],
          ]}
        />
      </Section>

      <Section title="About">
        <Card tone="muted">
          <Row gap={space.sm} align="flex-start">
            <Icon as={FlaskConical} size={18} />
            <T v="small" color="text2" style={{ flex: 1 }}>
              Everything you see is synthetic demo data. Every assessment is decision support, not a guarantee. Only your approximate area is kept; no
              exact address and no CNIC.
            </T>
          </Row>
        </Card>
      </Section>

      <Button label="Sign out" icon={LogOut} kind="secondary" block style={{ marginTop: space.xl }} onPress={signOut} />
    </Screen>
  );
}

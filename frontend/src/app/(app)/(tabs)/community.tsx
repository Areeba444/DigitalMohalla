import { router } from 'expo-router';
import { MapPin, ShieldCheck, Sparkles, Ticket, UsersRound } from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useCommunities } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { SOON } from '@/lib/soon';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { TopBar } from '@/ui/cards';
import { Badge, Button, Card, ListRow, Row, T, ToneIcon } from '@/ui/core';
import { CONTENT_MAX, ErrorView, Section, SkeletonList } from '@/ui/layout';
import { TAB_SPACE } from '@/ui/TabBar';

export default function Community() {
  const { c } = useTheme();
  const { canModerate } = useAuth();
  const q = useCommunities();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_SPACE + space.xl }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={c.primary} colors={[c.primary]} />}>
        <View style={{ width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', paddingHorizontal: space.lg }}>
          <T v="title" accessibilityRole="header">
            Community
          </T>
          <T v="body" color="text2" style={{ marginTop: 6 }}>
            Your mohalla, the people who keep it fair, and what's coming next.
          </T>

          <Section title="Communities" action={<Button label="See all" kind="ghost" size="sm" onPress={() => router.push('/communities')} />}>
            {q.isLoading ? (
              <SkeletonList n={2} h={72} />
            ) : q.error ? (
              <ErrorView error={q.error} onRetry={q.refetch} />
            ) : (
              <Card pad={space.md}>
                {(q.data ?? []).slice(0, 4).map((cm) => (
                  <ListRow
                    key={cm.id}
                    icon={MapPin}
                    tone="green"
                    title={cm.name}
                    sub={`${cm.member_count} members · ${cm.join_policy === 'OPEN' ? 'open to join' : 'moderator approval'}`}
                    onPress={() => router.push(`/communities/${cm.id}`)}
                  />
                ))}
              </Card>
            )}
            <Row gap={space.md}>
              <Card onPress={() => router.push('/invite')} style={{ flex: 1, gap: space.sm }} accessibilityLabel="Invite a neighbour">
                <ToneIcon icon={Ticket} tone="saffron" size={36} />
                <T v="h3">Invite a neighbour</T>
                <T v="xs" color="text2">
                  A one-time code, valid 7 days
                </T>
              </Card>
              <Card onPress={() => router.push('/communities')} style={{ flex: 1, gap: space.sm }} accessibilityLabel="Join a community">
                <ToneIcon icon={UsersRound} tone="green" size={36} />
                <T v="h3">Join a mohalla</T>
                <T v="xs" color="text2">
                  Location check or invitation
                </T>
              </Card>
            </Row>
          </Section>

          {canModerate ? (
            <Section title="Keeping it fair">
              <Card onPress={() => router.push('/console')} accessibilityLabel="Open the moderator console">
                <Row gap={space.md}>
                  <ToneIcon icon={ShieldCheck} tone="green" />
                  <View style={{ flex: 1 }}>
                    <T v="h3">Moderator console</T>
                    <T v="small" color="text2">
                      Cases, join requests and the audit log
                    </T>
                  </View>
                </Row>
              </Card>
            </Section>
          ) : null}

          <Section title="Coming soon" action={<Badge label="Previews" icon={Sparkles} tone="violet" />}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
              {SOON.map((m) => (
                <Card key={m.key} onPress={() => router.push(`/soon/${m.key}`)} accessibilityLabel={`${m.title}, coming soon`} style={{ flexBasis: '46%', flexGrow: 1, gap: space.sm }}>
                  <ToneIcon icon={m.icon} tone={m.tone} size={36} />
                  <T v="h3">{m.title}</T>
                  <T v="xs" color="text3">
                    {m.when}
                  </T>
                </Card>
              ))}
            </View>
          </Section>
        </View>
      </ScrollView>
    </View>
  );
}

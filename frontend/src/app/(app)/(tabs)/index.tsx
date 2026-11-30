import { router } from 'expo-router';
import { HandHeart, Package, Search, ShieldCheck, UsersRound } from 'lucide-react-native';
import { useMemo } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useItems, useMyRequests } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { ItemCard, LoanCard, loanColumn, TopBar } from '@/ui/cards';
import { Button, Card, Row, T, ToneIcon } from '@/ui/core';
import { CONTENT_MAX, Empty, ErrorView, Section, Skeleton } from '@/ui/layout';
import { TAB_SPACE } from '@/ui/TabBar';

export default function Home() {
  const { c } = useTheme();
  const { user } = useAuth();
  const items = useItems();
  const reqs = useMyRequests();
  const needs = useMemo(() => (reqs.data ?? []).filter((r) => loanColumn(r) === 'action'), [reqs.data]);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const refresh = () => {
    items.refetch();
    reqs.refetch();
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_SPACE + space.xl }}
        refreshControl={<RefreshControl refreshing={items.isRefetching || reqs.isRefetching} onRefresh={refresh} tintColor={c.primary} colors={[c.primary]} />}>
        <View style={{ width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: space.sm }}>
          <T v="display" accessibilityRole="header">
            {greet}, {user?.name ?? 'neighbour'}
          </T>
          <T v="body" color="text2" style={{ marginTop: 6 }}>
            {needs.length ? `${needs.length} thing${needs.length > 1 ? 's' : ''} need${needs.length > 1 ? '' : 's'} you today.` : 'Nothing needs you right now.'}
          </T>

          {/* Bento: the four things people come here to do */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.xl }}>
            <Card onPress={() => router.push('/borrow')} accessibilityLabel="Borrow: search your mohalla" style={{ flexBasis: '100%', backgroundColor: c.primary, borderWidth: 0 }}>
              <Row gap={space.md}>
                <View style={{ flex: 1, gap: 4 }}>
                  <T v="h2" color="onPrimary">
                    What do you need?
                  </T>
                  <T v="small" style={{ color: c.onPrimary, opacity: 0.85 }}>
                    Search in plain words, like “deg for 20 people” or “drill”.
                  </T>
                </View>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
                  <Search size={22} color={c.onPrimary} />
                </View>
              </Row>
            </Card>
            {(
              [
                [HandHeart, 'green', 'Lend an item', 'List it in two minutes', '/listing/new'],
                [ShieldCheck, 'sky', 'My evidence', 'What lenders see about you', '/evidence'],
                [Package, 'saffron', 'My listings', 'Drafts, paused and live', '/listings'],
                [UsersRound, 'violet', 'Communities', 'Join or invite neighbours', '/communities'],
              ] as const
            ).map(([icon, tone, t, d, href]) => (
              <Card key={t} onPress={() => router.push(href)} accessibilityLabel={`${t}. ${d}`} style={{ flexBasis: '46%', flexGrow: 1, gap: space.sm }}>
                <ToneIcon icon={icon} tone={tone} size={36} />
                <T v="h3">{t}</T>
                <T v="xs" color="text2">
                  {d}
                </T>
              </Card>
            ))}
          </View>

          {needs.length ? (
            <Section title="Needs you" action={<Button label="All activity" kind="ghost" size="sm" onPress={() => router.push('/activity')} />}>
              {needs.slice(0, 3).map((r) => (
                <LoanCard key={r.id} r={r} />
              ))}
            </Section>
          ) : null}

          <Section title="In your mohalla" action={<Button label="See all" kind="ghost" size="sm" onPress={() => router.push('/borrow')} />}>
            {items.isLoading ? (
              <Row gap={space.md}>
                <Skeleton h={210} r={20} style={{ flex: 1 }} />
                <Skeleton h={210} r={20} style={{ flex: 1 }} />
              </Row>
            ) : items.error ? (
              <ErrorView error={items.error} onRetry={items.refetch} />
            ) : !items.data?.length ? (
              <Empty
                icon={UsersRound}
                tone="sky"
                title="No items to borrow yet"
                text="Join your mohalla to see what neighbours lend, or be the first to list something."
                action={<Button label="Find your mohalla" onPress={() => router.push('/communities')} />}
              />
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
                {items.data.slice(0, 6).map((it) => (
                  <View key={it.id} style={{ flexBasis: '46%', flexGrow: 1, maxWidth: '50%' }}>
                    <ItemCard
                      it={{ id: it.id, title: it.title, deposit: it.deposit_amount, owner: it.owner_name, valueBand: it.value_band }}
                      onPress={() => router.push(`/item/${it.id}`)}
                    />
                  </View>
                ))}
              </View>
            )}
          </Section>
        </View>
      </ScrollView>
    </View>
  );
}

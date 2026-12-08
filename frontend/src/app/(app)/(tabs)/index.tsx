import { router } from 'expo-router';
import { ArrowRight, BellRing, ChevronDown, MapPin, Plus, Search, ShieldCheck, Ticket, UsersRound } from 'lucide-react-native';
import { useMemo } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { useItems, useMyEvidence, useMyRequests } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { journeyStep, lifecycle } from '@/lib/copy';
import { periodText } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { font, space } from '@/theme/tokens';
import { ItemCard, loanColumn, roleLabel, TopBar } from '@/ui/cards';
import { Badge, Button, Card, Icon, Row, T, ToneIcon } from '@/ui/core';
import { ItemPhoto, Journey } from '@/ui/data';
import { FactorList } from '@/ui/evidence';
import { Bento, Empty, ErrorView, Grid, Skeleton } from '@/ui/layout';
import { PAGE, useLayout } from '@/ui/responsive';
import { TAB_SPACE } from '@/ui/TabBar';

/** Home, after the prototype's `homeView`: greeting, the bento (needs you, evidence, out with you,
 *  invite) and the items in your mohalla. */
export default function Home() {
  const { c } = useTheme();
  const { user, canModerate } = useAuth();
  const { wide, gutter } = useLayout();
  const items = useItems();
  const reqs = useMyRequests();
  const ev = useMyEvidence();
  const needs = useMemo(() => (reqs.data ?? []).filter((r) => loanColumn(r) === 'action'), [reqs.data]);
  const out = useMemo(() => (reqs.data ?? []).filter((r) => r.state === 'ACTIVE'), [reqs.data]);
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const borrowerFactors = ev.data?.roles.find((r) => r.role === 'BORROWER')?.factors ?? [];

  const needsCard = (
    <Card pad={8}>
      <Row justify="space-between" style={{ padding: 12, paddingBottom: 6 }}>
        <Row gap={8}>
          <Icon as={BellRing} size={18} color={c.text} />
          <T v="h3">Needs you</T>
        </Row>
        <Pressable onPress={() => router.push('/activity')} accessibilityRole="link">
          <Row gap={4}>
            <T v="smallStrong" color="text2">
              All activity
            </T>
            <Icon as={ArrowRight} size={15} />
          </Row>
        </Pressable>
      </Row>
      {needs.length ? (
        needs.slice(0, 5).map((r) => {
          const [label, tone] = roleLabel(r.state, r.your_role);
          return (
            <Pressable
              key={r.id}
              onPress={() => router.push(r.state === 'DISPUTED' ? `/case/${r.id}` : `/request/${r.id}`)}
              style={(s) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 10,
                borderRadius: 14,
                backgroundColor: (s as { hovered?: boolean }).hovered || s.pressed ? c.surface2 : 'transparent',
              })}>
              <ItemPhoto title={r.title} width={44} ratio={1} rounded={12} />
              <View style={{ flex: 1 }}>
                <T v="smallStrong" numberOfLines={1}>
                  {label}
                </T>
                <T v="xs" color="text2" numberOfLines={1}>
                  {r.title} · {r.your_role === 'LENDER' ? 'to' : 'from'} {r.counterpart_name.split(' ')[0]} ·{' '}
                  {periodText(r.requested_period, { backBy: false })}
                </T>
              </View>
              <Badge label="" icon={ArrowRight} tone={tone} />
            </Pressable>
          );
        })
      ) : (
        <T v="small" color="text2" style={{ padding: 12 }}>
          Nothing needs you right now.
        </T>
      )}
    </Card>
  );

  const evidenceCard = (
    <Card onPress={() => router.push('/evidence')} accessibilityLabel="Your evidence">
      <Row justify="space-between">
        <T v="h3">Your evidence</T>
        <Icon as={ArrowRight} size={16} />
      </Row>
      <T v="xs" color="text3" style={{ marginTop: 4, marginBottom: 8 }}>
        As a borrower · never one score
      </T>
      {borrowerFactors.length ? (
        <FactorList factors={borrowerFactors.slice(0, 2)} />
      ) : (
        <T v="small" color="text2">
          Not enough history yet. That's not a negative finding.
        </T>
      )}
    </Card>
  );

  const outCard = (
    <Card onPress={() => router.push(out[0] ? `/request/${out[0].id}` : '/activity')} accessibilityLabel="Out with you">
      <Row justify="space-between">
        <T v="h3">Out on loan</T>
        <Badge label={`${out.length} item${out.length === 1 ? '' : 's'}`} tone="green" />
      </Row>
      {out[0] ? (
        <>
          <Row gap={12} style={{ marginTop: 16 }}>
            <ItemPhoto title={out[0].title} width={52} ratio={1} rounded={12} />
            <View style={{ flex: 1 }}>
              <T v="smallStrong" numberOfLines={1}>
                {out[0].title}
              </T>
              <T v="xs" color="text3">
                {lifecycle(out[0].state)[0]} · {periodText(out[0].requested_period)}
              </T>
            </View>
          </Row>
          <View style={{ marginTop: 16 }}>
            <Journey step={journeyStep(out[0].state)} labels={false} />
          </View>
        </>
      ) : (
        <T v="small" color="text2" style={{ marginTop: 12 }}>
          Nothing is out right now.
        </T>
      )}
    </Card>
  );

  const inviteCard = (
    <Card onPress={() => router.push('/invite')} accessibilityLabel="Invite a neighbour">
      <Row justify="space-between">
        <ToneIcon icon={Ticket} tone="saffron" />
        <Badge label="Up to 3 open" />
      </Row>
      <T v="h3" style={{ marginTop: 16 }}>
        Invite a neighbour
      </T>
      <T v="small" color="text2" style={{ marginTop: 6 }}>
        Invitations are one of the two signals that let a neighbour join your mohalla.
      </T>
    </Card>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar />
      <ScrollView
        contentContainerStyle={{
          paddingBottom: wide ? 72 : TAB_SPACE + space.xl,
        }}
        refreshControl={
          <RefreshControl
            refreshing={items.isRefetching || reqs.isRefetching}
            onRefresh={() => (items.refetch(), reqs.refetch(), ev.refetch())}
            tintColor={c.primary}
          />
        }>
        <View
          style={{
            width: '100%',
            maxWidth: PAGE.lg,
            alignSelf: 'center',
            paddingHorizontal: gutter,
          }}>
          <Row justify="space-between" align="flex-end" wrap style={{ paddingTop: wide ? 32 : 8, paddingBottom: 8 }}>
            <View style={{ flexShrink: 1 }}>
              <Pressable
                onPress={() => router.push('/communities')}
                style={{
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  height: 30,
                  paddingHorizontal: 10,
                  borderRadius: 99,
                  borderWidth: 1,
                  borderColor: c.border2,
                }}>
                <Icon as={MapPin} size={13} />
                <T v="xs" color="text2">
                  Your mohalla
                </T>
                <Icon as={ChevronDown} size={13} />
              </Pressable>
              <T
                accessibilityRole="header"
                style={{
                  marginTop: 12,
                  fontFamily: font.bold,
                  fontSize: wide ? 44 : 30,
                  lineHeight: wide ? 50 : 36,
                  letterSpacing: wide ? -1.6 : -0.8,
                  color: c.text,
                }}>
                {greet}, {user?.name?.split(' ')[0] ?? 'neighbour'}
              </T>
              <T v="body" color="text2" style={{ marginTop: 6 }}>
                {needs.length
                  ? `${needs.length} ${needs.length === 1 ? 'item needs' : 'items need'} your attention`
                  : 'All caught up in your mohalla'}{' '}
                · {today}
              </T>
            </View>
            {wide ? (
              <Row gap={10}>
                {canModerate ? (
                  <Button label="Moderator console" icon={ShieldCheck} kind="soft" size="sm" onPress={() => router.push('/console')} />
                ) : null}
                <Button label="Borrow something" icon={Search} kind="secondary" onPress={() => router.push('/borrow')} />
                <Button label="Lend an item" icon={Plus} onPress={() => router.push('/listing/new')} />
              </Row>
            ) : canModerate ? (
              <Button label="Moderator console" icon={ShieldCheck} kind="soft" size="sm" onPress={() => router.push('/console')} />
            ) : null}
          </Row>

          <View style={{ marginTop: 16, height: wide ? 196 : 138, borderRadius: 24, overflow: 'hidden', backgroundColor: c.surface2 }}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1631446486689-b687b4373e72?auto=format&fit=crop&w=1400&q=85' }}
              accessibilityLabel="Tree-lined neighbourhood street with homes"
              resizeMode="cover"
              style={{ width: '100%', height: '100%' }}
            />
          </View>
          <View style={{ marginTop: 16 }}>
            <Bento>
              {[
                [4, needsCard],
                [2, evidenceCard],
                [2, outCard],
                [2, inviteCard],
                [
                  2,
                  <Card key="soon" onPress={() => router.push('/community')} accessibilityLabel="Community">
                    <Row justify="space-between">
                      <ToneIcon icon={UsersRound} tone="violet" />
                      <Badge label="Coming soon" tone="violet" />
                    </Row>
                    <T v="h3" style={{ marginTop: 16 }}>
                      Forum, events, vendors
                    </T>
                    <T v="small" color="text2" style={{ marginTop: 6 }}>
                      Previews of what your mohalla gets next.
                    </T>
                  </Card>,
                ],
              ]}
            </Bento>
          </View>

          <View style={{ marginTop: 40 }}>
            <Row justify="space-between" style={{ marginBottom: 14 }}>
              <T
                style={{
                  fontFamily: font.semibold,
                  fontSize: 21,
                  letterSpacing: -0.5,
                  color: c.text,
                }}>
                In your mohalla
              </T>
              <Pressable onPress={() => router.push('/borrow')} accessibilityRole="link">
                <Row gap={4}>
                  <T v="smallStrong" color="text2">
                    Browse all
                  </T>
                  <Icon as={ArrowRight} size={15} />
                </Row>
              </Pressable>
            </Row>
            {items.isLoading ? (
              <Grid>
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} h={220} r={16} />
                ))}
              </Grid>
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
              <Grid min={wide ? 200 : 150}>
                {items.data.slice(0, 8).map((it) => (
                  <ItemCard
                    key={it.id}
                    it={{
                      id: it.id,
                      title: it.title,
                      deposit: it.deposit_amount,
                      owner: it.owner_name,
                      valueBand: it.value_band,
                      photo: it.photo_url,
                    }}
                    onPress={() => router.push(`/item/${it.id}`)}
                  />
                ))}
              </Grid>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

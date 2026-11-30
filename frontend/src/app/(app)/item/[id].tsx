import { router, useLocalSearchParams } from 'expo-router';
import { BadgeCheck, CalendarX, Handshake, MapPin, Pencil, ScrollText, Wallet } from 'lucide-react-native';
import { View } from 'react-native';

import { useItem } from '@/api/hooks';
import { BAND, CONDITION, CONDITION_TONE } from '@/lib/copy';
import { periodText, rs } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Avatar, Badge, Button, Card, Icon, KV, Row, Stack, T } from '@/ui/core';
import { ItemArt } from '@/ui/data';
import { LenderEvidenceCard } from '@/ui/evidence';
import { ErrorView, Screen, Section, Skeleton } from '@/ui/layout';

/** W24, B4: item details with the lender's evidence (factors, never a score) and booked dates. */
export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useItem(id);
  const it = q.data;

  if (q.isLoading)
    return (
      <Screen backFallback="/borrow">
        <Stack>
          <Skeleton h={200} r={20} />
          <Skeleton h={28} w="70%" />
          <Skeleton h={120} r={20} />
        </Stack>
      </Screen>
    );
  if (!it) return <Screen backFallback="/borrow">{<ErrorView error={q.error} onRetry={q.refetch} />}</Screen>;

  const restricted = it.required_verification === 'COMMUNITY_VERIFIED';
  const live = it.status === 'PUBLISHED';
  return (
    <Screen
      backFallback="/borrow"
      onRefresh={q.refetch}
      refreshing={q.isRefetching}
      footer={
        it.is_yours ? (
          <Button label="Edit listing" icon={Pencil} kind="secondary" block onPress={() => router.push(`/listing/${it.id}`)} />
        ) : (
          <Button label={live ? 'Request to borrow' : 'Not available right now'} block disabled={!live} onPress={() => router.push(`/request/new?item=${it.id}`)} />
        )
      }>
      <ItemArt category={it.category_name} title={it.title} fill rounded={20} />
      <Stack gap={space.sm} style={{ marginTop: space.lg }}>
        <Row wrap gap={space.sm}>
          <Badge label={it.category_name} outline />
          {it.condition ? <Badge label={CONDITION[it.condition] ?? it.condition} tone={CONDITION_TONE[it.condition] ?? 'neutral'} /> : null}
          {restricted ? <Badge label="Verified members only" icon={BadgeCheck} tone="violet" /> : null}
          {!live ? <Badge label={it.status.toLowerCase().replace('_', ' ')} tone="neutral" /> : null}
        </Row>
        <T v="title" accessibilityRole="header">
          {it.title}
        </T>
        <Row gap={6}>
          <Icon as={MapPin} size={14} />
          <T v="small" color="text2">
            {it.community_name}
          </T>
        </Row>
        {it.description ? (
          <T v="body" style={{ marginTop: space.sm }}>
            {it.description}
          </T>
        ) : null}
      </Stack>

      <Card style={{ marginTop: space.xl }}>
        <Row gap={space.md}>
          <Avatar name={it.owner_name} size={44} tone="green" />
          <View style={{ flex: 1 }}>
            <T v="h3">{it.is_yours ? 'Your listing' : `Lent by ${it.owner_name}`}</T>
            <T v="small" color="text2">
              {it.handover_method ? `Handover: ${it.handover_method}` : 'Handover arranged after acceptance'}
            </T>
          </View>
        </Row>
      </Card>

      <Section title="Terms">
        <Card>
          <KV
            rows={[
              ['Deposit', rs(it.deposit_amount)],
              ['Value', BAND[it.value_band] ?? it.value_band],
              ['Condition', it.condition ? (CONDITION[it.condition] ?? it.condition) : 'Not stated'],
              ['Listing ends', it.expires_at ? new Date(it.expires_at).toDateString() : 'No end date'],
            ]}
          />
          {it.usage_terms ? (
            <Row gap={space.sm} align="flex-start" style={{ marginTop: space.md }}>
              <Icon as={ScrollText} size={18} />
              <T v="small" style={{ flex: 1 }}>
                {it.usage_terms}
              </T>
            </Row>
          ) : null}
          <Row gap={space.sm} align="flex-start" style={{ marginTop: space.md }}>
            <Icon as={Wallet} size={18} />
            <T v="xs" color="text2" style={{ flex: 1 }}>
              The deposit is handed over in person and recorded at handover. No money moves through the app.
            </T>
          </Row>
        </Card>
      </Section>

      <Section title="Availability">
        <Card>
          {it.booked_periods.length ? (
            <Stack gap={space.sm}>
              <T v="small" color="text2">
                Already booked:
              </T>
              {it.booked_periods.map((p) => (
                <Row key={p} gap={space.sm}>
                  <Icon as={CalendarX} size={16} />
                  <T v="smallStrong">{periodText(p, { backBy: false })}</T>
                </Row>
              ))}
              <T v="xs" color="text3">
                Requests don't block dates until the lender accepts one.
              </T>
            </Stack>
          ) : (
            <Row gap={space.sm}>
              <Icon as={Handshake} size={18} />
              <T v="small">Free on every upcoming date.</T>
            </Row>
          )}
        </Card>
      </Section>

      {it.lender_evidence && !it.is_yours ? (
        <Section title="About the lender">
          <LenderEvidenceCard e={it.lender_evidence} name={it.owner_name.split(' ')[0]} />
        </Section>
      ) : null}
    </Screen>
  );
}

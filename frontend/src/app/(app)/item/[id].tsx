import { router, useLocalSearchParams } from 'expo-router';
import { BadgeCheck, Banknote, CalendarCheck, ChevronRight, Gem, Handshake, Info, MapPin, Pencil, ScrollText, Sparkle } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { useItem } from '@/api/hooks';
import { BAND, BAND_SHORT, CONDITION } from '@/lib/copy';
import { parsePeriod, rs } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { font, space } from '@/theme/tokens';
import { Avatar, Badge, Button, Card, Divider, Icon, Row, Stack, T, ToneIcon } from '@/ui/core';
import { ItemPhoto } from '@/ui/data';
import { FactorList, lenderLevel } from '@/ui/evidence';
import { RangeCalendar } from '@/ui/form';
import { ErrorView, Screen, Section, Skeleton } from '@/ui/layout';
import { useLayout } from '@/ui/responsive';

/** W24, B4: item details with the lender's evidence (factors, never a score) and booked dates,
 *  laid out like the prototype's item page: gallery, facts, terms, and a request panel. */
export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const { wide } = useLayout();
  const q = useItem(id);
  const it = q.data;
  const blocked = useMemo(
    () =>
      (it?.booked_periods ?? [])
        .map(parsePeriod)
        .filter(Boolean)
        .map((p) => [p!.start, p!.end] as [string, string]),
    [it?.booked_periods],
  );

  if (q.isLoading)
    return (
      <Screen size="lg" backLabel="Borrow" backFallback="/borrow">
        <Stack>
          <Skeleton h={340} r={24} />
          <Skeleton h={32} w="60%" />
        </Stack>
      </Screen>
    );
  if (!it) return <Screen backFallback="/borrow">{<ErrorView error={q.error} onRetry={q.refetch} />}</Screen>;

  const live = it.status === 'PUBLISHED';
  const restricted = it.required_verification === 'COMMUNITY_VERIFIED';
  const owner = it.owner_name.split(' ')[0];
  const lvl = lenderLevel(it.lender_evidence);
  const photos = it.photos ?? [];

  const cta = it.is_yours ? (
    <Card>
      <Row justify="space-between">
        <T v="h3">Your listing</T>
        <Badge label={it.status.toLowerCase()} tone={live ? 'green' : 'neutral'} />
      </Row>
      <Button
        label="Edit listing"
        icon={Pencil}
        kind="secondary"
        size="sm"
        style={{ marginTop: 14 }}
        onPress={() => router.push(`/listing/${it.id}`)}
      />
    </Card>
  ) : (
    <Card elevated>
      <Row justify="space-between" align="flex-start">
        <View>
          <T v="xs" color="text3">
            Deposit, paid in person
          </T>
          <T
            style={{
              fontFamily: font.bold,
              fontSize: 26,
              letterSpacing: -1,
              color: c.text,
            }}>
            {it.deposit_amount ? rs(it.deposit_amount) : 'None'}
          </T>
        </View>
        <Badge label={it.booked_periods.length ? 'Some dates booked' : 'Free now'} icon={CalendarCheck} tone="green" />
      </Row>
      <Button
        label={live ? 'Request to borrow' : 'Not available right now'}
        block
        disabled={!live}
        style={{ marginTop: 16, minHeight: 52 }}
        onPress={() => router.push(`/request/new?item=${it.id}`)}
      />
      <T v="xs" color="text3" center style={{ marginTop: 8 }}>
        Nothing is charged. {owner} sees an evidence report first.
      </T>
    </Card>
  );

  const lenderCard = it.is_yours ? null : (
    <Card>
      <Row gap={12}>
        <Avatar name={it.owner_name} size={48} tone="green" />
        <View style={{ flex: 1 }}>
          <T v="xs" color="text3">
            Lent by
          </T>
          <T v="bodyStrong">{it.owner_name}</T>
          <T v="xs" color="text3">
            {it.community_name}
          </T>
        </View>
      </Row>
      {it.lender_evidence ? (
        <>
          <Divider inset={16} />
          <Row justify="space-between">
            <T v="smallStrong">Lending history</T>
            {lvl ? <Badge label={lvl.label} tone={lvl.tone} /> : null}
          </Row>
          <T v="small" color="text2" style={{ marginTop: 8 }}>
            {it.lender_evidence.summary}
          </T>
          {it.lender_evidence.has_history ? <FactorList factors={it.lender_evidence.factors} /> : null}
          <Row gap={6} align="flex-start" style={{ marginTop: 12 }}>
            <Icon as={Info} size={14} />
            <T v="xs" color="text3" style={{ flex: 1 }}>
              From verified, completed loans only. Each factor on its own, never one score.
            </T>
          </Row>
        </>
      ) : null}
    </Card>
  );

  const fact = (icon: typeof Banknote, value: string, label: string) => (
    <View
      key={label}
      style={{
        flex: 1,
        padding: 14,
        borderRadius: 16,
        backgroundColor: c.surface2,
        gap: 4,
      }}>
      <Icon as={icon} size={18} />
      <T v="bodyStrong">{value}</T>
      <T v="xs" color="text3">
        {label}
      </T>
    </View>
  );
  const term = (icon: typeof Banknote, tone: 'sky' | 'green' | 'saffron', t: string, d: string) => (
    <Row key={t} gap={12} align="flex-start" style={{ paddingVertical: 12 }}>
      <ToneIcon icon={icon} tone={tone} size={34} />
      <View style={{ flex: 1 }}>
        <T v="smallStrong">{t}</T>
        <T v="small" color="text2">
          {d}
        </T>
      </View>
    </Row>
  );

  return (
    <Screen
      size="lg"
      back={!wide}
      backFallback="/borrow"
      onRefresh={q.refetch}
      refreshing={q.isRefetching}
      aside={
        <View style={{ gap: 16 }}>
          {wide ? cta : null}
          {lenderCard}
        </View>
      }
      footer={
        !wide && !it.is_yours ? (
          <Button
            label={live ? 'Request to borrow' : 'Not available right now'}
            block
            disabled={!live}
            onPress={() => router.push(`/request/new?item=${it.id}`)}
          />
        ) : undefined
      }>
      {wide ? (
        <Row gap={6} style={{ paddingTop: 24, marginBottom: 16 }}>
          <Pressable onPress={() => router.push('/borrow')}>
            <T v="small" color="text3">
              Borrow
            </T>
          </Pressable>
          <Icon as={ChevronRight} size={14} />
          <T v="small" color="text3">
            {it.category_name}
          </T>
          <Icon as={ChevronRight} size={14} />
          <T v="small" color="text2" numberOfLines={1}>
            {it.title}
          </T>
        </Row>
      ) : null}

      {wide && photos.length > 1 ? (
        <Row gap={8} align="stretch" style={{ borderRadius: 24, overflow: 'hidden' }}>
          <View style={{ flex: 2 }}>
            <ItemPhoto url={photos[0]} title={it.title} category={it.category_name} ratio={4 / 3} rounded={0} />
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            {photos.slice(1, 3).map((u) => (
              <ItemPhoto key={u} url={u} title={it.title} category={it.category_name} ratio={4 / 3} rounded={0} />
            ))}
          </View>
        </Row>
      ) : (
        <ItemPhoto url={photos[0]} title={it.title} category={it.category_name} ratio={wide ? 16 / 8 : 4 / 3} rounded={24} />
      )}

      <Row wrap gap={6} style={{ marginTop: 24 }}>
        {restricted ? <Badge label="Community-verified members only" icon={BadgeCheck} tone="violet" /> : null}
        <Badge label={it.community_name} icon={MapPin} />
        <Badge label={it.category_name} />
        {!live ? <Badge label={it.status.toLowerCase()} tone="neutral" /> : null}
      </Row>
      <T
        accessibilityRole="header"
        style={{
          marginTop: 12,
          fontFamily: font.bold,
          fontSize: wide ? 38 : 28,
          lineHeight: wide ? 44 : 34,
          letterSpacing: -1.4,
          color: c.text,
        }}>
        {it.title}
      </T>
      <Row gap={10} style={{ marginTop: 24 }}>
        {fact(Banknote, it.deposit_amount ? rs(it.deposit_amount) : 'None', 'Deposit')}
        {fact(Gem, BAND_SHORT[it.value_band] ?? it.value_band, BAND[it.value_band] ?? '')}
        {fact(Sparkle, it.condition ? (CONDITION[it.condition] ?? it.condition) : 'Not stated', 'Condition')}
      </Row>
      {it.description ? (
        <T
          style={{
            marginTop: 24,
            fontSize: 17,
            lineHeight: 27,
            maxWidth: 640,
            color: c.text,
            fontFamily: font.regular,
          }}>
          {it.description}
        </T>
      ) : null}

      <Section title="Already booked">
        <Card>
          <RangeCalendar start={null} lastDay={null} onChange={() => router.push(`/request/new?item=${it.id}`)} blocked={blocked} />
        </Card>
        <T v="xs" color="text3">
          Requests don't block dates until the lender accepts one.
        </T>
      </Section>

      <Section title={it.is_yours ? 'Your terms' : `${owner}'s terms`} gap={0}>
        {it.usage_terms ? term(ScrollText, 'sky', 'How to use it', it.usage_terms) : null}
        {term(
          Handshake,
          'green',
          'Handover',
          `${it.handover_method || 'Arranged after acceptance'}. The exact spot is agreed after ${it.is_yours ? 'you accept' : 'the lender accepts'}.`,
        )}
        {it.deposit_amount
          ? term(Banknote, 'saffron', 'Deposit', `${rs(it.deposit_amount)}, paid in person and recorded at handover. The app never holds money.`)
          : null}
      </Section>
      {!wide ? <View style={{ marginTop: space.xl }}>{it.is_yours ? cta : null}</View> : null}
    </Screen>
  );
}

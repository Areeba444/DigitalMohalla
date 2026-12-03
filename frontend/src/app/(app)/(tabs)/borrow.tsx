import { router } from 'expo-router';
import { Lock, Search, SearchX, SlidersHorizontal, X, ZapOff } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { useCategories, useSearch, useSearchClick, type SearchParams, type SearchResult } from '@/api/hooks';
import { CONDITION } from '@/lib/copy';
import { addDays, fromISO, periodText, toISO } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { font, space, type } from '@/theme/tokens';
import { ItemCard, TopBar } from '@/ui/cards';
import { Button, Card, Icon, IconButton, Row, T, ToneIcon } from '@/ui/core';
import { lenderLevel } from '@/ui/evidence';
import { Chips, RangeCalendar, Segmented } from '@/ui/form';
import { Empty, ErrorView, Sheet, SkeletonList } from '@/ui/layout';
import { PAGE, useLayout } from '@/ui/responsive';
import { TAB_SPACE } from '@/ui/TabBar';

type Sort = NonNullable<SearchParams['sort']>;
/** Results per page: backend/app/domain/search/service.py PAGE_SIZE. */
const PAGE_SIZE = 20;
const DEPOSITS: [string, string][] = [
  ['0', 'No deposit'],
  ['2000', 'Up to Rs 2,000'],
  ['5000', 'Up to Rs 5,000'],
  ['15000', 'Up to Rs 15,000'],
];

/** W23, B3: search with filters, sorts and a reason per result (FR-S-01 to S-05), laid out like the
 *  prototype's `borrowView`: filters on the left from 1000 px, in a sheet on phones. */
export default function Borrow() {
  const { c } = useTheme();
  const { wide, twoCol, gutter } = useLayout();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<Sort>('relevance');
  const [category, setCategory] = useState<string | null>(null);
  const [condition, setCondition] = useState<string | null>(null);
  const [maxDeposit, setMaxDeposit] = useState<string | null>(null);
  const [dates, setDates] = useState<[string | null, string | null]>([null, null]);
  const [open, setOpen] = useState(false);
  const cats = useCategories();

  useEffect(() => {
    const t = setTimeout(() => (setQ(text.trim()), setPage(1)), 350); // debounce typing
    return () => clearTimeout(t);
  }, [text]);

  const params: SearchParams = useMemo(
    () => ({
      q: q || undefined,
      sort,
      page,
      category: category ? Number(category) : undefined,
      condition: condition ?? undefined,
      max_deposit: maxDeposit != null ? Number(maxDeposit) : undefined,
      from: dates[0] ?? undefined,
      to: dates[0] ? toISO(addDays(fromISO(dates[1] ?? dates[0]), 1)) : undefined,
    }),
    [q, sort, page, category, condition, maxDeposit, dates],
  );
  const s = useSearch(params);
  const click = useSearchClick();
  const nFilters = [category, condition, maxDeposit, dates[0]].filter((x) => x != null).length;
  const results = s.data?.results ?? [];
  const reset = () => (setCategory(null), setCondition(null), setMaxDeposit(null), setDates([null, null]), setPage(1));
  // Log the click for search evaluation (S-05), then open the item.
  const openItem = (r: SearchResult) => {
    if (s.data?.query_id) click.mutate({ queryId: s.data.query_id, itemId: r.item_id });
    router.push(`/item/${r.item_id}`);
  };
  const period = dates[0] ? periodText(`[${dates[0]},${toISO(addDays(fromISO(dates[1] ?? dates[0]), 1))})`, { backBy: false }) : null;

  const filters = (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 8 }}>
        <T v="label">Category</T>
        <Chips
          label="Category"
          value={category}
          onChange={(k) => (setCategory(k), setPage(1))}
          options={(cats.data ?? []).map((x) => [String(x.id), x.name + (x.is_restricted ? ' · verified only' : '')] as [string, string])}
        />
      </View>
      <View style={{ gap: 8 }}>
        <T v="label">Dates you need it</T>
        <RangeCalendar start={dates[0]} lastDay={dates[1]} onChange={(a, b) => (setDates([a, b]), setPage(1))} />
        <T v="xs" color="text3">
          Booked items are left out when you give dates.
        </T>
      </View>
      <View style={{ gap: 8 }}>
        <T v="label">Highest deposit</T>
        <Chips label="Deposit" value={maxDeposit} onChange={(k) => (setMaxDeposit(k), setPage(1))} options={DEPOSITS} />
      </View>
      <View style={{ gap: 8 }}>
        <T v="label">Condition</T>
        <Chips
          label="Condition"
          value={condition}
          onChange={(k) => (setCondition(k), setPage(1))}
          options={Object.entries(CONDITION) as [string, string][]}
        />
      </View>
      {nFilters ? <Button label="Clear filters" kind="ghost" size="sm" onPress={reset} /> : null}
    </View>
  );

  const list = (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Row justify="space-between" wrap gap={12} style={{ marginBottom: 14 }}>
        <T v="small">
          <T v="smallStrong">{s.isLoading ? 'Searching…' : `${s.data?.total ?? 0} result${s.data?.total === 1 ? '' : 's'}`}</T>
          <T v="small" color="text3">
            {period ? ` · ${period}` : ''}
            {s.data?.mode === 'KEYWORD_ONLY' && q ? ' · keyword only' : ''}
          </T>
        </T>
        <View style={{ width: 340, maxWidth: '100%' }}>
          <Segmented
            label="Sort results"
            value={sort}
            onChange={(k) => (setSort(k), setPage(1))}
            options={[
              ['relevance', 'Best match'],
              ['evidence', 'Lender history'],
              ['newest', 'Newest'],
            ]}
          />
        </View>
      </Row>
      {s.data?.mode === 'KEYWORD_ONLY' && q ? (
        <Card tone="muted" style={{ marginBottom: 16 }}>
          <Row gap={12} align="flex-start">
            <ToneIcon icon={ZapOff} tone="saffron" size={36} />
            <View style={{ flex: 1 }}>
              <T v="smallStrong">Showing keyword matches only</T>
              <T v="xs" color="text2">
                Meaning-based search is unavailable right now, so results match your exact words. Similar items may be missed.
              </T>
            </View>
          </Row>
        </Card>
      ) : null}
      {s.isLoading ? (
        <SkeletonList n={4} h={124} />
      ) : s.error ? (
        <ErrorView error={s.error} onRetry={s.refetch} />
      ) : !results.length ? (
        <Empty
          icon={SearchX}
          tone="neutral"
          title={q ? `Nothing matches “${q}”` : 'No items yet'}
          text={nFilters ? 'Try fewer filters.' : 'Try other words, or ask a neighbour to list it.'}
          action={nFilters ? <Button label="Clear filters" kind="secondary" onPress={reset} /> : undefined}
        />
      ) : (
        <View style={{ gap: 12 }}>
          {results.map((r) => (
            <ItemCard
              key={r.item_id}
              wide
              it={{
                id: r.item_id,
                title: r.title,
                category: r.category_name,
                deposit: r.deposit_amount,
                owner: r.owner_name,
                condition: r.condition,
                community: r.community_name,
                sameCommunity: r.same_community,
                reason: r.reason,
                available: r.available,
                lender: lenderLevel(r.lender_evidence),
                photo: r.photo_url,
              }}
              onPress={() => openItem(r)}
            />
          ))}
          {page > 1 || results.length < (s.data?.total ?? 0) ? (
            <Row justify="space-between" style={{ marginTop: 8 }}>
              <Button label="Previous" kind="secondary" size="sm" disabled={page <= 1} onPress={() => setPage(page - 1)} />
              <T v="xs" color="text2">
                Page {page} of {Math.max(1, Math.ceil((s.data?.total ?? 0) / PAGE_SIZE))}
              </T>
              <Button
                label="Next"
                kind="secondary"
                size="sm"
                loading={s.isFetching}
                disabled={page * PAGE_SIZE >= (s.data?.total ?? 0)}
                onPress={() => setPage(page + 1)}
              />
            </Row>
          ) : null}
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: wide ? 72 : TAB_SPACE + space.xl,
        }}>
        <View
          style={{
            width: '100%',
            maxWidth: PAGE.lg,
            alignSelf: 'center',
            paddingHorizontal: gutter,
          }}>
          <View style={{ paddingTop: wide ? 32 : 8, paddingBottom: 20 }}>
            <T
              accessibilityRole="header"
              style={{
                fontFamily: font.bold,
                fontSize: wide ? 38 : 28,
                lineHeight: wide ? 44 : 34,
                letterSpacing: -1.2,
                color: c.text,
              }}>
              Borrow
            </T>
            <T v="body" color="text2" style={{ marginTop: 6, maxWidth: 640 }}>
              Ranked by how well it matches, whether it's free on your dates, and the lender's history in words. New lenders are shown at the
              community baseline, never pushed down.
            </T>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: 56,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: c.border2,
              backgroundColor: c.surface,
              paddingLeft: 16,
              paddingRight: 8,
              gap: 10,
            }}>
            <Icon as={Search} size={20} />
            <TextInput
              accessibilityLabel="Search items"
              placeholder="Try “deg for a dawat” or “ladder”"
              placeholderTextColor={c.text3}
              value={text}
              onChangeText={setText}
              returnKeyType="search"
              onSubmitEditing={() => setQ(text.trim())}
              style={[type.body, { flex: 1, fontSize: 17, color: c.text, height: 54 }]}
            />
            {text ? <IconButton icon={X} label="Clear search" onPress={() => setText('')} /> : null}
            {!twoCol ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ''}`}
                onPress={() => setOpen(true)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: nFilters ? c.primary : c.border2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <SlidersHorizontal size={18} color={nFilters ? c.primary : c.text} />
              </Pressable>
            ) : null}
            <Button label="Search" size="sm" onPress={() => setQ(text.trim())} />
          </View>
          <T v="xs" color="text3" style={{ marginTop: 8 }}>
            Roman Urdu works too, for example “deg”, “seedhi” or “barma”.
          </T>

          <View
            style={{
              marginTop: 24,
              flexDirection: twoCol ? 'row' : 'column',
              gap: 32,
              alignItems: 'flex-start',
            }}>
            {twoCol ? (
              <View style={{ width: 260, gap: 16 }}>
                <Card>{filters}</Card>
                <Card tone="muted">
                  <Row gap={6}>
                    <Icon as={Lock} size={14} />
                    <T v="smallStrong">No exact locations</T>
                  </Row>
                  <T v="xs" color="text2" style={{ marginTop: 4 }}>
                    Results say whether an item is in your community, never how far away it is.
                  </T>
                </Card>
              </View>
            ) : null}
            {list}
          </View>
        </View>
      </ScrollView>
      <Sheet open={open} onClose={() => setOpen(false)} title="Filters">
        {filters}
        <Button label="Show results" block onPress={() => setOpen(false)} />
      </Sheet>
    </View>
  );
}

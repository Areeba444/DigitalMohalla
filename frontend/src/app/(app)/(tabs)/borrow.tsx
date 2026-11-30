import { router } from 'expo-router';
import { Info, Search, SearchX, SlidersHorizontal, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';

import { useCategories, useSearch, useSearchClick, type SearchParams, type SearchResult } from '@/api/hooks';
import { CONDITION } from '@/lib/copy';
import { periodText, rs, toISO, addDays, fromISO } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type } from '@/theme/tokens';
import { ItemCard, TopBar } from '@/ui/cards';
import { Badge, Button, Card, IconButton, Row, T } from '@/ui/core';
import { lenderLevel } from '@/ui/evidence';
import { Chips, RangeCalendar, Segmented } from '@/ui/form';
import { CONTENT_MAX, Empty, ErrorView, Sheet, SkeletonList } from '@/ui/layout';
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

/** W23, B3: search with filters, sorts and a reason per result. FR-S-01 to S-05. */
export default function Borrow() {
  const { c } = useTheme();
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

  // Debounce typing so each keystroke doesn't hit the API.
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(text.trim());
      setPage(1);
    }, 350);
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

  // Log the click for search evaluation (S-05), then open the item.
  const open_ = (r: SearchResult) => {
    if (s.data?.query_id) click.mutate({ queryId: s.data.query_id, itemId: r.item_id });
    router.push(`/item/${r.item_id}`);
  };

  const reset = () => {
    setCategory(null);
    setCondition(null);
    setMaxDeposit(null);
    setDates([null, null]);
    setPage(1);
  };

  const header = (
    <View style={{ gap: space.md, paddingBottom: space.md }}>
      <T v="title" accessibilityRole="header">
        Borrow
      </T>
      <Row gap={space.sm}>
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            minHeight: 52,
            paddingHorizontal: space.md,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: c.border2,
            backgroundColor: c.surface,
          }}>
          <Search size={20} color={c.text2} />
          <TextInput
            accessibilityLabel="Search items"
            placeholder="Try “deg for a dawat” or “ladder”"
            placeholderTextColor={c.text3}
            value={text}
            onChangeText={setText}
            returnKeyType="search"
            style={[type.body, { flex: 1, color: c.text, minHeight: 48 }]}
          />
          {text ? <IconButton icon={X} label="Clear search" onPress={() => setText('')} /> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ''}`}
          onPress={() => setOpen(true)}
          style={({ pressed }) => ({
            width: 52,
            height: 52,
            borderRadius: 26,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: nFilters ? c.tone.green.soft : pressed ? c.surface2 : c.surface,
            borderWidth: 1,
            borderColor: nFilters ? c.primary : c.border2,
          })}>
          <SlidersHorizontal size={20} color={nFilters ? c.primary : c.text} />
        </Pressable>
      </Row>
      <Segmented
        label="Sort results"
        value={sort}
        onChange={(k) => {
          setSort(k);
          setPage(1);
        }}
        options={[
          ['relevance', 'Best match'],
          ['evidence', 'Lender history'],
          ['newest', 'Newest'],
        ]}
      />
      {dates[0] ? <Badge label={`Free ${periodText(`[${dates[0]},${toISO(addDays(fromISO(dates[1] ?? dates[0]), 1))})`, { backBy: false })}`} tone="green" /> : null}
      {s.data?.mode === 'KEYWORD_ONLY' && q ? (
        <Card tone="sky" pad={space.md}>
          <Row gap={space.sm} align="flex-start">
            <Info size={18} color={c.tone.sky.ink} />
            <T v="small" color="sky" style={{ flex: 1 }}>
              Keyword results only. Meaning-based search is unavailable right now, so results match your words exactly.
            </T>
          </Row>
        </Card>
      ) : null}
      {s.data ? (
        <T v="xs" color="text3">
          {s.data.total} result{s.data.total === 1 ? '' : 's'}
          {q ? ` for “${q}”` : ''} · only from communities you belong to
        </T>
      ) : null}
    </View>
  );

  const results = s.data?.results ?? [];
  const pageSize = PAGE_SIZE;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar />
      <FlatList
        data={results}
        keyExtractor={(r) => r.item_id}
        contentContainerStyle={{ width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', paddingHorizontal: space.lg, paddingBottom: TAB_SPACE + space.xl, gap: space.md }}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={8}
        windowSize={7}
        removeClippedSubviews
        onRefresh={s.refetch}
        refreshing={s.isRefetching && !s.isPlaceholderData}
        renderItem={({ item: r }) => (
          <ItemCard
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
            }}
            onPress={() => open_(r)}
          />
        )}
        ListEmptyComponent={
          s.isLoading ? (
            <SkeletonList n={4} h={104} />
          ) : s.error ? (
            <ErrorView error={s.error} onRetry={s.refetch} />
          ) : (
            <Empty
              icon={SearchX}
              tone="neutral"
              title={q ? `Nothing matches “${q}”` : 'No items yet'}
              text={nFilters ? 'Try fewer filters.' : 'Try other words, or ask a neighbour to list it.'}
              action={nFilters ? <Button label="Clear filters" kind="secondary" onPress={reset} /> : undefined}
            />
          )
        }
        ListFooterComponent={
          s.data && (page > 1 || results.length < s.data.total) ? (
            <Row justify="space-between" style={{ marginTop: space.sm }}>
              <Button label="Previous" kind="secondary" size="sm" disabled={page <= 1} onPress={() => setPage(page - 1)} />
              <T v="xs" color="text2">
                Page {page} of {Math.max(1, Math.ceil(s.data.total / Math.max(pageSize, 1)))}
              </T>
              <Button
                label="Next"
                kind="secondary"
                size="sm"
                loading={s.isFetching}
                disabled={page * pageSize >= s.data.total}
                onPress={() => setPage(page + 1)}
              />
            </Row>
          ) : null
        }
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="Filters">
        <View style={{ gap: space.sm }}>
          <T v="label">Category</T>
          <Chips label="Category" value={category} onChange={setCategory} options={(cats.data ?? []).map((x) => [String(x.id), x.name] as [string, string])} />
        </View>
        <View style={{ gap: space.sm }}>
          <T v="label">Condition</T>
          <Chips label="Condition" value={condition} onChange={setCondition} options={Object.entries(CONDITION) as [string, string][]} />
        </View>
        <View style={{ gap: space.sm }}>
          <T v="label">Deposit</T>
          <Chips label="Deposit" value={maxDeposit} onChange={setMaxDeposit} options={DEPOSITS} />
          <T v="xs" color="text3">
            Lending has no price. The deposit is agreed in person; no money moves through the app. {maxDeposit ? `Showing ${rs(Number(maxDeposit))} or less.` : ''}
          </T>
        </View>
        <View style={{ gap: space.sm }}>
          <T v="label">Free on these dates</T>
          <RangeCalendar start={dates[0]} lastDay={dates[1]} onChange={(a, b) => setDates([a, b])} />
        </View>
        <Row gap={space.sm}>
          <Button label="Clear all" kind="ghost" onPress={reset} />
          <Button
            label="Show results"
            style={{ flex: 1 }}
            block
            onPress={() => {
              setPage(1);
              setOpen(false);
            }}
          />
        </Row>
      </Sheet>
    </View>
  );
}

import { router } from 'expo-router';
import { ArrowLeftRight, BellRing, History, Hourglass, Package } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useMyRequests } from '@/api/hooks';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { LoanCard, loanColumn, TopBar } from '@/ui/cards';
import { Button, Row, T, ToneIcon } from '@/ui/core';
import { Segmented } from '@/ui/form';
import { CONTENT_MAX, Empty, ErrorView, SkeletonList } from '@/ui/layout';
import { TAB_SPACE } from '@/ui/TabBar';

const COLS = [
  ['action', 'Needs you', BellRing, 'saffron'],
  ['waiting', 'Waiting on others', Hourglass, 'sky'],
  ['active', 'Out on loan', Package, 'green'],
  ['done', 'History', History, 'neutral'],
] as const;

/** Every loan you're part of, grouped by what needs doing (GET /requests). */
export default function Activity() {
  const { c } = useTheme();
  const q = useMyRequests();
  const [who, setWho] = useState<'all' | 'BORROWER' | 'LENDER'>('all');
  const rows = useMemo(() => (q.data ?? []).filter((r) => who === 'all' || r.your_role === who), [q.data, who]);
  const count = (r: string) => (q.data ?? []).filter((x) => x.your_role === r).length;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_SPACE + space.xl }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={c.primary} colors={[c.primary]} />}>
        <View style={{ width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', paddingHorizontal: space.lg, gap: space.lg }}>
          <Row justify="space-between">
            <T v="title" accessibilityRole="header">
              Activity
            </T>
            <Button label="My listings" kind="secondary" size="sm" onPress={() => router.push('/listings')} />
          </Row>
          <Segmented
            label="Show"
            value={who}
            onChange={setWho}
            options={[
              ['all', `All ${q.data?.length ?? ''}`.trim()],
              ['BORROWER', `Borrowing ${count('BORROWER')}`],
              ['LENDER', `Lending ${count('LENDER')}`],
            ]}
          />
          {q.isLoading ? (
            <SkeletonList n={4} />
          ) : q.error ? (
            <ErrorView error={q.error} onRetry={q.refetch} />
          ) : !rows.length ? (
            <Empty
              icon={ArrowLeftRight}
              tone="neutral"
              title="No loans yet"
              text="When you borrow or lend, every step shows up here."
              action={<Button label="Find something to borrow" onPress={() => router.push('/borrow')} />}
            />
          ) : (
            COLS.map(([k, title, icon, tone]) => {
              const list = rows.filter((r) => loanColumn(r) === k);
              if (!list.length) return null;
              return (
                <View key={k} style={{ gap: space.md }}>
                  <Row gap={space.sm}>
                    <ToneIcon icon={icon} tone={tone} size={28} />
                    <T v="h3" accessibilityRole="header">
                      {title}
                    </T>
                    <T v="small" color="text3">
                      {list.length}
                    </T>
                  </Row>
                  {list.map((r) => (
                    <LoanCard key={r.id} r={r} />
                  ))}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

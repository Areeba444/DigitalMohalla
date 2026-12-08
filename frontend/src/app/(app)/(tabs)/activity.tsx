import { router } from 'expo-router';
import { ArrowLeftRight, BellRing, History, Hourglass, Package, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useMyRequests } from '@/api/hooks';
import { useTheme } from '@/theme/ThemeProvider';
import { font, space } from '@/theme/tokens';
import { LoanCard, loanColumn, TopBar } from '@/ui/cards';
import { Button, Row, T, ToneIcon } from '@/ui/core';
import { Segmented } from '@/ui/form';
import { Empty, ErrorView, SkeletonList } from '@/ui/layout';
import { PAGE, useLayout } from '@/ui/responsive';
import { TAB_SPACE } from '@/ui/TabBar';

const ACTIVE_COLS = [
  ['action', 'Needs you', BellRing, 'saffron'],
  ['waiting', 'Waiting on others', Hourglass, 'sky'],
  ['active', 'Out on loan', Package, 'green'],
] as const;

/** Every loan you're part of, grouped by what needs doing (GET /requests): the prototype's board. */
export default function Activity() {
  const { c } = useTheme();
  const { wide, gutter } = useLayout();
  const q = useMyRequests();
  const [who, setWho] = useState<'all' | 'BORROWER' | 'LENDER'>('all');
  const allLoans = useMemo(() => (q.data ?? []).filter((r) => r.your_role === 'BORROWER' || r.your_role === 'LENDER'), [q.data]);
  const rows = useMemo(() => allLoans.filter((r) => who === 'all' || r.your_role === who), [allLoans, who]);
  const borrowCount = useMemo(() => allLoans.filter((x) => x.your_role === 'BORROWER').length, [allLoans]);
  const lendCount = useMemo(() => allLoans.filter((x) => x.your_role === 'LENDER').length, [allLoans]);

  const column = ([k, title, icon, tone]: (typeof ACTIVE_COLS)[number] | readonly ['done', 'History', typeof History, 'neutral']) => {
    const list = rows.filter((r) => loanColumn(r) === k);
    if (!list.length && k !== 'done') return null;
    if (k === 'done' && !list.length) return null;
    return (
      <View
        key={k}
        style={{
          flex: wide && k !== 'done' ? 1 : undefined,
          flexBasis: wide && k !== 'done' ? 0 : undefined,
          minWidth: 0,
          backgroundColor: c.surface2,
          borderRadius: 20,
          padding: 12,
        }}>
        <Row gap={8} style={{ paddingHorizontal: 6, paddingTop: 4, paddingBottom: 12 }}>
          <ToneIcon icon={icon} tone={tone} size={26} />
          <T
            style={{
              fontFamily: font.semibold,
              fontSize: 14,
              color: c.text,
              flex: 1,
            }}>
            {title}
          </T>
          <T v="xs" color="text3">
            {list.length}
          </T>
        </Row>
        <View style={{ gap: 10 }}>
          {list.map((r) => (
            <LoanCard key={r.id} r={r} />
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar />
      <ScrollView
        contentContainerStyle={{
          paddingBottom: wide ? 72 : TAB_SPACE + space.xl,
        }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={c.primary} />}>
        <View
          style={{
            width: '100%',
            maxWidth: PAGE.lg,
            alignSelf: 'center',
            paddingHorizontal: gutter,
            gap: 20,
          }}>
          <Row justify="space-between" align="flex-end" wrap gap={12} style={{ paddingTop: wide ? 32 : 8 }}>
            <View style={{ flexShrink: 1, maxWidth: '100%' }}>
              <T
                accessibilityRole="header"
                style={{
                  fontFamily: font.bold,
                  fontSize: wide ? 38 : 28,
                  lineHeight: wide ? 44 : 34,
                  letterSpacing: -1.2,
                  color: c.text,
                }}>
                Activity
              </T>
              <T v="body" color="text2" style={{ marginTop: 6 }}>
                Every loan you're part of, grouped by what needs doing.
              </T>
            </View>
            <Row gap={10}>
              <Button label="My listings" kind="secondary" size={wide ? 'md' : 'sm'} onPress={() => router.push('/listings')} />
              {wide ? <Button label="Lend an item" icon={Plus} onPress={() => router.push('/listing/new')} /> : null}
            </Row>
          </Row>
          <View style={{ maxWidth: 460 }}>
            <Segmented
              label="Show"
              value={who}
              onChange={setWho}
              options={[
                ['all', q.data ? `All (${allLoans.length})` : 'All'],
                ['BORROWER', q.data ? `Borrowing (${borrowCount})` : 'Borrowing'],
                ['LENDER', q.data ? `Lending (${lendCount})` : 'Lending'],
              ]}
            />
          </View>
          {q.isLoading ? (
            <SkeletonList n={4} />
          ) : q.error ? (
            <ErrorView error={q.error} onRetry={q.refetch} />
          ) : !rows.length ? (
            <Empty
              icon={ArrowLeftRight}
              title="No loans yet"
              text="When you borrow or lend, every step shows up here."
              action={<Button label="Find something to borrow" onPress={() => router.push('/borrow')} />}
            />
          ) : (
            <View style={{ gap: 16 }}>
              {ACTIVE_COLS.some(([k]) => rows.some((r) => loanColumn(r) === k)) ? (
                <View
                  style={{
                    flexDirection: wide ? 'row' : 'column',
                    gap: 14,
                    alignItems: wide ? 'flex-start' : 'stretch',
                  }}>
                  {ACTIVE_COLS.map(column)}
                </View>
              ) : null}
              {column(['done', 'History', History, 'neutral'])}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

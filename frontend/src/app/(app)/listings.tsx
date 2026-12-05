import { router } from 'expo-router';
import { Package, Plus } from 'lucide-react-native';
import { FlatList, Platform, Pressable, View, type ViewStyle } from 'react-native';

import { useMyListings } from '@/api/hooks';
import { BAND_SHORT, CONDITION } from '@/lib/copy';
import { ago, rs } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Badge, Button, Row, T } from '@/ui/core';
import { ItemArt } from '@/ui/data';
import { Empty, ErrorView, Screen, SkeletonList } from '@/ui/layout';

const STATUS: Record<string, [string, 'green' | 'saffron' | 'neutral' | 'violet']> = {
  PUBLISHED: ['Live', 'green'],
  DRAFT: ['Draft', 'saffron'],
  PAUSED: ['Paused', 'neutral'],
  PENDING_REVIEW: ['Being reviewed', 'violet'],
  EXPIRED: ['Expired', 'neutral'],
  REMOVED: ['Removed', 'neutral'],
};

/** GET /me/items: drafts, live, paused and expired listings. */
export default function Listings() {
  const { c } = useTheme();
  const q = useMyListings();
  return (
    <Screen
      size="lg"
      title="My listings"
      sub="Everything you lend. Tap one to edit, publish or pause it."
      right={<Button label="Lend an item" icon={Plus} onPress={() => router.push('/listing/new')} />}
      scroll={false}>
      <FlatList
        data={q.data ?? []}
        keyExtractor={(x) => x.id}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={Platform.OS !== 'web'}
        contentContainerStyle={{ gap: space.md, paddingBottom: space.xl }}
        onRefresh={q.refetch}
        refreshing={q.isRefetching}
        ListEmptyComponent={
          q.isLoading ? (
            <SkeletonList n={3} />
          ) : q.error ? (
            <ErrorView error={q.error} onRetry={q.refetch} />
          ) : (
            <Empty
              icon={Package}
              tone="green"
              title="Nothing listed yet"
              text="Lend a drill, a ladder or a deg. You decide on every request."
              action={<Button label="Lend an item" icon={Plus} onPress={() => router.push('/listing/new')} />}
            />
          )
        }
        renderItem={({ item: x }) => {
          const [l, t] = STATUS[x.status] ?? [x.status, 'neutral' as const];
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${x.title}, ${l}`}
              onPress={() => router.push(`/listing/${x.id}`)}
              style={(st) => {
                const hovered = (st as { hovered?: boolean }).hovered;
                return {
                  backgroundColor: st.pressed || hovered ? c.surface2 : c.surface,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: hovered ? c.border2 : c.border,
                  padding: space.md,
                  ...(Platform.OS === 'web'
                    ? ({
                        transform: hovered ? [{ translateY: -1.5 }] : undefined,
                        transitionProperty: 'transform, background-color, border-color',
                        transitionDuration: '160ms',
                      } as ViewStyle)
                    : null),
                };
              }}>
              <Row gap={space.md}>
                <ItemArt title={x.title} size={56} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T v="h3" numberOfLines={1}>
                    {x.title}
                  </T>
                  <T v="xs" color="text2">
                    {[x.condition ? CONDITION[x.condition] : null, BAND_SHORT[x.value_band], rs(x.deposit_amount)].filter(Boolean).join(' · ')}
                  </T>
                  <T v="xs" color="text3">
                    Updated {ago(x.updated_at)}
                  </T>
                </View>
                <Badge label={l} tone={t} />
              </Row>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

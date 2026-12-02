import { router } from 'expo-router';
import { BellOff, CheckCheck } from 'lucide-react-native';
import { FlatList, Pressable, View } from 'react-native';

import { useMarkRead, useNotifications } from '@/api/hooks';
import { noteView } from '@/lib/copy';
import { ago } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button, Row, T, ToneIcon } from '@/ui/core';
import { Empty, ErrorView, Screen, SkeletonList } from '@/ui/layout';

/** W12, G3: in-app notifications (GET /notifications). Sentences are built from type + payload. */
export default function Notifications() {
  const { c } = useTheme();
  const q = useNotifications();
  const mark = useMarkRead();
  const list = q.data?.notifications ?? [];
  const unread = q.data?.unread_count ?? 0;
  return (
    <Screen
      title="Notifications"
      sub={unread ? `${unread} unread` : 'All caught up'}
      right={
        unread ? (
          <Button label="Mark all read" icon={CheckCheck} kind="ghost" size="sm" loading={mark.isPending} onPress={() => mark.mutate(undefined)} />
        ) : undefined
      }
      scroll={false}>
      <FlatList
        data={list}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ gap: space.sm, paddingBottom: space.xl }}
        onRefresh={q.refetch}
        refreshing={q.isRefetching}
        ListEmptyComponent={
          q.isLoading ? (
            <SkeletonList n={5} h={72} />
          ) : q.error ? (
            <ErrorView error={q.error} onRetry={q.refetch} />
          ) : (
            <Empty
              icon={BellOff}
              title="Nothing yet"
              text="Requests, reminders and moderator messages show up here."
              action={<Button label="Browse items" onPress={() => router.push('/borrow')} />}
            />
          )
        }
        renderItem={({ item: n }) => {
          const v = noteView(n.type, n.payload as Record<string, unknown>);
          const isUnread = !n.read_at;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${isUnread ? 'Unread. ' : ''}${v.title}. ${v.body}. ${ago(n.created_at)}`}
              onPress={() => {
                if (isUnread) mark.mutate([n.id]);
                if (v.href) router.push(v.href as never);
              }}
              style={({ pressed }) => ({
                padding: space.md,
                borderRadius: radius.lg,
                backgroundColor: pressed ? c.surface2 : isUnread ? c.surface : 'transparent',
                borderWidth: isUnread ? 1 : 0,
                borderColor: c.border,
              })}>
              <Row gap={space.md} align="flex-start">
                <ToneIcon icon={v.icon} tone={v.tone} size={38} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T v={isUnread ? 'smallStrong' : 'small'}>{v.title}</T>
                  {v.body ? (
                    <T v="small" color="text2" numberOfLines={3}>
                      {v.body}
                    </T>
                  ) : null}
                  <T v="xs" color="text3">
                    {ago(n.created_at)}
                  </T>
                </View>
                {isUnread ? (
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      marginTop: 6,
                      backgroundColor: c.tone.coral.solid,
                    }}
                  />
                ) : null}
              </Row>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

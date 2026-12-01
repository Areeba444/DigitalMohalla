import { router } from 'expo-router';
import { MapPin, Search, UsersRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';

import { useCommunities } from '@/api/hooks';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type } from '@/theme/tokens';
import { Badge, Button, Card, Row, T, ToneIcon } from '@/ui/core';
import { Empty, ErrorView, Screen, SkeletonList } from '@/ui/layout';

/** W9, A3: find your mohalla by name or code, with its rules and how to join. */
export default function Communities() {
  const { c } = useTheme();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);
  const q = useCommunities(query || undefined);

  return (
    <Screen
      size="md"
      title="Find your mohalla"
      sub="Join with a quick location check or an invitation code from a neighbour."
      scroll={false}
      backFallback="/community">
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          minHeight: 52,
          paddingHorizontal: space.md,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: c.border2,
          backgroundColor: c.surface,
          marginBottom: space.lg,
        }}>
        <Search size={20} color={c.text2} />
        <TextInput
          accessibilityLabel="Search communities by name or code"
          placeholder="Name or join code"
          placeholderTextColor={c.text3}
          value={text}
          onChangeText={setText}
          autoCapitalize="none"
          style={[type.body, { flex: 1, color: c.text, minHeight: 48 }]}
        />
      </View>
      <FlatList
        data={q.data ?? []}
        keyExtractor={(x) => x.id}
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
              icon={UsersRound}
              tone="neutral"
              title="No community found"
              text="Check the name or code, or ask a neighbour for an invitation."
              action={<Button label="Invite a neighbour" onPress={() => router.push('/invite')} />}
            />
          )
        }
        renderItem={({ item: cm }) => (
          <Card onPress={() => router.push(`/communities/${cm.id}`)} accessibilityLabel={`${cm.name}, ${cm.member_count} members`}>
            <Row gap={space.md} align="flex-start">
              <ToneIcon icon={MapPin} tone="green" />
              <View style={{ flex: 1, gap: 4 }}>
                <T v="h3">{cm.name}</T>
                <T v="xs" color="text2">
                  {cm.member_count} members · code <T v="mono">{cm.join_code}</T>
                </T>
                <Row wrap gap={6} style={{ marginTop: 4 }}>
                  <Badge
                    label={cm.join_policy === 'OPEN' ? 'Open to join' : 'Moderator approval'}
                    tone={cm.join_policy === 'OPEN' ? 'green' : 'saffron'}
                  />
                  {cm.methods.map((m) => (
                    <Badge key={m} label={m.replace(/_/g, ' ').toLowerCase()} outline />
                  ))}
                </Row>
              </View>
            </Row>
          </Card>
        )}
      />
    </Screen>
  );
}

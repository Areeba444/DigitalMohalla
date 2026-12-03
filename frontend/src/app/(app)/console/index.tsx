import { router } from 'expo-router';
import { ListChecks, ShieldOff } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';

import { ApiError } from '@/api/client';
import { useQueue } from '@/api/hooks';
import { caseStatus, TRIGGER } from '@/lib/copy';
import { age, caseCode, caseTitle, filterQueue, priorityLabel, type QueueFilter } from '@/lib/moderation';
import { space } from '@/theme/tokens';
import { Badge, Card, Row, Status, T, ToneIcon } from '@/ui/core';
import { ConsoleTabs } from '@/ui/ConsoleTabs';
import { Chips } from '@/ui/form';
import { Empty, ErrorView, Screen, SkeletonList } from '@/ui/layout';

/** W6, I4: the case queue. It carries no names (CaseQueueOut), and priority comes from the case type,
 *  never from a trust number (TC-106). */
export default function Queue() {
  const q = useQueue();
  const [f, setF] = useState<QueueFilter>('all');
  const open = useMemo(() => (q.data ?? []).filter((x) => !['DECIDED', 'WITHDRAWN', 'CLOSED', 'REVERSED'].includes(x.status)), [q.data]);
  const rows = useMemo(() => filterQueue(f === 'all' ? (q.data ?? []) : open, f), [q.data, open, f]);
  const forbidden = q.error instanceof ApiError && q.error.status === 403;

  return (
    <Screen
      size="lg"
      console
      back={false}
      title="Moderator console"
      sub={`${open.length} open · your community only`}
      scroll={false}
      backFallback="/">
      <ConsoleTabs active="cases" />
      {forbidden ? (
        <Empty icon={ShieldOff} tone="neutral" title="For moderators only" text="You're not a moderator of any community." />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(x) => x.id}
          contentContainerStyle={{ gap: space.md, paddingBottom: space.xl }}
          onRefresh={q.refetch}
          refreshing={q.isRefetching}
          ListHeaderComponent={
            <View style={{ marginBottom: space.sm }}>
              <Chips<QueueFilter>
                label="Filter cases"
                value={f}
                onChange={(k) => setF(k ?? 'all')}
                options={[
                  ['all', 'All'],
                  ['disputes', 'Disputes'],
                  ['holds', 'Holds'],
                  ['high', 'High priority'],
                ]}
              />
            </View>
          }
          ListEmptyComponent={
            q.isLoading ? (
              <SkeletonList n={4} />
            ) : q.error ? (
              <ErrorView error={q.error} onRetry={q.refetch} />
            ) : (
              <Empty icon={ListChecks} tone="green" title="Queue is clear" text="New disputes and holds appear here." />
            )
          }
          renderItem={({ item: x }) => {
            const t = TRIGGER[x.trigger_type] ?? TRIGGER.DISPUTE;
            const [sl, st] = caseStatus(x.status);
            return (
              <Card
                onPress={() => router.push(`/console/case/${x.id}`)}
                accessibilityLabel={`${caseTitle(x)}. ${sl}. Priority ${priorityLabel(x.priority)}`}>
                <Row gap={space.md} align="flex-start">
                  <ToneIcon icon={t.icon} tone={t.tone} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Row justify="space-between" gap={space.sm}>
                      <T v="mono" color="text3">
                        {caseCode(x)}
                      </T>
                      <Badge
                        label={`${priorityLabel(x.priority)} priority`}
                        tone={x.priority <= 1 ? 'coral' : x.priority === 2 ? 'saffron' : 'neutral'}
                      />
                    </Row>
                    <T v="h3">{caseTitle(x)}</T>
                    {x.reason ? (
                      <T v="small" color="text2" numberOfLines={2}>
                        {x.reason}
                      </T>
                    ) : null}
                    <Row justify="space-between" style={{ marginTop: 4 }}>
                      <Status label={sl} tone={st} />
                      <T v="xs" color="text3">
                        {age(x.opened_at)}
                      </T>
                    </Row>
                  </View>
                </Row>
              </Card>
            );
          }}
        />
      )}
    </Screen>
  );
}

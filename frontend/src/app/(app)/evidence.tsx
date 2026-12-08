import { Hand, HandHeart, Info, Sprout } from 'lucide-react-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useMyEvidence } from '@/api/hooks';
import { space } from '@/theme/tokens';
import { Badge, Button, Card, Icon, Row, Stack, T, ToneIcon } from '@/ui/core';
import { FactorList } from '@/ui/evidence';
import { Empty, ErrorView, Screen, SkeletonList } from '@/ui/layout';

/** W16, D2, FR-T-08: your own evidence, per role and metric, each with its own range.
 *  Detail is hidden below the loan minimum, and there is never a single number. */
export default function MyEvidence() {
  const q = useMyEvidence();
  const [more, setMore] = useState(false);
  return (
    <Screen
      size="md"
      title="My evidence"
      sub="Ranges built from your verified loans, never a single score."
      onRefresh={q.refetch}
      refreshing={q.isRefetching}>
      {q.isLoading ? (
        <SkeletonList n={2} h={180} />
      ) : q.error ? (
        <ErrorView error={q.error} onRetry={q.refetch} />
      ) : !q.data?.roles.length ? (
        <Empty
          icon={Sprout}
          tone="sky"
          title="Not enough history yet"
          text="That's not a negative finding. Your first completed loans start building it."
          action={<Button label="Find something to borrow" onPress={() => router.push('/borrow')} />}
        />
      ) : (
        <Stack gap={space.lg}>
          {q.data.roles.map((r) => {
            const enough = r.factors.some((f) => f.enough);
            return (
              <View key={r.role} style={{ marginTop: space.xxl, gap: space.md }}>
                <Row justify="space-between" wrap>
                  <Row gap={space.sm}>
                    <ToneIcon icon={r.role === 'BORROWER' ? Hand : HandHeart} tone={r.role === 'BORROWER' ? 'sky' : 'green'} size={34} />
                    <T v="h2" accessibilityRole="header">
                      {r.role === 'BORROWER' ? 'As a borrower' : 'As a lender'}
                    </T>
                  </Row>
                  <Badge label={enough ? 'Some history' : 'Not enough history yet'} tone={enough ? 'green' : 'sky'} />
                </Row>
                <Card>
                  <FactorList factors={r.factors} />
                </Card>
              </View>
            );
          })}
          <Card tone="muted">
            <Row gap={space.sm} align="flex-start">
              <Icon as={Info} size={18} />
              <View style={{ flex: 1, gap: 6 }}>
                <T v="small">Decision support only, never a guarantee or a single score. Few loans simply means little history yet.</T>
                <Pressable accessibilityRole="button" onPress={() => setMore((v) => !v)} style={{ alignSelf: 'flex-start' }}>
                  <T v="xs" color="primary">
                    {more ? 'Hide technical details' : 'How ranges are calculated'}
                  </T>
                </Pressable>
                {more ? (
                  <T v="xs" color="text3">
                    Each range is a recency-weighted Beta posterior: recent, similar loans weigh most. Wide means uncertain, not bad.
                  </T>
                ) : null}
              </View>
            </Row>
          </Card>
        </Stack>
      )}
    </Screen>
  );
}

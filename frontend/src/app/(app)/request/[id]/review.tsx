import { router, useLocalSearchParams } from 'expo-router';
import { Info } from 'lucide-react-native';
import { useState } from 'react';

import { useReview } from '@/api/hooks';
import { useLoan } from '@/api/loan';
import { ROLE_DIMENSIONS } from '@/lib/copy';
import { firstName, stamp } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Button, Card, Icon, Row, Stack, T } from '@/ui/core';
import { Field, FormError, Stars } from '@/ui/form';
import { Done, ErrorView, Screen, SkeletonList } from '@/ui/layout';

/** W15, D1, FR-T-09: one review per party after completion, within 14 days, editable for 24 hours.
 *  You rate the *other* role's four dimensions (engine config reviews_d1). */
export default function Review() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = useLoan(id);
  const review = useReview(id);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comment, setComment] = useState('');

  if (L.q.isLoading)
    return (
      <Screen>
        <SkeletonList n={2} h={200} />
      </Screen>
    );
  if (!L.r) return <Screen>{<ErrorView error={L.q.error} onRetry={L.refetch} />}</Screen>;
  const other = firstName(L.other);
  const otherRole = L.isLender ? 'BORROWER' : 'LENDER';
  const dims = ROLE_DIMENSIONS[otherRole];
  const complete = dims.every(([k]) => ratings[k]);

  if (review.data)
    return (
      <Screen back={false}>
        <Done title="Review saved" text={`Thanks. You can change it until ${stamp(review.data.editable_until)}.`} />
        <Button label="Back to the loan" block onPress={() => router.replace(`/request/${id}`)} />
      </Screen>
    );

  return (
    <Screen
      backLabel="Loan"
      title={L.isLender ? `How was lending to ${other}?` : `How was borrowing from ${other}?`}
      sub={`${L.r.item_title}. Your review helps future lenders and borrowers, and it's checked for unusual patterns before it counts.`}
      footer={
        <>
          <FormError>{review.error?.message}</FormError>
          <Button
            label={complete ? 'Save review' : 'Rate all four'}
            block
            disabled={!complete}
            loading={review.isPending}
            onPress={() => review.mutate({ ratings, comment: comment.trim() || null })}
          />
        </>
      }>
      <Stack gap={space.lg}>
        <Card style={{ gap: space.md }}>
          {dims.map(([k, l]) => (
            <Stars key={k} label={l} value={ratings[k] ?? 0} onChange={(n) => setRatings((s) => ({ ...s, [k]: n }))} />
          ))}
        </Card>
        <Field
          label="Comment (optional)"
          value={comment}
          onChangeText={setComment}
          multiline
          max={1000}
          placeholder="Say what went well, or what could be better."
        />
        <Row gap={space.sm} align="flex-start">
          <Icon as={Info} size={16} />
          <T v="xs" color="text2" style={{ flex: 1 }}>
            One review each, within 14 days of completion. Reviews that look retaliatory or copied are flagged and count for less; a person always
            reviews before any restriction.
          </T>
        </Row>
      </Stack>
    </Screen>
  );
}

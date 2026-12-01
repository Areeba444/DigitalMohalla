import { router, useLocalSearchParams } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useState } from 'react';

import { useLoanCommand, useLoanPhoto, type DisputeReason } from '@/api/hooks';
import { useLoan } from '@/api/loan';
import { DISPUTE_REASON } from '@/lib/copy';
import { firstName, periodText } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Button, Card, Row, Stack, T, ToneIcon } from '@/ui/core';
import { Field, FormError, OptionCards } from '@/ui/form';
import { Done, Empty, ErrorView, Screen, Section, SkeletonList } from '@/ui/layout';
import { ItemHeader } from '@/ui/loan';
import { PhotoPicker } from '@/ui/photos';

/** W5, UC-B12: report a problem. The loan is frozen until a moderator decides (FR-B-16). */
export default function Report() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = useLoan(id);
  const cmd = useLoanCommand(id);
  const photo = useLoanPhoto(id);
  const [reason, setReason] = useState<DisputeReason | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (L.q.isLoading)
    return (
      <Screen>
        <SkeletonList n={3} />
      </Screen>
    );
  if (!L.r) return <Screen>{<ErrorView error={L.q.error} onRetry={L.refetch} />}</Screen>;
  const other = firstName(L.other);

  if (sent)
    return (
      <Screen back={false}>
        <Done
          title="Sent to the moderators"
          text={`${other} is asked for their side and has 72 hours to reply. You can withdraw any time before a decision.`}
        />
        <Card>
          <T v="h3">Add photos (optional)</T>
          <T v="small" color="text2" style={{ marginVertical: space.sm }}>
            The moderator sees both checklists and every photo.
          </T>
          <PhotoPicker upload={(uri) => photo.mutateAsync({ uri, purpose: 'DISPUTE' })} />
        </Card>
        <Button label="Open the case" block style={{ marginTop: space.xl }} onPress={() => router.replace(`/case/${id}`)} />
      </Screen>
    );

  if (!L.can('raise_dispute'))
    return (
      <Screen>
        <Empty
          icon={Lock}
          tone="neutral"
          title="A problem can't be reported at this step"
          text="Reports are possible once a request is accepted and until the return is confirmed. If a case is already open, add to it there."
          action={<Button label="Back to the loan" onPress={() => router.replace(`/request/${id}`)} />}
        />
      </Screen>
    );

  const submit = async () => {
    if (!reason) return setErr('Choose what happened.');
    setErr(null);
    setBusy(true);
    try {
      await cmd.dispute({ reason, description: text.trim() || null });
      setSent(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send the report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      backLabel="Loan"
      title="Report a problem"
      sub="Problems can be reported up to 7 days after the loan ends."
      footer={
        <>
          <FormError>{err}</FormError>
          <Button label="Send to moderators" kind="danger" block loading={busy} onPress={submit} />
        </>
      }>
      <ItemHeader
        title={L.r.item_title}
        url={L.item?.photos?.[0]}
        category={L.item?.category_name}
        sub={`${L.isLender ? 'Lent to' : 'Borrowed from'} ${L.other} · ${periodText(L.r.requested_period, { backBy: false })}`}
      />
      <Section title="What happened?">
        <OptionCards
          label="What happened?"
          value={reason}
          onChange={setReason}
          options={(Object.keys(DISPUTE_REASON) as DisputeReason[]).map((k) => ({
            key: k,
            title: DISPUTE_REASON[k].label,
            icon: DISPUTE_REASON[k].icon,
            tone: 'coral' as const,
          }))}
        />
      </Section>
      <Stack style={{ marginTop: space.xl }}>
        <Field
          label="Describe it"
          value={text}
          onChangeText={setText}
          multiline
          max={1000}
          help="Say what you saw. The moderator sees both checklists and every photo."
        />
        <Card tone="saffron">
          <Row gap={space.md} align="flex-start">
            <ToneIcon icon={Lock} tone="saffron" size={32} />
            <T v="small" style={{ flex: 1 }}>
              The loan pauses while it's reviewed. {other} is asked for their side and has 72 hours to reply. You can withdraw any time before a
              decision.
            </T>
          </Row>
        </Card>
      </Stack>
    </Screen>
  );
}

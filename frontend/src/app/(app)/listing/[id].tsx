import { router, useLocalSearchParams } from 'expo-router';
import { Pause, Play } from 'lucide-react-native';
import { useState } from 'react';

import { useCategories, useItem, useItemPhoto, useUpdateListing, type ListingUpdateIn } from '@/api/hooks';
import { space } from '@/theme/tokens';
import { Badge, Button, Card, Stack, T } from '@/ui/core';
import { useToast } from '@/ui/data';
import { FormError } from '@/ui/form';
import { ConfirmDialog, ErrorView, Screen, Section, SkeletonList } from '@/ui/layout';
import { emptyListing, ListingForm, listingErrors, type ListingValues } from '@/ui/ListingForm';
import { PhotoPicker } from '@/ui/photos';

const STATUS_TONE: Record<string, 'green' | 'saffron' | 'neutral' | 'violet'> = {
  PUBLISHED: 'green',
  DRAFT: 'saffron',
  PAUSED: 'neutral',
  PENDING_REVIEW: 'violet',
  EXPIRED: 'neutral',
  REMOVED: 'neutral',
};

/** W22: edit a listing (PATCH /items/{id}), publish a draft, pause or resume it, add photos. */
export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useItem(id);
  const cats = useCategories();
  const upd = useUpdateListing(id);
  const photo = useItemPhoto();
  const toast = useToast();
  // null until the person edits: the form shows the saved listing until then.
  const [form, setForm] = useState<ListingValues | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmAction, setConfirmAction] = useState<'PUBLISHED' | 'PAUSED' | null>(null);
  const it = q.data;

  if (q.isLoading)
    return (
      <Screen size="md">
        <SkeletonList n={3} h={120} />
      </Screen>
    );
  if (!it) return <Screen size="md">{<ErrorView error={q.error} onRetry={q.refetch} />}</Screen>;

  const saved: ListingValues = {
    ...emptyListing,
    title: it.title,
    description: it.description ?? '',
    category_id: it.category_id,
    condition: (it.condition as ListingValues['condition']) ?? null,
    value_band: (it.value_band as ListingValues['value_band']) ?? null,
    deposit: it.deposit_amount ? String(Math.round(it.deposit_amount)) : '',
    usage_terms: it.usage_terms ?? '',
    handover_method: it.handover_method ?? '',
    search_terms: it.search_terms ?? '',
  };
  const v = form ?? saved;
  const setV = (fn: (s: ListingValues) => ListingValues) => setForm((s) => fn(s ?? saved));

  const save = (status?: 'DRAFT' | 'PUBLISHED' | 'PAUSED') => {
    const publishing = status === 'PUBLISHED' || (!status && it.status === 'PUBLISHED');
    const e = listingErrors(v, publishing, false);
    setErrors(e);
    if (Object.keys(e).length) return;
    const body: ListingUpdateIn = {
      title: v.title.trim(),
      description: v.description.trim() || null,
      category_id: v.category_id,
      condition: v.condition,
      value_band: v.value_band,
      deposit_amount: v.deposit ? Number(v.deposit) : 0,
      usage_terms: v.usage_terms.trim() || null,
      handover_method: v.handover_method.trim() || null,
      search_terms: v.search_terms.trim() || null,
      ...(status ? { status } : {}),
    };
    upd.mutate(body, {
      onSuccess: (r) => {
        toast(status === 'PUBLISHED' ? 'Published' : status === 'PAUSED' ? 'Paused: hidden from search' : 'Changes saved');
        if (r.status === 'PUBLISHED' && status) router.replace(`/item/${id}`);
      },
    });
  };

  return (
    <Screen
      size="md"
      title="Edit listing"
      eyebrow={<Badge label={it.status.replace('_', ' ').toLowerCase()} tone={STATUS_TONE[it.status] ?? 'neutral'} />}
      sub={it.community_name}
      footer={
        <>
          <FormError>{upd.error?.message ?? (Object.keys(errors).length ? 'Check the highlighted fields.' : null)}</FormError>
          <Stack gap={space.sm}>
            {it.status === 'DRAFT' || it.status === 'PAUSED' || it.status === 'EXPIRED' ? (
              <Button
                label={it.status === 'DRAFT' ? 'Publish' : 'Publish again'}
                icon={Play}
                block
                loading={upd.isPending}
                onPress={() => setConfirmAction('PUBLISHED')}
              />
            ) : null}
            <Button
              label="Save changes"
              kind={it.status === 'PUBLISHED' ? 'primary' : 'secondary'}
              block
              loading={upd.isPending}
              onPress={() => save()}
            />
            {it.status === 'PUBLISHED' ? (
              <Button label="Pause listing" icon={Pause} kind="ghost" block onPress={() => setConfirmAction('PAUSED')} />
            ) : null}
          </Stack>
        </>
      }>
      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === 'PAUSED' ? 'Pause this listing?' : 'Publish this listing?'}
        message={
          confirmAction === 'PAUSED'
            ? 'Neighbours will no longer see it in search until you publish it again.'
            : 'This listing will go live so neighbours in your mohalla can see and request it.'
        }
        confirmLabel={confirmAction === 'PAUSED' ? 'Yes, pause' : 'Yes, publish'}
        cancelLabel="No, cancel"
        danger={confirmAction === 'PAUSED'}
        loading={upd.isPending}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          const action = confirmAction;
          setConfirmAction(null);
          if (action) save(action);
        }}
      />
      <ListingForm v={v} set={(p) => setV((s) => ({ ...s, ...p }))} errors={errors} categories={cats.data ?? []} />
      <Section title="Photos">
        <Card>
          <T v="small" color="text2" style={{ marginBottom: space.sm }}>
            Add up to five photos.
          </T>
          <PhotoPicker upload={(uri) => photo.mutateAsync({ itemId: id, uri })} max={5} />
        </Card>
      </Section>
    </Screen>
  );
}

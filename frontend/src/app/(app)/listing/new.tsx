import { router } from 'expo-router';
import { useState } from 'react';

import { useCategories, useCommunities, useCreateListing, useItemPhoto, type ListingCreateIn } from '@/api/hooks';
import { space } from '@/theme/tokens';
import { Button, Card, Stack, T } from '@/ui/core';
import { FormError } from '@/ui/form';
import { Done, Screen, SkeletonList } from '@/ui/layout';
import { emptyListing, ListingForm, listingErrors, type ListingValues } from '@/ui/ListingForm';
import { PhotoPicker } from '@/ui/photos';

/** W22, B1: lend an item. Saved as a draft or published (publishing needs a description and condition). */
export default function NewListing() {
  const cats = useCategories();
  const comms = useCommunities();
  const create = useCreateListing();
  const photo = useItemPhoto();
  const [form, setV] = useState<ListingValues>(emptyListing);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [made, setMade] = useState<{ id: string; status: string } | null>(null);
  const set = (p: Partial<ListingValues>) => setV((s) => ({ ...s, ...p }));

  // With only one community, it's chosen for the person.
  const only = comms.data?.length === 1 ? comms.data[0].id : null;
  const v: ListingValues = { ...form, community_id: form.community_id ?? only };

  const save = (publish: boolean) => {
    const e = listingErrors(v, publish, true);
    setErrors(e);
    if (Object.keys(e).length) return;
    const body: ListingCreateIn = {
      title: v.title.trim(),
      description: v.description.trim() || null,
      category_id: v.category_id,
      condition: v.condition,
      value_band: v.value_band,
      deposit_amount: v.deposit ? Number(v.deposit) : 0,
      usage_terms: v.usage_terms.trim() || null,
      handover_method: v.handover_method.trim() || null,
      search_terms: v.search_terms.trim() || null,
      community_id: v.community_id!,
      publish,
    };
    create.mutate(body, {
      onSuccess: (r) => setMade({ id: r.id, status: r.status }),
    });
  };

  if (made)
    return (
      <Screen size="md" back={false}>
        <Done
          title={made.status === 'PUBLISHED' ? 'Your item is listed' : 'Draft saved'}
          text={
            made.status === 'PUBLISHED'
              ? 'Neighbours can find it in search now. Listings run for 60 days unless you set an end.'
              : 'Publish it from My listings when you are ready.'
          }
        />
        <Card>
          <T v="h3">Add photos (optional)</T>
          <T v="small" color="text2" style={{ marginVertical: space.sm }}>
            A clear photo helps neighbours see what they're borrowing.
          </T>
          <PhotoPicker upload={(uri) => photo.mutateAsync({ itemId: made.id, uri })} max={5} />
        </Card>
        <Stack gap={space.sm} style={{ marginTop: space.xl }}>
          <Button label="See the listing" block onPress={() => router.replace(`/item/${made.id}`)} />
          <Button label="My listings" kind="ghost" block onPress={() => router.replace('/listings')} />
        </Stack>
      </Screen>
    );

  return (
    <Screen
      size="md"
      title="Lend an item"
      sub="List something neighbours can borrow. You decide on every request."
      backFallback="/"
      footer={
        <>
          <FormError>{create.error?.message ?? (Object.keys(errors).length ? 'Check the highlighted fields.' : null)}</FormError>
          <Stack gap={space.sm}>
            <Button label="Publish" block loading={create.isPending && create.variables?.publish} onPress={() => save(true)} />
            <Button
              label="Save as draft"
              kind="secondary"
              block
              loading={create.isPending && !create.variables?.publish}
              onPress={() => save(false)}
            />
          </Stack>
        </>
      }>
      {cats.isLoading || comms.isLoading ? (
        <SkeletonList n={3} h={120} />
      ) : (
        <ListingForm v={v} set={set} errors={errors} categories={cats.data ?? []} communities={comms.data ?? []} />
      )}
    </Screen>
  );
}

/** W22, B1: the listing form shared by create and edit. */
import { BadgeCheck } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import type { Category, Community } from '@/api/hooks';
import { BAND, CONDITION } from '@/lib/copy';
import { space } from '@/theme/tokens';

import { Badge, Card, T } from './core';
import { Chips, Field, OptionCards } from './form';
import { Section } from './layout';

export type ListingValues = {
  title: string;
  description: string;
  category_id: number | null;
  condition: 'NEW' | 'GOOD' | 'FAIR' | 'WORN' | null;
  value_band: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  deposit: string;
  usage_terms: string;
  handover_method: string;
  search_terms: string;
  community_id: string | null;
};

export const emptyListing: ListingValues = {
  title: '',
  description: '',
  category_id: null,
  condition: null,
  value_band: null,
  deposit: '',
  usage_terms: '',
  handover_method: '',
  search_terms: '',
  community_id: null,
};

/** Publishing needs a title, a description and a condition (FR-B-01); a draft needs only a title. */
export function listingErrors(v: ListingValues, publish: boolean, needCommunity: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (v.title.trim().length < 3) e.title = 'Give it a short, clear title.';
  if (needCommunity && !v.community_id) e.community = 'Choose the community to lend in.';
  if (v.deposit && !/^\d+$/.test(v.deposit.trim())) e.deposit = 'Whole rupees only, or leave it empty.';
  if (publish) {
    if (v.description.trim().length < 10) e.description = 'Describe it in a sentence or two so neighbours can find it.';
    if (!v.condition) e.condition = 'Choose the condition.';
    if (!v.category_id) e.category = 'Choose a category.';
    if (!v.value_band) e.value_band = 'Choose a rough value.';
  }
  return e;
}

export function ListingForm({
  v,
  set,
  errors,
  categories,
  communities,
}: {
  v: ListingValues;
  set: (patch: Partial<ListingValues>) => void;
  errors: Record<string, string>;
  categories: Category[];
  communities?: Community[];
}) {
  const [showMore, setShowMore] = useState(!!(v.usage_terms || v.handover_method || v.search_terms));
  const cat = categories.find((c) => c.id === v.category_id);
  return (
    <View>
      <Section title="The item">
        <Field
          label="Title"
          value={v.title}
          onChangeText={(t) => set({ title: t })}
          max={80}
          error={errors.title}
          placeholder="Cooking deg for 25 people"
        />
        <Field
          label="Description"
          value={v.description}
          onChangeText={(t) => set({ description: t })}
          multiline
          max={1000}
          error={errors.description}
          help="Size, what's included, anything to know. Search uses these words."
        />
        <View style={{ gap: space.sm }}>
          <T v="label">Category</T>
          <Chips
            label="Category"
            value={v.category_id ? String(v.category_id) : null}
            onChange={(k) => set({ category_id: k ? Number(k) : null })}
            options={categories.map((c) => [String(c.id), c.name] as [string, string])}
          />
          {errors.category ? (
            <T v="xs" color="coral">
              {errors.category}
            </T>
          ) : null}
          {cat?.is_restricted ? <Badge label="Only community-verified members can borrow this" icon={BadgeCheck} tone="violet" /> : null}
        </View>
        <View style={{ gap: space.sm }}>
          <T v="label">Condition</T>
          <OptionCards
            label="Condition"
            value={v.condition}
            onChange={(k) => set({ condition: k })}
            options={(Object.keys(CONDITION) as ('NEW' | 'GOOD' | 'FAIR' | 'WORN')[]).map((k) => ({ key: k, title: CONDITION[k] }))}
          />
          {errors.condition ? (
            <T v="xs" color="coral">
              {errors.condition}
            </T>
          ) : null}
        </View>
      </Section>

      <Section title="Value and deposit">
        <OptionCards
          label="Rough value"
          columns={1}
          value={v.value_band}
          onChange={(k) => set({ value_band: k })}
          options={(Object.keys(BAND) as ('LOW' | 'MEDIUM' | 'HIGH')[]).map((k) => ({
            key: k,
            title: BAND[k],
            sub: k === 'HIGH' ? 'New borrowers with little similar history are checked by a moderator first' : undefined,
          }))}
        />
        {errors.value_band ? (
          <T v="xs" color="coral">
            {errors.value_band}
          </T>
        ) : null}
        <Field
          label="Deposit in rupees (optional)"
          value={v.deposit}
          onChangeText={(t) => set({ deposit: t.replace(/[^\d]/g, '') })}
          keyboardType="number-pad"
          error={errors.deposit}
          help="Handed over in person and recorded at handover. No money moves through the app."
        />
      </Section>

      {communities ? (
        <Section title="Where">
          <OptionCards
            label="Community"
            columns={1}
            value={v.community_id}
            onChange={(k) => set({ community_id: k })}
            options={communities.map((c) => ({
              key: c.id,
              title: c.name,
              sub: `${c.member_count} members`,
            }))}
          />
          {errors.community ? (
            <T v="xs" color="coral">
              {errors.community}
            </T>
          ) : null}
        </Section>
      ) : null}

      <Section
        title="Terms"
        action={
          !showMore ? (
            <T v="smallStrong" color="primary" onPress={() => setShowMore(true)} accessibilityRole="button">
              Add terms
            </T>
          ) : undefined
        }>
        {showMore ? (
          <>
            <Field
              label="How to use it (optional)"
              value={v.usage_terms}
              onChangeText={(t) => set({ usage_terms: t })}
              multiline
              max={500}
              placeholder="Please wash before returning."
            />
            <Field
              label="Handover (optional)"
              value={v.handover_method}
              onChangeText={(t) => set({ handover_method: t })}
              max={120}
              placeholder="Pick up from my gate"
            />
            <Field
              label="Other names people search for (optional)"
              value={v.search_terms}
              onChangeText={(t) => set({ search_terms: t })}
              max={200}
              help="Roman Urdu names help, e.g. “deg, patila, degchi”."
            />
          </>
        ) : (
          <Card tone="muted" pad={space.md}>
            <T v="small" color="text2">
              Usage terms, handover place and other names people search for.
            </T>
          </Card>
        )}
      </Section>
    </View>
  );
}

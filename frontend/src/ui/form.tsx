/**
 * Form controls with visible labels, help text, inline errors and character counters
 * (labels are never placeholders only). Includes the date-range calendar used for requests,
 * counter-offers and extensions.
 */
import { ChevronLeft, ChevronRight, Check, Star } from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, Switch, TextInput, View, type TextInputProps } from 'react-native';

import { addDays, fromISO, sameDay, startOfDay, toISO } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space, TAP, type, type Tone } from '@/theme/tokens';

import { Icon, IconButton, Row, T } from './core';
import type { LucideIcon } from 'lucide-react-native';

/* ---------------- Text field ---------------- */
type FieldProps = TextInputProps & {
  label: string;
  help?: string;
  error?: string | null;
  max?: number;
  multiline?: boolean;
};
export function Field({ label, help, error, max, multiline, value = '', style, ...rest }: FieldProps) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T v="label">{label}</T>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        value={value}
        maxLength={max}
        multiline={multiline}
        placeholderTextColor={c.text3}
        onFocus={(e) => {
          setFocus(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          rest.onBlur?.(e);
        }}
        style={[
          type.body,
          {
            color: c.text,
            minHeight: multiline ? 104 : TAP,
            paddingHorizontal: space.md + 2,
            paddingVertical: multiline ? space.md : 0,
            textAlignVertical: multiline ? 'top' : 'center',
            borderRadius: radius.md,
            borderWidth: focus ? 2 : 1,
            borderColor: error ? c.tone.coral.solid : focus ? c.primary : c.border2,
            backgroundColor: c.surface,
          },
          style,
        ]}
        {...rest}
      />
      {error || help || max ? (
        <Row justify="space-between" align="flex-start" gap={space.md}>
          <T v="xs" color={error ? 'coral' : 'text3'} style={{ flex: 1 }} accessibilityLiveRegion={error ? 'polite' : 'none'}>
            {error || help || ''}
          </T>
          {max ? (
            <T v="xs" color="text3">
              {String(value).length}/{max}
            </T>
          ) : null}
        </Row>
      ) : null}
    </View>
  );
}

/* ---------------- Segmented control ---------------- */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: [K, string][];
  value: K;
  onChange: (k: K) => void;
  label: string;
}) {
  const { c } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        backgroundColor: c.surface2,
        borderRadius: radius.pill,
        padding: 4,
        gap: 4,
      }}>
      {options.map(([k, l]) => {
        const on = k === value;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => onChange(k)}
            style={{
              flex: 1,
              minHeight: 40,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: space.sm,
              backgroundColor: on ? c.surface : 'transparent',
              borderWidth: on ? 1 : 0,
              borderColor: c.border,
            }}>
            <T v="smallStrong" color={on ? 'text' : 'text2'} numberOfLines={1}>
              {l}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------------- Chips (single choice) ---------------- */
export function Chips<K extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: [K, string][];
  value: K | null;
  onChange: (k: K | null) => void;
  label: string;
}) {
  const { c } = useTheme();
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map(([k, l]) => {
        const on = k === value;
        return (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            aria-pressed={on}
            onPress={() => onChange(on ? null : k)}
            hitSlop={4}
            style={({ pressed }) => ({
              minHeight: 40,
              paddingHorizontal: 14,
              borderRadius: radius.pill,
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: on ? c.primary : c.border2,
              backgroundColor: on ? c.tone.green.soft : pressed ? c.surface2 : c.surface,
            })}>
            <T v="smallStrong" color={on ? 'green' : 'text'}>
              {l}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------------- Checkbox row ---------------- */
export function CheckRow({
  label,
  sub,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  sub?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      aria-disabled={disabled}
      accessibilityLabel={sub ? `${label}. ${sub}` : label}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: space.md,
        minHeight: TAP,
        paddingVertical: space.md,
        opacity: disabled ? 0.6 : 1,
        backgroundColor: pressed ? c.surface2 : 'transparent',
        borderRadius: radius.sm,
      })}>
      <View
        style={{
          width: 24,
          height: 24,
          marginTop: 1,
          borderRadius: 7,
          borderWidth: 2,
          borderColor: checked ? c.primary : c.border2,
          backgroundColor: checked ? c.primary : c.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {checked ? <Icon as={Check} size={16} color={c.onPrimary} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <T v="bodyStrong">{label}</T>
        {sub ? (
          <T v="small" color="text2">
            {sub}
          </T>
        ) : null}
      </View>
    </Pressable>
  );
}

export function ToggleRow({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  return (
    <Row gap={space.md} style={{ minHeight: TAP, paddingVertical: space.sm }}>
      <View style={{ flex: 1 }}>
        <T v="bodyStrong">{label}</T>
        {sub ? (
          <T v="small" color="text2">
            {sub}
          </T>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.primary, false: c.surface3 }}
        thumbColor={c.surface}
      />
    </Row>
  );
}

/* ---------------- Option cards (radio) ---------------- */
export function OptionCards<K extends string>({
  options,
  value,
  onChange,
  label,
  columns = 2,
}: {
  options: {
    key: K;
    title: string;
    sub?: string;
    icon?: LucideIcon;
    tone?: Tone;
  }[];
  value: K | null;
  onChange: (k: K) => void;
  label: string;
  columns?: 1 | 2;
}) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={o.sub ? `${o.title}. ${o.sub}` : o.title}
            onPress={() => onChange(o.key)}
            style={({ pressed }) => ({
              flexBasis: columns === 2 ? '48%' : '100%',
              flexGrow: 1,
              minHeight: 56,
              padding: space.md,
              borderRadius: radius.md,
              borderWidth: on ? 2 : 1,
              borderColor: on ? c.primary : c.border,
              backgroundColor: on ? c.tone.green.soft : pressed ? c.surface2 : c.surface,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
            })}>
            {o.icon ? <Icon as={o.icon} tone={on ? 'green' : (o.tone ?? 'neutral')} /> : null}
            <View style={{ flex: 1 }}>
              <T v="smallStrong">{o.title}</T>
              {o.sub ? (
                <T v="xs" color="text2">
                  {o.sub}
                </T>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------------- Star rating (1..5) ---------------- */
export function Stars({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <T v="smallStrong">{label}</T>
      <Row gap={2} accessibilityRole="adjustable" accessibilityLabel={`${label}: ${value || 'not rated'} of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${n} of 5`}
            accessibilityState={{ selected: n <= value }}
            onPress={() => onChange(n)}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Star
              size={28}
              strokeWidth={1.8}
              color={n <= value ? c.tone.saffron.solid : c.border2}
              fill={n <= value ? c.tone.saffron.solid : 'transparent'}
            />
          </Pressable>
        ))}
      </Row>
    </View>
  );
}

/* ---------------- Date range calendar ----------------
   Dates are ISO yyyy-mm-dd. The API's end date is exclusive ("back by"): picking 14 to 16
   means the item comes back on the 17th, so `onChange` returns [start, lastDay + 1]. */
const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function RangeCalendar({
  start,
  lastDay,
  onChange,
  blocked = [],
  minDate,
  single,
}: {
  start: string | null;
  lastDay: string | null;
  onChange: (start: string | null, lastDay: string | null) => void;
  /** Booked ranges [from, toExclusive). */
  blocked?: [string, string][];
  minDate?: Date;
  /** Pick one day only (e.g. a new due date). */
  single?: boolean;
}) {
  const { c } = useTheme();
  const today = startOfDay(minDate ?? new Date());
  const [month, setMonth] = useState(() => {
    const d = start ? fromISO(start) : today;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const isBlocked = useMemo(() => {
    const ranges = blocked.map(([a, b]) => [fromISO(a).getTime(), fromISO(b).getTime()] as const);
    return (d: Date) => ranges.some(([a, b]) => d.getTime() >= a && d.getTime() < b);
  }, [blocked]);
  const s = start ? fromISO(start) : null;
  const e = lastDay ? fromISO(lastDay) : s;
  const lead = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];

  const pick = (d: Date) => {
    const iso = toISO(d);
    if (single) return onChange(iso, iso);
    if (s && !lastDay && d > s) {
      // a range may not run across a booked day
      for (let x = addDays(s, 1); x <= d; x = addDays(x, 1)) if (isBlocked(x)) return onChange(iso, null);
      return onChange(start, iso);
    }
    onChange(iso, null);
  };

  return (
    <View style={{ gap: space.sm }}>
      <Row justify="space-between">
        <IconButton icon={ChevronLeft} label="Previous month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} />
        <T v="h3" accessibilityRole="header">
          {MONTHS[month.getMonth()]} {month.getFullYear()}
        </T>
        <IconButton icon={ChevronRight} label="Next month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} />
      </Row>
      <View style={{ flexDirection: 'row' }}>
        {DOW.map((d) => (
          <T key={d} v="xs" color="text3" center style={{ flex: 1 }}>
            {d}
          </T>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((d, i) => {
          if (!d) return <View key={`x${i}`} style={{ width: `${100 / 7}%`, height: 44 }} />;
          const past = d < today;
          const booked = isBlocked(d);
          const off = past || booked;
          const isS = !!s && sameDay(d, s);
          const isE = !!e && sameDay(d, e);
          const inR = !!s && !!e && d > s && d < e;
          const sel = isS || isE;
          return (
            <Pressable
              key={toISO(d)}
              disabled={off}
              onPress={() => pick(d)}
              accessibilityRole="button"
              accessibilityState={{ disabled: off, selected: sel || inR }}
              accessibilityLabel={`${d.getDate()} ${MONTHS[d.getMonth()]}${booked ? ', booked' : ''}`}
              style={{
                width: `${100 / 7}%`,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View
                style={{
                  position: 'absolute',
                  left: isS ? '50%' : 0,
                  right: isE ? '50%' : 0,
                  top: 4,
                  bottom: 4,
                  backgroundColor: inR || (isS && !!e && !sameDay(s!, e)) || (isE && !!s && !sameDay(s, e!)) ? c.tone.green.soft : 'transparent',
                }}
              />
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: sel ? c.primary : booked ? c.surface3 : 'transparent',
                  borderWidth: sameDay(d, startOfDay(new Date())) && !sel ? 1 : 0,
                  borderColor: c.border2,
                }}>
                <T
                  style={{
                    fontFamily: sel ? font.semibold : font.regular,
                    fontSize: 15,
                    color: sel ? c.onPrimary : off ? c.text3 : c.text,
                    textDecorationLine: booked ? 'line-through' : 'none',
                    opacity: past ? 0.5 : 1,
                  }}>
                  {d.getDate()}
                </T>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Row gap={space.lg} wrap>
        <Legend color={c.primary} label={single ? 'New day' : 'Your dates'} />
        <Legend color={c.surface3} label="Booked" />
      </Row>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: color,
        }}
      />
      <T v="xs" color="text2">
        {label}
      </T>
    </Row>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  if (!children) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={{
        backgroundColor: c.tone.coral.soft,
        borderRadius: radius.md,
        padding: space.md,
      }}>
      <T v="small" color="coral">
        {children}
      </T>
    </View>
  );
}

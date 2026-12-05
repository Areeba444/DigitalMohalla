/**
 * The evidence report (W1, W2, W16, W24). It shows the shape of the evidence, never a single score.
 *
 * Plain-language note for the viva: the API gives the recency-weighted Beta posterior's mean and its
 * 90% interval. We draw a Beta curve fitted to those two numbers by the method of moments
 * (sd ≈ interval width / 3.29), and shade the engine's own interval, so the picture never claims
 * more than the API returned. With no verified loans the curve is flat: every outcome is equally
 * possible, which is not a negative finding.
 */
import { CircleCheck, Compass, ChevronDown, ChevronUp, History, Info, Radar, Waypoints } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';

import type { Assessment, Factor } from '@/api/hooks';
import { ASSURANCE, POLICY, RISK, safeguardText } from '@/lib/copy';
import { cap, plural } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space, type Tone } from '@/theme/tokens';

import { Badge, Card, Icon, KV, Row, Stack, T, ToneIcon } from './core';

export function StateChip({ state, label }: { state: string | null | undefined; label?: string }) {
  const a = ASSURANCE[state ?? ''];
  if (!a) return null;
  return <Badge label={label ?? a.label} icon={a.icon} tone={a.tone} />;
}

function betaFit(mean: number, lo: number, hi: number): [number, number] {
  const sd = Math.max(0.02, (hi - lo) / 3.29);
  const k = Math.max(0.5, (mean * (1 - mean)) / (sd * sd) - 1);
  return [Math.max(1.05, mean * k), Math.max(1.05, (1 - mean) * k)];
}
const logPdf = (x: number, a: number, b: number) => (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x);

export function BetaCurve({
  mean,
  low,
  high,
  tone = 'green',
  height = 132,
}: {
  mean?: number | null;
  low?: number | null;
  high?: number | null;
  tone?: Tone;
  height?: number;
}) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const flat = mean == null || low == null || high == null;
  const col = c.tone[tone].solid;
  const geo = useMemo(() => {
    if (!w) return null;
    const N = 120;
    const H = height;
    const base = H - 20;
    const X = (x: number) => 8 + x * (w - 16);
    let pts: [number, number][];
    if (flat) pts = Array.from({ length: N + 1 }, (_, i) => [i / N, 0.5]);
    else {
      const [a, b] = betaFit(mean!, low!, high!);
      const raw = Array.from({ length: N + 1 }, (_, i) => {
        const x = Math.min(0.999, Math.max(0.001, i / N));
        return [x, logPdf(x, a, b)] as [number, number];
      });
      const mx = Math.max(...raw.map((p) => p[1]));
      pts = raw.map(([x, y]) => [x, Math.exp(y - mx)]);
    }
    const Y = (y: number) => base - y * (base - 18);
    const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('');
    const lo = flat ? 0.05 : low!;
    const hi = flat ? 0.95 : high!;
    const band = pts.filter(([x]) => x >= lo && x <= hi);
    const area =
      `M${X(lo).toFixed(1)} ${base}` + band.map(([x, y]) => `L${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('') + `L${X(hi).toFixed(1)} ${base}Z`;
    return { line, area, base, X, lo, hi };
  }, [w, flat, mean, low, high, height]);

  const desc = flat
    ? "Flat: every outcome is equally possible, because there's no verified history yet."
    : high! - low! > 0.45
      ? 'Wide: some evidence, still uncertain.'
      : 'Narrow: plenty of consistent evidence.';

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: space.sm }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Likely reliability for this loan, shown as a range${flat ? '' : ` from ${Math.round(low! * 100)} to ${Math.round(high! * 100)} percent`}. ${desc}`}
        style={{ height }}>
        {geo ? (
          <Svg width={w} height={height}>
            <Defs>
              <LinearGradient id="band" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={col} stopOpacity={0.42} />
                <Stop offset="1" stopColor={col} stopOpacity={0.04} />
              </LinearGradient>
            </Defs>
            <Line x1={8} x2={w - 8} y1={geo.base} y2={geo.base} stroke={c.border2} strokeWidth={1} />
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <Line key={t} x1={geo.X(t)} x2={geo.X(t)} y1={geo.base} y2={geo.base + 5} stroke={c.border2} strokeWidth={1} />
            ))}
            <Path d={geo.area} fill="url(#band)" />
            <Path d={geo.line} stroke={col} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
            <SvgText x={8} y={height - 2} fontSize={11} fill={c.text3} fontFamily={font.medium}>
              Less reliable
            </SvgText>
            <SvgText x={w - 8} y={height - 2} fontSize={11} fill={c.text3} fontFamily={font.medium} textAnchor="end">
              More reliable
            </SvgText>
            <SvgText
              x={(geo.X(geo.lo) + geo.X(geo.hi)) / 2}
              y={12}
              fontSize={11}
              fill={c.tone[tone].ink}
              fontFamily={font.semibold}
              textAnchor="middle">
              90% interval
            </SvgText>
          </Svg>
        ) : null}
      </View>
      <Row gap={6} align="flex-start">
        <Icon as={Info} size={14} />
        <T v="xs" color="text2" style={{ flex: 1 }}>
          {desc} The shape of the evidence, not a score.
        </T>
      </Row>
    </View>
  );
}

/** Community paths: you → via → the other person. Thickness follows strength; numbers stay in details. */
function Paths({ paths, other }: { paths: { via: string[]; strength: number }[]; other: string }) {
  const { c } = useTheme();
  return (
    <Stack gap={space.sm}>
      {paths.map((p, i) => (
        <Row key={i} gap={6} wrap accessibilityLabel={`Path ${i + 1}: you, then ${p.via.join(', then ')}, then ${other}`}>
          {['You', ...p.via, other].map((n, j, arr) => (
            <Row key={`${n}${j}`} gap={6}>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: radius.pill,
                  backgroundColor: j === 0 ? c.tone.green.soft : j === arr.length - 1 ? c.tone.sky.soft : c.surface2,
                }}>
                <T v="xs" color={j === 0 ? 'green' : j === arr.length - 1 ? 'sky' : 'text'}>
                  {n.split(' ')[0]}
                </T>
              </View>
              {j < arr.length - 1 ? (
                <View
                  style={{
                    width: 14,
                    height: 1 + p.strength * 3,
                    backgroundColor: c.border2,
                    borderRadius: 2,
                  }}
                />
              ) : null}
            </Row>
          ))}
        </Row>
      ))}
    </Stack>
  );
}

function FactorBlock({
  icon,
  label,
  value,
  note,
  children,
}: {
  icon: typeof History;
  label: string;
  value: string;
  note: string;
  children?: React.ReactNode;
}) {
  return (
    <View style={{ gap: 4, paddingVertical: space.md }}>
      <Row gap={6}>
        <Icon as={icon} size={16} />
        <T v="label" color="text2">
          {label}
        </T>
      </Row>
      <T v="h3">{value}</T>
      <T v="small" color="text2">
        {note}
      </T>
      {children ? <View style={{ marginTop: space.sm }}>{children}</View> : null}
    </View>
  );
}

/** The lender's evidence report for one request (RequestOut.assessment). */
export function EvidencePanel({
  a,
  name = 'this person',
  moderator = false,
  extraSafeguards = [],
}: {
  a: Assessment;
  name?: string;
  moderator?: boolean;
  extraSafeguards?: string[];
}) {
  const { c } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [tech, setTech] = useState(moderator);
  const st = ASSURANCE[a.assurance_state];
  const flat = !a.verified_loans;
  const paths = a.community?.paths ?? [];
  const eff = a.effective_evidence ?? 0;
  const direct: [string, string] = flat
    ? ['No verified loans yet', "Nothing to count yet. That isn't a negative finding."]
    : [
        plural(a.verified_loans ?? 0, 'verified loan'),
        eff < 3 ? 'Weighted for recency and similarity: not enough on their own.' : 'Recent, similar loans weigh most.',
      ];
  const indirect: [string, string] = paths.length
    ? [plural(paths.length, 'community path'), "Capped below direct evidence, so it can't reach “enough evidence” on its own."]
    : !flat && eff >= 3
      ? ['Not needed', 'Their own loans are enough.']
      : ['No community paths', moderator ? `Nobody the lender has lent to has lent to ${name}.` : `Nobody you've lent to has lent to ${name}.`];
  const level = a.manipulation_level ?? 1;
  const safeguards = [...(a.safeguards ?? []).map(safeguardText), ...extraSafeguards.map((s) => `${s} (set by a moderator)`)].filter(Boolean);

  const summary = flat
    ? `Not enough history yet — safeguards suggested instead.`
    : a.assurance_state === 'SUFFICIENT_EVIDENCE'
      ? `Strong evidence from ${a.verified_loans} verified loan${a.verified_loans !== 1 ? 's' : ''}.`
      : a.assurance_state === 'REVIEW_RECOMMENDED'
        ? `Some evidence but review recommended.`
        : `Insufficient evidence — ${a.verified_loans} verified loan${a.verified_loans !== 1 ? 's' : ''}.`;

  return (
    <Card pad={0} accessibilityLabel="Evidence report">
      <View style={{ padding: space.lg, gap: space.md }}>
        <Row wrap gap={space.sm}>
          <StateChip state={a.assurance_state} />
          <Badge label={POLICY[a.policy_decision] ?? a.policy_decision} icon={Compass} outline />
        </Row>
        <Row gap={6} align="flex-start">
          <Icon as={Info} size={14} />
          <T v="xs" color="text2" style={{ flex: 1 }}>
            Describes the evidence for this loan, not {name}. Decision support, not a guarantee.
          </T>
        </Row>
        <BetaCurve mean={flat ? null : a.posterior_mean} low={a.ci90_low} high={a.ci90_high} tone={st?.tone ?? 'green'} />
        <T v="small" color="text2" style={{ marginTop: space.xs }}>
          {summary}
        </T>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(!expanded)}
        style={({ pressed }) => ({
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
          borderTopWidth: 1,
          borderTopColor: c.border,
          backgroundColor: pressed ? c.surface2 : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        })}>
        <T v="smallStrong" color="text">
          {expanded ? 'Hide details' : 'View details'}
        </T>
        <Icon as={expanded ? ChevronUp : ChevronDown} size={18} color={c.text2} />
      </Pressable>

      {expanded ? (
        <View
          style={{
            paddingHorizontal: space.lg,
            paddingBottom: space.lg,
            gap: space.md,
            borderBottomLeftRadius: radius.lg,
            borderBottomRightRadius: radius.lg,
          }}>
          <View
            style={{
              paddingTop: space.md,
              borderTopWidth: 1,
              borderTopColor: c.border,
            }}>
            <FactorBlock icon={History} label="Their own loans" value={direct[0]} note={direct[1]} />
            <View style={{ height: 1, backgroundColor: c.border }} />
            <FactorBlock icon={Waypoints} label="Through people you know" value={indirect[0]} note={indirect[1]}>
              {paths.length ? <Paths paths={paths} other={name} /> : null}
            </FactorBlock>
            <View style={{ height: 1, backgroundColor: c.border }} />
            <FactorBlock
              icon={Radar}
              label="Unusual activity check"
              value={RISK[level] + (moderator ? ` (level ${level} of 4, score ${a.manipulation_risk ?? 0})` : '')}
              note={
                level === 1
                  ? 'Checked separately: partners reviewing one another, similar review texts, retaliation.'
                  : 'Checked separately from trust. A risk signal is not proof of wrongdoing.'
              }
            />
          </View>
          {safeguards.length ? (
            <View
              style={{
                paddingTop: space.md,
                borderTopWidth: 1,
                borderTopColor: c.border,
                gap: space.sm,
              }}>
              <T v="h3">Suggested safeguards</T>
              {safeguards.map((s) => (
                <Row key={s} gap={space.sm} align="flex-start">
                  <Icon as={CircleCheck} size={18} tone="green" />
                  <T v="small" style={{ flex: 1 }}>
                    {s}
                  </T>
                </Row>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Engine internals (manipulation level, interval, rule) are for moderators only: the parties
          see factors with their confidence, never a score (FR-T-08, NFR-U-01). */}
      {moderator ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: tech }}
            onPress={() => setTech(!tech)}
            style={({ pressed }) => ({
              minHeight: 48,
              paddingHorizontal: space.lg,
              justifyContent: 'center',
              borderTopWidth: 1,
              borderTopColor: c.border,
              backgroundColor: pressed ? c.surface2 : 'transparent',
              borderBottomLeftRadius: radius.lg,
              borderBottomRightRadius: radius.lg,
            })}>
            <T v="smallStrong" color="text2">
              {tech ? '▾' : '▸'} Technical details for reviewers
            </T>
          </Pressable>
          {tech ? (
            <View
              style={{
                paddingHorizontal: space.lg,
                paddingBottom: space.lg,
                gap: space.sm,
              }}>
              <KV
                rows={[
                  ['Assurance state', a.assurance_state],
                  ['Policy decision', a.policy_decision],
                  ['Rule fired', a.rule_fired],
                  ['90% interval', flat ? '0.05 – 0.95 (prior)' : `${a.ci90_low?.toFixed(2)} – ${a.ci90_high?.toFixed(2)}`],
                  ['Effective evidence', String(a.effective_evidence ?? 0)],
                  ['Verified loans', String(a.verified_loans ?? 0)],
                  ['Indirect reliability', `${a.community?.reliability ?? 0} (capped)`],
                  ...paths.map((p, i) => [`Path ${i + 1}`, `via ${p.via.join(' → ')} · strength ${p.strength}`] as [string, string]),
                  ['Manipulation', `level ${level} of 4 · ${a.manipulation_risk ?? 0}/100`],
                  ['Config', a.config_version],
                ]}
              />
              <T v="small" color="text2">
                <T v="smallStrong">Engine explanation: </T>
                {a.explanation}
              </T>
            </View>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

/** A small range bar for one factor's interval (FactorOut), never a single number. */
export function MiniRange({ low, high, tone = 'green' }: { low: number; high: number; tone?: Tone }) {
  const { c } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Range from ${Math.round(low * 100)} to ${Math.round(high * 100)} percent`}
      style={{ gap: 4 }}>
      <View
        style={{
          height: 8,
          borderRadius: 4,
          backgroundColor: c.surface3,
          overflow: 'hidden',
        }}>
        <View
          style={{
            position: 'absolute',
            left: `${low * 100}%`,
            width: `${Math.max(2, (high - low) * 100)}%`,
            top: 0,
            bottom: 0,
            backgroundColor: c.tone[tone].solid,
            borderRadius: 4,
          }}
        />
      </View>
      <Row justify="space-between">
        <T v="xs" color="text3">
          Less
        </T>
        <T v="xs" color="text3">
          More
        </T>
      </Row>
    </View>
  );
}

/** FactorOut list (my evidence, lender evidence): detail only when there are enough loans (FR-T-08). */
export function FactorList({ factors }: { factors: Factor[] }) {
  const { c } = useTheme();
  return (
    <View>
      {factors.map((f, i) => (
        <View
          key={f.metric}
          style={{
            paddingVertical: space.md,
            borderTopWidth: i ? 1 : 0,
            borderTopColor: c.border,
            gap: 6,
          }}>
          <Row justify="space-between" align="flex-start" gap={space.md}>
            <T v="smallStrong" style={{ flex: 1 }}>
              {f.label}
            </T>
            <T v="xs" color="text3">
              {plural(f.verified_loans, 'verified loan')}
            </T>
          </Row>
          {f.enough && f.interval_low != null && f.interval_high != null ? (
            <>
              <MiniRange low={f.interval_low} high={f.interval_high} />
              <T v="xs" color="text2">
                {cap(f.confidence)}
                {f.note ? `. ${f.note}` : ''}
              </T>
            </>
          ) : (
            <Row gap={6} align="flex-start">
              <Icon as={Info} size={14} tone="sky" />
              <T v="xs" color="text2" style={{ flex: 1 }}>
                {f.note}
              </T>
            </Row>
          )}
        </View>
      ))}
    </View>
  );
}

/** "New lender" / "Small history" / "Established lender" tag from LenderEvidenceOut. */
export function lenderLevel(e: { has_history: boolean; factors: Factor[] } | null | undefined): { label: string; tone: Tone } | null {
  if (!e) return null;
  if (!e.has_history) return { label: 'New lender', tone: 'sky' };
  return e.factors.every((f) => f.enough) ? { label: 'Established lender', tone: 'green' } : { label: 'Small history', tone: 'saffron' };
}

export function LenderEvidenceCard({ e, name }: { e: { has_history: boolean; summary: string; factors: Factor[] }; name: string }) {
  const lvl = lenderLevel(e);
  return (
    <Card>
      <Row justify="space-between" style={{ marginBottom: space.sm }}>
        <T v="h3">{name}'s lending history</T>
        {lvl ? <Badge label={lvl.label} tone={lvl.tone} /> : null}
      </Row>
      <T v="small" color="text2" style={{ marginBottom: space.sm }}>
        {e.summary}
      </T>
      {e.has_history ? (
        <FactorList factors={e.factors} />
      ) : (
        <Row gap={space.md} align="flex-start">
          <ToneIcon icon={Info} tone="sky" size={32} />
          <T v="small" color="text2" style={{ flex: 1 }}>
            New lenders start from the community baseline. A short history is never counted against anyone.
          </T>
        </Row>
      )}
    </Card>
  );
}

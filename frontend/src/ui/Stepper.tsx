import { Check, X } from 'lucide-react-native';
import { Pressable, View as RNView } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Tone } from '@/theme/tokens';

import { Icon, Row, T } from './core';

export type Step = {
  key: string;
  title: string;
  description?: string;
  status: 'completed' | 'current' | 'pending' | 'blocked';
  tone?: Tone;
  action?: React.ReactNode;
};

type StepperProps = {
  steps: Step[];
  compact?: boolean;
  showDescription?: boolean;
  onStepPress?: (step: Step) => void;
};

export function Stepper({ steps, compact = false, showDescription = true, onStepPress }: StepperProps) {
  const { c } = useTheme();

  const getStepColor = (status: Step['status'], tone: Tone = 'green') => {
    switch (status) {
      case 'completed': return c.primary;
      case 'current': return c.tone[tone].solid;
      case 'blocked': return c.tone.coral.solid;
      default: return c.border2;
    }
  };

  const getStepBg = (status: Step['status'], tone: Tone = 'green') => {
    switch (status) {
      case 'completed': return c.tone.green.soft;
      case 'current': return c.tone[tone].soft;
      case 'blocked': return c.tone.coral.soft;
      default: return c.surface2;
    }
  };

  if (compact) {
    return (
      <RNView style={{ gap: space.sm }}>
        {steps.map((step, index) => (
          <Pressable
            key={step.key}
            onPress={() => onStepPress?.(step)}
            disabled={step.status === 'pending' || step.status === 'blocked'}
            accessibilityRole={onStepPress ? 'button' : undefined}
            accessibilityState={{ disabled: step.status === 'pending' || step.status === 'blocked' }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              padding: space.sm,
              borderRadius: radius.md,
              backgroundColor: pressed ? c.surface2 : getStepBg(step.status, step.tone),
              borderWidth: 1,
              borderColor: getStepColor(step.status, step.tone),
              opacity: step.status === 'pending' || step.status === 'blocked' ? 0.6 : 1,
            })}
          >
            <RNView
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: getStepColor(step.status, step.tone),
                borderWidth: step.status === 'pending' ? 2 : 0,
                borderColor: c.border2,
              }}>
              {step.status === 'completed' ? (
                <Icon as={Check} size={16} color={c.onPrimary} />
              ) : step.status === 'blocked' ? (
                <Icon as={X} size={14} color={c.onPrimary} />
              ) : (
                <T v="xs" color={step.status === 'current' ? 'onPrimary' : 'text3'} style={{ fontFamily: 'monospace' }}>
                  {index + 1}
                </T>
              )}
            </RNView>
            <RNView style={{ flex: 1, gap: 2 }}>
              <T v={compact ? 'smallStrong' : 'bodyStrong'} color={step.status === 'pending' ? 'text3' : 'text'}>
                {step.title}
              </T>
              {showDescription && step.description && (
                <T v="xs" color="text2" numberOfLines={1}>{step.description}</T>
              )}
            </RNView>
            {step.action && <RNView>{step.action}</RNView>}
            {index < steps.length - 1 && (
              <RNView style={{ width: 2, flex: 1, backgroundColor: getStepColor(steps[index].status, steps[index].tone), marginHorizontal: space.sm }} />
            )}
          </Pressable>
        ))}
      </RNView>
    );
  }

  return (
    <RNView style={{ gap: space.md }}>
      {steps.map((step, index) => (
        <Pressable
          key={step.key}
          onPress={() => onStepPress?.(step)}
          disabled={step.status === 'pending' || step.status === 'blocked'}
          accessibilityRole={onStepPress ? 'button' : undefined}
          accessibilityState={{ disabled: step.status === 'pending' || step.status === 'blocked' }}
          style={({ pressed }) => ({
            flexDirection: 'row',
            gap: space.md,
            padding: space.md,
            borderRadius: radius.md,
            backgroundColor: pressed ? c.surface2 : getStepBg(step.status, step.tone),
            borderWidth: 2,
            borderColor: getStepColor(step.status, step.tone),
            opacity: step.status === 'pending' || step.status === 'blocked' ? 0.6 : 1,
          })}
        >
          <RNView
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: getStepColor(step.status, step.tone),
              borderWidth: step.status === 'pending' ? 3 : 0,
              borderColor: c.border2,
              flexShrink: 0,
            }}>
            {step.status === 'completed' ? (
              <Icon as={Check} size={22} color={c.onPrimary} />
            ) : step.status === 'blocked' ? (
              <Icon as={X} size={18} color={c.onPrimary} />
            ) : (
              <T v="bodyStrong" color={step.status === 'current' ? 'onPrimary' : 'text3'} style={{ fontFamily: 'monospace' }}>
                {index + 1}
              </T>
            )}
          </RNView>
          <RNView style={{ flex: 1, gap: space.xs }}>
            <Row gap={space.sm} align="center">
              <T v="h3" color={step.status === 'pending' ? 'text3' : 'text'}>{step.title}</T>
              {step.status === 'current' && (
                <T v="xs" color={step.tone} style={{ backgroundColor: c.tone[step.tone!].soft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill }}>
                  Current step
                </T>
              )}
              {step.status === 'blocked' && (
                <T v="xs" color="coral" style={{ backgroundColor: c.tone.coral.soft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill }}>
                  Blocked
                </T>
              )}
            </Row>
            {showDescription && step.description && (
              <T v="small" color="text2">{step.description}</T>
            )}
            {step.action && <RNView style={{ marginTop: space.xs }}>{step.action}</RNView>}
          </RNView>
          {index < steps.length - 1 && (
            <RNView style={{ width: 3, flex: 1, backgroundColor: getStepColor(steps[index].status, steps[index].tone), marginLeft: 18 }} />
          )}
        </Pressable>
      ))}
    </RNView>
  );
}
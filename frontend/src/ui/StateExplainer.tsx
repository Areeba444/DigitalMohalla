import { InformationCircle, Clock, CheckCircle, AlertCircle, XCircle, PauseCircle, HelpCircle } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Tone } from '@/theme/tokens';

import { Icon, Row, T, Card } from './core';

type StateExplainerProps = {
  state: string;
  role: 'LENDER' | 'BORROWER';
  onPress?: () => void;
  compact?: boolean;
};

const STATE_INFO: Record<string, { icon: typeof InformationCircle; tone: Tone; title: string; description: string; nextStep: string }> = {
  REQUEST_CREATED: {
    icon: Clock,
    tone: 'sky',
    title: 'Request sent',
    description: 'Your request is being checked. The lender hasn\'t seen it yet.',
    nextStep: 'We\'ll verify your membership and prepare an evidence report for the lender.',
  },
  LOCALITY_CHECKED: {
    icon: CheckCircle,
    tone: 'green',
    title: 'Membership confirmed',
    description: 'Your location check passed. An evidence report is being prepared.',
    nextStep: 'The lender will see the report and decide within 72 hours.',
  },
  HELD_FOR_REVIEW: {
    icon: PauseCircle,
    tone: 'violet',
    title: 'With a moderator',
    description: 'A routine human check is needed before the lender sees this. This is not a rejection.',
    nextStep: 'A moderator will review and either clear it, add safeguards, or restrict it — always with a written reason.',
  },
  ASSESSED: {
    icon: InformationCircle,
    tone: 'saffron',
    title: 'Waiting for the lender',
    description: 'An evidence report about this loan is ready. The lender decides whether to accept, decline, or suggest other dates.',
    nextStep: 'The lender has 72 hours to respond. If they don\'t, the request expires automatically.',
  },
  ACCEPTED: {
    icon: CheckCircle,
    tone: 'green',
    title: 'Accepted — handover next',
    description: 'The dates are now booked. Meet the other person to hand over the item and complete the checklist together.',
    nextStep: 'Both of you confirm the condition. The loan starts when the borrower confirms.',
  },
  ACTIVE: {
    icon: Clock,
    tone: 'green',
    title: 'Out on loan',
    description: 'The item is with the borrower. Reminders go out 24 hours before the due date.',
    nextStep: 'The borrower returns it, the lender checks it against the handover checklist, then you both confirm.',
  },
  RETURN_INITIATED: {
    icon: Clock,
    tone: 'saffron',
    title: 'Return started',
    description: 'The borrower has said they\'re returning the item. The lender checks the condition against the handover checklist.',
    nextStep: 'The lender records the return checklist. Then the borrower confirms to complete the loan.',
  },
  COMPLETED: {
    icon: CheckCircle,
    tone: 'green',
    title: 'Loan complete',
    description: 'Both sides confirmed the return. This loan now counts as verified history for both of you.',
    nextStep: 'You can leave a review for 14 days. Reviews help build evidence for future loans.',
  },
  DISPUTED: {
    icon: AlertCircle,
    tone: 'coral',
    title: 'Paused — moderator reviewing',
    description: 'A problem was reported. Nothing moves forward until a moderator decides with a written reason.',
    nextStep: 'Either side can appeal within 7 days of the decision.',
  },
  DECLINED: {
    icon: XCircle,
    tone: 'neutral',
    title: 'Declined',
    description: 'The lender declined this request. The dates stay free for others.',
    nextStep: 'You can ask for other dates or find another item.',
  },
  CANCELLED: {
    icon: XCircle,
    tone: 'neutral',
    title: 'Cancelled',
    description: 'The request was cancelled. Nothing was booked.',
    nextStep: 'You can always ask again later.',
  },
  EXPIRED: {
    icon: Clock,
    tone: 'neutral',
    title: 'Expired',
    description: 'No reply within 72 hours, so nothing was booked.',
    nextStep: 'You can send a new request if you still need the item.',
  },
  NO_SHOW: {
    icon: HelpCircle,
    tone: 'neutral',
    title: 'Handover didn\'t happen',
    description: 'The handover wasn\'t confirmed within the grace period. Dates were released. This is recorded on the loan, not as a judgement.',
    nextStep: 'If you think this is wrong, you can report it within 7 days of the loan ending.',
  },
};

export function StateExplainer({ state, role, onPress, compact = false }: StateExplainerProps) {
  const { c } = useTheme();
  const info = STATE_INFO[state] ?? { icon: HelpCircle, tone: 'neutral' as Tone, title: state, description: '', nextStep: '' };
  const isLender = role === 'LENDER';

  // Override for lender-specific states
  let displayTitle = info.title;
  let displayDescription = info.description;
  let displayNextStep = info.nextStep;

  if (state === 'ASSESSED' && isLender) {
    displayTitle = 'Your decision';
    displayDescription = 'Read the evidence report below, then accept, decline, or suggest other dates. With no reply the request expires and the borrower is told.';
    displayNextStep = 'You have 72 hours from the request.';
  } else if (state === 'ACCEPTED' && isLender) {
    displayTitle = 'Handover next';
    displayDescription = 'Meet the borrower, check the item together and record the checklist. The borrower then confirms.';
    displayNextStep = 'The loan starts when they confirm.';
  } else if (state === 'RETURN_INITIATED' && isLender) {
    displayTitle = 'Check the item';
    displayDescription = 'The borrower is returning it. Compare it with the handover checklist and record what you find.';
    displayNextStep = 'Then the borrower confirms your report.';
  } else if (state === 'ACTIVE' && isLender) {
    displayTitle = 'Lent out';
    displayDescription = 'The item is with the borrower. They get a reminder 24 hours before the due date.';
    displayNextStep = 'Late returns are reminded, then go to a moderator.';
  }

  const IconComp = info.icon;

  if (compact) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={`${displayTitle}. ${displayDescription} ${displayNextStep}`}
        style={({ pressed }) => ({
          padding: space.md,
          borderRadius: radius.md,
          backgroundColor: pressed ? c.surface2 : c.tone[info.tone].soft,
          borderWidth: 1,
          borderColor: c.tone[info.tone].solid,
        })}
      >
        <Row gap={space.sm} align="center">
          <Icon as={IconComp} size={20} tone={info.tone} />
          <View style={{ flex: 1, gap: 2 }}>
            <T v="smallStrong" color={info.tone}>{displayTitle}</T>
            <T v="xs" color="text2" numberOfLines={2}>{displayDescription}</T>
          </View>
          {onPress && <Icon as={InformationCircle} size={16} color={c.text3} />}
        </Row>
      </Pressable>
    );
  }

  return (
    <Card tone={info.tone} style={{ gap: space.sm }}>
      <Row gap={space.md} align="flex-start">
        <Icon as={IconComp} size={24} tone={info.tone} />
        <View style={{ flex: 1, gap: 4 }}>
          <T v="h3">{displayTitle}</T>
          <T v="small" color="text2">{displayDescription}</T>
        </View>
      </Row>
      <T v="small" color="text2" style={{ marginTop: space.xs }}>
        <T v="smallStrong" color="text">What happens next: </T>
        {displayNextStep}
      </T>
      {onPress && (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel="Learn more"
          style={{ marginTop: space.xs, alignSelf: 'flex-start' }}>
          <T v="xs" color="primary" style={{ textDecorationLine: 'underline' }}>
            Tap for details
          </T>
        </Pressable>
      )}
    </Card>
  );
}
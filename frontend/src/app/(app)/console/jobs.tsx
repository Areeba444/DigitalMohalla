import { KeyRound, Lock, TimerReset } from 'lucide-react-native';
import { useState } from 'react';

import { useRunJobs } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { stamp } from '@/lib/format';
import { space } from '@/theme/tokens';
import { Badge, Button, Card, Icon, Row, Stack, T } from '@/ui/core';
import { ConsoleTabs } from '@/ui/ConsoleTabs';
import { Field, FormError } from '@/ui/form';
import { Empty, Screen, Section } from '@/ui/layout';

/** ADR-0012, B-18: scheduled jobs (no-shows, reminders, request and listing expiry, overdue escalation,
 *  information deadlines). Normally run every 15 minutes by GitHub Actions; an admin can run them now.
 *  The machine JOB_TOKEN is typed for one run and never stored by the app. */
export default function Jobs() {
  const { role } = useAuth();
  const run = useRunJobs();
  const [token, setToken] = useState('');
  const [asOf, setAsOf] = useState('');
  if (role !== 'ADMIN')
    return (
      <Screen size="lg" console title="Scheduled jobs" backFallback="/console">
        <Empty icon={Lock} tone="neutral" title="For platform admins" />
      </Screen>
    );
  const asOfOk = !asOf.trim() || !Number.isNaN(Date.parse(asOf.trim()));
  return (
    <Screen
      size="lg"
      console
      title="Scheduled jobs"
      sub="Reminders, expiry, no-shows and overdue escalation. Running them twice changes nothing: each job is locked and recorded."
      backFallback="/console">
      <ConsoleTabs active="jobs" />
      <Stack gap={space.lg}>
        <Field
          label="Job token"
          value={token}
          onChangeText={setToken}
          secureTextEntry
          autoCapitalize="none"
          help="The server's JOB_TOKEN. Used for this run only, never saved."
        />
        <Field
          label="Pretend it is (optional)"
          value={asOf}
          onChangeText={setAsOf}
          autoCapitalize="none"
          placeholder="2026-12-03T10:00:00Z"
          error={asOfOk ? null : 'Use an ISO date and time.'}
          help="For demos only: the server must have DEMO_CLOCK on."
        />
        <FormError>{run.error?.message}</FormError>
        <Button
          label="Run due jobs now"
          icon={TimerReset}
          block
          disabled={!token.trim() || !asOfOk}
          loading={run.isPending}
          onPress={() =>
            run.mutate({
              token: token.trim(),
              asOf: asOf.trim() ? new Date(asOf.trim()).toISOString() : undefined,
            })
          }
        />
        {run.data ? (
          <Section title={`Run at ${stamp(run.data.now)}`}>
            {!run.data.lock_acquired ? (
              <Card tone="saffron">
                <Row gap={space.sm}>
                  <Icon as={KeyRound} tone="saffron" />
                  <T v="small" style={{ flex: 1 }}>
                    Another run holds the lock, so nothing ran this time.
                  </T>
                </Row>
              </Card>
            ) : null}
            {run.data.jobs.map((j) => (
              <Card key={j.job} pad={space.md}>
                <Row justify="space-between" wrap gap={space.sm}>
                  <T v="smallStrong">{j.job.replace(/_/g, ' ')}</T>
                  <Row gap={6}>
                    <Badge label={`${j.ran} ran`} tone="green" />
                    <Badge label={`${j.skipped} skipped`} tone="neutral" />
                    {j.failed ? <Badge label={`${j.failed} failed`} tone="coral" /> : null}
                  </Row>
                </Row>
                {j.errors.map((e) => (
                  <T key={e} v="xs" color="coral" style={{ marginTop: 4 }}>
                    {e}
                  </T>
                ))}
              </Card>
            ))}
          </Section>
        ) : null}
      </Stack>
    </Screen>
  );
}

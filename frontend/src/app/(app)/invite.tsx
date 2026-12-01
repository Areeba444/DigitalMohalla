import { Share2, Ticket } from 'lucide-react-native';
import { useState } from 'react';
import { Share, View } from 'react-native';

import { useCommunities, useInvite } from '@/api/hooks';
import { stamp } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button, Card, Stack, T, ToneIcon } from '@/ui/core';
import { FormError, OptionCards } from '@/ui/form';
import { Screen, SkeletonList } from '@/ui/layout';

/** POST /communities/{id}/invitations: a one-time code, valid 7 days; a member can hold at most 3 open codes. */
export default function Invite() {
  const { c } = useTheme();
  const comms = useCommunities();
  const invite = useInvite();
  const [cid, setCid] = useState<string | null>(null);
  const chosen = cid ?? (comms.data?.length === 1 ? comms.data[0].id : null);
  const name = comms.data?.find((x) => x.id === chosen)?.name ?? 'the community';

  return (
    <Screen
      size="sm"
      title="Invite a neighbour"
      sub="An invitation lets a neighbour join even when their location check is unclear. They still need a moderator's OK where the community asks for it."
      backFallback="/community">
      {comms.isLoading ? (
        <SkeletonList n={2} />
      ) : (
        <Stack gap={space.lg}>
          {(comms.data?.length ?? 0) > 1 ? (
            <OptionCards
              label="Community"
              columns={1}
              value={chosen}
              onChange={setCid}
              options={(comms.data ?? []).map((x) => ({
                key: x.id,
                title: x.name,
              }))}
            />
          ) : null}
          {invite.data ? (
            <Card
              style={{
                alignItems: 'center',
                gap: space.md,
                paddingVertical: space.x3,
              }}>
              <ToneIcon icon={Ticket} tone="saffron" size={56} />
              <T v="small" color="text2">
                Invitation code for {name}
              </T>
              <View
                style={{
                  paddingHorizontal: space.xl,
                  paddingVertical: space.md,
                  borderRadius: radius.md,
                  backgroundColor: c.surface2,
                }}>
                <T
                  v="mono"
                  selectable
                  style={{ fontSize: 26, lineHeight: 32, letterSpacing: 3 }}
                  accessibilityLabel={`Code ${invite.data.code.split('').join(' ')}`}>
                  {invite.data.code}
                </T>
              </View>
              <T v="xs" color="text3" center>
                Shown once. Valid until {stamp(invite.data.expires_at)}.
              </T>
              <Button
                label="Share code"
                icon={Share2}
                onPress={() =>
                  Share.share({
                    message: `Join ${name} on Digital Mohalla with my invitation code: ${invite.data!.code}`,
                  }).catch(() => {})
                }
              />
            </Card>
          ) : null}
          <FormError>{invite.error?.message}</FormError>
          <Button
            label={invite.data ? 'Make another code' : 'Make an invitation code'}
            kind={invite.data ? 'secondary' : 'primary'}
            block
            disabled={!chosen}
            loading={invite.isPending}
            onPress={() => chosen && invite.mutate(chosen)}
          />
          <T v="xs" color="text3" center>
            You can hold up to 3 open codes at a time.
          </T>
        </Stack>
      )}
    </Screen>
  );
}

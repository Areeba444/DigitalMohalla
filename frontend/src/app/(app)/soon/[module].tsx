import { useLocalSearchParams } from 'expo-router';
import { Check, FlaskConical } from 'lucide-react-native';

import { SOON } from '@/lib/soon';
import { space } from '@/theme/tokens';
import { Badge, Card, Icon, Row, Stack, T, ToneIcon } from '@/ui/core';
import { Screen } from '@/ui/layout';

/** A labelled preview of a later module. Nothing here is interactive: there is no backend for it yet. */
export default function Soon() {
  const { module } = useLocalSearchParams<{ module: string }>();
  const m = SOON.find((x) => x.key === module) ?? SOON[0];
  return (
    <Screen backFallback="/community" eyebrow={<ToneIcon icon={m.icon} tone={m.tone} size={52} />} title={m.title} sub={m.what}>
      <Stack gap={space.lg}>
        <Card tone="violet">
          <Row gap={space.sm} align="flex-start">
            <Icon as={FlaskConical} tone="violet" />
            <T v="small" color="violet" style={{ flex: 1 }}>
              Preview. {m.title} is planned for {m.when.toLowerCase()}. It isn't built yet, so nothing here can be used.
            </T>
          </Row>
        </Card>
        <Card>
          <T v="h3" style={{ marginBottom: space.sm }}>
            What it will do
          </T>
          {m.points.map((p) => (
            <Row key={p} gap={space.sm} style={{ paddingVertical: 6 }}>
              <Icon as={Check} size={18} tone="green" />
              <T v="body" style={{ flex: 1 }}>
                {p}
              </T>
            </Row>
          ))}
        </Card>
        <Badge label={m.ref} outline />
      </Stack>
    </Screen>
  );
}

/** The moderator/admin console's left sidebar (prototype `.side`, 248 px from 1000 px). */
import { router, usePathname } from 'expo-router';
import { House, ListChecks, ScrollText, ShieldCheck, TimerReset, UserCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';

import { useMembershipQueue, useQueue } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

import { Card, Row, T, ToneIcon } from './core';

type Link = [string, string, LucideIcon, number | undefined, (p: string) => boolean];

export function ConsoleSidebar() {
  const { c } = useTheme();
  const { role } = useAuth();
  const path = usePathname();
  const q = useQueue();
  const m = useMembershipQueue();
  const open = (q.data ?? []).filter((x) => !['DECIDED', 'WITHDRAWN', 'CLOSED', 'REVERSED'].includes(x.status)).length;
  const admin = role === 'ADMIN';
  const groups: [string, Link[]][] = [
    [
      'Review',
      [
        ['Case queue', '/console', ListChecks, open || undefined, (p) => p === '/console' || p.startsWith('/console/case')],
        ['Join requests', '/console/members', UserCheck, m.data?.length || undefined, (p) => p.startsWith('/console/members')],
      ],
    ],
    [
      'Integrity',
      [
        ['Audit log', '/console/audit', ScrollText, undefined, (p) => p.startsWith('/console/audit')],
        ...(admin ? ([['Scheduled jobs', '/console/jobs', TimerReset, undefined, (p: string) => p.startsWith('/console/jobs')]] as Link[]) : []),
      ],
    ],
    ['Switch', [['Resident app', '/', House, undefined, () => false]]],
  ];

  return (
    <View style={{ width: 248, borderRightWidth: 1, borderRightColor: c.border }}>
      <ScrollView contentContainerStyle={{ paddingVertical: 18, paddingHorizontal: 12 }}>
        <Card tone="muted" pad={12} style={{ marginBottom: 6 }}>
          <Row gap={space.md}>
            <ToneIcon icon={ShieldCheck} tone={admin ? 'violet' : 'green'} size={34} />
            <View style={{ flex: 1 }}>
              <T v="smallStrong">{admin ? 'All communities' : 'Your community'}</T>
              <T v="xs" color="text3">
                {admin ? 'Platform admin' : 'Cases from communities you moderate'}
              </T>
            </View>
          </Row>
        </Card>
        {groups.map(([g, links]) => (
          <View key={g}>
            <T
              v="xs"
              color="text3"
              style={{
                paddingTop: 14,
                paddingBottom: 6,
                paddingHorizontal: 12,
              }}>
              {g}
            </T>
            {links.map(([label, href, I, n, match]) => {
              const on = match(path);
              return (
                <Pressable
                  key={href}
                  accessibilityRole="link"
                  aria-current={on ? 'page' : undefined}
                  onPress={() => router.push(href as never)}
                  style={(s) => ({
                    height: 38,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    backgroundColor: on || (s as { hovered?: boolean }).hovered ? c.surface2 : 'transparent',
                  })}>
                  <I size={17} color={on ? c.text : c.text2} />
                  <T
                    style={{
                      flex: 1,
                      fontFamily: font.semibold,
                      fontSize: 14.5,
                      color: on ? c.text : c.text2,
                    }}>
                    {label}
                  </T>
                  {n ? (
                    <View
                      style={{
                        minWidth: 22,
                        paddingHorizontal: 6,
                        height: 20,
                        borderRadius: radius.pill,
                        backgroundColor: c.surface3,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <T v="xs" color="text2">
                        {n}
                      </T>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

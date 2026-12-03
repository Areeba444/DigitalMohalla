import { router } from 'expo-router';
import { Pressable, ScrollView } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { T } from './core';
import { useLayout } from './responsive';

/** Section switcher for the moderator/admin console (replaces the prototype's sidebar on phones). */
export function ConsoleTabs({ active }: { active: 'cases' | 'members' | 'audit' | 'jobs' }) {
  const { c } = useTheme();
  const { role } = useAuth();
  const { twoCol } = useLayout();
  if (twoCol) return null; // the console sidebar takes over from 1000 px
  const tabs: [typeof active, string, string][] = [
    ['cases', 'Cases', '/console'],
    ['members', 'Join requests', '/console/members'],
    ['audit', 'Audit log', '/console/audit'],
    ...(role === 'ADMIN' ? ([['jobs', 'Scheduled jobs', '/console/jobs']] as [typeof active, string, string][]) : []),
  ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, flexShrink: 0 }}
      contentContainerStyle={{
        gap: space.sm,
        paddingBottom: space.lg,
        alignItems: 'center',
      }}
      accessibilityRole="tablist">
      {tabs.map(([k, l, href]) => {
        const on = k === active;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => !on && router.replace(href as never)}
            style={{
              minHeight: 40,
              paddingHorizontal: 16,
              borderRadius: radius.pill,
              justifyContent: 'center',
              backgroundColor: on ? c.text : c.surface2,
            }}>
            <T v="smallStrong" style={{ color: on ? c.bg : c.text }}>
              {l}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

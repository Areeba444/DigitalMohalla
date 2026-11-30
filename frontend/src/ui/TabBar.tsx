import type { BottomTabBarProps } from 'expo-router/tabs';
import { router } from 'expo-router';
import { ArrowLeftRight, House, Plus, Search, UsersRound, type LucideIcon } from 'lucide-react-native';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type } from '@/theme/tokens';

import { T } from './core';

const ICONS: Record<string, [LucideIcon, string]> = {
  index: [House, 'Home'],
  borrow: [Search, 'Borrow'],
  community: [UsersRound, 'Community'],
  activity: [ArrowLeftRight, 'Activity'],
};
/** Height the floating bar covers, for screens to pad their scroll content. */
export const TAB_SPACE = 92;

/** Floating bottom tabs (4 destinations + a centre "Lend" action), from the prototype. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const routes = state.routes.filter((r) => ICONS[r.name]);
  const left = routes.slice(0, 2);
  const right = routes.slice(2);

  const tab = (r: (typeof routes)[number]) => {
    const i = state.routes.indexOf(r);
    const focused = state.index === i;
    const [I, label] = ICONS[r.name];
    return (
      <Pressable
        key={r.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        aria-selected={focused}
        accessibilityLabel={label}
        onPress={() => {
          const e = navigation.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) navigation.navigate(r.name);
        }}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 56, gap: 2 }}>
        <I size={22} strokeWidth={focused ? 2.3 : 1.9} color={focused ? c.primary : c.text2} />
        <T style={[type.xs, { fontSize: 11, color: focused ? c.primary : c.text2 }]}>{label}</T>
      </Pressable>
    );
  };

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, space.sm) + 4, alignItems: 'center' }}>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          width: '92%',
          maxWidth: 520,
          paddingHorizontal: space.xs,
          borderRadius: radius.xl,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          ...Platform.select({
            web: { boxShadow: scheme === 'dark' ? '0 10px 30px -12px rgba(0,0,0,.6)' : '0 2px 4px rgba(13,15,14,.04), 0 18px 40px -18px rgba(13,15,14,.3)' },
            default: { elevation: 8, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
          }),
        }}>
        {left.map(tab)}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lend an item"
          onPress={() => router.push('/listing/new')}
          style={({ pressed }) => ({
            width: 52,
            height: 52,
            marginHorizontal: space.xs,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? c.primaryPressed : c.primary,
          })}>
          <Plus size={26} color={c.onPrimary} strokeWidth={2.4} />
        </Pressable>
        {right.map(tab)}
      </View>
    </View>
  );
}

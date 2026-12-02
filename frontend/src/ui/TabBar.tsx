import type { BottomTabBarProps } from 'expo-router/tabs';
import { router } from 'expo-router';
import { ArrowLeftRight, House, Plus, Search, UsersRound, type LucideIcon } from 'lucide-react-native';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { font, space, type } from '@/theme/tokens';

import { T } from './core';
import { useLayout } from './responsive';
import { useBorrowFilterCount } from '@/lib/borrowContext';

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
  const { wide } = useLayout();
  const { filterCount } = useBorrowFilterCount();
  if (wide) return null; // the desktop top bar carries the navigation from 900 px
  const routes = state.routes.filter((r) => ICONS[r.name]);
  const left = routes.slice(0, 2);
  const right = routes.slice(2);

  const tab = (r: (typeof routes)[number]) => {
    const i = state.routes.indexOf(r);
    const focused = state.index === i;
    const [I, label] = ICONS[r.name];
    const showFilterBadge = r.name === 'borrow' && filterCount > 0;
    return (
      <Pressable
        key={r.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        aria-selected={focused}
        accessibilityLabel={showFilterBadge ? `${label}, ${filterCount} filter${filterCount > 1 ? 's' : ''} active` : label}
        onPress={() => {
          const e = navigation.emit({
            type: 'tabPress',
            target: r.key,
            canPreventDefault: true,
          });
          if (!focused && !e.defaultPrevented) navigation.navigate(r.name);
        }}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          height: 54,
          gap: 3,
        }}>
        {focused ? (
          <View
            style={{
              position: 'absolute',
              top: 4,
              bottom: 4,
              left: 6,
              right: 6,
              borderRadius: 14,
              backgroundColor: c.tone.green.soft,
            }}
          />
        ) : null}
        <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
            <I size={22} strokeWidth={focused ? 2.2 : 1.9} color={focused ? c.tone.green.ink : c.text3} />
            {showFilterBadge ? (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  minWidth: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: c.tone.saffron.solid,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 4,
                  borderWidth: 2,
                  borderColor: c.bg,
                }}>
                <T v="xs" style={{ color: c.tone.saffron.ink, fontSize: 10 }}>
                  {filterCount > 9 ? '9+' : filterCount}
                </T>
              </View>
            ) : null}
          </View>
          <T
            style={[
              type.xs,
              {
                fontSize: 11,
                fontFamily: font.semibold,
                color: focused ? c.tone.green.ink : c.text3,
              },
            ]}>
            {label}
          </T>
        </View>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: Math.max(insets.bottom, space.sm) + 4,
        alignItems: 'center',
      }}>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          width: '94%',
          maxWidth: 520,
          height: 66,
          padding: 6,
          borderRadius: 22,
          backgroundColor: scheme === 'dark' ? 'rgba(18,20,19,0.86)' : 'rgba(255,255,255,0.86)',
          borderWidth: 1,
          borderColor: c.border,
          ...Platform.select({
            web: {
              boxShadow:
                scheme === 'dark'
                  ? '0 2px 6px rgba(0,0,0,.4), 0 30px 70px -24px rgba(0,0,0,.8)'
                  : '0 2px 4px rgba(13,15,14,.04), 0 24px 60px -20px rgba(13,15,14,.28)',
              backdropFilter: 'saturate(1.6) blur(20px)',
            },
            default: {
              elevation: 8,
              shadowColor: '#000',
              shadowOpacity: 0.12,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 6 },
            },
          }),
        }}>
        {left.map(tab)}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lend an item"
          onPress={() => router.push('/listing/new')}
          style={({ pressed }) => ({
            width: 50,
            height: 50,
            marginHorizontal: 6,
            borderRadius: 17,
            transform: [{ scale: pressed ? 0.9 : 1 }],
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

/**
 * The desktop top bar (prototype `.topnav`, shown from 900 px): brand, section links with an
 * underline on the current one, a search box, "New", theme toggle, notifications and account.
 * On phones the TopBar and the floating TabBar take its place.
 */
import { router, usePathname } from 'expo-router';
import { Bell, Moon, Plus, Search, ShieldCheck, Sun } from 'lucide-react-native';
import { Platform, Pressable, View, type ViewStyle } from 'react-native';

import { useNotifications } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

import { Avatar, IconButton, T } from './core';
import { Logo } from './Logo';
import { NAV_H, PAGE } from './responsive';

const LINKS: [string, string, (p: string) => boolean][] = [
  ['Home', '/', (p) => p === '/'],
  ['Borrow', '/borrow', (p) => p.startsWith('/borrow') || p.startsWith('/item')],
  ['Activity', '/activity', (p) => p.startsWith('/activity') || p.startsWith('/request') || p.startsWith('/case') || p.startsWith('/listing')],
  ['Community', '/community', (p) => p.startsWith('/community') || p.startsWith('/soon') || p.startsWith('/invite')],
];

export function SiteNav() {
  const { c, scheme, setChoice } = useTheme();
  const { user, canModerate } = useAuth();
  const path = usePathname();
  const n = useNotifications();
  const unread = n.data?.unread_count ?? 0;
  const inConsole = path.startsWith('/console');

  return (
    <View
      style={[
        {
          height: NAV_H,
          borderBottomWidth: 1,
          borderBottomColor: c.border,
          backgroundColor: c.bg,
          zIndex: 50,
        },
        Platform.OS === 'web'
          ? ({
              position: 'sticky',
              top: 0,
              backdropFilter: 'saturate(1.6) blur(18px)',
            } as unknown as ViewStyle)
          : null,
      ]}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: inConsole ? undefined : PAGE.lg,
          alignSelf: 'center',
          paddingHorizontal: space.xl,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 18,
        }}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Digital Mohalla home"
          onPress={() => router.push(inConsole ? '/console' : '/')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={30} />
          <T style={{ fontFamily: font.bold, fontSize: 17, letterSpacing: -0.5 }}>Digital Mohalla</T>
          {inConsole ? (
            <T v="small" color="text3">
              Moderator console
            </T>
          ) : null}
        </Pressable>

        {!inConsole ? (
          <View accessibilityRole="menubar" style={{ flexDirection: 'row', gap: 2 }}>
            {LINKS.map(([label, href, match]) => {
              const on = match(path);
              return (
                <Pressable
                  key={href}
                  accessibilityRole="link"
                  aria-current={on ? 'page' : undefined}
                  onPress={() => router.push(href as never)}
                  style={(s) => ({
                    height: 38,
                    paddingHorizontal: 14,
                    borderRadius: 10,
                    justifyContent: 'center',
                    backgroundColor: (s as { hovered?: boolean }).hovered ? c.surface2 : 'transparent',
                  })}>
                  <T
                    style={{
                      fontFamily: font.semibold,
                      fontSize: 14.5,
                      color: on ? c.text : c.text2,
                    }}>
                    {label}
                  </T>
                  {on ? (
                    <View
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 14,
                        bottom: -13,
                        height: 2,
                        borderRadius: 2,
                        backgroundColor: c.primary,
                      }}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <View
          style={{
            marginLeft: 'auto',
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
          }}>
          <Pressable
            accessibilityRole="search"
            accessibilityLabel="Search Digital Mohalla"
            onPress={() => router.push('/borrow')}
            style={(s) => ({
              height: 38,
              minWidth: 230,
              paddingLeft: 12,
              paddingRight: 10,
              borderRadius: 11,
              borderWidth: 1,
              borderColor: (s as { hovered?: boolean }).hovered ? c.border2 : c.border,
              backgroundColor: c.surface,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            })}>
            <Search size={17} color={c.text3} />
            <T v="small" color="text3" style={{ flex: 1 }}>
              Search Digital Mohalla
            </T>
          </Pressable>
          {!inConsole ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New: lend an item"
              onPress={() => router.push('/listing/new')}
              style={(s) => ({
                height: 34,
                paddingHorizontal: 12,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: s.pressed || (s as { hovered?: boolean }).hovered ? c.primaryPressed : c.primary,
              })}>
              <Plus size={16} color={c.onPrimary} />
              <T
                style={{
                  fontFamily: font.semibold,
                  fontSize: 13.5,
                  color: c.onPrimary,
                }}>
                New
              </T>
            </Pressable>
          ) : null}
          {canModerate && !inConsole ? <IconButton icon={ShieldCheck} label="Moderator console" onPress={() => router.push('/console')} /> : null}
          {inConsole ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push('/')}
              style={{
                paddingHorizontal: 10,
                height: 38,
                justifyContent: 'center',
              }}>
              <T v="smallStrong" color="text2">
                Resident app
              </T>
            </Pressable>
          ) : null}
          <IconButton
            icon={scheme === 'dark' ? Sun : Moon}
            label="Toggle dark mode"
            onPress={() => setChoice(scheme === 'dark' ? 'light' : 'dark')}
          />
          <IconButton icon={Bell} label={`Notifications, ${unread} unread`} badge={unread > 0} onPress={() => router.push('/notifications')} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Your account"
            onPress={() => router.push('/profile')}
            hitSlop={4}
            style={{ borderRadius: radius.pill }}>
            <Avatar name={user?.name ?? '?'} size={34} tone="green" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

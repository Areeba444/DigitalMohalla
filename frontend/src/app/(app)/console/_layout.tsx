import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { Lock } from 'lucide-react-native';

import { useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { Empty, Screen } from '@/ui/layout';

/** The moderator console is for approved community moderators and platform admins (GET /auth/me).
 *  Typing a console URL as anyone else shows this notice. The API checks the role on every call as
 *  well, so this guard is about a clear screen, not the protection itself. */
export default function ConsoleLayout() {
  const { canModerate, accessKnown } = useAuth();
  const { c } = useTheme();
  if (!accessKnown)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  if (!canModerate)
    return (
      <Screen size="lg" console title="Moderator console" backFallback="/">
        <Empty
          icon={Lock}
          tone="neutral"
          title="For community moderators"
          text="Only approved moderators and platform admins can open the console."
        />
      </Screen>
    );
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />;
}

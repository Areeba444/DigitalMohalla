import { Stack } from 'expo-router';
import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { useLayout } from '@/ui/responsive';
import { SiteNav } from '@/ui/SiteNav';
import { BorrowFilterProvider } from '@/lib/borrowContext';

/** Signed-in shell: the desktop top bar sits above every screen from 900 px; phones use each
 *  tab's own TopBar and the floating TabBar instead. */
export default function AppLayout() {
  const { c } = useTheme();
  const { wide } = useLayout();
  return (
    <BorrowFilterProvider>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        {wide ? <SiteNav /> : null}
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: c.bg },
            animation: wide ? 'fade' : 'slide_from_right',
          }}
        />
      </View>
    </BorrowFilterProvider>
  );
}

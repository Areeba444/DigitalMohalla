import { Tabs } from 'expo-router';

import { useTheme } from '@/theme/ThemeProvider';
import { TabBar } from '@/ui/TabBar';

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="borrow" />
      <Tabs.Screen name="community" />
      <Tabs.Screen name="activity" />
    </Tabs>
  );
}

import { Tabs } from 'expo-router';

import { copy } from '@/lib/copy';
import { colors } from '@/lib/theme';

export default function ClientLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 14, marginBottom: 14 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Find' }} />
      <Tabs.Screen name="addresses" options={{ href: null }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings' }} />
      <Tabs.Screen name="account" options={{ title: copy.account.title }} />
    </Tabs>
  );
}

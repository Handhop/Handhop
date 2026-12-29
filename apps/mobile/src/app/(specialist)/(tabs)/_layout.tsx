import { Tabs } from 'expo-router';

import { copy } from '@/lib/copy';
import { colors } from '@/lib/theme';

export default function SpecialistLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 14, marginBottom: 14 },
      }}>
      <Tabs.Screen name="index" options={{ title: copy.specialist.jobsTitle }} />
      <Tabs.Screen name="wallet" options={{ title: copy.specialist.walletTitle }} />
      <Tabs.Screen name="profile" options={{ title: copy.specialist.profileTitle }} />
      <Tabs.Screen name="account" options={{ title: copy.account.title }} />
    </Tabs>
  );
}

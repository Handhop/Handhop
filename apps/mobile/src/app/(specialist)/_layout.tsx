import { Stack } from 'expo-router';

import { useSession } from '@/lib/session';

// Open on the welcome page first, not on whichever screen comes first alphabetically.
export const unstable_settings = { anchor: 'welcome' };

// A Specialist sees a different part of the app depending on where they are:
//   not signed up yet -> welcome, then join   (a rejected Specialist goes straight to join)
//   waiting for an Admin -> waiting
//   approved -> the tabs (Jobs, Wallet, Profile, Account)
export default function SpecialistLayout() {
  const { specialist } = useSession();
  const status = specialist?.status;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status === 'none'}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'none' || status === 'rejected'}>
        <Stack.Screen name="join" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'waiting'}>
        <Stack.Screen name="waiting" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'approved'}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
    </Stack>
  );
}

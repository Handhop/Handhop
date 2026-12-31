import { Stack } from 'expo-router';

import { useSession } from '@/lib/session';

// A Specialist sees a different part of the app depending on where they are:
//   not signed up yet -> join (it opens with the welcome text; a rejected Specialist goes straight to the form)
//   waiting for an Admin -> waiting
//   approved -> the tabs (Jobs, Wallet, Profile, Account)
export default function SpecialistLayout() {
  const { specialist } = useSession();
  const status = specialist?.status;
  return (
    <Stack screenOptions={{ headerShown: false }}>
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

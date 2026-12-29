import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SessionProvider, useSession } from '@/lib/session';

SplashScreen.preventAutoHideAsync();

// One Stack, three groups. A group opens only for the right person:
//   signed out -> (auth), Client -> (client), Specialist -> (specialist).
// Admins use the website, not the phone app, so an Admin on the phone sees the sign-in screen.
function Routes() {
  const { session, profile, loading } = useSession();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  const signedOut = !session || !profile || profile.role === 'admin';
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedOut}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedOut && profile?.role === 'client'}>
        <Stack.Screen name="(client)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedOut && profile?.role === 'specialist'}>
        <Stack.Screen name="(specialist)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Routes />
    </SessionProvider>
  );
}

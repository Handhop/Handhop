import { Stack, type ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";

import {
  AnimatedSplash,
  SPLASH_MIN_MS,
  splashVisible,
} from "@/components/AnimatedSplash";

import { Button } from "@/components/Button";
import { copy } from "@/lib/copy";
import { SessionProvider, useSession } from "@/lib/session";
import { colors, spacing } from "@/lib/theme";
import { Text, View } from "react-native";

// If a screen crashes, show a calm message and a way back, not a red error wall.
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, justifyContent: "center", padding: spacing.lg, gap: spacing.md, backgroundColor: colors.background }}>
      <Text style={{ fontSize: 20, fontWeight: "600", color: colors.text }}>{copy.errors.generic}</Text>
      <Button label="Try again" onPress={retry} />
    </View>
  );
}

SplashScreen.preventAutoHideAsync();

// One Stack, three groups. A group opens only for the right person:
//   signed out -> (auth), Client -> (client), Specialist -> (specialist).
// Admins use the website, not the phone app, so an Admin on the phone sees the sign-in screen.
function Routes() {
  const { session, profile, loading } = useSession();

  const [minTimePassed, setMinTimePassed] = useState(false);
  const [gone, setGone] = useState(false);

  // The phone's own splash hands over to ours as soon as ours is on screen.
  const hideNative = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setMinTimePassed(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  const showing = splashVisible(!loading, minTimePassed);
  useEffect(() => {
    if (showing) return;
    // Let the fade-out finish, then take the splash off the screen.
    const timer = setTimeout(() => setGone(true), 300);
    return () => clearTimeout(timer);
  }, [showing]);

  const splash = gone ? null : (
    <AnimatedSplash leaving={!showing} onShown={hideNative} />
  );
  if (loading) return splash;

  const signedOut = !session || !profile || profile.role === "admin";
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={signedOut}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedOut && profile?.role === "client"}>
          <Stack.Screen name="(client)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedOut && profile?.role === "specialist"}>
          <Stack.Screen name="(specialist)" />
        </Stack.Protected>
      </Stack>
      {splash}
    </>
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

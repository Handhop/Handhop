import { Stack } from 'expo-router';

// Always start on the sign-in screen. The code screen needs a phone number from it.
export const unstable_settings = { anchor: 'sign-in' };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { copy } from '@/lib/copy';
import { formatLocal } from '@/lib/phone';
import { useSession } from '@/lib/session';
import { colors, minTap, radius, spacing, type } from '@/lib/theme';

export default function Verify() {
  const { phone = '' } = useLocalSearchParams<{ phone: string }>();
  const { verifyCode, sendCode } = useSession();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // No phone number means we got here without signing in first. Go back to the start.
  if (!phone) return <Redirect href="/sign-in" />;

  async function onConfirm() {
    setError(null);
    setBusy(true);
    const failed = await verifyCode(phone, code.trim());
    setBusy(false);
    // On success the session changes and the app moves to the right home screen by itself.
    if (failed) setError(copy.verify.badCode);
  }

  async function onResend() {
    setError(null);
    // The account already exists by now, so a new code needs no details.
    const failed = await sendCode(phone, 'client');
    if (failed) setError(copy.signIn.sendFailed);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{copy.verify.title}</Text>
        <Text style={styles.subtitle}>{copy.verify.subtitle(formatLocal(phone))}</Text>

        <TextInput
          value={code}
          onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={6}
          accessibilityLabel={copy.verify.codeLabel}
          style={styles.input}
        />

        {error ? <ErrorMessage message={error} /> : null}
        <Button
          label={busy ? copy.verify.confirming : copy.verify.confirm}
          onPress={onConfirm}
          loading={busy}
          disabled={code.length !== 6}
        />
        <Button label={copy.verify.resend} variant="plain" onPress={onResend} />
        <Button label={copy.verify.changeNumber} variant="plain" onPress={() => router.back()} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { ...type.title, color: colors.text },
  subtitle: { ...type.body, color: colors.textMuted },
  input: {
    minHeight: minTap,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
    color: colors.text,
  },
});

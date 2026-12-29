import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { copy } from '@/lib/copy';
import { toE164 } from '@/lib/phone';
import { useSession } from '@/lib/session';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, minTap, radius, spacing, type } from '@/lib/theme';

type Choice = 'client' | 'specialist';

export default function SignIn() {
  const { sendCode } = useSession();
  const [role, setRole] = useState<Choice>('client');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSend() {
    setError(null);
    const e164 = toE164(phone);
    if (!e164) return setError(copy.signIn.badPhone);
    if (!isSupabaseConfigured) return setError(copy.errors.generic);

    setBusy(true);
    const failed = await sendCode(e164, role);
    setBusy(false);
    if (failed) return setError(copy.signIn.sendFailed);
    router.push({ pathname: '/verify', params: { phone: e164, role } });
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{copy.signIn.title}</Text>
          <Text style={styles.subtitle}>{copy.signIn.subtitle}</Text>

          <Text style={styles.label}>{copy.signIn.roleLabel}</Text>
          <View style={styles.choices}>
            {(
              [
                ['client', copy.signIn.roleClient],
                ['specialist', copy.signIn.roleSpecialist],
              ] as const
            ).map(([value, label]) => (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected: role === value }}
                onPress={() => setRole(value)}
                style={[styles.choice, role === value && styles.choiceOn]}>
                <Text style={[styles.choiceText, role === value && styles.choiceTextOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>{copy.signIn.phoneLabel}</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            placeholder={copy.signIn.phoneHint}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={copy.signIn.phoneLabel}
            style={styles.input}
          />

          {error ? <ErrorMessage message={error} /> : null}
          <Button label={busy ? copy.signIn.sending : copy.signIn.sendCode} onPress={onSend} loading={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { ...type.title, color: colors.text },
  subtitle: { ...type.body, color: colors.textMuted },
  label: { ...type.small, fontWeight: '600', color: colors.text, marginTop: spacing.sm },
  choices: { gap: spacing.sm },
  choice: {
    minHeight: minTap,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  choiceOn: { borderColor: colors.primary, backgroundColor: colors.surface },
  choiceText: { ...type.body, color: colors.text },
  choiceTextOn: { fontWeight: '600', color: colors.primary },
  input: {
    minHeight: minTap,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...type.body,
    color: colors.text,
  },
});

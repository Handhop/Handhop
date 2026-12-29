import { Link, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Field } from '@/components/Field';
import { copy } from '@/lib/copy';
import { useSession } from '@/lib/session';
import { validateSignUp } from '@/lib/signup';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, minTap, radius, spacing, type } from '@/lib/theme';

type Choice = 'client' | 'specialist';

export default function SignUp() {
  const { sendCode } = useSession();
  const [role, setRole] = useState<Choice>('client');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSend() {
    setError(null);
    const checked = validateSignUp({ firstName, lastName, email, phone });
    if (!checked.ok) return setError(checked.error);
    if (!isSupabaseConfigured) return setError(copy.errors.generic);

    const { firstName: first, lastName: last, email: mail, phoneE164 } = checked.value;
    setBusy(true);
    const failed = await sendCode(phoneE164, role, { firstName: first, lastName: last, email: mail });
    setBusy(false);
    if (failed) return setError(/database error|not.allowed/i.test(failed) ? copy.signUp.refused : copy.signIn.sendFailed);
    router.push({ pathname: '/verify', params: { phone: phoneE164 } });
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{copy.signUp.title}</Text>
          <Text style={styles.subtitle}>{copy.signUp.subtitle}</Text>

          <Text style={styles.label}>{copy.signUp.roleLabel}</Text>
          <View style={styles.choices}>
            {(
              [
                ['client', copy.signUp.roleClient],
                ['specialist', copy.signUp.roleSpecialist],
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

          <Field label={copy.signUp.firstName} value={firstName} onChangeText={setFirstName} autoComplete="given-name" textContentType="givenName" maxLength={60} />
          <Field label={copy.signUp.lastName} value={lastName} onChangeText={setLastName} autoComplete="family-name" textContentType="familyName" maxLength={60} />
          <Field
            label={copy.signUp.email}
            hint={copy.signUp.emailHint}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
          />
          <Field
            label={copy.signUp.phoneLabel}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder={copy.signUp.phoneHint}
          />

          {error ? <ErrorMessage message={error} /> : null}
          <Button label={busy ? copy.signUp.sending : copy.signUp.sendCode} onPress={onSend} loading={busy} />
          <Link href="/sign-in" style={styles.link}>
            {copy.signUp.haveAccount}
          </Link>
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
  link: { ...type.body, color: colors.primary, fontWeight: '600', textAlign: 'center', paddingVertical: spacing.md },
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
});

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Field } from '@/components/Field';
import { copy } from '@/lib/copy';
import { formatLocal } from '@/lib/phone';
import { useSession } from '@/lib/session';
import { validateDetails } from '@/lib/signup';
import { supabase } from '@/lib/supabase';
import { colors, spacing, type } from '@/lib/theme';

export function AccountScreen() {
  const { profile, signOut, refreshProfile } = useSession();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function startEdit() {
    setName(profile?.fullName ?? '');
    setEmail(profile?.email ?? '');
    setError(null);
    setSaved(false);
    setEditing(true);
  }

  async function onSave() {
    setError(null);
    const checked = validateDetails(name, email);
    if (!checked.ok) return setError(checked.error);
    setBusy(true);
    const { error: failed } = await supabase.rpc('update_my_profile', {
      p_full_name: checked.fullName,
      p_email: checked.email,
    });
    if (failed) {
      setBusy(false);
      // The database sentence says when they can try again, so show it as it is.
      const sentence = /^[a-z_]+: (.+)$/s.exec(failed.message)?.[1];
      return setError(sentence ?? copy.errors.generic);
    }
    await refreshProfile();
    setBusy(false);
    setEditing(false);
    setSaved(true);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{copy.account.title}</Text>

        {editing ? (
          <View style={styles.form}>
            <Field label={copy.account.fullName} value={name} onChangeText={setName} maxLength={120} autoComplete="name" />
            <Field
              label={copy.account.email}
              hint={copy.account.emailHint}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            {error ? <ErrorMessage message={error} /> : null}
            <Button label={busy ? copy.account.saving : copy.account.save} onPress={onSave} loading={busy} />
            <Button label={copy.account.cancel} variant="plain" onPress={() => setEditing(false)} />
          </View>
        ) : (
          <View style={styles.form}>
            {profile?.fullName ? <Text style={styles.name}>{profile.fullName}</Text> : null}
            {profile?.email ? <Text style={styles.body}>{profile.email}</Text> : null}
            {profile?.phone ? <Text style={styles.body}>{formatLocal(profile.phone)}</Text> : null}
            {saved ? <Text style={styles.saved}>{copy.account.saved}</Text> : null}
            <Button label={copy.account.editDetails} variant="plain" onPress={startEdit} />
          </View>
        )}

        <Button label={copy.account.signOut} variant="plain" onPress={signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  form: { gap: spacing.md },
  title: { ...type.title, color: colors.text },
  name: { ...type.body, fontWeight: '600', color: colors.text },
  body: { ...type.body, color: colors.textMuted },
  saved: { ...type.small, color: colors.primary, fontWeight: '600' },
});

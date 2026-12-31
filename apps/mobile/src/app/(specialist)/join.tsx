import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Field } from '@/components/Field';
import { PhotoPicker, type Photo } from '@/components/PhotoPicker';
import { WelcomeIntro } from '@/features/join/WelcomeIntro';
import { copy } from '@/lib/copy';
import { useSession } from '@/lib/session';
import { loadAreas, plainError, registerSpecialist, uploadIdPhoto } from '@/lib/specialist';
import { colors, minTap, radius, spacing, type } from '@/lib/theme';

export default function Join() {
  const { specialist, refreshSpecialist } = useSession();
  const [idNumber, setIdNumber] = useState('');
  const [idPhoto, setIdPhoto] = useState<Photo | null>(null);
  const [selfie, setSelfie] = useState<Photo | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [area, setArea] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // A brand-new Specialist reads the welcome first; someone sent back to fix their ID goes straight to the form.
  const [started, setStarted] = useState(specialist?.status !== 'none');

  useEffect(() => {
    loadAreas().then((names) => {
      setAreas(names);
      if (names.length === 1) setArea(names[0]);
    });
  }, []);

  async function onSend() {
    setError(null);
    if (!idNumber.trim() || !idPhoto || !selfie || !area) return setError(copy.join.needAll);

    setBusy(true);
    try {
      const [idPhotoPath, selfiePath] = await Promise.all([uploadIdPhoto(idPhoto), uploadIdPhoto(selfie)]);
      const failed = await registerSpecialist({ idNumber, idPhotoPath, selfiePath, area });
      if (failed) return setError(failed);
      await refreshSpecialist(); // the app moves to "Waiting for approval" by itself
    } catch (e) {
      if (__DEV__) console.warn('join failed:', e);
      setError(plainError(e instanceof Error ? e.message : null));
    } finally {
      setBusy(false);
    }
  }

  if (!started) return <WelcomeIntro onStart={() => setStarted(true)} />;

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {specialist?.status === 'rejected' ? (
            <View style={styles.rejected} accessibilityRole="alert">
              <Text style={styles.rejectedTitle}>{copy.join.rejectedTitle}</Text>
              {specialist.rejectedReason ? <Text style={styles.body}>{specialist.rejectedReason}</Text> : null}
              <Text style={styles.body}>{copy.join.rejectedHint}</Text>
            </View>
          ) : null}

          <Text style={styles.title}>{copy.join.title}</Text>
          <Text style={styles.subtitle}>{copy.join.subtitle}</Text>

          <Field
            label={copy.join.idNumberLabel}
            hint={copy.join.idNumberHint}
            value={idNumber}
            onChangeText={setIdNumber}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <PhotoPicker label={copy.join.idPhotoLabel} photo={idPhoto} onChange={setIdPhoto} />
          <PhotoPicker label={copy.join.selfieLabel} hint={copy.join.selfieHint} photo={selfie} onChange={setSelfie} selfie />

          <Text style={styles.label}>{copy.join.areaLabel}</Text>
          <View style={styles.choices}>
            {areas.map((name) => (
              <Pressable
                key={name}
                accessibilityRole="radio"
                accessibilityState={{ selected: area === name }}
                onPress={() => setArea(name)}
                style={[styles.choice, area === name && styles.choiceOn]}>
                <Text style={[styles.choiceText, area === name && styles.choiceTextOn]}>{name}</Text>
              </Pressable>
            ))}
          </View>

          {error ? <ErrorMessage message={error} /> : null}
          <Button label={busy ? copy.join.sending : copy.join.send} onPress={onSend} loading={busy} />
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
  body: { ...type.body, color: colors.text },
  label: { ...type.small, fontWeight: '600', color: colors.text },
  rejected: { borderWidth: 1, borderColor: colors.danger, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  rejectedTitle: { ...type.heading, color: colors.danger },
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

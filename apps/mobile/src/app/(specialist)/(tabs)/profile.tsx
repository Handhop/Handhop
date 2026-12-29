import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Field } from '@/components/Field';
import { copy } from '@/lib/copy';
import { parsePesos } from '@/lib/money';
import { useSession } from '@/lib/session';
import {
  loadCategoryPrices,
  saveCategoryPrices,
  setAvailability,
  type Availability,
  type CategoryPrice,
} from '@/lib/specialist';
import { colors, minTap, radius, spacing, type } from '@/lib/theme';

const STATUSES: [Availability, string][] = [
  ['available', copy.profile.available],
  ['busy', copy.profile.busy],
  ['offline', copy.profile.offline],
];

export default function Profile() {
  const { session, specialist, refreshSpecialist } = useSession();
  const userId = session?.user.id ?? '';
  const [rows, setRows] = useState<CategoryPrice[]>([]);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    loadCategoryPrices(userId).then((loaded) => {
      setRows(loaded);
      setTyped(
        Object.fromEntries(loaded.map((r) => [r.categoryId, r.startsAtCentavos === null ? '' : String(r.startsAtCentavos / 100)])),
      );
    });
  }, [userId]);

  const onStatus = useCallback(
    async (status: Availability) => {
      setError(null);
      const failed = await setAvailability(status);
      if (failed) return setError(failed);
      await refreshSpecialist();
    },
    [refreshSpecialist],
  );

  async function onSave() {
    setError(null);
    setNote(null);
    const next: CategoryPrice[] = [];
    for (const row of rows) {
      const text = (typed[row.categoryId] ?? '').trim();
      if (text === '') {
        next.push({ ...row, startsAtCentavos: null });
        continue;
      }
      const centavos = parsePesos(text);
      if (centavos === null || centavos <= 0) return setError(copy.profile.badPrice);
      next.push({ ...row, startsAtCentavos: centavos });
    }
    setBusy(true);
    const failed = await saveCategoryPrices(userId, next);
    setBusy(false);
    if (failed) return setError(failed);
    setRows(next);
    setNote(copy.profile.saved);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.titleRow}>
          <Text style={styles.title}>{copy.profile.title}</Text>
          <Text style={styles.verified}>{copy.profile.verified}</Text>
        </View>
        {specialist?.area ? (
          <Text style={styles.body}>
            {copy.profile.areaLabel}: {specialist.area}
          </Text>
        ) : null}

        <Text style={styles.heading}>{copy.profile.statusTitle}</Text>
        <Text style={styles.hint}>{copy.profile.statusHint}</Text>
        <View style={styles.statusRow}>
          {STATUSES.map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected: specialist?.availability === value }}
              onPress={() => onStatus(value)}
              style={[styles.status, specialist?.availability === value && styles.statusOn]}>
              <Text style={[styles.statusText, specialist?.availability === value && styles.statusTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.heading}>{copy.profile.pricesTitle}</Text>
        <Text style={styles.hint}>{copy.profile.pricesHint}</Text>
        {rows.map((row) => (
          <Field
            key={row.categoryId}
            label={copy.profile.priceLabel(row.name)}
            placeholder={copy.profile.pricePlaceholder}
            keyboardType="decimal-pad"
            value={typed[row.categoryId] ?? ''}
            onChangeText={(text) => setTyped((old) => ({ ...old, [row.categoryId]: text }))}
          />
        ))}

        {error ? <ErrorMessage message={error} /> : null}
        {note ? <Text style={styles.saved}>{note}</Text> : null}
        <Button label={busy ? copy.profile.saving : copy.profile.save} onPress={onSave} loading={busy} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.title, color: colors.text },
  verified: { ...type.small, fontWeight: '700', color: colors.success },
  heading: { ...type.heading, color: colors.text, marginTop: spacing.sm },
  body: { ...type.body, color: colors.text },
  hint: { ...type.small, color: colors.textMuted },
  saved: { ...type.small, fontWeight: '600', color: colors.success },
  statusRow: { flexDirection: 'row', gap: spacing.sm },
  status: {
    flex: 1,
    minHeight: minTap,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  statusOn: { borderColor: colors.primary, backgroundColor: colors.surface },
  statusText: { ...type.body, color: colors.text },
  statusTextOn: { fontWeight: '700', color: colors.primary },
});

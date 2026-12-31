import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Field } from '@/components/Field';
import { DAVAO, PinPicker, type Pin } from '@/components/PinPicker';
import { deleteAddress, listAddresses, saveAddress, setDefaultAddress, type Address } from '@/features/search/api';
import { copy } from '@/lib/copy';
import { colors, radius, spacing, type } from '@/lib/theme';

export function AddressesScreen() {
  const a = copy.client.addresses;
  const router = useRouter();
  const [items, setItems] = useState<Address[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('Home');
  const [line, setLine] = useState('');
  const [pin, setPin] = useState<Pin>(DAVAO);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      setItems(await listAddresses());
    } catch (e) {
      setError(e instanceof Error ? e.message : copy.errors.generic);
    }
  }, []);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  async function run(fn: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    const problem = await fn();
    setBusy(false);
    if (problem) return setError(problem);
    await reload();
    return null;
  }

  async function onSave() {
    setBusy(true);
    setError(null);
    const problem = await saveAddress({ label, line, lat: pin.lat, lng: pin.lng, makeDefault: (items?.length ?? 0) === 0 });
    setBusy(false);
    if (problem) return setError(problem);
    setAdding(false);
    setLine('');
    setPin(DAVAO);
    await reload();
    // First address: go straight back to the results.
    if ((items?.length ?? 0) === 0) router.back();
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{a.title}</Text>
        {error ? <ErrorMessage message={error} /> : null}

        {adding ? (
          <View style={styles.card}>
            <Field label={a.name} value={label} onChangeText={setLabel} maxLength={40} />
            <Field label={a.line} value={line} onChangeText={setLine} maxLength={200} />
            <Text style={styles.sub}>{a.pin}</Text>
            <PinPicker value={pin} onChange={setPin} />
            <Button label={a.save} onPress={onSave} loading={busy} />
            <Button label={a.cancel} variant="plain" onPress={() => { setAdding(false); setError(null); }} />
          </View>
        ) : (
          <Button label={a.add} onPress={() => { setAdding(true); setError(null); }} />
        )}

        {items && items.length === 0 && !adding ? <EmptyState title={a.empty} hint={a.emptyHint} /> : null}

        {(items ?? []).map((it) => (
          <View key={it.id} style={styles.card}>
            <Text style={styles.name}>{it.label}</Text>
            <Text style={styles.sub}>{it.line_text}</Text>
            {it.area_label ? <Text style={styles.sub}>{it.area_label}</Text> : null}
            {it.is_default ? (
              <Text style={styles.current}>{a.current}</Text>
            ) : (
              <Button label={a.makeDefault} variant="plain" onPress={() => run(() => setDefaultAddress(it.id))} disabled={busy} />
            )}
            <Button label={a.remove} variant="plain" onPress={() => run(() => deleteAddress(it.id))} disabled={busy} />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  title: { ...type.title, color: colors.text },
  card: { gap: spacing.sm, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  name: { ...type.heading, color: colors.text },
  sub: { ...type.small, color: colors.textMuted },
  current: { ...type.small, fontWeight: '600', color: colors.success },
});

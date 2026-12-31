import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { listAddresses, listCategories, searchSpecialists, type Address, type Category } from '@/features/search/api';
import { searchCache } from '@/features/search/cache';
import { ClientWelcome, WELCOMED_KEY } from '@/features/search/ClientWelcome';
import { EmptyResults } from '@/features/search/EmptyResults';
import { RADIUS_OPTIONS, RATING_OPTIONS, widerRadius, type SpecialistResult } from '@/features/search/search-rules';
import { SpecialistCard } from '@/features/search/SpecialistCard';
import { copy } from '@/lib/copy';
import { colors, minTap, radius, spacing, type } from '@/lib/theme';

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipOn]}>
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function FindScreen() {
  const router = useRouter();
  const f = copy.client.find;
  const [welcomed, setWelcomed] = useState<boolean | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [minRating, setMinRating] = useState<number>(0);
  const [results, setResults] = useState<SpecialistResult[] | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  useEffect(() => {
    AsyncStorage.getItem(WELCOMED_KEY).then((v) => setWelcomed(v === '1'), () => setWelcomed(true));
  }, []);

  const loadBasics = useCallback(async () => {
    try {
      const [cats, addrs] = await Promise.all([listCategories(), listAddresses()]);
      setCategories(cats);
      setAddresses(addrs);
      setCategoryId((current) => current ?? cats[0]?.id ?? null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : copy.errors.generic);
    }
  }, []);

  // Look again when the Client comes back (for example after adding an address).
  useFocusEffect(useCallback(() => { loadBasics(); }, [loadBasics]));

  const address = addresses?.find((a) => a.is_default) ?? addresses?.[0] ?? null;

  const runSearch = useCallback(async () => {
    if (!categoryId || !address) return;
    const ticket = ++latest.current;
    setLoading(true);
    setError(null);
    // Show the last search first, if it is for the same question.
    const cached = await searchCache.load();
    if (ticket !== latest.current) return;
    if (cached && cached.categoryId === categoryId && cached.radiusKm === radiusKm && cached.minRating === minRating
        && cached.lat === address.lat && cached.lng === address.lng) {
      setResults(cached.results);
      setFromCache(true);
    }
    try {
      const fresh = await searchSpecialists({ categoryId, lat: address.lat, lng: address.lng, radiusKm, minRating });
      if (ticket !== latest.current) return;
      setResults(fresh);
      setFromCache(false);
      searchCache.save({ categoryId, radiusKm, minRating, lat: address.lat, lng: address.lng, results: fresh }).catch(() => {});
    } catch (e) {
      if (ticket !== latest.current) return;
      setError(e instanceof Error ? e.message : copy.errors.generic);
    } finally {
      if (ticket === latest.current) setLoading(false);
    }
  }, [categoryId, address, radiusKm, minRating]);

  // Search whenever the question changes, and again when the Client comes back to this tab.
  useFocusEffect(useCallback(() => { runSearch(); }, [runSearch]));

  if (welcomed === null) return <SafeAreaView style={styles.screen} />;
  if (!welcomed) return <ClientWelcome onDone={() => setWelcomed(true)} />;

  const wider = widerRadius(radiusKm);

  const header = (
    <View style={styles.header}>
      <Text style={styles.title}>{copy.client.homeTitle}</Text>

      {addresses && !address ? (
        <View style={styles.card}>
          <Text style={styles.body}>{f.noAddress}</Text>
          <Button label={f.addAddress} onPress={() => router.push('/addresses')} />
        </View>
      ) : address ? (
        <Pressable style={styles.addressRow} onPress={() => router.push('/addresses')} accessibilityRole="button" accessibilityLabel={f.changeAddress}>
          <Text style={styles.addressText} numberOfLines={1}>{`${address.label}: ${address.line_text}`}</Text>
          <Text style={styles.link}>{f.changeAddress}</Text>
        </Pressable>
      ) : null}

      <Text style={styles.label}>{f.category}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {categories.map((c) => <Chip key={c.id} label={c.name} active={c.id === categoryId} onPress={() => setCategoryId(c.id)} />)}
      </ScrollView>

      <Text style={styles.label}>{f.distance}</Text>
      <View style={styles.chips}>
        {RADIUS_OPTIONS.map((r) => <Chip key={r} label={`${r} km`} active={r === radiusKm} onPress={() => setRadiusKm(r)} />)}
      </View>

      <Text style={styles.label}>{f.rating}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {RATING_OPTIONS.map((o) => <Chip key={o.value} label={o.label} active={o.value === minRating} onPress={() => setMinRating(o.value)} />)}
      </ScrollView>

      {fromCache && loading ? <Text style={styles.note}>{f.showingSaved}</Text> : null}
      {error ? <ErrorMessage message={error} onRetry={() => { loadBasics(); runSearch(); }} /> : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <FlatList
        data={address ? results ?? [] : []}
        keyExtractor={(i) => i.specialist_id}
        renderItem={({ item }) => <SpecialistCard item={item} />}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          address && categoryId && !loading && results && !error ? (
            <EmptyResults onWiden={wider ? () => setRadiusKm(wider) : null} />
          ) : loading && !results ? (
            <View style={styles.center}><ActivityIndicator /><Text style={styles.note}>{f.searching}</Text></View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  header: { gap: spacing.sm, marginBottom: spacing.md },
  title: { ...type.title, color: colors.text },
  label: { ...type.small, fontWeight: '600', color: colors.text, marginTop: spacing.sm },
  body: { ...type.body, color: colors.text },
  note: { ...type.small, color: colors.textMuted },
  link: { ...type.small, color: colors.primary, fontWeight: '600' },
  card: { gap: spacing.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  addressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md, minHeight: minTap, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md },
  addressText: { ...type.small, color: colors.text, flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...type.small, color: colors.text, fontWeight: '600' },
  chipTextOn: { color: colors.onPrimary },
  center: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl },
});

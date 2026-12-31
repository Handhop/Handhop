import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Field } from '@/components/Field';
import { PhotoPicker, type Photo } from '@/components/PhotoPicker';
import { cancelTopup, loadWallet, sendTopup, startOnlineTopup, type WalletData } from '@/features/wallet/topup';
import { validateOnlineAmount, validateTopup } from '@/features/wallet/topup-rules';
import { copy } from '@/lib/copy';
import { formatPesos } from '@/lib/money';
import { useSession } from '@/lib/session';
import { colors, radius, spacing, type } from '@/lib/theme';

const w = copy.specialist.wallet;
const day = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });

export function WalletScreen() {
  const { session } = useSession();
  const userId = session?.user.id ?? '';
  const [data, setData] = useState<WalletData | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<'online' | 'manual' | null>(null);
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const reload = useCallback(async () => {
    if (!userId) return;
    setFailed(false);
    try {
      setData(await loadWallet(userId));
    } catch {
      setFailed(true);
    }
  }, [userId]);

  // Load when the tab opens, and again each time they come back to it.
  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let live = true;
      loadWallet(userId).then(
        (d) => live && setData(d),
        () => live && setFailed(true),
      );
      return () => {
        live = false;
      };
    }, [userId]),
  );

  // Coming back from the payment page: look again.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && userId) loadWallet(userId).then(setData, () => {});
    });
    return () => sub.remove();
  }, [userId]);

  async function onPayOnline() {
    if (!data) return;
    setError(null);
    const checked = validateOnlineAmount(amount, data.min, data.max);
    if (!checked.ok) return setError(checked.error);
    setBusy(true);
    const result = await startOnlineTopup(checked.centavos);
    setBusy(false);
    if ('error' in result) return setError(result.error);
    setMode(null);
    setAmount('');
    setSent(false);
    await reload();
    Linking.openURL(result.url).catch(() => setError(copy.errors.generic));
  }

  async function onSend() {
    if (!data) return;
    setError(null);
    const checked = validateTopup({ amountText: amount, reference, min: data.min, max: data.max });
    if (!checked.ok) return setError(checked.error);
    setBusy(true);
    const problem = await sendTopup(checked.centavos, checked.reference, photo);
    setBusy(false);
    if (problem) return setError(problem);
    setMode(null);
    setAmount('');
    setReference('');
    setPhoto(null);
    setSent(true);
    await reload();
  }

  async function onCancel(id: string) {
    const problem = await cancelTopup(id);
    if (problem) setError(problem);
    await reload();
  }

  if (failed) {
    return (
      <SafeAreaView style={styles.screen}>
        <ErrorMessage message={w.loadFailed} onRetry={reload} />
      </SafeAreaView>
    );
  }
  if (!data) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  const waiting = data.requests.filter((r) => r.state === 'created');
  const lastRejected = data.requests.find((r) => r.state === 'failed' && r.review_note && !r.review_note.startsWith('Cancelled'));

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{copy.specialist.walletTitle}</Text>

        <View style={styles.balanceBox}>
          <Text style={styles.small}>{w.balance}</Text>
          <Text style={styles.balance} accessibilityLabel={`${w.balance} ${formatPesos(data.balance)}`}>
            {formatPesos(data.balance)}
          </Text>
        </View>

        {sent ? <Text style={styles.ok} accessibilityRole="alert">{w.sent}</Text> : null}
        {lastRejected && waiting.length === 0 ? (
          <Text style={styles.problem}>{`${w.rejected}: ${lastRejected.review_note}`}</Text>
        ) : null}

        {waiting.map((r) => (
          <View key={r.id} style={styles.card}>
            <Text style={styles.heading}>{`${formatPesos(r.amount_centavos)} · ${r.method === 'paymongo' ? w.onlineWaiting : w.waiting}`}</Text>
            <Text style={styles.small}>{r.method === 'paymongo' ? `${w.onlineNote}` : `${r.reference_number ?? ''} · ${day(r.created_at)}`}</Text>
            <Button label={w.cancelRequest} variant="plain" onPress={() => onCancel(r.id)} />
          </View>
        ))}

        {mode === 'online' ? (
          <View style={styles.card}>
            <Text style={styles.heading}>{w.online}</Text>
            <Text style={styles.body}>{w.onlineHow}</Text>
            <Field label={w.onlineAmount} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" maxLength={9} />
            {error ? <ErrorMessage message={error} /> : null}
            <Button label={w.onlineGo} onPress={onPayOnline} loading={busy} />
            <Button label={w.cancel} variant="plain" onPress={() => { setMode(null); setError(null); }} />
          </View>
        ) : mode === 'manual' ? (
          <View style={styles.card}>
            <Text style={styles.heading}>{w.howTitle}</Text>
            {w.how.map((line, i) => (
              <Text key={line} style={styles.body}>{`${i + 1}. ${line}`}</Text>
            ))}
            {data.payTo ? (
              <View style={styles.payTo}>
                <Text style={styles.small}>{w.payTo}</Text>
                <Text style={styles.heading} selectable>{data.payTo}</Text>
              </View>
            ) : null}
            <Field label={w.amount} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" maxLength={9} />
            <Field label={w.reference} hint={w.referenceHint} value={reference} onChangeText={setReference}
              autoCapitalize="characters" autoCorrect={false} maxLength={40} />
            <PhotoPicker label={w.screenshot} hint={w.screenshotHint} photo={photo} onChange={setPhoto} />
            {error ? <ErrorMessage message={error} /> : null}
            <Button label={w.send} onPress={onSend} loading={busy} />
            <Button label={w.cancel} variant="plain" onPress={() => { setMode(null); setError(null); }} />
          </View>
        ) : (
          <View style={styles.card}>
            <Button label={w.online} onPress={() => { setMode('online'); setSent(false); setError(null); }} />
            <Button label={w.byHand} variant="plain" onPress={() => { setMode('manual'); setSent(false); setError(null); }} />
          </View>
        )}

        <Text style={styles.heading}>{w.history}</Text>
        {data.entries.length === 0 ? <Text style={styles.small}>{w.noHistory}</Text> : null}
        {data.entries.map((e) => (
          <View key={e.id} style={styles.row}>
            <View>
              <Text style={styles.body}>{w.kind[e.kind]}</Text>
              <Text style={styles.small}>{day(e.created_at)}</Text>
            </View>
            <Text style={[styles.body, styles.amount, e.amount_centavos < 0 && styles.minus]}>
              {`${e.amount_centavos > 0 ? '+' : ''}${formatPesos(e.amount_centavos)}`}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { ...type.title, color: colors.text },
  heading: { ...type.heading, color: colors.text },
  body: { ...type.body, color: colors.text },
  small: { ...type.small, color: colors.textMuted },
  balanceBox: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, gap: spacing.xs },
  balance: { fontSize: 36, fontWeight: '700', color: colors.text },
  ok: { ...type.body, color: colors.success, fontWeight: '600' },
  problem: { ...type.body, color: colors.danger },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  payTo: { backgroundColor: colors.surface, borderRadius: radius.sm, padding: spacing.md, gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  amount: { fontWeight: '600' },
  minus: { color: colors.danger },
});

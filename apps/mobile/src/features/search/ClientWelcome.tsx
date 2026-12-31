// First time a Client opens the app: why Handhop, in four lines (FR-040).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { copy } from '@/lib/copy';
import { colors, spacing, type } from '@/lib/theme';

export const WELCOMED_KEY = 'handhop.clientWelcomed.v1';

export function ClientWelcome({ onDone }: { onDone: () => void }) {
  const w = copy.client.welcome;
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.title}>{w.title}</Text>
      <View style={styles.list}>
        {w.points.map((p) => (
          <Text key={p} style={styles.point}>{`•  ${p}`}</Text>
        ))}
      </View>
      <Button
        label={w.start}
        onPress={() => {
          AsyncStorage.setItem(WELCOMED_KEY, '1').catch(() => {});
          onDone();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, gap: spacing.lg, justifyContent: 'center' },
  title: { ...type.title, color: colors.text },
  list: { gap: spacing.md },
  point: { ...type.body, color: colors.text },
});

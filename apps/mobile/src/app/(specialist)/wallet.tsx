import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { copy } from '@/lib/copy';
import { colors, spacing, type } from '@/lib/theme';

export default function SpecialistWallet() {
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.title}>{copy.specialist.walletTitle}</Text>
      <EmptyState title={copy.specialist.walletEmpty} hint={copy.specialist.walletEmptyHint} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...type.title, color: colors.text },
});

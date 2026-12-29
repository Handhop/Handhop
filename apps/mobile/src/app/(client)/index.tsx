import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { copy } from '@/lib/copy';
import { colors, spacing, type } from '@/lib/theme';

export default function ClientHome() {
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.title}>{copy.client.homeTitle}</Text>
      <EmptyState title={copy.client.homeEmpty} hint={copy.client.homeEmptyHint} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...type.title, color: colors.text },
});

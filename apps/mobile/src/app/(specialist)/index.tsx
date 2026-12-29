import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { copy } from '@/lib/copy';
import { colors, spacing, type } from '@/lib/theme';

export default function SpecialistJobs() {
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.title}>{copy.specialist.jobsTitle}</Text>
      <EmptyState title={copy.specialist.jobsEmpty} hint={copy.specialist.jobsEmptyHint} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...type.title, color: colors.text },
});

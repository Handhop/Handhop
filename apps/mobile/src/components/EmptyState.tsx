import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '@/lib/theme';

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.box} accessibilityRole="summary">
      <Text style={styles.title}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  title: { ...type.heading, color: colors.text, textAlign: 'center' },
  hint: { ...type.body, color: colors.textMuted, textAlign: 'center' },
});

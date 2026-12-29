import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, type } from '@/lib/theme';
import { statusLabel, type BookingStatus } from '@/lib/status';

export function StatusPill({ status }: { status: BookingStatus }) {
  const bad = status === 'cancelled' || status === 'disputed';
  const good = status === 'completed';
  const tint = bad ? colors.danger : good ? colors.success : colors.warning;
  return (
    <View style={[styles.pill, { borderColor: tint }]}>
      <Text style={[styles.text, { color: tint }]}>{statusLabel(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
  text: { ...type.small, fontWeight: '600' },
});

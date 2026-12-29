import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, minTap, radius, spacing, type } from '@/lib/theme';

type Props = {
  /** Name the action: "Send code", "Confirm code". Never "Submit" or "OK". */
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'plain';
};

export function Button({ label, onPress, loading = false, disabled = false, variant = 'primary' }: Props) {
  const off = disabled || loading;
  const plain = variant === 'plain';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        plain ? styles.plain : styles.primary,
        off && styles.off,
        pressed && styles.pressed,
      ]}>
      {loading ? (
        <ActivityIndicator color={plain ? colors.primary : colors.onPrimary} />
      ) : (
        <Text style={[styles.label, plain && styles.plainLabel]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTap,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  plain: { backgroundColor: 'transparent' },
  off: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
  label: { ...type.body, fontWeight: '600', color: colors.onPrimary },
  plainLabel: { color: colors.primary },
});

import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, minTap, radius, spacing, type } from '@/lib/theme';

/** A label above a text box. */
export function Field({ label, hint, ...input }: { label: string; hint?: string } & TextInputProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        {...input}
        style={styles.input}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { ...type.small, fontWeight: '600', color: colors.text },
  hint: { ...type.small, color: colors.textMuted },
  input: {
    minHeight: minTap,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...type.body,
    color: colors.text,
  },
});

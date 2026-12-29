import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { copy } from '@/lib/copy';
import { colors, spacing, type } from '@/lib/theme';

/** A plain message, and a way to try again when there is one. */
export function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Text style={styles.text}>{message}</Text>
      {onRetry ? <Button label={copy.errors.tryAgain} variant="plain" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.sm },
  text: { ...type.body, color: colors.danger },
});

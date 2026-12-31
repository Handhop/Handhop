import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { copy } from '@/lib/copy';
import { spacing } from '@/lib/theme';

/** No Specialists nearby: say so, and offer the one useful next step. */
export function EmptyResults({ onWiden }: { onWiden: (() => void) | null }) {
  return (
    <View style={styles.box}>
      <EmptyState title={copy.client.find.noResults} hint={copy.client.find.noResultsHint} />
      {onWiden ? <Button label={copy.client.find.widen} onPress={onWiden} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.md } });

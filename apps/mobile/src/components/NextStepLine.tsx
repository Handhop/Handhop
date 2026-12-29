import { StyleSheet, Text } from 'react-native';

import { colors, type } from '@/lib/theme';
import { nextStep, type BookingStatus, type Viewer } from '@/lib/status';

/** One line that says what happens next and who is waiting for whom. */
export function NextStepLine({ status, viewer }: { status: BookingStatus; viewer: Viewer }) {
  return <Text style={styles.text}>{nextStep(status, viewer)}</Text>;
}

const styles = StyleSheet.create({
  text: { ...type.small, color: colors.textMuted },
});

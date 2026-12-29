import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { copy } from '@/lib/copy';
import { useSession } from '@/lib/session';
import { colors, spacing, type } from '@/lib/theme';

export default function Waiting() {
  const { refreshSpecialist, signOut } = useSession();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function onCheck() {
    setBusy(true);
    setNote(null);
    await refreshSpecialist(); // if approved, the app opens the tabs by itself
    setBusy(false);
    setNote(copy.join.stillWaiting);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>{copy.join.waitingTitle}</Text>
        <Text style={styles.body}>{copy.join.waitingBody}</Text>
        {note ? <Text style={styles.note}>{note}</Text> : null}
        <Button label={copy.join.checkAgain} onPress={onCheck} loading={busy} />
        <Button label={copy.account.signOut} variant="plain" onPress={signOut} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { ...type.title, color: colors.text },
  body: { ...type.body, color: colors.textMuted },
  note: { ...type.small, color: colors.textMuted },
});

import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { copy } from '@/lib/copy';
import { formatLocal } from '@/lib/phone';
import { useSession } from '@/lib/session';
import { colors, spacing, type } from '@/lib/theme';

export function AccountScreen() {
  const { profile, signOut } = useSession();
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>{copy.account.title}</Text>
        {profile?.phone ? (
          <Text style={styles.body}>
            {copy.account.signedInAs} {formatLocal(profile.phone)}
          </Text>
        ) : null}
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
});

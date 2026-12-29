import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { copy } from '@/lib/copy';
import { colors, spacing, type } from '@/lib/theme';

export default function Welcome() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{copy.join.welcomeTitle}</Text>
        <Text style={styles.subtitle}>{copy.join.welcomeSubtitle}</Text>
        <View style={styles.list}>
          {copy.join.benefits.map((line) => (
            <View key={line} style={styles.row}>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.body}>{line}</Text>
            </View>
          ))}
        </View>
        <Button label={copy.join.start} onPress={() => router.push('/join')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { ...type.title, color: colors.text },
  subtitle: { ...type.heading, color: colors.text },
  list: { gap: spacing.sm, marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  dot: { ...type.body, color: colors.primary },
  body: { ...type.body, color: colors.text, flex: 1 },
});

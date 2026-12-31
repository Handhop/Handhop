import { StyleSheet, Text, View } from 'react-native';

import {
  availabilityText, distanceText, initials, ratingText, startsAtText, type SpecialistResult,
} from '@/features/search/search-rules';
import { copy } from '@/lib/copy';
import { colors, radius, spacing, type } from '@/lib/theme';

/** One Specialist in the results: name, price, rating, status, distance. Booking comes in module 6. */
export function SpecialistCard({ item }: { item: SpecialistResult }) {
  const live = item.availability === 'available';
  const tint = live ? colors.success : item.availability === 'busy' ? colors.warning : colors.textMuted;
  return (
    <View style={styles.card} accessible accessibilityLabel={`${item.full_name}. ${startsAtText(item.starts_at_centavos)}. ${availabilityText(item.availability)}. ${distanceText(item.distance_km)}`}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{initials(item.full_name)}</Text></View>
      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.name} numberOfLines={1}>{item.full_name}</Text>
          <Text style={styles.verified}>{copy.client.find.verified}</Text>
        </View>
        <Text style={styles.bio} numberOfLines={2}>{item.bio}</Text>
        <View style={styles.row}>
          <Text style={styles.meta}>{`★ ${ratingText(item.rating_avg, item.rating_count)}`}</Text>
          <Text style={[styles.status, { color: tint, borderColor: tint }]}>{availabilityText(item.availability)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.price}>{startsAtText(item.starts_at_centavos)}</Text>
          <Text style={styles.meta}>{distanceText(item.distance_km)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.background },
  avatar: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  avatarText: { ...type.heading, color: colors.primary },
  body: { flex: 1, gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  name: { ...type.heading, color: colors.text, flexShrink: 1 },
  verified: { ...type.small, color: colors.success, fontWeight: '600' },
  bio: { ...type.small, color: colors.textMuted },
  meta: { ...type.small, color: colors.textMuted },
  price: { ...type.body, fontWeight: '700', color: colors.text },
  status: { ...type.small, fontWeight: '600', borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
});

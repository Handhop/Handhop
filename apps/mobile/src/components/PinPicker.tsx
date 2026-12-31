// The map pin picker. The map library stays inside this one file so it can be swapped later
// (the plan was MapLibre with MapTiler tiles, which needs a development build; react-native-maps runs in Expo Go).
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, type MapPressEvent, type MarkerDragStartEndEvent } from 'react-native-maps';

import { colors, radius } from '@/lib/theme';

export type Pin = { lat: number; lng: number };

/** Middle of Davao City: where the map opens when there is no pin yet. */
export const DAVAO: Pin = { lat: 7.0731, lng: 125.6128 };

type Props = { value: Pin; onChange: (pin: Pin) => void; height?: number };

export function PinPicker({ value, onChange, height = 260 }: Props) {
  const move = (e: MapPressEvent | MarkerDragStartEndEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    onChange({ lat: latitude, lng: longitude });
  };
  return (
    <View style={[styles.box, { height }]} accessibilityLabel="Map. Tap or drag the pin to your door.">
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: value.lat, longitude: value.lng, latitudeDelta: 0.03, longitudeDelta: 0.03 }}
        onPress={move}
        toolbarEnabled={false}>
        <Marker coordinate={{ latitude: value.lat, longitude: value.lng }} draggable onDragEnd={move} pinColor={colors.primary} />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
});

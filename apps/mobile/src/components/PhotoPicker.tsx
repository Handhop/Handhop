import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { copy } from '@/lib/copy';
import { colors, radius, spacing, type } from '@/lib/theme';

export type Photo = { uri: string; width: number; height: number };

type Props = {
  label: string;
  hint?: string;
  photo: Photo | null;
  onChange: (photo: Photo) => void;
  /** A selfie is taken with the front camera and cannot come from the photo library. */
  selfie?: boolean;
};

export function PhotoPicker({ label, hint, photo, onChange, selfie = false }: Props) {
  const [problem, setProblem] = useState<string | null>(null);

  async function fromCamera() {
    setProblem(null);
    const allowed = await ImagePicker.requestCameraPermissionsAsync();
    if (!allowed.granted) return setProblem(copy.join.cameraDenied);
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      cameraType: selfie ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
      quality: 1,
    });
    if (!result.canceled) onChange(result.assets[0]);
  }

  async function fromLibrary() {
    setProblem(null);
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled) onChange(result.assets[0]);
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {photo ? (
        <View style={styles.preview}>
          <Image source={{ uri: photo.uri }} style={styles.image} accessibilityLabel={copy.join.photoReady} />
          <Text style={styles.ready}>{copy.join.photoReady}</Text>
        </View>
      ) : null}
      <Button label={photo ? copy.join.retakePhoto : copy.join.takePhoto} variant="plain" onPress={fromCamera} />
      {selfie ? null : <Button label={copy.join.chooseFromPhotos} variant="plain" onPress={fromLibrary} />}
      {problem ? <Text style={styles.problem}>{problem}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { ...type.small, fontWeight: '600', color: colors.text },
  hint: { ...type.small, color: colors.textMuted },
  preview: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  image: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.surface },
  ready: { ...type.small, fontWeight: '600', color: colors.success },
  problem: { ...type.small, color: colors.danger },
});

// Shrink a photo before it is sent. Phone photos are huge (4 to 8 MB). The storage limit is 5 MB
// and mobile data is slow, so we send a copy about 1280 pixels wide at 70% quality (usually under 400 KB).
import * as ImageManipulator from 'expo-image-manipulator';

export const MAX_SIDE = 1280;
export const JPEG_QUALITY = 0.7;

/** The size a photo should be: the long side at most `max`, the shape kept. Never makes a photo bigger. */
export function fitWithin(width: number, height: number, max: number = MAX_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Returns the address of a smaller JPEG copy. The original is not touched. */
export async function shrinkPhoto(uri: string, width: number, height: number): Promise<string> {
  const size = fitWithin(width, height);
  const context = ImageManipulator.ImageManipulator.manipulate(uri);
  if (size.width !== width || size.height !== height) context.resize(size);
  const image = await context.renderAsync();
  const result = await image.saveAsync({ format: ImageManipulator.SaveFormat.JPEG, compress: JPEG_QUALITY });
  return result.uri;
}

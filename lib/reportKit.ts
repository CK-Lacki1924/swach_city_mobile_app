import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Location from 'expo-location';

// Shared by the two report screens: a garbage problem (app/report.tsx) and a rule-breaker (app/violation.tsx)

export interface Coords {
  latitude: number;
  longitude: number;
}
export interface Photo {
  uri: string;
  type: string;
}

export const MAX_PHOTOS = 3;
export const BENGALURU: Coords = { latitude: 12.9716, longitude: 77.5946 };
export const GPS_TIMEOUT_MS = 15000;
export const GEOCODE_TIMEOUT_MS = 10000;

// Phone cameras produce 3–8 MB photos; uploads are shrunk to this longest side as JPEG
const MAX_PHOTO_SIDE = 1600;
const PHOTO_JPEG_QUALITY = 0.7;

// Resize (only if larger) and re-encode as JPEG; falls back to the original if that fails
export async function shrinkPhoto(asset: ImagePicker.ImagePickerAsset): Promise<Photo> {
  try {
    const context = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > MAX_PHOTO_SIDE) {
      context.resize(asset.width >= asset.height ? { width: MAX_PHOTO_SIDE } : { height: MAX_PHOTO_SIDE });
    }
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ compress: PHOTO_JPEG_QUALITY, format: SaveFormat.JPEG });
    return { uri: saved.uri, type: 'image/jpeg' };
  } catch {
    return { uri: asset.uri, type: asset.mimeType || 'image/jpeg' };
  }
}

// Rejects if the promise hasn't settled within `ms` (location APIs have no timeout of their own)
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export function formatAddress(a: Location.LocationGeocodedAddress | undefined): string {
  if (!a) return '';
  if (a.formattedAddress) return a.formattedAddress;
  return [a.name, a.street, a.district, a.city, a.region].filter(Boolean).join(', ');
}

// Photos as multipart parts for FormData
export function appendPhotos(data: FormData, photos: Photo[]) {
  photos.forEach((photo, i) => {
    const ext = photo.type.split('/')[1] || 'jpg';
    data.append('images', { uri: photo.uri, name: `photo_${i}.${ext}`, type: photo.type } as any);
  });
}

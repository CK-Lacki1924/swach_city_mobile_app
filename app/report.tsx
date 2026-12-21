import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Location from 'expo-location';
import MapView, { Marker, MapPressEvent, MarkerDragStartEndEvent } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { Camera, CheckCircle, Crosshair, Plus, X } from 'lucide-react-native';
import { api, extractErrorMessage } from '../lib/api';
import { colors } from '../lib/colors';
import { Colors, Fonts } from '../theme';
import { useTranslation } from 'react-i18next';

type Priority = 'critical' | 'high' | 'medium' | 'low';
interface Coords { latitude: number; longitude: number }
interface Photo { uri: string; type: string }

const STEPS = ['location', 'details', 'photos', 'review'] as const;

const PRIORITIES: { value: Priority; color: string; bg: string }[] = [
  { value: 'critical', color: Colors.critical, bg: Colors.criticalBg },
  { value: 'high', color: Colors.high, bg: Colors.highBg },
  { value: 'medium', color: Colors.medium, bg: Colors.mediumBg },
  { value: 'low', color: Colors.low, bg: Colors.lowBg },
];

const MAX_PHOTOS = 3;
// Phone cameras produce 3–8 MB photos; uploads are shrunk to this longest side as JPEG
const MAX_PHOTO_SIDE = 1600;
const PHOTO_JPEG_QUALITY = 0.7;

// Resize (only if larger) and re-encode as JPEG; falls back to the original if that fails
async function shrinkPhoto(asset: ImagePicker.ImagePickerAsset): Promise<Photo> {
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
const GPS_TIMEOUT_MS = 15000;
const GEOCODE_TIMEOUT_MS = 10000;

// Rejects if the promise hasn't settled within `ms` (location APIs have no timeout of their own)
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}
const BENGALURU: Coords = { latitude: 12.9716, longitude: 77.5946 };

const emptyForm = { title: '', description: '', address: '', priority: 'medium' as Priority };

function formatAddress(a: Location.LocationGeocodedAddress | undefined): string {
  if (!a) return '';
  if (a.formattedAddress) return a.formattedAddress;
  return [a.name, a.street, a.district, a.city, a.region].filter(Boolean).join(', ');
}

function StepIndicator({ step }: { step: number }) {
  const { t } = useTranslation('complaints');
  return (
    <View style={styles.stepper}>
      {STEPS.map((s, i) => (
        <View key={s} style={styles.stepItem}>
          {i > 0 && <View style={[styles.stepLine, i <= step && styles.stepLineDone]} />}
          <View style={[styles.stepCircle, i < step && styles.stepCircleDone, i === step && styles.stepCircleActive]}>
            <Text style={[styles.stepNumber, i < step && styles.stepNumberDone, i === step && styles.stepNumberActive]}>
              {i + 1}
            </Text>
          </View>
          <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{t(`wizard.steps.${s}`)}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ReportScreen() {
  const router = useRouter();
  const { t } = useTranslation('complaints');
  const { t: tc } = useTranslation('common');
  const mapRef = useRef<MapView>(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [lookingUpAddress, setLookingUpAddress] = useState(false);
  const [locationNote, setLocationNote] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Moving the pin (GPS, drag or tap) places it immediately and re-fills the address
  // from reverse geocoding in the background (a network call that can be slow or fail).
  const placePin = useCallback((next: Coords) => {
    setCoords(next);
    mapRef.current?.animateToRegion({ ...next, latitudeDelta: 0.005, longitudeDelta: 0.005 }, 300);
    setLookingUpAddress(true);
    withTimeout(Location.reverseGeocodeAsync(next), GEOCODE_TIMEOUT_MS)
      .then((results) => {
        const text = formatAddress(results?.[0]);
        if (text) setForm((f) => ({ ...f, address: text }));
      })
      .catch(() => {
        // Offline / geocoder unavailable: the address field stays editable
      })
      .finally(() => setLookingUpAddress(false));
  }, []);

  const detectLocation = useCallback(async () => {
    setLocating(true);
    setLocationNote('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocationNote(t('wizard.permissionDenied'));
        return;
      }
      // Show the last known fix straight away (if any), then refine with a fresh one.
      // A fresh fix can take forever indoors, so give up after GPS_TIMEOUT_MS.
      const lastKnown = await withTimeout(Location.getLastKnownPositionAsync(), 3000).catch(() => null);
      if (lastKnown) placePin({ latitude: lastKnown.coords.latitude, longitude: lastKnown.coords.longitude });
      const position = await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        GPS_TIMEOUT_MS
      ).catch(() => null);
      if (position) {
        placePin({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      } else if (!lastKnown) {
        setLocationNote(t('wizard.noFix'));
      }
    } catch {
      setLocationNote(t('wizard.gpsFailed'));
    } finally {
      setLocating(false);
    }
  }, [placePin, t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    detectLocation();
  }, [detectLocation]);

  const addPhoto = async (source: 'camera' | 'library') => {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('wizard.photoPermissionTitle'), source === 'camera' ? t('wizard.cameraPermission') : t('wizard.galleryPermission'));
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled && result.assets[0]) {
      const photo = await shrinkPhoto(result.assets[0]);
      setPhotos((p) => [...p, photo].slice(0, MAX_PHOTOS));
    }
  };

  const choosePhotoSource = () =>
    Alert.alert(t('wizard.addPhoto'), undefined, [
      { text: t('wizard.takePhoto'), onPress: () => addPhoto('camera') },
      { text: t('wizard.chooseGallery'), onPress: () => addPhoto('library') },
      { text: tc('actions.cancel'), style: 'cancel' },
    ]);

  // Returns an error message if the current step isn't complete
  const validateStep = (): string => {
    if (step === 0) {
      if (!coords) return t('wizard.needPin');
      if (!form.address.trim()) return t('wizard.needAddress');
    }
    if (step === 1) {
      if (!form.title.trim()) return t('wizard.needTitle');
      if (!form.description.trim()) return t('wizard.needDescription');
    }
    return '';
  };

  const next = () => {
    const problem = validateStep();
    setError(problem);
    if (!problem) setStep((s) => s + 1);
  };

  const back = () => {
    setError('');
    setStep((s) => s - 1);
  };

  const submit = async () => {
    if (!coords) return;
    setSubmitting(true);
    setUploadProgress(0);
    setError('');
    try {
      const data = new FormData();
      data.append('title', form.title.trim());
      data.append('description', form.description.trim());
      data.append('address', form.address.trim());
      data.append('latitude', String(coords.latitude));
      data.append('longitude', String(coords.longitude));
      data.append('priority', form.priority);
      photos.forEach((photo, i) => {
        const ext = photo.type.split('/')[1] || 'jpg';
        data.append('images', { uri: photo.uri, name: `photo_${i}.${ext}`, type: photo.type } as any);
      });
      const res = await api.post('/complaints', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        },
      });
      setSubmittedId(res.data.data.id);
    } catch (err) {
      setError(extractErrorMessage(err, t('wizard.submitFailed')));
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setForm(emptyForm);
    setPhotos([]);
    setStep(0);
    setSubmittedId(null);
    detectLocation();
  };

  if (submittedId) {
    return (
      <View style={styles.success}>
        <CheckCircle size={64} color={colors.primary} />
        <Text style={styles.successTitle}>{t('new.success.title')}</Text>
        <Text style={styles.successText}>
          {t('new.success.message', { id: submittedId.slice(0, 8) })}
        </Text>
        <TouchableOpacity testID="report-view" style={styles.primaryButton} onPress={() => router.push(`/complaint/${submittedId}`)}>
          <Text style={styles.primaryButtonText}>{t('wizard.viewReport')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostButton} onPress={reset}>
          <Text style={styles.ghostButtonText}>{t('wizard.another')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const selectedPriority = PRIORITIES.find((p) => p.value === form.priority)!;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StepIndicator step={step} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.hint}>{t(`wizard.hints.${STEPS[step]}`)}</Text>

        {step === 0 && (
          <View style={styles.card}>
            <View style={styles.mapWrap}>
              <MapView
                ref={mapRef}
                style={styles.map}
                initialRegion={{ ...(coords ?? BENGALURU), latitudeDelta: 0.05, longitudeDelta: 0.05 }}
                onPress={(e: MapPressEvent) => placePin(e.nativeEvent.coordinate)}
              >
                {coords && (
                  <Marker
                    coordinate={coords}
                    draggable
                    pinColor={colors.primary}
                    onDragEnd={(e: MarkerDragStartEndEvent) => placePin(e.nativeEvent.coordinate)}
                  />
                )}
              </MapView>
              {locating && !coords && (
                <View style={styles.mapOverlay}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={styles.muted}>{t('wizard.detecting')}</Text>
                </View>
              )}
            </View>
            <TouchableOpacity style={styles.secondaryButton} onPress={detectLocation} disabled={locating}>
              <Crosshair size={16} color={colors.primary} />
              <Text style={styles.secondaryButtonText}>{t('wizard.redetect')}</Text>
            </TouchableOpacity>
            {locationNote ? <Text style={styles.note}>{locationNote}</Text> : null}
            <Text style={styles.label}>{t('new.fields.address')}</Text>
            <TextInput
              testID="report-address"
              style={styles.input}
              placeholder={lookingUpAddress ? t('new.fields.addressPlaceholder') : t('wizard.addressTyped')}
              placeholderTextColor={colors.textMuted}
              value={form.address}
              onChangeText={(address) => setForm((f) => ({ ...f, address }))}
              multiline
            />
            <Text style={styles.muted}>{t('wizard.dragHint')}</Text>
          </View>
        )}

        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.label}>{t('new.fields.title')}</Text>
            <TextInput
              testID="report-title"
              style={styles.input}
              placeholder={t('new.fields.titlePlaceholder')}
              placeholderTextColor={colors.textMuted}
              value={form.title}
              onChangeText={(title) => setForm((f) => ({ ...f, title }))}
            />
            <Text style={styles.label}>{t('new.fields.description')}</Text>
            <TextInput
              testID="report-description"
              style={[styles.input, styles.multiline]}
              placeholder={t('new.fields.descriptionPlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              value={form.description}
              onChangeText={(description) => setForm((f) => ({ ...f, description }))}
            />
            <Text style={styles.label}>{t('new.fields.priority')}</Text>
            {PRIORITIES.map((p) => {
              const selected = form.priority === p.value;
              return (
                <TouchableOpacity
                  key={p.value}
                  testID={`report-priority-${p.value}`}
                  style={[styles.priorityCard, selected && { borderColor: p.color, backgroundColor: p.bg }]}
                  onPress={() => setForm((f) => ({ ...f, priority: p.value }))}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <View style={[styles.priorityDot, { backgroundColor: p.color }]} />
                  <View>
                    <Text style={[styles.priorityLabel, selected && { color: p.color }]}>{tc(`priority.${p.value}`)}</Text>
                    <Text style={styles.muted}>{tc(`priority.sla.${p.value}`)}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <View style={styles.photoRow}>
              {Array.from({ length: MAX_PHOTOS }).map((_, i) => {
                const photo = photos[i];
                return photo ? (
                  <View key={photo.uri} style={styles.photoSlot}>
                    <Image source={{ uri: photo.uri }} style={styles.photo} />
                    <TouchableOpacity
                      style={styles.removePhoto}
                      onPress={() => setPhotos((p) => p.filter((_, idx) => idx !== i))}
                      accessibilityLabel={t('wizard.removePhoto')}
                      hitSlop={8}
                    >
                      <X size={14} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    key={`empty-${i}`}
                    style={[styles.photoSlot, styles.photoEmpty]}
                    onPress={choosePhotoSource}
                    disabled={i !== photos.length}
                    accessibilityLabel={t('wizard.addPhoto')}
                  >
                    {i === photos.length ? <Plus size={24} color={colors.primary} /> : <Camera size={20} color={colors.border} />}
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.muted}>{t('wizard.photosHint')}</Text>
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.summaryTitle}>{form.title}</Text>
            <View style={[styles.badge, { backgroundColor: selectedPriority.bg }]}>
              <Text style={[styles.badgeText, { color: selectedPriority.color }]}>
                {tc(`priority.${selectedPriority.value}`)} · {tc(`priority.sla.${selectedPriority.value}`)}
              </Text>
            </View>
            <Text style={styles.summaryText}>{form.description}</Text>
            <Text style={styles.label}>{t('wizard.steps.location')}</Text>
            <Text style={styles.summaryText}>{form.address}</Text>
            <Text style={styles.label}>{t('wizard.steps.photos')}</Text>
            {photos.length ? (
              <View style={styles.photoRow}>
                {photos.map((p) => (
                  <Image key={p.uri} source={{ uri: p.uri }} style={styles.summaryPhoto} />
                ))}
              </View>
            ) : (
              <Text style={styles.muted}>{t('wizard.noPhotos')}</Text>
            )}
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      {/* Navigation: Back (text) left, Next/Submit (primary) right */}
      <View style={styles.footer}>
        {step > 0 ? (
          <TouchableOpacity testID="report-back" style={styles.backButton} onPress={back} disabled={submitting}>
            <Text style={styles.backText}>{t('wizard.back')}</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
        <TouchableOpacity
          testID="report-next"
          style={[styles.primaryButton, styles.footerButton, submitting && styles.disabled]}
          onPress={step === STEPS.length - 1 ? submit : next}
          disabled={submitting}
        >
          {submitting ? (
            photos.length > 0 && uploadProgress < 100 ? (
              <Text style={styles.primaryButtonText}>{t('wizard.uploading', { percent: uploadProgress })}</Text>
            ) : (
              <ActivityIndicator color={colors.white} />
            )
          ) : (
            <Text style={styles.primaryButtonText}>{step === STEPS.length - 1 ? t('wizard.submit') : t('wizard.next')}</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface2 },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  hint: {
    fontFamily: Fonts.bodyRegular, fontSize: 14, color: colors.textSecondary },
  card: { backgroundColor: colors.surface, borderRadius: 10, padding: 16, gap: 10 },
  stepper: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  stepItem: { flex: 1, alignItems: 'center' },
  stepLine: { position: 'absolute', top: 13, right: '50%', width: '100%', height: 2, backgroundColor: colors.border },
  stepLineDone: { backgroundColor: colors.primary },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepCircleActive: { borderColor: colors.primary },
  stepNumber: {
    fontFamily: Fonts.bodySemiBold, fontSize: 13, color: colors.textMuted },
  stepNumberDone: { color: colors.white },
  stepNumberActive: { color: colors.primary },
  stepLabel: {
    fontFamily: Fonts.bodyRegular, marginTop: 4, fontSize: 11, color: colors.textMuted },
  stepLabelActive: { color: colors.primary, fontFamily: Fonts.bodySemiBold },
  mapWrap: { height: 200, borderRadius: 10, overflow: 'hidden' },
  map: { flex: 1 },
  mapOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  label: {
    fontFamily: Fonts.bodySemiBold, fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  input: {
    fontFamily: Fonts.bodyRegular,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface3,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.textPrimary,
  },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  muted: {
    fontFamily: Fonts.bodyRegular, fontSize: 13, color: colors.textMuted },
  note: {
    fontFamily: Fonts.bodyRegular, fontSize: 13, color: colors.critical },
  priorityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  priorityDot: { width: 14, height: 14, borderRadius: 7 },
  priorityLabel: {
    fontFamily: Fonts.bodySemiBold, fontSize: 15, color: colors.textPrimary },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoSlot: { flex: 1, aspectRatio: 1, borderRadius: 10, overflow: 'hidden' },
  photoEmpty: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '100%', height: '100%' },
  removePhoto: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: {
    fontFamily: Fonts.displayBold, fontSize: 18, color: colors.textPrimary },
  summaryText: {
    fontFamily: Fonts.bodyRegular, fontSize: 15, color: colors.textPrimary },
  summaryPhoto: { width: 72, height: 72, borderRadius: 8 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: {
    fontFamily: Fonts.bodySemiBold, fontSize: 12 },
  error: {
    fontFamily: Fonts.bodyRegular, fontSize: 14, color: colors.critical },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  backButton: { minHeight: 44, minWidth: 64, justifyContent: 'center' },
  backText: {
    fontFamily: Fonts.bodySemiBold, fontSize: 16, color: colors.textSecondary },
  primaryButton: {
    minHeight: 48,
    backgroundColor: colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  footerButton: { minWidth: 140 },
  primaryButtonText: {
    fontFamily: Fonts.bodySemiBold, color: colors.white, fontSize: 16 },
  secondaryButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  secondaryButtonText: {
    fontFamily: Fonts.bodySemiBold, fontSize: 15, color: colors.primary },
  ghostButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  ghostButtonText: {
    fontFamily: Fonts.bodySemiBold, fontSize: 15, color: colors.primary },
  disabled: { opacity: 0.6 },
  success: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: colors.surface2 },
  successTitle: {
    fontFamily: Fonts.displayBold, fontSize: 22, color: colors.textPrimary },
  successText: {
    fontFamily: Fonts.bodyRegular, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
});

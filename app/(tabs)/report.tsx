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
import { api, extractErrorMessage } from '../../lib/api';
import { colors } from '../../lib/colors';

type Priority = 'critical' | 'high' | 'medium' | 'low';
interface Coords { latitude: number; longitude: number }
interface Photo { uri: string; type: string }

const STEPS = [
  { label: 'Location', hint: "We'll use your GPS to pinpoint the spot." },
  { label: 'Details', hint: 'Describe what you see.' },
  { label: 'Photos', hint: 'Add up to 3 photos.' },
  { label: 'Review', hint: 'Check and submit your report.' },
];

const PRIORITIES: { value: Priority; label: string; sla: string; color: string; bg: string }[] = [
  { value: 'critical', label: 'Critical', sla: 'Act within 2 hours', color: '#C0392B', bg: '#FDEDEC' },
  { value: 'high', label: 'High', sla: 'Act within 4 hours', color: '#D35400', bg: '#FEF0E7' },
  { value: 'medium', label: 'Medium', sla: 'Act within 24 hours', color: '#B7950B', bg: '#FEF9E7' },
  { value: 'low', label: 'Low', sla: 'Act within 72 hours', color: '#1E8449', bg: '#EAFAF1' },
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
  return (
    <View style={styles.stepper}>
      {STEPS.map((s, i) => (
        <View key={s.label} style={styles.stepItem}>
          {i > 0 && <View style={[styles.stepLine, i <= step && styles.stepLineDone]} />}
          <View style={[styles.stepCircle, i < step && styles.stepCircleDone, i === step && styles.stepCircleActive]}>
            <Text style={[styles.stepNumber, i < step && styles.stepNumberDone, i === step && styles.stepNumberActive]}>
              {i + 1}
            </Text>
          </View>
          <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{s.label}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ReportScreen() {
  const router = useRouter();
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
        setLocationNote('Location permission was denied. Tap the map to place the pin and type the address.');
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
        setLocationNote("Couldn't get a GPS fix. Tap the map to place the pin, or try Re-detect outdoors.");
      }
    } catch {
      setLocationNote("Couldn't get your GPS position. Tap the map to place the pin.");
    } finally {
      setLocating(false);
    }
  }, [placePin]);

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
      Alert.alert('Permission required', `Allow ${source === 'camera' ? 'camera' : 'photo'} access to add photos.`);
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
    Alert.alert('Add photo', undefined, [
      { text: 'Take photo', onPress: () => addPhoto('camera') },
      { text: 'Choose from gallery', onPress: () => addPhoto('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  // Returns an error message if the current step isn't complete
  const validateStep = (): string => {
    if (step === 0) {
      if (!coords) return 'Place the pin on the map (or allow location access).';
      if (!form.address.trim()) return 'Enter the address.';
    }
    if (step === 1) {
      if (!form.title.trim()) return 'Enter a complaint title.';
      if (!form.description.trim()) return 'Describe the issue.';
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
      setError(extractErrorMessage(err, 'Failed to submit the report. Please try again.'));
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
        <Text style={styles.successTitle}>Report submitted!</Text>
        <Text style={styles.successText}>
          Your complaint #{submittedId.slice(0, 8)} has been logged. Municipal officers have been notified.
        </Text>
        <TouchableOpacity style={styles.primaryButton} onPress={() => router.push(`/complaint/${submittedId}`)}>
          <Text style={styles.primaryButtonText}>View my report</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostButton} onPress={reset}>
          <Text style={styles.ghostButtonText}>Report another</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const selectedPriority = PRIORITIES.find((p) => p.value === form.priority)!;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StepIndicator step={step} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.hint}>{STEPS[step].hint}</Text>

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
                  <Text style={styles.muted}>Detecting your location…</Text>
                </View>
              )}
            </View>
            <TouchableOpacity style={styles.secondaryButton} onPress={detectLocation} disabled={locating}>
              <Crosshair size={16} color={colors.primary} />
              <Text style={styles.secondaryButtonText}>Re-detect location</Text>
            </TouchableOpacity>
            {locationNote ? <Text style={styles.note}>{locationNote}</Text> : null}
            <Text style={styles.label}>Address</Text>
            <TextInput
              style={styles.input}
              placeholder={lookingUpAddress ? 'Detecting your address…' : 'Type the address or a nearby landmark'}
              placeholderTextColor={colors.textMuted}
              value={form.address}
              onChangeText={(address) => setForm((f) => ({ ...f, address }))}
              multiline
            />
            <Text style={styles.muted}>Drag the pin or tap the map to adjust the spot.</Text>
          </View>
        )}

        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.label}>Complaint title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Garbage overflow near bus stand"
              placeholderTextColor={colors.textMuted}
              value={form.title}
              onChangeText={(title) => setForm((f) => ({ ...f, title }))}
            />
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="Describe the issue in detail…"
              placeholderTextColor={colors.textMuted}
              multiline
              value={form.description}
              onChangeText={(description) => setForm((f) => ({ ...f, description }))}
            />
            <Text style={styles.label}>How urgent is this?</Text>
            {PRIORITIES.map((p) => {
              const selected = form.priority === p.value;
              return (
                <TouchableOpacity
                  key={p.value}
                  style={[styles.priorityCard, selected && { borderColor: p.color, backgroundColor: p.bg }]}
                  onPress={() => setForm((f) => ({ ...f, priority: p.value }))}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <View style={[styles.priorityDot, { backgroundColor: p.color }]} />
                  <View>
                    <Text style={[styles.priorityLabel, selected && { color: p.color }]}>{p.label}</Text>
                    <Text style={styles.muted}>{p.sla}</Text>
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
                      accessibilityLabel="Remove photo"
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
                    accessibilityLabel="Add photo"
                  >
                    {i === photos.length ? <Plus size={24} color={colors.primary} /> : <Camera size={20} color={colors.border} />}
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.muted}>Tap to add (max 3). Photos are optional but help the team find the spot.</Text>
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.summaryTitle}>{form.title}</Text>
            <View style={[styles.badge, { backgroundColor: selectedPriority.bg }]}>
              <Text style={[styles.badgeText, { color: selectedPriority.color }]}>
                {selectedPriority.label} · {selectedPriority.sla}
              </Text>
            </View>
            <Text style={styles.summaryText}>{form.description}</Text>
            <Text style={styles.label}>Location</Text>
            <Text style={styles.summaryText}>{form.address}</Text>
            <Text style={styles.label}>Photos</Text>
            {photos.length ? (
              <View style={styles.photoRow}>
                {photos.map((p) => (
                  <Image key={p.uri} source={{ uri: p.uri }} style={styles.summaryPhoto} />
                ))}
              </View>
            ) : (
              <Text style={styles.muted}>No photos</Text>
            )}
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      {/* Navigation: Back (text) left, Next/Submit (primary) right */}
      <View style={styles.footer}>
        {step > 0 ? (
          <TouchableOpacity style={styles.backButton} onPress={back} disabled={submitting}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
        <TouchableOpacity
          style={[styles.primaryButton, styles.footerButton, submitting && styles.disabled]}
          onPress={step === STEPS.length - 1 ? submit : next}
          disabled={submitting}
        >
          {submitting ? (
            photos.length > 0 && uploadProgress < 100 ? (
              <Text style={styles.primaryButtonText}>Uploading… {uploadProgress}%</Text>
            ) : (
              <ActivityIndicator color={colors.white} />
            )
          ) : (
            <Text style={styles.primaryButtonText}>{step === STEPS.length - 1 ? 'Submit report' : 'Next'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface2 },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  hint: { fontSize: 14, color: colors.textSecondary },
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
  stepNumber: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  stepNumberDone: { color: colors.white },
  stepNumberActive: { color: colors.primary },
  stepLabel: { marginTop: 4, fontSize: 11, color: colors.textMuted },
  stepLabelActive: { color: colors.primary, fontWeight: '700' },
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
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginTop: 4 },
  input: {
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
  muted: { fontSize: 13, color: colors.textMuted },
  note: { fontSize: 13, color: colors.critical },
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
  priorityLabel: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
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
  summaryTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  summaryText: { fontSize: 15, color: colors.textPrimary },
  summaryPhoto: { width: 72, height: 72, borderRadius: 8 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  error: { fontSize: 14, color: colors.critical },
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
  backText: { fontSize: 16, fontWeight: '600', color: colors.textSecondary },
  primaryButton: {
    minHeight: 48,
    backgroundColor: colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  footerButton: { minWidth: 140 },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  secondaryButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  secondaryButtonText: { fontSize: 15, fontWeight: '600', color: colors.primary },
  ghostButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  ghostButtonText: { fontSize: 15, fontWeight: '600', color: colors.primary },
  disabled: { opacity: 0.6 },
  success: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: colors.surface2 },
  successTitle: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
  successText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
});

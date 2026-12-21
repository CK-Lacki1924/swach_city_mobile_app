import { useCallback, useEffect, useState } from 'react';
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
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Car, CheckCircle, Crosshair, HelpCircle, Home, Plus, ShieldAlert, Store, Trophy, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { api, extractErrorMessage } from '../lib/api';
import { Colors, Fonts } from '../theme';
import OsmMap from '../components/OsmMap';
import {
  appendPhotos,
  BENGALURU,
  formatAddress,
  GEOCODE_TIMEOUT_MS,
  GPS_TIMEOUT_MS,
  MAX_PHOTOS,
  shrinkPhoto,
  withTimeout,
  type Coords,
  type Photo,
} from '../lib/reportKit';
import { offenceName, REPORTER_POINTS, rupees, type FineType, type OffenderType } from '../lib/violations';

// E-04: a citizen reports someone breaking garbage rules. An officer checks the evidence; if it is
// confirmed the offender is fined (paid at the municipal office) and the reporter earns points.

const OFFENDERS: { type: OffenderType; Icon: typeof Car }[] = [
  { type: 'vehicle', Icon: Car },
  { type: 'business', Icon: Store },
  { type: 'property', Icon: Home },
  { type: 'unknown', Icon: HelpCircle },
];

// Same rule as the server: letters and digits only, 4–12 of them (KA01AB1234)
const normalisePlate = (text: string) => text.toUpperCase().replace(/[\s-]/g, '');
const isPlate = (text: string) => /^[A-Z0-9]{4,12}$/.test(normalisePlate(text));

export default function ViolationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('violations');
  const { t: tc } = useTranslation('common');
  const [fineTypes, setFineTypes] = useState<FineType[] | null>(null);
  const [fineTypeId, setFineTypeId] = useState<string | null>(null);
  const [offenderType, setOffenderType] = useState<OffenderType | null>(null);
  const [offender, setOffender] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const loadFineTypes = useCallback(() => {
    setError('');
    api
      .get('/fine-types')
      .then((res) => setFineTypes(res.data.data))
      .catch((err) => setError(extractErrorMessage(err, t('loadFailed'))));
  }, [t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFineTypes();
  }, [loadFineTypes]);

  const placePin = useCallback((next: Coords) => {
    setCoords(next);
    withTimeout(Location.reverseGeocodeAsync(next), GEOCODE_TIMEOUT_MS)
      .then((results) => {
        const text = formatAddress(results?.[0]);
        if (text) setAddress(text);
      })
      .catch(() => {});
  }, []);

  const detectLocation = useCallback(async () => {
    setLocating(true);
    setLocationNote('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocationNote(t('location.denied'));
        return;
      }
      const lastKnown = await withTimeout(Location.getLastKnownPositionAsync(), 3000).catch(() => null);
      if (lastKnown) placePin({ latitude: lastKnown.coords.latitude, longitude: lastKnown.coords.longitude });
      const position = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }), GPS_TIMEOUT_MS).catch(
        () => null,
      );
      if (position) placePin({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      else if (!lastKnown) setLocationNote(t('location.noFix'));
    } catch {
      setLocationNote(t('location.noFix'));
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
      source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('photos.permissionTitle'), t('photos.permission'));
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled && result.assets[0]) {
      const photo = await shrinkPhoto(result.assets[0]);
      setPhotos((p) => [...p, photo].slice(0, MAX_PHOTOS));
    }
  };

  const choosePhotoSource = () =>
    Alert.alert(t('photos.add'), undefined, [
      { text: t('photos.camera'), onPress: () => addPhoto('camera') },
      { text: t('photos.gallery'), onPress: () => addPhoto('library') },
      { text: tc('actions.cancel'), style: 'cancel' },
    ]);

  const problem = (): string => {
    if (photos.length === 0) return t('need.photo');
    if (!fineTypeId) return t('need.offence');
    if (!offenderType) return t('need.offender');
    if (offenderType !== 'unknown' && !offender.trim()) return t(`need.detail.${offenderType}`);
    if (offenderType === 'vehicle' && !isPlate(offender)) return t('need.plate');
    if (!coords) return t('need.pin');
    if (!address.trim()) return t('need.address');
    return '';
  };

  const submit = async () => {
    const issue = problem();
    setError(issue);
    if (issue || !coords || !fineTypeId || !offenderType) return;
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('fineTypeId', fineTypeId);
      data.append('offenderType', offenderType);
      if (offenderType !== 'unknown') data.append('offenderDetail', offender.trim());
      if (description.trim()) data.append('description', description.trim());
      data.append('address', address.trim());
      data.append('latitude', String(coords.latitude));
      data.append('longitude', String(coords.longitude));
      appendPhotos(data, photos);
      await api.post('/violations', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSent(true);
    } catch (err) {
      setError(extractErrorMessage(err, t('submitFailed')));
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <View style={styles.success}>
        <CheckCircle size={64} color={Colors.primary} />
        <Text style={styles.successTitle}>{t('sent.title')}</Text>
        <Text style={styles.successText}>{t('sent.message', { points: REPORTER_POINTS })}</Text>
        <TouchableOpacity testID="violation-my-reports" style={styles.primaryButton} onPress={() => router.replace('/violations')}>
          <Text style={styles.primaryButtonText}>{t('myReports')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostButton} onPress={() => router.back()}>
          <Text style={styles.ghostButtonText}>{t('sent.done')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Safety first: never confront anyone */}
        <View style={styles.safety}>
          <ShieldAlert size={22} color={Colors.high} />
          <View style={styles.flex}>
            <Text style={styles.safetyTitle}>{t('safety.title')}</Text>
            <Text style={styles.safetyText}>{t('safety.text')}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.step}>{t('photos.title')}</Text>
          <View style={styles.photoRow}>
            {Array.from({ length: MAX_PHOTOS }).map((_, i) => {
              const photo = photos[i];
              return photo ? (
                <View key={photo.uri} style={styles.photoSlot}>
                  <Image source={{ uri: photo.uri }} style={styles.photo} />
                  <TouchableOpacity
                    style={styles.removePhoto}
                    onPress={() => setPhotos((p) => p.filter((_, idx) => idx !== i))}
                    accessibilityLabel={t('photos.remove')}
                    hitSlop={8}
                  >
                    <X size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  key={`empty-${i}`}
                  testID={i === photos.length ? 'violation-add-photo' : undefined}
                  style={[styles.photoSlot, styles.photoEmpty]}
                  onPress={choosePhotoSource}
                  disabled={i !== photos.length}
                  accessibilityLabel={t('photos.add')}
                >
                  {i === photos.length ? <Plus size={24} color={Colors.primary} /> : <Camera size={20} color={Colors.border} />}
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.muted}>{t('photos.hint')}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.step}>{t('offence.title')}</Text>
          {fineTypes === null ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <View style={styles.chips}>
              {fineTypes.map((ft) => {
                const selected = ft.id === fineTypeId;
                return (
                  <TouchableOpacity
                    key={ft.id}
                    testID={`violation-offence-${ft.code}`}
                    onPress={() => setFineTypeId(ft.id)}
                    style={[styles.chip, selected && styles.chipOn]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextOn]}>{offenceName(t, ft)}</Text>
                    <Text style={[styles.chipFine, selected && styles.chipTextOn]}>{t('offence.fine', { amount: rupees(ft.amount) })}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.step}>{t('offender.title')}</Text>
          <View style={styles.offenderRow}>
            {OFFENDERS.map(({ type, Icon }) => {
              const selected = offenderType === type;
              return (
                <TouchableOpacity
                  key={type}
                  testID={`violation-offender-${type}`}
                  onPress={() => setOffenderType(type)}
                  style={[styles.offender, selected && styles.offenderOn]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Icon size={22} color={selected ? Colors.primary : Colors.textSecondary} />
                  <Text style={[styles.offenderText, selected && styles.offenderTextOn]}>{t(`offender.${type}`)}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {offenderType && offenderType !== 'unknown' ? (
            <TextInput
              testID="violation-offender-detail"
              style={styles.input}
              value={offender}
              onChangeText={setOffender}
              placeholder={t(`offender.placeholder.${offenderType}`)}
              placeholderTextColor={Colors.textMuted}
              autoCapitalize={offenderType === 'vehicle' ? 'characters' : 'sentences'}
              autoCorrect={offenderType !== 'vehicle'}
              maxLength={200}
            />
          ) : null}
          {offenderType === 'unknown' ? <Text style={styles.muted}>{t('offender.unknownHint')}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.step}>{t('location.title')}</Text>
          <View style={styles.mapWrap}>
            <OsmMap style={styles.flex} center={coords ?? BENGALURU} zoom={15} pin={coords} onPinChange={placePin} />
            {locating && !coords && (
              <View style={styles.mapOverlay}>
                <ActivityIndicator color={Colors.primary} />
              </View>
            )}
          </View>
          <TouchableOpacity style={styles.inline} onPress={detectLocation} disabled={locating}>
            <Crosshair size={16} color={Colors.primary} />
            <Text style={styles.link}>{t('location.redetect')}</Text>
          </TouchableOpacity>
          {locationNote ? <Text style={styles.note}>{locationNote}</Text> : null}
          <TextInput
            testID="violation-address"
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder={t('location.address')}
            placeholderTextColor={Colors.textMuted}
            multiline
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.step}>{t('details.title')}</Text>
          <TextInput
            testID="violation-description"
            style={[styles.input, styles.multiline]}
            value={description}
            onChangeText={setDescription}
            placeholder={t('details.placeholder')}
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={1000}
          />
        </View>

        <View style={styles.reward}>
          <Trophy size={18} color={Colors.primary} />
          <Text style={styles.rewardText}>{t('rewardNote', { points: REPORTER_POINTS })}</Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        <TouchableOpacity
          testID="violation-submit"
          style={[styles.primaryButton, styles.flex, submitting && styles.disabled]}
          onPress={submit}
          disabled={submitting}
        >
          {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{t('submit')}</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface2 },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  safety: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 10,
    backgroundColor: Colors.highBg,
    borderWidth: 1,
    borderColor: '#F5CBA7',
  },
  safetyTitle: { fontFamily: Fonts.bodySemiBold, fontSize: 15, color: Colors.high },
  safetyText: { fontFamily: Fonts.bodyRegular, fontSize: 13, lineHeight: 19, color: Colors.textSecondary, marginTop: 2 },
  card: { backgroundColor: Colors.surface, borderRadius: 10, padding: 16, gap: 10 },
  step: { fontFamily: Fonts.displaySemiBold, fontSize: 16, color: Colors.textPrimary },
  muted: { fontFamily: Fonts.bodyRegular, fontSize: 13, color: Colors.textMuted },
  note: { fontFamily: Fonts.bodyRegular, fontSize: 13, color: Colors.critical },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoSlot: { flex: 1, aspectRatio: 1, borderRadius: 10, overflow: 'hidden' },
  photoEmpty: { borderWidth: 2, borderStyle: 'dashed', borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipOn: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  chipText: { fontFamily: Fonts.bodySemiBold, fontSize: 14, color: Colors.textPrimary },
  chipFine: { fontFamily: Fonts.bodyRegular, fontSize: 12, color: Colors.textMuted, marginTop: 1 },
  chipTextOn: { color: '#FFFFFF' },
  offenderRow: { flexDirection: 'row', gap: 8 },
  offender: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  offenderOn: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  offenderText: { fontFamily: Fonts.bodyMedium, fontSize: 12, color: Colors.textSecondary, textAlign: 'center' },
  offenderTextOn: { color: Colors.primary, fontFamily: Fonts.bodySemiBold },
  input: {
    fontFamily: Fonts.bodyRegular,
    minHeight: 44,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface3,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  mapWrap: { height: 180, borderRadius: 10, overflow: 'hidden' },
  mapOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 },
  link: { fontFamily: Fonts.bodySemiBold, fontSize: 14, color: Colors.primary },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, backgroundColor: Colors.primaryLight },
  rewardText: { flex: 1, fontFamily: Fonts.bodyMedium, fontSize: 13, color: Colors.primaryDark },
  error: { fontFamily: Fonts.bodyRegular, fontSize: 14, color: Colors.critical },
  footer: { flexDirection: 'row', padding: 16, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  primaryButton: {
    minHeight: 48,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  primaryButtonText: { fontFamily: Fonts.bodySemiBold, color: '#FFFFFF', fontSize: 16 },
  ghostButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  ghostButtonText: { fontFamily: Fonts.bodySemiBold, fontSize: 15, color: Colors.primary },
  disabled: { opacity: 0.6 },
  success: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: Colors.surface2 },
  successTitle: { fontFamily: Fonts.displayBold, fontSize: 22, color: Colors.textPrimary },
  successText: { fontFamily: Fonts.bodyRegular, fontSize: 15, lineHeight: 22, color: Colors.textSecondary, textAlign: 'center' },
});

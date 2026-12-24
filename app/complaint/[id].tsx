import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, MapPin, ExternalLink, Star, CheckCircle, Circle, User, Award, Camera, X } from 'lucide-react-native';
import BeforeAfter from '../../components/BeforeAfter';
import SlaBadge from '../../components/SlaBadge';
import { SlaState } from '../../lib/sla';
import { MAX_PHOTOS, Photo, appendPhotos, shrinkPhoto } from '../../lib/reportKit';
import { api, assetUrl, extractErrorMessage } from '../../lib/api';
import { colors } from '../../lib/colors';
import { Fonts } from '../../theme';
import { useTranslation } from 'react-i18next';
import { dateLocale } from '../../lib/i18n';
import { PriorityBadge, StatusChip, priorityColor } from '../../components/ui';
import { useSession } from '../../lib/session';

interface Review {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

interface ComplaintDetail {
  id: string;
  title: string;
  description: string;
  address: string;
  googleMapsLink: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  status: 'pending' | 'assigned' | 'in_progress' | 'resolved' | 'reviewed';
  imageUrls: string[];
  afterImageUrls?: string[];
  citizenId: string;
  assignedWorkerId?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  dueAt?: string | null;
  slaStatus?: SlaState | null;
  rewardPoints?: number | null;
  citizen?: { id: string; name: string };
  assignedWorker?: { id: string; name: string } | null;
  reviews?: Review[];
}


const STATUS_STEPS = ['pending', 'assigned', 'in_progress', 'resolved', 'reviewed'] as const;

const formatDate = (value?: string | null, locale?: string) =>
  value ? new Date(value).toLocaleString(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

function StarRating({ value, onChange, size = 32 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  const { t } = useTranslation('complaints');
  return (
    <View style={styles.stars}>
      {[1, 2, 3, 4, 5].map((n) => (
        <TouchableOpacity
          key={n}
          testID={`detail-star-${n}`}
          disabled={!onChange}
          onPress={() => onChange?.(n)}
          accessibilityRole="button"
          accessibilityLabel={t('detailScreen.star', { count: n })}
          hitSlop={6}
        >
          <Star size={size} color={priorityColor('medium')} fill={n <= value ? priorityColor('medium') : 'transparent'} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function ComplaintDetailScreen() {
  const { t, i18n } = useTranslation('complaints');
  const { t: tc } = useTranslation('common');
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useSession();

  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [thanks, setThanks] = useState(false);
  const [afterPhotos, setAfterPhotos] = useState<Photo[]>([]);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/complaints/${id}`);
      setComplaint(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, t('detailScreen.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const addAfterPhoto = async (source: 'camera' | 'library') => {
    const permission =
      source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('detailScreen.permissionTitle'), t('detailScreen.permission'));
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled && result.assets[0]) {
      const photo = await shrinkPhoto(result.assets[0]);
      setAfterPhotos((p) => [...p, photo].slice(0, MAX_PHOTOS));
      setActionError('');
    }
  };

  const chooseAfterPhotoSource = () =>
    Alert.alert(t('detailScreen.addAfterPhoto'), undefined, [
      { text: t('detailScreen.camera'), onPress: () => addAfterPhoto('camera') },
      { text: t('detailScreen.gallery'), onPress: () => addAfterPhoto('library') },
      { text: tc('actions.cancel'), style: 'cancel' },
    ]);

  const updateStatus = async (status: 'in_progress' | 'resolved') => {
    // A finished job needs a photo of the cleaned spot, shown beside the citizen's photo
    if (status === 'resolved' && afterPhotos.length === 0) {
      setActionError(t('detailScreen.needAfterPhoto'));
      return;
    }
    setBusy(true);
    setActionError('');
    try {
      if (status === 'resolved') {
        const data = new FormData();
        data.append('status', status);
        appendPhotos(data, afterPhotos);
        await api.patch(`/complaints/${id}/status`, data, { headers: { 'Content-Type': 'multipart/form-data' } });
        setAfterPhotos([]);
      } else {
        await api.patch(`/complaints/${id}/status`, { status });
      }
      await load();
    } catch (err) {
      setActionError(extractErrorMessage(err, t('detailScreen.statusFailed')));
    } finally {
      setBusy(false);
    }
  };

  const submitReview = async () => {
    if (!rating) {
      setActionError(t('detailScreen.needStar'));
      return;
    }
    setBusy(true);
    setActionError('');
    try {
      await api.post(`/complaints/${id}/review`, { rating, comment: comment.trim() || undefined });
      setThanks(true);
      await load();
    } catch (err) {
      setActionError(extractErrorMessage(err, t('detailScreen.reviewFailed')));
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <TouchableOpacity onPress={goBack} style={styles.backButton} accessibilityLabel={t('detailScreen.back')} hitSlop={8}>
        <ArrowLeft size={22} color={colors.white} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{t('detail.title')}</Text>
    </View>
  );

  if (loading || !complaint) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.center}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => { setLoading(true); load(); }}>
                <Text style={styles.primaryButtonText}>{tc('actions.retry')}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  const review = complaint.reviews?.[0];
  const afterUrls = complaint.afterImageUrls ?? [];
  const hasComparison = Boolean(complaint.imageUrls?.[0] && afterUrls[0]);
  const reachedIndex = STATUS_STEPS.indexOf(complaint.status);
  const isAssignedWorker = user?.role === 'worker' && complaint.assignedWorkerId === user.id;
  const canReview = user?.role === 'citizen' && complaint.citizenId === user.id && complaint.status === 'resolved' && !review;
  const stepTime: Record<string, string | null | undefined> = {
    pending: complaint.createdAt,
    resolved: complaint.resolvedAt,
    reviewed: review?.createdAt,
  };

  return (
    <View style={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        {/* Hero: priority stripe + title + badges */}
        <View style={[styles.stripe, { backgroundColor: priorityColor(complaint.priority) }]} />
        <View style={styles.hero}>
          <Text style={styles.title}>{complaint.title}</Text>
          <View style={styles.badges}>
            <PriorityBadge level={complaint.priority} />
            <StatusChip status={complaint.status} />
          </View>
          <Text style={styles.sla}>{tc(`priority.sla.${complaint.priority}`)}</Text>
          <SlaBadge complaint={complaint} all />
          <Text style={styles.description}>{complaint.description}</Text>
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('detail.location')}</Text>
          <View style={styles.row}>
            <MapPin size={18} color={colors.textMuted} />
            <Text style={styles.rowText}>{complaint.address}</Text>
          </View>
          <TouchableOpacity style={styles.linkButton} onPress={() => Linking.openURL(complaint.googleMapsLink)}>
            <ExternalLink size={16} color={colors.primary} />
            <Text style={styles.linkText}>{t('detailScreen.openInMaps')}</Text>
          </TouchableOpacity>
        </View>

        {/* Photos: before/after once the worker has added one, then each set */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{hasComparison ? t('detailScreen.beforeAfter') : t('detail.photos')}</Text>
          {hasComparison && <BeforeAfter before={assetUrl(complaint.imageUrls[0])} after={assetUrl(afterUrls[0])} />}
          {complaint.imageUrls?.length ? (
            <>
              {afterUrls.length > 0 && <Text style={styles.photoGroup}>{t('detailScreen.reportedPhotos')}</Text>}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
                {complaint.imageUrls.map((url) => (
                  <Image key={url} source={{ uri: assetUrl(url) }} style={styles.photo} />
                ))}
              </ScrollView>
            </>
          ) : (
            <Text style={styles.muted}>{t('detail.noPhotos')}</Text>
          )}
          {afterUrls.length > 0 && (
            <>
              <Text style={styles.photoGroup}>{t('detailScreen.afterPhotos')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
                {afterUrls.map((url) => (
                  <Image key={url} source={{ uri: assetUrl(url) }} style={styles.photo} />
                ))}
              </ScrollView>
            </>
          )}
        </View>

        {/* People */}
        <View style={styles.section}>
          <View style={styles.row}>
            <User size={18} color={colors.textMuted} />
            <Text style={styles.rowText}>{t('detailScreen.raisedBy', { name: complaint.citizen?.name ?? '-' })}</Text>
          </View>
          <View style={styles.row}>
            <User size={18} color={colors.textMuted} />
            <Text style={styles.rowText}>
              {complaint.assignedWorker ? t('detailScreen.assignedTo', { name: complaint.assignedWorker.name }) : t('detail.unassigned')}
            </Text>
          </View>
        </View>

        {/* Status timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('detailScreen.status')}</Text>
          {STATUS_STEPS.map((step, i) => {
            const done = i <= reachedIndex;
            return (
              <View key={step} style={styles.step}>
                <View style={styles.stepRail}>
                  {done ? <CheckCircle size={20} color={colors.primary} /> : <Circle size={20} color={colors.border} />}
                  {i < STATUS_STEPS.length - 1 && (
                    <View style={[styles.stepLine, { backgroundColor: i < reachedIndex ? colors.primary : colors.border }]} />
                  )}
                </View>
                <View style={styles.stepBody}>
                  <Text style={[styles.stepLabel, !done && styles.muted]}>{t(`detailScreen.timeline.${step}`)}</Text>
                  {done && stepTime[step] ? <Text style={styles.stepTime}>{formatDate(stepTime[step], dateLocale(i18n.language))}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* Worker actions */}
        {isAssignedWorker && (complaint.status === 'assigned' || complaint.status === 'in_progress') && (
          <View style={styles.section}>
            {complaint.status === 'in_progress' && (
              <>
                <Text style={styles.sectionTitle}>{t('detailScreen.finishTitle')}</Text>
                <Text style={styles.muted}>{t('detailScreen.finishHint')}</Text>
                <View style={styles.afterRow}>
                  {afterPhotos.map((photo, i) => (
                    <View key={photo.uri} style={styles.afterThumb}>
                      <Image source={{ uri: photo.uri }} style={styles.afterImage} />
                      <TouchableOpacity
                        style={styles.removePhoto}
                        onPress={() => setAfterPhotos((p) => p.filter((_, j) => j !== i))}
                        accessibilityLabel={t('detailScreen.removePhoto')}
                        hitSlop={8}
                      >
                        <X size={14} color={colors.white} />
                      </TouchableOpacity>
                    </View>
                  ))}
                  {afterPhotos.length < MAX_PHOTOS && (
                    <TouchableOpacity
                      testID="detail-add-after-photo"
                      style={styles.addPhoto}
                      onPress={chooseAfterPhotoSource}
                      accessibilityRole="button"
                      accessibilityLabel={t('detailScreen.addAfterPhoto')}
                    >
                      <Camera size={24} color={colors.primary} />
                      <Text style={styles.addPhotoText}>{t('detailScreen.addAfterPhoto')}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
            <TouchableOpacity
              testID="detail-status-action"
              style={[styles.primaryButton, busy && styles.disabled]}
              disabled={busy}
              onPress={() => updateStatus(complaint.status === 'assigned' ? 'in_progress' : 'resolved')}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {complaint.status === 'assigned' ? t('detailScreen.startWork') : t('detailScreen.markResolved')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Citizen review */}
        {canReview && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('review.title')}</Text>
            <Text style={styles.muted}>{t('review.prompt')}</Text>
            <StarRating value={rating} onChange={setRating} />
            <TextInput
              testID="detail-review-comment"
              style={styles.input}
              placeholder={t('detailScreen.commentPlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              value={comment}
              onChangeText={setComment}
            />
            <TouchableOpacity testID="detail-review-submit" style={[styles.primaryButton, busy && styles.disabled]} disabled={busy} onPress={submitReview}>
              {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryButtonText}>{t('review.submit')}</Text>}
            </TouchableOpacity>
          </View>
        )}

        {review && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('detail.review')}</Text>
            {thanks && <Text style={styles.thanks}>{t('review.thanks')}</Text>}
            <StarRating value={review.rating} size={24} />
            {review.comment ? <Text style={styles.rowText}>{review.comment}</Text> : null}
            {complaint.rewardPoints ? (
              <View style={styles.reward}>
                <Award size={16} color={colors.primary} />
                <Text style={styles.rewardText}>{t('review.pointsAwarded', { points: complaint.rewardPoints })}</Text>
              </View>
            ) : null}
          </View>
        )}

        {actionError ? <Text style={[styles.errorText, styles.actionError]}>{actionError}</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.primary,
  },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    fontFamily: Fonts.displayBold, color: colors.white, fontSize: 18 },
  stripe: { height: 6 },
  hero: { backgroundColor: colors.surface, padding: 16, gap: 8 },
  title: {
    fontFamily: Fonts.displayBold, fontSize: 20, color: colors.textPrimary },
  badges: { flexDirection: 'row', gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: {
    fontFamily: Fonts.bodySemiBold, fontSize: 12 },
  statusBadge: { backgroundColor: colors.surface3 },
  statusBadgeText: {
    fontFamily: Fonts.bodySemiBold, fontSize: 12, color: colors.textSecondary },
  sla: {
    fontFamily: Fonts.bodyRegular, fontSize: 12, color: colors.textMuted },
  description: {
    fontFamily: Fonts.bodyRegular, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  section: {
    backgroundColor: colors.surface,
    marginTop: 12,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 10,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: Fonts.displayBold, fontSize: 16, color: colors.textPrimary },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rowText: {
    fontFamily: Fonts.bodyRegular, flex: 1, fontSize: 15, color: colors.textPrimary },
  muted: {
    fontFamily: Fonts.bodyRegular, fontSize: 14, color: colors.textMuted },
  linkButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  linkText: {
    fontFamily: Fonts.bodySemiBold, fontSize: 15, color: colors.primary },
  photos: { gap: 8 },
  photo: { width: 120, height: 120, borderRadius: 10, backgroundColor: colors.surface3 },
  photoGroup: {
    fontFamily: Fonts.bodySemiBold, fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  afterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  afterThumb: { width: 96, height: 96 },
  afterImage: { width: 96, height: 96, borderRadius: 10, backgroundColor: colors.surface3 },
  removePhoto: {
    position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  addPhoto: {
    width: 96, height: 96, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6, backgroundColor: colors.primaryLight },
  addPhotoText: {
    fontFamily: Fonts.bodySemiBold, fontSize: 11, color: colors.primary, textAlign: 'center' },
  step: { flexDirection: 'row', gap: 12 },
  stepRail: { alignItems: 'center' },
  stepLine: { width: 2, flex: 1, minHeight: 16 },
  stepBody: { paddingBottom: 12 },
  stepLabel: {
    fontFamily: Fonts.bodySemiBold, fontSize: 15, color: colors.textPrimary },
  stepTime: {
    fontFamily: Fonts.bodyRegular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  stars: { flexDirection: 'row', gap: 8 },
  input: {
    fontFamily: Fonts.bodyRegular,
    minHeight: 88,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface3,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
  primaryButton: {
    minHeight: 48,
    backgroundColor: colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryButtonText: {
    fontFamily: Fonts.bodySemiBold, color: colors.white, fontSize: 16 },
  disabled: { opacity: 0.6 },
  errorText: {
    fontFamily: Fonts.bodyRegular, fontSize: 14, color: colors.critical, textAlign: 'center' },
  actionError: { marginTop: 12, marginHorizontal: 16 },
  thanks: {
    fontFamily: Fonts.bodySemiBold, fontSize: 15, color: colors.success },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rewardText: {
    fontFamily: Fonts.bodySemiBold, flex: 1, fontSize: 14, color: colors.primary },
});

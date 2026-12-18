import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { ArrowLeft, MapPin, ExternalLink, Star, CheckCircle, Circle, User, Award } from 'lucide-react-native';
import { api, assetUrl, extractErrorMessage } from '../../lib/api';
import { colors } from '../../lib/colors';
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
  citizenId: string;
  assignedWorkerId?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  rewardPoints?: number | null;
  citizen?: { id: string; name: string };
  assignedWorker?: { id: string; name: string } | null;
  reviews?: Review[];
}

const PRIORITY = {
  critical: { label: 'Critical', color: '#C0392B', bg: '#FDEDEC', sla: 'Act within 2 hours' },
  high: { label: 'High', color: '#D35400', bg: '#FEF0E7', sla: 'Act within 4 hours' },
  medium: { label: 'Medium', color: '#B7950B', bg: '#FEF9E7', sla: 'Act within 24 hours' },
  low: { label: 'Low', color: '#1E8449', bg: '#EAFAF1', sla: 'Act within 72 hours' },
};

const STATUS_STEPS = [
  { key: 'pending', label: 'Reported' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'reviewed', label: 'Reviewed' },
] as const;

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

function StarRating({ value, onChange, size = 32 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <View style={styles.stars}>
      {[1, 2, 3, 4, 5].map((n) => (
        <TouchableOpacity
          key={n}
          disabled={!onChange}
          onPress={() => onChange?.(n)}
          accessibilityRole="button"
          accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
          hitSlop={6}
        >
          <Star size={size} color={PRIORITY.medium.color} fill={n <= value ? PRIORITY.medium.color : 'transparent'} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function ComplaintDetailScreen() {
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

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/complaints/${id}`);
      setComplaint(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load this complaint.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const updateStatus = async (status: 'in_progress' | 'resolved') => {
    setBusy(true);
    setActionError('');
    try {
      await api.patch(`/complaints/${id}/status`, { status });
      await load();
    } catch (err) {
      setActionError(extractErrorMessage(err, 'Could not update the status.'));
    } finally {
      setBusy(false);
    }
  };

  const submitReview = async () => {
    if (!rating) {
      setActionError('Tap a star to rate the cleanup.');
      return;
    }
    setBusy(true);
    setActionError('');
    try {
      await api.post(`/complaints/${id}/review`, { rating, comment: comment.trim() || undefined });
      setThanks(true);
      await load();
    } catch (err) {
      setActionError(extractErrorMessage(err, 'Could not submit your review.'));
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <TouchableOpacity onPress={goBack} style={styles.backButton} accessibilityLabel="Back" hitSlop={8}>
        <ArrowLeft size={22} color={colors.white} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>Complaint details</Text>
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
                <Text style={styles.primaryButtonText}>Retry</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  const priority = PRIORITY[complaint.priority] ?? PRIORITY.medium;
  const review = complaint.reviews?.[0];
  const reachedIndex = STATUS_STEPS.findIndex((s) => s.key === complaint.status);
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
        <View style={[styles.stripe, { backgroundColor: priority.color }]} />
        <View style={styles.hero}>
          <Text style={styles.title}>{complaint.title}</Text>
          <View style={styles.badges}>
            <View style={[styles.badge, { backgroundColor: priority.bg }]}>
              <Text style={[styles.badgeText, { color: priority.color }]}>{priority.label}</Text>
            </View>
            <View style={[styles.badge, styles.statusBadge]}>
              <Text style={styles.statusBadgeText}>{STATUS_STEPS[reachedIndex]?.label ?? complaint.status}</Text>
            </View>
          </View>
          <Text style={styles.sla}>{priority.sla}</Text>
          <Text style={styles.description}>{complaint.description}</Text>
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          <View style={styles.row}>
            <MapPin size={18} color={colors.textMuted} />
            <Text style={styles.rowText}>{complaint.address}</Text>
          </View>
          <TouchableOpacity style={styles.linkButton} onPress={() => Linking.openURL(complaint.googleMapsLink)}>
            <ExternalLink size={16} color={colors.primary} />
            <Text style={styles.linkText}>Open in Maps</Text>
          </TouchableOpacity>
        </View>

        {/* Photos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Photos</Text>
          {complaint.imageUrls?.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
              {complaint.imageUrls.map((url) => (
                <Image key={url} source={{ uri: assetUrl(url) }} style={styles.photo} />
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.muted}>No photos attached.</Text>
          )}
        </View>

        {/* People */}
        <View style={styles.section}>
          <View style={styles.row}>
            <User size={18} color={colors.textMuted} />
            <Text style={styles.rowText}>Raised by {complaint.citizen?.name ?? '—'}</Text>
          </View>
          <View style={styles.row}>
            <User size={18} color={colors.textMuted} />
            <Text style={styles.rowText}>
              {complaint.assignedWorker ? `Assigned to ${complaint.assignedWorker.name}` : 'Not yet assigned'}
            </Text>
          </View>
        </View>

        {/* Status timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status</Text>
          {STATUS_STEPS.map((step, i) => {
            const done = i <= reachedIndex;
            return (
              <View key={step.key} style={styles.step}>
                <View style={styles.stepRail}>
                  {done ? <CheckCircle size={20} color={colors.primary} /> : <Circle size={20} color={colors.border} />}
                  {i < STATUS_STEPS.length - 1 && (
                    <View style={[styles.stepLine, { backgroundColor: i < reachedIndex ? colors.primary : colors.border }]} />
                  )}
                </View>
                <View style={styles.stepBody}>
                  <Text style={[styles.stepLabel, !done && styles.muted]}>{step.label}</Text>
                  {done && stepTime[step.key] ? <Text style={styles.stepTime}>{formatDate(stepTime[step.key])}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* Worker actions */}
        {isAssignedWorker && (complaint.status === 'assigned' || complaint.status === 'in_progress') && (
          <View style={styles.section}>
            <TouchableOpacity
              style={[styles.primaryButton, busy && styles.disabled]}
              disabled={busy}
              onPress={() => updateStatus(complaint.status === 'assigned' ? 'in_progress' : 'resolved')}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {complaint.status === 'assigned' ? 'Start work' : 'Mark resolved'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Citizen review */}
        {canReview && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Rate the cleanup</Text>
            <Text style={styles.muted}>How well was the garbage cleared?</Text>
            <StarRating value={rating} onChange={setRating} />
            <TextInput
              style={styles.input}
              placeholder="Tell us what you thought… (optional)"
              placeholderTextColor={colors.textMuted}
              multiline
              value={comment}
              onChangeText={setComment}
            />
            <TouchableOpacity style={[styles.primaryButton, busy && styles.disabled]} disabled={busy} onPress={submitReview}>
              {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryButtonText}>Submit review</Text>}
            </TouchableOpacity>
          </View>
        )}

        {review && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Citizen review</Text>
            {thanks && <Text style={styles.thanks}>Thank you for your feedback!</Text>}
            <StarRating value={review.rating} size={24} />
            {review.comment ? <Text style={styles.rowText}>{review.comment}</Text> : null}
            {complaint.rewardPoints ? (
              <View style={styles.reward}>
                <Award size={16} color={colors.primary} />
                <Text style={styles.rewardText}>The team earned {complaint.rewardPoints} points for this cleanup.</Text>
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
  headerTitle: { color: colors.white, fontSize: 18, fontWeight: '700' },
  stripe: { height: 6 },
  hero: { backgroundColor: colors.surface, padding: 16, gap: 8 },
  title: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  badges: { flexDirection: 'row', gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  statusBadge: { backgroundColor: colors.surface3 },
  statusBadgeText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  sla: { fontSize: 12, color: colors.textMuted },
  description: { fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  section: {
    backgroundColor: colors.surface,
    marginTop: 12,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 10,
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rowText: { flex: 1, fontSize: 15, color: colors.textPrimary },
  muted: { fontSize: 14, color: colors.textMuted },
  linkButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  linkText: { fontSize: 15, fontWeight: '600', color: colors.primary },
  photos: { gap: 8 },
  photo: { width: 120, height: 120, borderRadius: 10, backgroundColor: colors.surface3 },
  step: { flexDirection: 'row', gap: 12 },
  stepRail: { alignItems: 'center' },
  stepLine: { width: 2, flex: 1, minHeight: 16 },
  stepBody: { paddingBottom: 12 },
  stepLabel: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  stepTime: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  stars: { flexDirection: 'row', gap: 8 },
  input: {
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
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  errorText: { fontSize: 14, color: colors.critical, textAlign: 'center' },
  actionError: { marginTop: 12, marginHorizontal: 16 },
  thanks: { fontSize: 15, fontWeight: '600', color: colors.success },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rewardText: { flex: 1, fontSize: 14, color: colors.primary, fontWeight: '600' },
});

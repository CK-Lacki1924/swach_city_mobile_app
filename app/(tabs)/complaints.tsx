import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Clock, ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { dateLocale } from '../../lib/i18n';
import { api, extractErrorMessage } from '../../lib/api';
import { colors } from '../../lib/colors';
import { useSession } from '../../lib/session';
import ReportFab from '../../components/ReportFab';
import { PriorityBadge, StatusChip, priorityColor } from '../../components/ui';
import SlaBadge from '../../components/SlaBadge';
import { SlaState } from '../../lib/sla';
import { Fonts } from '../../theme';

interface Complaint {
  id: string;
  title: string;
  description: string;
  address: string;
  priority: string;
  status: string;
  createdAt: string;
  dueAt?: string | null;
  slaStatus?: SlaState | null;
  citizen?: { id: string; name: string; email: string };
}

const PAGE_SIZE = 20;

export default function ComplaintsScreen() {
  const router = useRouter();
  const { user } = useSession();
  const { t, i18n } = useTranslation('common');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // page 1 replaces the list; later pages are appended (infinite scroll)
  const fetchComplaints = useCallback(async (pageToLoad = 1) => {
    setError('');
    try {
      const res = await api.get('/complaints', { params: { page: pageToLoad, limit: PAGE_SIZE } });
      const data = res.data.data;
      setComplaints((prev) => (pageToLoad === 1 ? data.complaints : [...prev, ...data.complaints]));
      setPage(data.page);
      setPages(data.pages);
    } catch (err) {
      setError(extractErrorMessage(err, t('errors.complaints')));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  // Reload whenever the tab is shown again (e.g. after updating a complaint)
  useFocusEffect(
    useCallback(() => {
      fetchComplaints(1);
    }, [fetchComplaints])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchComplaints(1);
  };

  const onEndReached = () => {
    if (!loading && page < pages) fetchComplaints(page + 1);
  };

  // Spec F4 ComplaintCard: priority accent bar, badges, address, title, time · citizen
  const renderItem = ({ item }: { item: Complaint }) => (
    <TouchableOpacity
      style={[styles.complaintCard, { borderLeftColor: priorityColor(item.priority) }]}
      onPress={() => router.push(`/complaint/${item.id}`)}
    >
      <View style={styles.complaintHeader}>
        <PriorityBadge level={item.priority} />
        <StatusChip status={item.status} />
      </View>
      <SlaBadge complaint={item} />
      <Text style={styles.complaintAddress}>{item.address}</Text>
      <Text style={styles.complaintTitle}>{item.title}</Text>
      <View style={styles.complaintMeta}>
        <Clock size={14} color={colors.textMuted} />
        <Text style={styles.complaintTime}>
          {new Date(item.createdAt).toLocaleDateString(dateLocale(i18n.language))}
          {item.citizen?.name ? ` · ${item.citizen.name}` : ''}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={complaints}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          loading || error ? undefined : (
            <View style={styles.emptyContainer}>
              <ShieldCheck size={48} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>{t('list.emptyTitle')}</Text>
              <Text style={styles.emptySubtitle}>{t('list.emptySubtitle')}</Text>
            </View>
          )
        }
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
      />

      {loading && complaints.length === 0 && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>{t('loadingScreen.complaints')}</Text>
        </View>
      )}

      {user?.role === 'citizen' && <ReportFab />}

      {error && complaints.length === 0 && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => { setLoading(true); fetchComplaints(1); }}>
            <Text style={styles.retryText}>{t('actions.retry')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface2,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    paddingBottom: 90,
  },
  // Spec F4: white card, 4px priority accent on the left, radius md, shadow sm
  complaintCard: {
    backgroundColor: colors.white,
    borderRadius: 10,
    borderLeftWidth: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  complaintHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  complaintAddress: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  complaintTitle: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  complaintMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  complaintTime: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12,
    color: colors.textMuted,
    marginLeft: 6,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontFamily: Fonts.bodyRegular,
    marginTop: 12,
    fontSize: 15,
    color: colors.textSecondary,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 60,
  },
  errorTitle: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 16,
    color: colors.critical,
    marginBottom: 12,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: {
    color: colors.white,
    fontFamily: Fonts.bodySemiBold,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    color: colors.textPrimary,
    marginTop: 12,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 14,
    color: colors.textSecondary,
  },
});

import { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin, FileText, Users, ShieldCheck, AlertTriangle, ChevronRight } from 'lucide-react-native';
import { api, extractErrorMessage } from '../../lib/api';
import { colors } from '../../lib/colors';
import { useSession } from '../../lib/session';
import ReportFab from '../../components/ReportFab';

interface RecentComplaint {
  id: string;
  title: string;
  address: string;
  priority: string;
  status: string;
  createdAt: string;
}

interface DashboardStats {
  totalComplaints: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  resolutionRate: number;
  avgRating: number;
  resolvedToday: number;
  weeklyTrend: { date: string; count: number }[];
  recentComplaints: RecentComplaint[];
}

const PRIORITY_COLORS: Record<string, string> = {
  critical: '#C0392B',
  high: '#D35400',
  medium: '#B7950B',
  low: '#1E8449',
};

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useSession();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    setError('');
    try {
      const since = new Date();
      since.setHours(0, 0, 0, 0);
      const res = await api.get('/dashboard/stats', { params: { since: since.toISOString() } });
      setStats(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard statistics.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStats();
  }, [fetchStats]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const isCitizen = user?.role === 'citizen';
  const byStatus = stats?.byStatus ?? {};
  const statCards = [
    { label: isCitizen ? 'My reports' : 'Total reports', value: stats?.totalComplaints ?? 0, icon: FileText, color: colors.primary },
    { label: 'Pending', value: byStatus.pending ?? 0, icon: AlertTriangle, color: '#D35400' },
    { label: 'Resolved', value: (byStatus.resolved ?? 0) + (byStatus.reviewed ?? 0), icon: ShieldCheck, color: '#1E8449' },
    { label: 'Resolution rate', value: `${Math.round(stats?.resolutionRate ?? 0)}%`, icon: ShieldCheck, color: colors.primary },
  ];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading dashboard…</Text>
      </View>
    );
  }

  if (error && !stats) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Failed to load dashboard</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => { setLoading(true); fetchStats(); }}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const recent = stats?.recentComplaints ?? [];

  return (
    <View style={styles.screen}>
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>Hello{user?.name ? `, ${user.name.split(' ')[0]}` : ''} 👋</Text>
        <Text style={styles.subtitle}>Overview of city cleanliness reports</Text>
      </View>

      <View style={styles.statsGrid}>
        {statCards.map((stat) => (
          <View key={stat.label} style={styles.statCard}>
            <stat.icon size={22} color={stat.color} />
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Resolved today</Text>
          <Text style={styles.summaryValue}>{stats?.resolvedToday ?? 0}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Average rating</Text>
          <Text style={styles.summaryValue}>{(stats?.avgRating ?? 0).toFixed(1)} / 5</Text>
        </View>
        <View style={[styles.summaryRow, styles.summaryRowLast]}>
          <Text style={styles.summaryLabel}>By priority</Text>
          <Text style={styles.summaryValue}>
            {['critical', 'high', 'medium', 'low']
              .map((p) => `${p[0].toUpperCase()}${p.slice(1)} ${stats?.byPriority?.[p] ?? 0}`)
              .join(' · ')}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick actions</Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/map')}>
            <MapPin size={24} color={colors.primary} />
            <Text style={styles.actionLabel}>View map</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/complaints')}>
            <FileText size={24} color={colors.primary} />
            <Text style={styles.actionLabel}>{isCitizen ? 'My complaints' : 'Complaints'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/teams')}>
            <Users size={24} color={colors.primary} />
            <Text style={styles.actionLabel}>Teams</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent reports</Text>
        {recent.length === 0 ? (
          <Text style={styles.emptyText}>No reports yet.</Text>
        ) : (
          <View style={styles.activityList}>
            {recent.slice(0, 5).map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.recentItem, { borderLeftColor: PRIORITY_COLORS[c.priority] || colors.border }]}
                onPress={() => router.push(`/complaint/${c.id}`)}
              >
                <View style={styles.recentText}>
                  <Text style={styles.recentTitle} numberOfLines={1}>{c.title}</Text>
                  <Text style={styles.recentMeta} numberOfLines={1}>
                    {c.address} · {c.status.replace('_', ' ')}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
    {isCitizen && <ReportFab />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  // Room for the floating + Report button
  scrollContent: {
    paddingBottom: 96,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.surface2,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: colors.surface2,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    color: colors.white,
    fontWeight: '600',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  statCard: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 10,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginHorizontal: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  summaryRowLast: {
    borderBottomWidth: 0,
  },
  summaryLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  summaryValue: {
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  section: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionCard: {
    flex: 1,
    minHeight: 44,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    gap: 8,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  activityList: {
    gap: 10,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 10,
    borderLeftWidth: 4,
    gap: 8,
  },
  recentText: {
    flex: 1,
  },
  recentTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  recentMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
});

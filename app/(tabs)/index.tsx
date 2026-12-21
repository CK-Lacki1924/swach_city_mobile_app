import { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin, FileText, Users, CheckCircle, TrendingUp, Clock, ChevronRight, ShieldAlert } from 'lucide-react-native';
import { api, extractErrorMessage } from '../../lib/api';
import { colors } from '../../lib/colors';
import { Colors, Fonts } from '../../theme';
import { useSession } from '../../lib/session';
import { useTranslation } from 'react-i18next';
import ReportFab from '../../components/ReportFab';
import NeighbourhoodHero from '../../components/NeighbourhoodHero';
import AwarenessTicker from '../../components/AwarenessTicker';
import TilePattern, { type TileVariant } from '../../components/TilePattern';
import { priorityColor } from '../../components/ui';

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

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useSession();
  const { t } = useTranslation('common');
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
      setError(extractErrorMessage(err, t('errors.dashboard')));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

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
  const statCards: { label: string; value: number | string; icon: typeof FileText; color: string; bg: string; variant: TileVariant }[] = [
    {
      label: isCitizen ? t('home.myReports') : t('home.totalReports'),
      value: stats?.totalComplaints ?? 0,
      icon: FileText,
      color: Colors.statusAssigned,
      bg: '#EAF2FA',
      variant: 'reports',
    },
    { label: t('home.pending'), value: byStatus.pending ?? 0, icon: Clock, color: Colors.high, bg: Colors.highBg, variant: 'pending' },
    {
      label: t('home.resolved'),
      value: (byStatus.resolved ?? 0) + (byStatus.reviewed ?? 0),
      icon: CheckCircle,
      color: Colors.low,
      bg: Colors.lowBg,
      variant: 'resolved',
    },
    {
      label: t('home.resolutionRate'),
      value: `${Math.round(stats?.resolutionRate ?? 0)}%`,
      icon: TrendingUp,
      color: Colors.statusReviewed,
      bg: '#F4ECF7',
      variant: 'rate',
    },
  ];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>{t('loadingScreen.dashboard')}</Text>
      </View>
    );
  }

  if (error && !stats) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>{t('home.loadFailed')}</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => { setLoading(true); fetchStats(); }}>
          <Text style={styles.retryText}>{t('actions.retry')}</Text>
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
      <NeighbourhoodHero
        greeting={user?.name ? t('home.hello', { name: user.name.split(' ')[0] }) : t('home.helloNoName')}
        subtitle={t('home.subtitle')}
      />
      <AwarenessTicker />

      {/* E-04: report someone breaking garbage rules (the green "+ Report" button is for problems) */}
      {isCitizen && (
        <TouchableOpacity testID="home-report-violation" style={styles.violationCard} onPress={() => router.push('/violation')} activeOpacity={0.85}>
          <TilePattern variant="alert" color={Colors.high} corner="midRight" band />
          <View style={styles.violationIcon}>
            <ShieldAlert size={22} color={Colors.high} />
          </View>
          <View style={styles.violationText}>
            <Text style={styles.violationTitle}>{t('violations:cta.title')}</Text>
            <Text style={styles.violationSub}>{t('violations:cta.text')}</Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} />
        </TouchableOpacity>
      )}

      <View style={styles.statsGrid}>
        {statCards.map((stat) => (
          <View key={stat.label} style={styles.statCard}>
            <TilePattern variant={stat.variant} color={stat.color} />
            <View style={[styles.statIcon, { backgroundColor: stat.bg }]}>
              <stat.icon size={20} color={stat.color} />
            </View>
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.summaryCard}>
        <TilePattern variant="summary" color={colors.primary} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>{t('home.resolvedToday')}</Text>
          <Text style={styles.summaryValue}>{stats?.resolvedToday ?? 0}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>{t('home.avgRating')}</Text>
          <Text style={styles.summaryValue}>{t('home.ratingValue', { rating: (stats?.avgRating ?? 0).toFixed(1) })}</Text>
        </View>
        <View style={[styles.summaryRow, styles.summaryRowLast]}>
          <Text style={styles.summaryLabel}>{t('home.byPriority')}</Text>
          <Text style={styles.summaryValue}>
            {['critical', 'high', 'medium', 'low']
              .map((p) => `${t(`priority.${p}`)} ${stats?.byPriority?.[p] ?? 0}`)
              .join(' · ')}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('home.quickActions')}</Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.navigate('/map')}>
            <TilePattern variant="map" color={colors.primary} corner="topRight" />
            <MapPin size={24} color={colors.primary} />
            <Text style={styles.actionLabel}>{t('home.viewMap')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.navigate('/complaints')}>
            <TilePattern variant="list" color={Colors.statusAssigned} corner="topRight" />
            <FileText size={24} color={colors.primary} />
            <Text style={styles.actionLabel}>{isCitizen ? t('home.myComplaints') : t('home.complaints')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.navigate('/teams')}>
            <TilePattern variant="teams" color={Colors.statusReviewed} corner="topRight" />
            <Users size={24} color={colors.primary} />
            <Text style={styles.actionLabel}>{t('home.teams')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('home.recent')}</Text>
        {recent.length === 0 ? (
          <Text style={styles.emptyText}>{t('home.noReports')}</Text>
        ) : (
          <View style={styles.activityList}>
            {recent.slice(0, 5).map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.recentItem, { borderLeftColor: priorityColor(c.priority) }]}
                onPress={() => router.push(`/complaint/${c.id}`)}
              >
                <View style={styles.recentText}>
                  <Text style={styles.recentTitle} numberOfLines={1}>{c.title}</Text>
                  <Text style={styles.recentMeta} numberOfLines={1}>
                    {c.address} · {t(`status.${c.status}`)}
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
    fontFamily: Fonts.bodyRegular,
    marginTop: 12,
    fontSize: 15,
    color: colors.textSecondary,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: colors.surface2,
  },
  errorTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    color: colors.textPrimary,
    marginBottom: 8,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  errorMessage: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 20,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    color: colors.white,
    fontFamily: Fonts.bodySemiBold,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  statCard: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    gap: 4,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statValue: {
    fontFamily: Fonts.displayBold,
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: 4,
  },
  statLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginHorizontal: 20,
    marginBottom: 20,
    overflow: 'hidden',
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
    fontFamily: Fonts.bodyRegular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontFamily: Fonts.bodySemiBold,
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 14,
    color: colors.textPrimary,
  },
  section: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 17,
    color: colors.textPrimary,
    marginBottom: 12,
  },
  violationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 4,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#F5CBA7',
    overflow: 'hidden',
  },
  violationIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.highBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  violationText: { flex: 1 },
  violationTitle: { fontFamily: Fonts.bodySemiBold, fontSize: 15, color: colors.textPrimary },
  violationSub: { fontFamily: Fonts.bodyRegular, fontSize: 12, lineHeight: 17, color: colors.textSecondary, marginTop: 2 },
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
    overflow: 'hidden',
  },
  actionLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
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
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  recentMeta: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  emptyText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 14,
    color: colors.textSecondary,
  },
});

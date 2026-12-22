import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ShieldAlert, Trophy } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { api, assetUrl, extractErrorMessage } from '../lib/api';
import { Colors, Fonts, Shadows } from '../theme';
import { offenceName, rupees, type Violation } from '../lib/violations';

// E-04: the citizen's own violation reports, their status and the points they earned

const STATUS_STYLE = {
  pending: { color: Colors.statusPending, bg: Colors.surface3 },
  confirmed: { color: Colors.low, bg: Colors.lowBg },
  rejected: { color: Colors.critical, bg: Colors.criticalBg },
} as const;

export default function MyViolationsScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation('violations');
  const [items, setItems] = useState<Violation[] | null>(null);
  const [points, setPoints] = useState(0);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/violations', { params: { limit: 100 } });
      setItems(res.data.data.violations);
      setPoints(res.data.data.pointsEarned || 0);
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, t('loadFailed')));
      setItems((v) => v ?? []);
    } finally {
      setRefreshing(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (items === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  const confirmed = items.filter((v) => v.status === 'confirmed').length;
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language === 'en' ? 'en-IN' : i18n.language, { day: 'numeric', month: 'short' });

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(v) => v.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
          colors={[Colors.primary]}
        />
      }
      ListHeaderComponent={
        <View style={styles.headerWrap}>
          <View style={styles.summary}>
            <Trophy size={28} color="#FFFFFF" />
            <View style={styles.flex}>
              <Text style={styles.summaryPoints}>{t('list.points', { count: points })}</Text>
              <Text style={styles.summaryText}>{t('list.summary', { count: items.length, confirmed })}</Text>
            </View>
          </View>
          <TouchableOpacity testID="violations-new" style={styles.newButton} onPress={() => router.push('/violation')}>
            <ShieldAlert size={18} color={Colors.primary} />
            <Text style={styles.newText}>{t('cta.title')}</Text>
          </TouchableOpacity>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>{t('list.empty')}</Text>}
      renderItem={({ item: v }) => {
        const s = STATUS_STYLE[v.status];
        const who = v.offenderDetail || t(`offender.${v.offenderType}`);
        return (
          <View style={styles.item}>
            {v.imageUrls[0] ? <Image source={{ uri: assetUrl(v.imageUrls[0]) }} style={styles.thumb} /> : <View style={styles.thumb} />}
            <View style={styles.flex}>
              <Text style={styles.title} numberOfLines={1}>
                {offenceName(t, v.fineType)}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {who} · {date(v.createdAt)}
              </Text>
              <View style={styles.row}>
                <View style={[styles.badge, { backgroundColor: s.bg }]}>
                  <Text style={[styles.badgeText, { color: s.color }]}>{t(`status.${v.status}`)}</Text>
                </View>
                {v.status === 'confirmed' && v.rewardPoints ? <Text style={styles.earned}>+{v.rewardPoints}</Text> : null}
              </View>
              {v.status === 'confirmed' && v.fineStatus !== 'none' && v.fineAmount ? (
                <Text style={styles.meta}>{t(`list.fine.${v.fineStatus}`, { amount: rupees(v.fineAmount) })}</Text>
              ) : null}
              {v.status === 'rejected' && v.reviewNote ? (
                <Text style={styles.meta}>{t('list.reason', { reason: v.reviewNote })}</Text>
              ) : null}
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface2 },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface2 },
  flex: { flex: 1 },
  headerWrap: { gap: 10, marginBottom: 4 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    ...Shadows.md,
  },
  summaryPoints: { fontFamily: Fonts.displayBold, fontSize: 22, color: '#FFFFFF' },
  summaryText: { fontFamily: Fonts.bodyRegular, fontSize: 13, color: '#D7EEDF', marginTop: 2 },
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  newText: { fontFamily: Fonts.bodySemiBold, fontSize: 15, color: Colors.primary },
  error: { fontFamily: Fonts.bodyRegular, fontSize: 14, color: Colors.critical },
  empty: { fontFamily: Fonts.bodyRegular, fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginTop: 24 },
  item: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 10, backgroundColor: Colors.surface },
  thumb: { width: 64, height: 64, borderRadius: 8, backgroundColor: Colors.surface3 },
  title: { fontFamily: Fonts.bodySemiBold, fontSize: 15, color: Colors.textPrimary },
  meta: { fontFamily: Fonts.bodyRegular, fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontFamily: Fonts.bodySemiBold, fontSize: 12 },
  earned: { fontFamily: Fonts.bodySemiBold, fontSize: 13, color: Colors.low },
});

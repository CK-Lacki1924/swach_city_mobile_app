import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import { api, extractErrorMessage } from '../../lib/api';
import { colors } from '../../lib/colors';
import { Fonts } from '../../theme';
import { useTranslation } from 'react-i18next';
import { priorityColor } from '../../components/ui';

interface MapComplaint {
  id: string;
  title: string;
  address: string;
  latitude: number;
  longitude: number;
  priority: string;
  status: string;
}

// Bengaluru
const initialRegion = {
  latitude: 12.9716,
  longitude: 77.5946,
  latitudeDelta: 0.15,
  longitudeDelta: 0.15,
};

export default function MapScreen() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const [complaints, setComplaints] = useState<MapComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMap = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/dashboard/map');
      setComplaints(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, t('errors.map')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Reload whenever the tab is shown, so new reports appear
  useFocusEffect(
    useCallback(() => {
      fetchMap();
    }, [fetchMap])
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <MapView style={styles.map} initialRegion={initialRegion} />
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>{t('loadingScreen.map')}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView style={styles.map} initialRegion={initialRegion}>
        {complaints.map((c) => (
          <Marker
            key={c.id}
            coordinate={{ latitude: c.latitude, longitude: c.longitude }}
            title={c.title}
            description={c.address}
            pinColor={priorityColor(c.priority)}
            onCalloutPress={() => router.push(`/complaint/${c.id}`)}
          />
        ))}
      </MapView>

      <View style={styles.legend}>
        <Text style={styles.legendTitle}>{t('map.legend')}</Text>
        <View style={styles.legendRow}>
          {['critical', 'high', 'medium', 'low'].map((p) => (
            <View key={p} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: priorityColor(p) }]} />
              <Text style={styles.legendLabel}>{t(`priority.${p}`)}</Text>
            </View>
          ))}
        </View>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchMap}>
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
  map: {
    ...(StyleSheet.absoluteFill as any),
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.8)',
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
  legend: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  legendTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: colors.textPrimary,
  },
  errorBanner: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.criticalBg,
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.critical,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    zIndex: 10,
  },
  errorText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 13,
    color: colors.critical,
    flex: 1,
  },
  retryButton: {
    marginLeft: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.critical,
    borderRadius: 6,
  },
  retryText: {
    fontFamily: Fonts.bodySemiBold,
    color: colors.white,
    fontSize: 12,
  },
});

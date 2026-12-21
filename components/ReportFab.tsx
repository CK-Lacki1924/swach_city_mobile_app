import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Fonts, Shadows, BorderRadius, Spacing } from '../theme';

// Spec F2/F3 FloatingActionButton: green, 56px high, bottom-right, springs in on mount.
// Opens the report wizard (citizens only — callers decide whether to render it).
export default function ReportFab() {
  const router = useRouter();
  const { t } = useTranslation('common');
  // Created once; useState avoids reading a ref during render
  const [scale] = useState(() => new Animated.Value(0.6));

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }).start();
  }, [scale]);

  return (
    <Animated.View style={[styles.wrap, { transform: [{ scale }] }]}>
      <Pressable
        testID="report-fab"
        onPress={() => router.navigate('/report')}
        accessibilityRole="button"
        accessibilityLabel={t('nav.report')}
        style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
      >
        <Plus size={24} color="#FFFFFF" />
        <Text style={styles.label}>{t('actions.report')}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    right: Spacing.s5,
    bottom: Spacing.s5,
  },
  fab: {
    height: 56,
    minWidth: 56,
    paddingHorizontal: Spacing.s5,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.s2,
    ...Shadows.lg,
  },
  pressed: {
    backgroundColor: Colors.primaryDark,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: Fonts.bodySemiBold,
  },
});

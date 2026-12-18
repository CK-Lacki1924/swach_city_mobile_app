import { Tabs, useRouter } from 'expo-router';
import { Home, MapPin, List, User, ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Fonts, Shadows } from '../../theme';

// Spec F2: four tabs (Home, Map, Complaints, Profile). "Report" opens from the green
// + button and "Teams" from Profile — both are routes in this group without a tab.
export default function TabsLayout() {
  const { t } = useTranslation('common');
  const insets = useSafeAreaInsets();
  const icon = (Icon: typeof Home) =>
    function TabIcon({ focused }: { focused: boolean }) {
      return <Icon size={24} color={focused ? Colors.primary : Colors.textMuted} />;
    };

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: Colors.primary },
        headerTitleStyle: { color: '#FFFFFF', fontFamily: Fonts.displaySemiBold, fontSize: 18 },
        headerTintColor: '#FFFFFF',
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: { fontFamily: Fonts.bodyMedium, fontSize: 12 },
        // 64px bar plus the phone's gesture/navigation-bar inset
        tabBarStyle: [styles.tabBar, { height: 64 + insets.bottom, paddingBottom: 8 + insets.bottom }],
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('nav.home'), tabBarIcon: icon(Home) }} />
      <Tabs.Screen name="map" options={{ title: t('nav.map'), tabBarIcon: icon(MapPin) }} />
      <Tabs.Screen name="complaints" options={{ title: t('nav.complaints'), tabBarIcon: icon(List) }} />
      <Tabs.Screen name="profile" options={{ title: t('nav.profile'), tabBarIcon: icon(User) }} />
      {/* Reached from the + button / Profile, not from the tab bar */}
      <Tabs.Screen name="report" options={{ title: t('nav.report'), href: null, headerLeft: () => <BackButton /> }} />
      <Tabs.Screen name="teams" options={{ title: t('nav.teams'), href: null, headerLeft: () => <BackButton /> }} />
    </Tabs>
  );
}

function BackButton() {
  const router = useRouter();
  const { t } = useTranslation('common');
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityRole="button"
      accessibilityLabel={t('nav.back')}
      hitSlop={8}
      style={styles.back}
    >
      <ArrowLeft size={22} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Spec A8: white bar, 64px, shadow-lg on the top edge
  tabBar: {
    paddingTop: 6,
    backgroundColor: Colors.surface,
    borderTopWidth: 0,
    ...Shadows.lg,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
});

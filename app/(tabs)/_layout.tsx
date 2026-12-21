import { Tabs } from 'expo-router';
import { Home, MapPin, List, User } from 'lucide-react-native';
import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { greenHeader } from '../../components/HeaderTitle';
import { Colors, Fonts, Shadows } from '../../theme';

// Spec F2: four tabs (Home, Map, Complaints, Profile). "Report" (green + button) and "Teams"
// (Profile / Home) are screens on the root stack, opened on top of the tabs: Expo Router now
// redirects a tab hidden with `href: null` to the first tab, so they can't live here.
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
        ...greenHeader,
        // Own <Text> for the same reason as the header title (MIUI cut "Map" to "M…")
        tabBarLabel: ({ focused, children }) => (
          <Text style={[styles.tabLabel, { color: focused ? Colors.primary : Colors.textMuted }]}>{children}</Text>
        ),
        // 64px bar plus the phone's gesture/navigation-bar inset
        tabBarStyle: [styles.tabBar, { height: 64 + insets.bottom, paddingBottom: 8 + insets.bottom }],
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('nav.home'), tabBarIcon: icon(Home), tabBarButtonTestID: 'tab-home' }} />
      <Tabs.Screen name="map" options={{ title: t('nav.map'), tabBarIcon: icon(MapPin), tabBarButtonTestID: 'tab-map' }} />
      <Tabs.Screen name="complaints" options={{ title: t('nav.complaints'), tabBarIcon: icon(List), tabBarButtonTestID: 'tab-complaints' }} />
      <Tabs.Screen name="profile" options={{ title: t('nav.profile'), tabBarIcon: icon(User), tabBarButtonTestID: 'tab-profile' }} />
    </Tabs>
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
  // Full width of the tab button: MIUI sometimes measures the word too narrow and cuts the last
  // letter ("Hom", "Profil") when the label is sized to its text
  tabLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
});

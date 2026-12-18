import { Tabs } from 'expo-router';
import { Home, MapPin, FileText, Users, AlertTriangle } from 'lucide-react-native';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { colors } from '../../lib/colors';
import { signOut, useSession } from '../../lib/session';

export default function TabsLayout() {
  const { user } = useSession();
  // Only citizens can file complaints (the API returns 403 for other roles)
  const canReport = user?.role === 'citizen';

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTitleStyle: {
          color: colors.white,
          fontWeight: '700',
          fontSize: 18,
        },
        headerTintColor: colors.white,
        headerRight: () => <SignOutButton />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <Home size={24} color={focused ? colors.primary : colors.textMuted} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <MapPin size={24} color={focused ? colors.primary : colors.textMuted} />
          ),
        }}
      />
      <Tabs.Screen
        name="complaints"
        options={{
          title: 'Complaints',
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <FileText size={24} color={focused ? colors.primary : colors.textMuted} />
          ),
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: 'Report',
          href: canReport ? undefined : null,
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <AlertTriangle size={24} color={focused ? colors.primary : colors.textMuted} />
          ),
        }}
      />
      <Tabs.Screen
        name="teams"
        options={{
          title: 'Teams',
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <Users size={24} color={focused ? colors.primary : colors.textMuted} />
          ),
        }}
      />
    </Tabs>
  );
}

function SignOutButton() {
  return (
    <TouchableOpacity
      onPress={signOut}
      style={styles.signOutButton}
    >
      <Text style={styles.signOutText}>Logout</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  signOutButton: {
    marginRight: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 8,
  },
  signOutText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
});

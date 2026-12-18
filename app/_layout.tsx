import { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, StyleSheet } from 'react-native';
import { Slot, useRouter } from 'expo-router';
import { getToken } from '../lib/auth';
// Registers the sign-out-on-401 handler used by lib/api
import '../lib/session';

export default function RootLayout() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  // <Slot /> is always rendered so the navigator is mounted before we redirect;
  // the loading view is drawn on top of it while the stored token is checked.
  useEffect(() => {
    let mounted = true;
    (async () => {
      const token = await getToken();
      if (!mounted) return;
      if (!token) {
        router.replace('/auth/login');
      } else {
        (globalThis as any).__mobileToken = token;
      }
      setChecking(false);
    })();
    return () => {
      mounted = false;
    };
  }, [router]);

  return (
    <View style={styles.root}>
      <Slot />
      {checking && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color="#1B6B3A" />
          <Text style={styles.text}>Loading…</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  text: {
    marginTop: 12,
    fontSize: 15,
    color: '#6B7280',
  },
});

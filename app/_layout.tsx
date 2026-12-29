import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Image, View, Text, StyleSheet } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useFonts } from 'expo-font';
// Import each weight from its own path: the packages' main entry bundles every weight (~10 MB)
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2/800ExtraBold';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { useTranslation } from 'react-i18next';
import { getToken } from '../lib/auth';
import { greenHeader } from '../components/HeaderTitle';
import IntroAnimation, { LAUNCH_BG } from '../components/IntroAnimation';
import { getShowIntro, markIntroFinished } from '../lib/intro';
import { useOpenNotificationTaps } from '../lib/push';
// Registers the sign-out-on-401 handler used by lib/api
import '../lib/session';
// Initialises translations before any screen renders
import '../lib/i18n';
import { Colors, Typography, Spacing } from '../theme';

const SPLASH_MIN_MS = 1500;
const logo = require('../logos/swach_app_logo.png');

export default function RootLayout() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const [checking, setChecking] = useState(true);
  const [minTimeDone, setMinTimeDone] = useState(false);
  // E-01 intro: null while the setting is read; skipped when the OS asks for reduced motion
  const [playIntro, setPlayIntro] = useState<boolean | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  const [fontsLoaded, fontError] = useFonts({
    Poppins_600SemiBold,
    Poppins_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Baloo2_800ExtraBold,
  });

  // Keep the splash visible briefly so it doesn't just flash
  useEffect(() => {
    const timer = setTimeout(() => setMinTimeDone(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    Promise.all([getShowIntro(), AccessibilityInfo.isReduceMotionEnabled().catch(() => false)]).then(([show, reduceMotion]) =>
      setPlayIntro(show && !reduceMotion),
    );
  }, []);

  // The navigator is always rendered so it is mounted before we redirect;
  // the splash is drawn on top of it while the stored token is checked.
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

  // Fonts failing to load shouldn't block the app; it falls back to the system font
  const fontsReady = fontsLoaded || !!fontError;
  const ready = !checking && minTimeDone && fontsReady;
  // The intro starts once fonts and the setting are loaded and plays to the end (or Skip);
  // the static splash covers the moments before it and any wait after it
  const showIntro = playIntro === true && fontsReady && !introDone;
  // Until we know whether the intro plays (and its fonts are in), cover the screen with the
  // launch green — the colour of the native splash — rather than flashing the static splash
  const waitingForIntro = !introDone && (playIntro === null || (playIntro === true && !fontsReady));
  const showSplash = !showIntro && !waitingForIntro && !ready;

  // The app is on screen: let Home start its street animation
  const onScreen = !showIntro && !showSplash && !waitingForIntro;
  useEffect(() => {
    if (onScreen) markIntroFinished();
  }, [onScreen]);

  // A tapped "work assigned" notification opens that complaint
  useOpenNotificationTaps(onScreen);

  return (
    <View style={styles.root}>
      {/* Tabs, sign-in and complaint detail draw their own headers; Report and Teams open
          on top of the tabs with the green header and a back arrow */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="report" options={{ headerShown: true, ...greenHeader, title: t('nav.report') }} />
        <Stack.Screen name="teams" options={{ headerShown: true, ...greenHeader, title: t('nav.teams') }} />
        <Stack.Screen name="violation" options={{ headerShown: true, ...greenHeader, title: t('violations:screenTitle') }} />
        <Stack.Screen name="violations" options={{ headerShown: true, ...greenHeader, title: t('violations:myReports') }} />
      </Stack>
      {waitingForIntro && <View style={[StyleSheet.absoluteFill, { backgroundColor: LAUNCH_BG }]} />}
      {showIntro && <IntroAnimation onDone={finishIntro} />}
      {showSplash && (
        <View style={styles.splash}>
          <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text style={[styles.name, fontsLoaded && styles.nameFont]}>{t('app.name')}</Text>
          <Text style={[styles.tagline, fontsLoaded && styles.taglineFont]}>{t('app.tagline')}</Text>
          <ActivityIndicator style={styles.spinner} color={Colors.primary} />
          <Text style={styles.version}>{t('app.version', { version: Constants.expoConfig?.version ?? '' })}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  // Spec F3 SplashScreen: white background, centred logo, tagline, version at the bottom
  splash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.s6,
  },
  logo: {
    width: 160,
    height: 160,
    marginBottom: Spacing.s4,
  },
  name: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.primary,
  },
  nameFont: {
    fontFamily: Typography.display.fontFamily,
    fontWeight: 'normal',
  },
  tagline: {
    marginTop: Spacing.s1,
    fontSize: 15,
    color: Colors.textSecondary,
  },
  taglineFont: {
    fontFamily: Typography.body.fontFamily,
  },
  spinner: {
    marginTop: Spacing.s6,
  },
  version: {
    position: 'absolute',
    bottom: Spacing.s10,
    fontSize: 11,
    color: Colors.textMuted,
  },
});

import { ReactNode } from 'react';
import { Animated, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Spacing } from '../theme';
import AuthBackdrop, { AUTH_BG } from './brand/AuthBackdrop';
import { useReduceMotion, useSwing } from './illustrations/motion';

const LOGO = require('../assets/brand/logo-mark.webp');

// Shared layout for the sign-in screens: green backdrop (AuthBackdrop), the Swach City logo (same
// as the website and app icon) floating in a glowing tile, and the form on a frosted card.
// `icon` (e.g. a key on Forgot password) shows as a small badge on the logo.
export default function AuthScreen({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation('common');
  const float = useSwing(4200, { paused: useReduceMotion() });
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AuthBackdrop />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Animated.View
            style={[styles.logoWrap, { transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }]}
          >
            <View style={styles.logoHalo} />
            <View style={styles.logoTile}>
              <Image source={LOGO} style={styles.logoImage} accessibilityLabel={t('app.name')} />
            </View>
            {icon ? <View style={styles.badge}>{icon}</View> : null}
          </Animated.View>
          <Text style={styles.appName}>{t('app.name')}</Text>
          <Text style={styles.tagline}>{t('app.tagline')}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          <View style={styles.body}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// "Question? Action" line, or a plain link, under a form
export function AuthLink({ question, action, onPress }: { question?: string; action: string; onPress: () => void }) {
  return (
    <Text style={styles.link}>
      {question ? `${question} ` : ''}
      <Text style={styles.linkAction} onPress={onPress} accessibilityRole="link" suppressHighlighting>
        {action}
      </Text>
    </Text>
  );
}

const TILE = 104;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: AUTH_BG },
  content: { flexGrow: 1, justifyContent: 'center', padding: Spacing.s6 },
  header: { alignItems: 'center', marginBottom: Spacing.s6 },
  logoWrap: { width: TILE, height: TILE, marginBottom: Spacing.s4, alignItems: 'center', justifyContent: 'center' },
  // soft lime ring of light around the tile
  logoHalo: {
    position: 'absolute',
    width: TILE + 28,
    height: TILE + 28,
    borderRadius: (TILE + 28) / 2,
    backgroundColor: 'rgba(155, 219, 60, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(184, 240, 122, 0.35)',
  },
  logoTile: {
    width: TILE,
    height: TILE,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#9BDB3C',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  logoImage: { width: TILE - 14, height: TILE - 14, resizeMode: 'contain' },
  badge: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 12,
  },
  appName: { ...Typography.display, fontSize: 30, lineHeight: 38, color: '#FFFFFF' },
  tagline: { ...Typography.bodySmall, color: 'rgba(232, 255, 214, 0.85)', letterSpacing: 0.4, marginTop: 2 },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 24,
    padding: Spacing.s6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  title: { ...Typography.h1, color: Colors.textPrimary },
  subtitle: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: Spacing.s1 },
  body: { marginTop: Spacing.s5, gap: Spacing.s4 },
  link: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center' },
  linkAction: { color: Colors.primary, fontFamily: Typography.h3.fontFamily },
});

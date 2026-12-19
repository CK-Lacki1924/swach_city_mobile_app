import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react-native';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../theme';

// Shared layout for the sign-in screens (spec F3): brand header + white card (radius lg, shadow md)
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
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.logo}>{icon ?? <ShieldCheck size={32} color="#FFFFFF" />}</View>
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface2 },
  content: { flexGrow: 1, justifyContent: 'center', padding: Spacing.s6 },
  header: { alignItems: 'center', marginBottom: Spacing.s6 },
  logo: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.s3,
  },
  appName: { ...Typography.display, color: Colors.primary },
  tagline: { ...Typography.bodySmall, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.s6,
    ...Shadows.md,
  },
  title: { ...Typography.h1, color: Colors.textPrimary },
  subtitle: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: Spacing.s1 },
  body: { marginTop: Spacing.s5, gap: Spacing.s4 },
  link: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center' },
  linkAction: { color: Colors.primary, fontFamily: Typography.h3.fontFamily },
});

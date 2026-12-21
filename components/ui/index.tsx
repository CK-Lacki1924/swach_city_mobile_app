import { ReactNode, forwardRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputInstance,
  TextInputProps,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  CheckCircle,
  Clock,
  Info,
  Loader,
  Star,
  UserCheck,
} from 'lucide-react-native';
import { Colors, Typography, Spacing, BorderRadius, Fonts } from '../../theme';

// Shared mobile UI components (spec A7). Screens build on these instead of one-off styles.

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  testID,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  testID?: string;
}) {
  const inactive = disabled || loading;
  const solid = variant === 'primary';
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        buttonStyles[variant],
        pressed && !inactive && (solid ? styles.primaryPressed : styles.pressed),
        inactive && styles.inactive,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={solid ? '#FFFFFF' : Colors.primary} />
      ) : (
        <>
          {icon}
          <Text style={[styles.buttonText, buttonTextStyles[variant]]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

// Labelled text field with optional leading icon and error message
export const AppInput = forwardRef<TextInputInstance, TextInputProps & { label: string; icon?: ReactNode; error?: string }>(
  function AppInput({ label, icon, error, style, multiline, ...props }, ref) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.inputWrap, multiline && styles.inputWrapMultiline, !!error && styles.inputError]}>
          {icon}
          <TextInput
            ref={ref}
            style={[styles.input, multiline && styles.inputMultiline, style]}
            placeholderTextColor={Colors.textMuted}
            multiline={multiline}
            accessibilityLabel={label}
            {...props}
          />
        </View>
        {!!error && <Text style={styles.fieldError}>{error}</Text>}
      </View>
    );
  }
);

export function ErrorBanner({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View style={styles.errorBanner} accessibilityRole="alert">
      <AlertCircle size={16} color={Colors.critical} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

const PRIORITY = {
  critical: { color: Colors.critical, bg: Colors.criticalBg, Icon: AlertOctagon },
  high: { color: Colors.high, bg: Colors.highBg, Icon: AlertTriangle },
  medium: { color: Colors.medium, bg: Colors.mediumBg, Icon: AlertCircle },
  low: { color: Colors.low, bg: Colors.lowBg, Icon: Info },
} as const;

export type PriorityLevel = keyof typeof PRIORITY;
export const priorityColor = (level: string) => (PRIORITY[level as PriorityLevel] ?? PRIORITY.medium).color;

export function PriorityBadge({ level }: { level: string }) {
  const { t } = useTranslation('common');
  const key = (level in PRIORITY ? level : 'medium') as PriorityLevel;
  const { color, bg, Icon } = PRIORITY[key];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Icon size={12} color={color} />
      <Text style={[styles.badgeText, { color }]}>{t(`priority.${key}`)}</Text>
    </View>
  );
}

const STATUS = {
  pending: { color: Colors.statusPending, Icon: Clock },
  assigned: { color: Colors.statusAssigned, Icon: UserCheck },
  in_progress: { color: Colors.statusInProgress, Icon: Loader },
  resolved: { color: Colors.statusResolved, Icon: CheckCircle },
  reviewed: { color: Colors.statusReviewed, Icon: Star },
} as const;

export function StatusChip({ status }: { status: string }) {
  const { t } = useTranslation('common');
  const key = (status in STATUS ? status : 'pending') as keyof typeof STATUS;
  const { color, Icon } = STATUS[key];
  return (
    <View style={[styles.badge, styles.chip, { borderColor: color }]}>
      <Icon size={12} color={color} />
      <Text style={[styles.badgeText, { color }]}>{t(`status.${key}`)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.s5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.s2,
  },
  pressed: { opacity: 0.7 },
  primaryPressed: { backgroundColor: Colors.primaryDark },
  inactive: { opacity: 0.6 },
  buttonText: { fontFamily: Fonts.bodySemiBold, fontSize: 16 },
  field: { gap: Spacing.s1 + 2 },
  label: { ...Typography.label, color: Colors.textSecondary },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.s2,
    minHeight: 48,
    paddingHorizontal: Spacing.s3,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface3,
  },
  inputWrapMultiline: { alignItems: 'flex-start', paddingVertical: Spacing.s2 },
  inputError: { borderColor: Colors.critical },
  input: { flex: 1, ...Typography.body, color: Colors.textPrimary, paddingVertical: Spacing.s2 },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
  fieldError: { ...Typography.caption, color: Colors.critical },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.s2,
    padding: Spacing.s3,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.criticalBg,
  },
  errorText: { ...Typography.bodySmall, color: Colors.critical, flex: 1 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.s2,
    paddingVertical: 3,
    borderRadius: BorderRadius.sm,
  },
  chip: { borderWidth: 1, backgroundColor: Colors.surface },
  badgeText: { fontFamily: Fonts.bodySemiBold, fontSize: 12 },
});

const buttonStyles = StyleSheet.create({
  primary: { backgroundColor: Colors.primary },
  secondary: { backgroundColor: Colors.primaryLight },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: Colors.border },
});

const buttonTextStyles = StyleSheet.create({
  primary: { color: '#FFFFFF' },
  secondary: { color: Colors.primary },
  ghost: { color: Colors.primary },
  danger: { color: Colors.critical },
});

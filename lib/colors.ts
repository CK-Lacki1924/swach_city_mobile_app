import { Colors } from '../theme';

// Legacy colour names used across the screens, now backed by the design-system tokens (theme/).
export const colors = {
  primary: Colors.primary,
  primaryLight: Colors.primaryLight,
  primaryDark: Colors.primaryDark,
  surface: Colors.surface,
  surface2: Colors.surface2,
  surface3: Colors.surface3,
  border: Colors.border,
  textPrimary: Colors.textPrimary,
  textSecondary: Colors.textSecondary,
  textMuted: Colors.textMuted,
  critical: Colors.critical,
  criticalBg: Colors.criticalBg,
  success: Colors.low,
  successBg: Colors.lowBg,
  white: '#FFFFFF',
  black: '#000000',
  disabled: Colors.surface3,
} as const;

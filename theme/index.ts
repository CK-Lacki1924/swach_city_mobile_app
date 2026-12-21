// Design system (spec A2–A6) — the single source of colours, type, spacing, radii and shadows.
// Screens should import from here (or lib/colors for the legacy `colors` object).

export const Colors = {
  primary: '#1B6B3A',
  primaryLight: '#E8F5ED',
  primaryDark: '#134D2A',
  critical: '#C0392B',
  criticalBg: '#FDEDEC',
  high: '#D35400',
  highBg: '#FEF0E7',
  medium: '#B7950B',
  mediumBg: '#FEF9E7',
  low: '#1E8449',
  lowBg: '#EAFAF1',
  statusPending: '#7F8C8D',
  statusAssigned: '#2471A3',
  statusInProgress: '#D35400',
  statusResolved: '#1E8449',
  statusReviewed: '#6C3483',
  surface: '#FFFFFF',
  surface2: '#F7F8FA',
  surface3: '#EEF0F3',
  textPrimary: '#1A1A2E',
  textSecondary: '#4A4A68',
  textMuted: '#8A8AA0',
  border: '#DDE1E7',
  borderStrong: '#C0C6CF',
} as const;

// Font family names match the keys loaded with useFonts in app/_layout.tsx
export const Fonts = {
  // "Swach City" wordmark on the opening screen (Baloo 2, an Indian typeface by Ek Type)
  brand: 'Baloo2_800ExtraBold',
  displayBold: 'Poppins_700Bold',
  displaySemiBold: 'Poppins_600SemiBold',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
} as const;

export const Typography = {
  display: { fontFamily: Fonts.displayBold, fontSize: 26, lineHeight: 34 },
  h1: { fontFamily: Fonts.displaySemiBold, fontSize: 22, lineHeight: 30 },
  h2: { fontFamily: Fonts.displaySemiBold, fontSize: 18, lineHeight: 26 },
  h3: { fontFamily: Fonts.bodySemiBold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: Fonts.bodyRegular, fontSize: 15, lineHeight: 24 },
  bodySmall: { fontFamily: Fonts.bodyRegular, fontSize: 13, lineHeight: 20 },
  label: { fontFamily: Fonts.bodyMedium, fontSize: 12, lineHeight: 18 },
  caption: { fontFamily: Fonts.bodyRegular, fontSize: 11, lineHeight: 16 },
} as const;

// Base-4 spacing scale (spec A4)
export const Spacing = {
  s1: 4,
  s2: 8,
  s3: 12,
  s4: 16,
  s5: 20,
  s6: 24,
  s8: 32,
  s10: 40,
  s12: 48,
  s16: 64,
} as const;

export const BorderRadius = { sm: 6, md: 10, lg: 16, xl: 24, full: 9999 } as const;

export const Shadows = {
  sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 3, elevation: 2 },
  md: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 8 },
} as const;

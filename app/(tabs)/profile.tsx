import { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Globe, Info, Trophy, Check, LogOut, Clapperboard, Image as ImageIcon, ShieldAlert } from 'lucide-react-native';
import { api } from '../../lib/api';
import { signOut, useSession } from '../../lib/session';
import i18n, { LANGUAGES, setLanguage, type Language } from '../../lib/i18n';
import { getShowIntro, setShowIntro } from '../../lib/intro';
import { PHOTO_CREDITS } from '../../lib/photoCredits';
import { Colors, Typography, Spacing, BorderRadius, Shadows, Fonts } from '../../theme';

interface Me {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: 'citizen' | 'worker' | 'officer';
  points: number;
}

interface Stats {
  totalComplaints: number;
  byStatus: Record<string, number>;
}

const initials = (name?: string) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export default function ProfileScreen() {
  const router = useRouter();
  const { t } = useTranslation('profile');
  const { t: tc } = useTranslation('common');
  const { user } = useSession();
  const [me, setMe] = useState<Me | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const version = Constants.expoConfig?.version ?? '';
  const [showIntro, setShowIntroState] = useState(true);

  useEffect(() => {
    getShowIntro().then(setShowIntroState);
  }, []);

  const toggleIntro = (value: boolean) => {
    setShowIntroState(value);
    setShowIntro(value);
  };

  // Points change when an officer awards them, so reload whenever the tab is shown
  const load = useCallback(async () => {
    try {
      const [meRes, statsRes] = await Promise.all([api.get('/auth/me'), api.get('/dashboard/stats')]);
      setMe(meRes.data.data);
      setStats(statsRes.data.data);
    } catch {
      // Offline: keep showing the cached session user
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const profile = me ?? (user as Me | null);
  const isCitizen = profile?.role === 'citizen';
  const byStatus = stats?.byStatus ?? {};
  const statItems = isCitizen
    ? [
        { label: t('stats.submitted'), value: stats?.totalComplaints ?? 0 },
        { label: t('stats.resolved'), value: (byStatus.resolved ?? 0) + (byStatus.reviewed ?? 0) },
        { label: t('stats.reviews'), value: byStatus.reviewed ?? 0 },
        { label: t('stats.points'), value: profile?.points ?? 0 },
      ]
    : [{ label: t('stats.points'), value: profile?.points ?? 0 }];

  const confirmLogout = () =>
    Alert.alert(t('logout'), t('logoutConfirm'), [
      { text: tc('actions.cancel'), style: 'cancel' },
      { text: t('logout'), style: 'destructive', onPress: () => signOut() },
    ]);

  const pickLanguage = async (language: Language) => {
    await setLanguage(language);
    setLanguageOpen(false);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[Colors.primary]} />}
    >
      {/* Identity */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(profile?.name)}</Text>
        </View>
        <Text style={styles.name}>{profile?.name}</Text>
        {!!(profile?.email || profile?.phone) && (
          <Text style={styles.contact}>{[profile?.email, profile?.phone].filter(Boolean).join(' · ')}</Text>
        )}
        {profile?.role && (
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{tc(`roles.${profile.role}`)}</Text>
          </View>
        )}
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        {statItems.map((item) => (
          <View key={item.label} style={styles.stat}>
            <Text style={styles.statValue}>{item.value}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      {/* Settings */}
      <Text style={styles.sectionTitle}>{t('settings')}</Text>
      <View style={styles.card}>
        <SettingsRow
          icon={<Globe size={20} color={Colors.textSecondary} />}
          label={t('language')}
          value={tc(`language.${(LANGUAGES as readonly string[]).includes(i18n.language) ? i18n.language : 'en'}`)}
          onPress={() => setLanguageOpen(true)}
        />
        <View style={[styles.row, styles.rowDivider]}>
          <Clapperboard size={20} color={Colors.textSecondary} />
          <Text style={styles.rowLabel}>{t('showIntro')}</Text>
          <Switch
            testID="profile-intro-switch"
            value={showIntro}
            onValueChange={toggleIntro}
            accessibilityLabel={t('showIntro')}
            trackColor={{ true: Colors.primary, false: Colors.borderStrong }}
            thumbColor={Colors.surface}
          />
        </View>
        {isCitizen && (
          <SettingsRow
            icon={<ShieldAlert size={20} color={Colors.textSecondary} />}
            label={t('violations:myReports')}
            onPress={() => router.navigate('/violations')}
          />
        )}
        <SettingsRow icon={<Trophy size={20} color={Colors.textSecondary} />} label={t('teams')} onPress={() => router.navigate('/teams')} />
        <SettingsRow
          icon={<ImageIcon size={20} color={Colors.textSecondary} />}
          label={t('photoCredits')}
          onPress={() =>
            Alert.alert(
              t('photoCredits'),
              [t('photoCreditsIntro'), ...PHOTO_CREDITS.map((c) => `• ${c.what} — ${c.author} (${c.license})`)].join('\n\n'),
            )
          }
        />
        <SettingsRow
          icon={<Info size={20} color={Colors.textSecondary} />}
          label={t('about')}
          onPress={() => Alert.alert(tc('app.name'), t('aboutText', { version }))}
          last
        />
      </View>

      <Pressable testID="profile-logout" onPress={confirmLogout} style={({ pressed }) => [styles.logout, pressed && styles.pressed]} accessibilityRole="button">
        <LogOut size={18} color={Colors.critical} />
        <Text style={styles.logoutText}>{t('logout')}</Text>
      </Pressable>

      {/* Language picker (spec B4: radio list) */}
      <Modal visible={languageOpen} transparent animationType="fade" onRequestClose={() => setLanguageOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setLanguageOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>{t('chooseLanguage')}</Text>
            {LANGUAGES.map((code) => {
              const selected = i18n.language === code;
              return (
                <Pressable
                  key={code}
                  testID={`language-${code}`}
                  onPress={() => pickLanguage(code)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                >
                  <Text style={[styles.optionText, selected && styles.optionSelected]}>{tc(`language.${code}`)}</Text>
                  {selected && <Check size={20} color={Colors.primary} />}
                </Pressable>
              );
            })}
            <Text style={styles.note}>{t('languageNote')}</Text>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

function SettingsRow({ icon, label, value, onPress, last }: { icon: React.ReactNode; label: string; value?: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && styles.pressed]}>
      {icon}
      <Text style={styles.rowLabel}>{label}</Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      <ChevronRight size={18} color={Colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface2 },
  content: { padding: Spacing.s4, paddingBottom: Spacing.s10 },
  header: { alignItems: 'center', paddingVertical: Spacing.s6 },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.s3,
  },
  avatarText: { ...Typography.h1, color: Colors.primary },
  name: { ...Typography.h1, color: Colors.textPrimary, textAlign: 'center' },
  contact: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: Spacing.s1, textAlign: 'center' },
  roleBadge: {
    marginTop: Spacing.s2,
    paddingHorizontal: Spacing.s3,
    paddingVertical: Spacing.s1,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryLight,
  },
  roleText: { ...Typography.label, color: Colors.primary },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.s4,
    ...Shadows.sm,
  },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: Spacing.s1 },
  statValue: { ...Typography.h2, color: Colors.textPrimary },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center' },
  sectionTitle: { ...Typography.h3, color: Colors.textPrimary, marginTop: Spacing.s6, marginBottom: Spacing.s2 },
  card: { backgroundColor: Colors.surface, borderRadius: BorderRadius.md, ...Shadows.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.s3, minHeight: 52, paddingHorizontal: Spacing.s4 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  rowLabel: { ...Typography.body, color: Colors.textPrimary, flex: 1 },
  rowValue: { ...Typography.bodySmall, color: Colors.textMuted },
  pressed: { opacity: 0.7 },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.s2,
    minHeight: 48,
    marginTop: Spacing.s8,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  logoutText: { fontFamily: Fonts.bodySemiBold, fontSize: 16, color: Colors.critical },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    padding: Spacing.s5,
    paddingBottom: Spacing.s10,
  },
  sheetTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.s3 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  optionText: { ...Typography.body, color: Colors.textPrimary },
  optionSelected: { fontFamily: Fonts.bodySemiBold, color: Colors.primary },
  note: { ...Typography.caption, color: Colors.textMuted, marginTop: Spacing.s3 },
});

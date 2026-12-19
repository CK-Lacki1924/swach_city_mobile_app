import { useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Lock, Mail, Phone, User, UserPlus } from 'lucide-react-native';
import { api, extractErrorMessage } from '../../lib/api';
import { startSession } from '../../lib/session';
import AuthScreen, { AuthLink } from '../../components/AuthScreen';
import { AppButton, AppInput, ErrorBanner } from '../../components/ui';
import { Colors, Typography } from '../../theme';

// Public sign-up creates citizen accounts only (workers are added by officers, tracker B-14)
export default function SignupScreen() {
  const router = useRouter();
  const { t } = useTranslation('auth');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });
  const icon = (Icon: typeof Mail) => <Icon size={18} color={Colors.textMuted} />;

  const handleSubmit = async () => {
    setError('');
    if (form.password !== form.confirmPassword) {
      setError(t('register.mismatch'));
      return;
    }
    if (form.password.length < 6) {
      setError(t('register.tooShort'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/register', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        password: form.password,
      });
      await startSession(res.data.data.token, res.data.data.user);
      router.replace('/(tabs)');
    } catch (err) {
      setError(extractErrorMessage(err, t('register.failed')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen title={t('register.title')} subtitle={t('register.subtitle')} icon={<UserPlus size={30} color="#FFFFFF" />}>
      <AppInput label={t('register.name')} icon={icon(User)} placeholder={t('register.namePlaceholder')} autoCapitalize="words" autoComplete="name" value={form.name} onChangeText={set('name')} />
      <AppInput label={t('register.email')} icon={icon(Mail)} placeholder={t('register.emailPlaceholder')} autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={form.email} onChangeText={set('email')} />
      <AppInput label={t('register.phone')} icon={icon(Phone)} placeholder={t('register.phonePlaceholder')} autoComplete="tel" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
      <AppInput label={t('register.password')} icon={icon(Lock)} placeholder="••••••••" secureTextEntry autoComplete="new-password" value={form.password} onChangeText={set('password')} />
      <AppInput label={t('register.confirmPassword')} icon={icon(Lock)} placeholder="••••••••" secureTextEntry autoComplete="new-password" value={form.confirmPassword} onChangeText={set('confirmPassword')} />
      <Text style={styles.note}>{t('register.citizenNote')}</Text>
      <ErrorBanner message={error} />
      <AppButton title={t('register.submit')} onPress={handleSubmit} loading={submitting} />
      <AuthLink question={t('register.haveAccount')} action={t('register.signIn')} onPress={() => router.push('/auth/login')} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  note: { ...Typography.caption, color: Colors.textMuted },
});

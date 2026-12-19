import { useState } from 'react';
import { Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { KeyRound, Lock } from 'lucide-react-native';
import { api, extractErrorMessage } from '../../lib/api';
import AuthScreen, { AuthLink } from '../../components/AuthScreen';
import { AppButton, AppInput, ErrorBanner } from '../../components/ui';
import { Colors } from '../../theme';

// Opened from a reset link: swachcity://auth/reset-password?token=…
export default function ResetPasswordScreen() {
  const router = useRouter();
  const { t } = useTranslation('auth');
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      await api.post('/auth/reset-password', { token, password: form.password });
      Alert.alert(t('reset.title'), t('reset.done'));
      router.replace('/auth/login');
    } catch (err) {
      setError(extractErrorMessage(err, t('reset.failed')));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthScreen title={t('reset.invalidTitle')} subtitle={t('reset.invalidBody')} icon={<KeyRound size={30} color="#FFFFFF" />}>
        <AppButton title={t('reset.requestNew')} onPress={() => router.replace('/auth/forgot-password')} />
        <AuthLink action={t('reset.backToSignIn')} onPress={() => router.replace('/auth/login')} />
      </AuthScreen>
    );
  }

  const lockIcon = <Lock size={18} color={Colors.textMuted} />;
  return (
    <AuthScreen title={t('reset.title')} subtitle={t('reset.subtitle')} icon={<KeyRound size={30} color="#FFFFFF" />}>
      <AppInput label={t('reset.newPassword')} icon={lockIcon} placeholder="••••••••" secureTextEntry autoComplete="new-password" value={form.password} onChangeText={(password) => setForm({ ...form, password })} />
      <AppInput label={t('reset.confirmPassword')} icon={lockIcon} placeholder="••••••••" secureTextEntry autoComplete="new-password" value={form.confirmPassword} onChangeText={(confirmPassword) => setForm({ ...form, confirmPassword })} />
      <ErrorBanner message={error} />
      <AppButton title={t('reset.submit')} onPress={handleSubmit} loading={submitting} />
      <AuthLink action={t('reset.backToSignIn')} onPress={() => router.replace('/auth/login')} />
    </AuthScreen>
  );
}

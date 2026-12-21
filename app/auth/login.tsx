import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Lock, Mail, Phone } from 'lucide-react-native';
import { api, extractErrorMessage } from '../../lib/api';
import { startSession } from '../../lib/session';
import AuthScreen, { AuthLink } from '../../components/AuthScreen';
import { AppButton, AppInput, ErrorBanner } from '../../components/ui';
import { Colors } from '../../theme';

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation('auth');
  const passwordRef = useRef<TextInputInstance>(null);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/login', { email: form.email.trim(), password: form.password });
      await startSession(res.data.data.token, res.data.data.user);
      router.replace('/(tabs)');
    } catch (err) {
      setError(extractErrorMessage(err, t('login.failed')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen title={t('login.title')} subtitle={t('login.subtitle')}>
      <AppInput
        testID="login-email"
        label={t('login.email')}
        icon={<Mail size={18} color={Colors.textMuted} />}
        placeholder={t('login.emailPlaceholder')}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        value={form.email}
        onChangeText={(email) => setForm({ ...form, email })}
      />
      <AppInput
        ref={passwordRef}
        testID="login-password"
        label={t('login.password')}
        icon={<Lock size={18} color={Colors.textMuted} />}
        placeholder="••••••••"
        secureTextEntry
        autoComplete="password"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
        value={form.password}
        onChangeText={(password) => setForm({ ...form, password })}
      />
      <ErrorBanner message={error} />
      <AuthLink action={t('login.forgot')} onPress={() => router.push('/auth/forgot-password')} />
      <AppButton testID="login-submit" title={t('login.submit')} onPress={handleSubmit} loading={submitting} />
      <AppButton
        title={t('login.withPhone')}
        variant="secondary"
        icon={<Phone size={16} color={Colors.primary} />}
        onPress={() => router.push('/auth/phone-login')}
      />
      <AuthLink question={t('login.noAccount')} action={t('login.signUp')} onPress={() => router.push('/auth/signup')} />
    </AuthScreen>
  );
}

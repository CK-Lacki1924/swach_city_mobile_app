import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CheckCircle, KeyRound, Mail } from 'lucide-react-native';
import { api, extractErrorMessage } from '../../lib/api';
import AuthScreen, { AuthLink } from '../../components/AuthScreen';
import { AppButton, AppInput, ErrorBanner } from '../../components/ui';
import { Colors } from '../../theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t } = useTranslation('auth');
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const request = async () => {
    setError('');
    if (!email.trim()) {
      setError(t('forgot.emailRequired'));
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError(t('forgot.emailInvalid'));
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(extractErrorMessage(err, t('forgot.failed')));
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthScreen
        title={t('forgot.sentTitle')}
        subtitle={t('forgot.sentBody', { email: email.trim() })}
        icon={<CheckCircle size={30} color="#FFFFFF" />}
      >
        <ErrorBanner message={error} />
        <AppButton title={t('forgot.resend')} variant="secondary" onPress={request} loading={submitting} />
        <AppButton title={t('forgot.backToSignIn')} onPress={() => router.replace('/auth/login')} />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title={t('forgot.title')} subtitle={t('forgot.subtitle')} icon={<KeyRound size={30} color="#FFFFFF" />}>
      <AppInput
        label={t('forgot.email')}
        icon={<Mail size={18} color={Colors.textMuted} />}
        placeholder={t('forgot.emailPlaceholder')}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="go"
        onSubmitEditing={request}
        value={email}
        onChangeText={setEmail}
      />
      <ErrorBanner message={error} />
      <AppButton title={t('forgot.submit')} onPress={request} loading={submitting} />
      <AuthLink action={t('forgot.backToSignIn')} onPress={() => router.replace('/auth/login')} />
    </AuthScreen>
  );
}

import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { KeyRound, Mail, Phone, User } from 'lucide-react-native';
import { api, extractErrorMessage } from '../../lib/api';
import { startSession } from '../../lib/session';
import AuthScreen, { AuthLink } from '../../components/AuthScreen';
import { AppButton, AppInput, ErrorBanner } from '../../components/ui';
import { Colors, Typography } from '../../theme';

export default function PhoneLoginScreen() {
  const router = useRouter();
  const { t } = useTranslation('auth');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [form, setForm] = useState({ phone: '', otp: '', name: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const sendCode = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/send-otp', { phone: form.phone });
      setStep('code');
      // Until SMS is set up (tracker B-16), a dev server returns the code in the response
      const otp = res.data.data.otp;
      Alert.alert(t('phone.sentTitle'), otp ? t('phone.devCode', { otp }) : t('phone.checkPhone'));
    } catch (err) {
      setError(extractErrorMessage(err, t('phone.sendFailed')));
    } finally {
      setSubmitting(false);
    }
  };

  const verify = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/verify-otp', {
        phone: form.phone,
        otp: form.otp.trim(),
        // Only new users need a name; sending "" would fail validation for returning users
        name: form.name.trim() || undefined,
      });
      await startSession(res.data.data.token, res.data.data.user);
      router.replace('/(tabs)');
    } catch (err) {
      setError(extractErrorMessage(err, t('phone.verifyFailed')));
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'phone') {
    return (
      <AuthScreen title={t('phone.title')} subtitle={t('phone.subtitle')} icon={<Phone size={30} color="#FFFFFF" />}>
        <AppInput
          label={t('phone.phone')}
          icon={<Phone size={18} color={Colors.textMuted} />}
          placeholder={t('phone.phonePlaceholder')}
          autoComplete="tel"
          keyboardType="phone-pad"
          returnKeyType="go"
          onSubmitEditing={sendCode}
          value={form.phone}
          onChangeText={(phone) => setForm({ ...form, phone })}
        />
        <ErrorBanner message={error} />
        <AppButton title={t('phone.sendCode')} onPress={sendCode} loading={submitting} />
        <AppButton
          title={t('phone.withEmail')}
          variant="secondary"
          icon={<Mail size={16} color={Colors.primary} />}
          onPress={() => router.replace('/auth/login')}
        />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title={t('phone.verifyTitle')}
      subtitle={t('phone.verifySubtitle', { phone: form.phone })}
      icon={<KeyRound size={30} color="#FFFFFF" />}
    >
      <AppInput
        label={t('phone.code')}
        icon={<KeyRound size={18} color={Colors.textMuted} />}
        placeholder="123456"
        autoComplete="one-time-code"
        keyboardType="number-pad"
        maxLength={6}
        value={form.otp}
        onChangeText={(otp) => setForm({ ...form, otp })}
      />
      {/* Shown in this step so new users can actually provide it (the server requires a name for new numbers) */}
      <AppInput
        label={t('phone.name')}
        icon={<User size={18} color={Colors.textMuted} />}
        placeholder={t('phone.namePlaceholder')}
        autoCapitalize="words"
        autoComplete="name"
        value={form.name}
        onChangeText={(name) => setForm({ ...form, name })}
      />
      <Text style={styles.hint}>{t('phone.hint')}</Text>
      <ErrorBanner message={error} />
      <AppButton title={t('phone.verify')} onPress={verify} loading={submitting} disabled={form.otp.trim().length !== 6} />
      <AuthLink
        action={t('phone.changeNumber')}
        onPress={() => {
          setError('');
          setForm({ ...form, otp: '' });
          setStep('phone');
        }}
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  hint: { ...Typography.caption, color: Colors.textMuted },
});

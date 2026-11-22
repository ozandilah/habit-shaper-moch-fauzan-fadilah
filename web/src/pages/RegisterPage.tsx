import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { AuthForm } from './AuthForm.tsx';

export function RegisterPage() {
  const { register } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  return (
    <AuthForm
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      submitLabel={t('auth.registerSubmit')}
      passwordHint={t('auth.registerPasswordHint')}
      autoCompletePassword="new-password"
      onSubmit={async (email, password) => {
        await register(email, password);
        navigate('/', { replace: true });
      }}
      footer={
        <>
          {t('auth.registerFooter')} <Link to="/login">{t('auth.registerFooterLink')}</Link>
        </>
      }
    />
  );
}

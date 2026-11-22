import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { AuthForm } from './AuthForm.tsx';

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  return (
    <AuthForm
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      submitLabel={t('auth.loginSubmit')}
      autoCompletePassword="current-password"
      onSubmit={async (email, password) => {
        await login(email, password);
        navigate(from, { replace: true });
      }}
      aside={
        <p className="auth__demo">
          {t('auth.demoHint')} <b>demo@example.com</b> / <b>password123</b>
        </p>
      }
      footer={
        <>
          {t('auth.loginFooter')} <Link to="/register">{t('auth.loginFooterLink')}</Link>
        </>
      }
    />
  );
}

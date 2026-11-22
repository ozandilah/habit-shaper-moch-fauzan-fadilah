import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { useAuth } from './AuthContext.tsx';

function FullPageLoader() {
  const { t } = useI18n();
  return (
    <div className="page-loader" role="status">
      <span className="spinner" />
      <span className="visually-hidden">{t('common.loading')}</span>
    </div>
  );
}

/** Renders children for logged-in users; sends everyone else to /login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

/** Keeps logged-in users away from the login/register pages. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

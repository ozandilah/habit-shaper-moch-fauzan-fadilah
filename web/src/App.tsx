import type { ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth/AuthContext.tsx';
import { GuestOnly, RequireAuth } from './auth/RequireAuth.tsx';
import { Icon } from './components/Icon.tsx';
import { Logo } from './components/Logo.tsx';
import { Preferences } from './components/Preferences.tsx';
import { useI18n } from './i18n/I18nProvider.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { GoalsPage } from './pages/GoalsPage.tsx';
import { HabitDetailPage } from './pages/HabitDetailPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';

function TopBar() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  if (!user) return null;

  return (
    <header className="topbar">
      <div className="topbar__inner cross">
        <NavLink to="/" className="topbar__brand" aria-label={t('nav.home')}>
          <Logo />
        </NavLink>
        <nav className="nav" aria-label={t('nav.main')}>
          <NavLink to="/" end className="nav__link">
            <Icon name="check" size={16} /> {t('nav.habits')}
          </NavLink>
          <NavLink to="/goals" className="nav__link">
            <Icon name="target" size={16} /> {t('nav.goals')}
          </NavLink>
        </nav>
        <div className="topbar__end">
          <Preferences />
          <span className="topbar__divider" aria-hidden="true" />
          <span className="avatar" aria-hidden="true" title={user.email}>
            {user.email.charAt(0).toUpperCase()}
          </span>
          <button
            className="icon-button"
            type="button"
            onClick={() => void logout()}
            aria-label={t('nav.logout')}
            title={t('nav.logout')}
          >
            <Icon name="logout" />
          </button>
        </div>
      </div>
    </header>
  );
}

function Page({ children }: { children: ReactNode }) {
  return <main className="container">{children}</main>;
}

export function App() {
  return (
    <>
      <TopBar />
      <Routes>
        <Route path="/" element={<RequireAuth><Page><DashboardPage /></Page></RequireAuth>} />
        <Route path="/habits/:id" element={<RequireAuth><Page><HabitDetailPage /></Page></RequireAuth>} />
        <Route path="/goals" element={<RequireAuth><Page><GoalsPage /></Page></RequireAuth>} />
        <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

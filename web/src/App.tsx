import { NavLink, Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth/AuthContext.tsx';
import { GuestOnly, RequireAuth } from './auth/RequireAuth.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { GoalsPage } from './pages/GoalsPage.tsx';
import { HabitDetailPage } from './pages/HabitDetailPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';

function TopBar() {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <span className="brand">Habit Shaper</span>
        {user ? (
          <>
            <nav className="nav">
              <NavLink to="/" end>
                Habits
              </NavLink>
              <NavLink to="/goals">Goals</NavLink>
            </nav>
            <span className="topbar__user muted">{user.email}</span>
            <button className="button button--ghost" type="button" onClick={() => void logout()}>
              Log out
            </button>
          </>
        ) : null}
      </div>
    </header>
  );
}

export function App() {
  return (
    <>
      <TopBar />
      <main className="container">
        <Routes>
          <Route path="/" element={<RequireAuth><DashboardPage /></RequireAuth>} />
          <Route path="/habits/:id" element={<RequireAuth><HabitDetailPage /></RequireAuth>} />
          <Route path="/goals" element={<RequireAuth><GoalsPage /></RequireAuth>} />
          <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}

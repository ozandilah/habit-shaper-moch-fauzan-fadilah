import { NavLink, Navigate, Route, Routes } from 'react-router';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { GoalsPage } from './pages/GoalsPage.tsx';
import { HabitDetailPage } from './pages/HabitDetailPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';

export function App() {
  return (
    <>
      <header className="topbar">
        <div className="topbar__inner">
          <span className="brand">Habit Shaper</span>
          <nav className="nav">
            <NavLink to="/">Habits</NavLink>
            <NavLink to="/goals">Goals</NavLink>
          </nav>
        </div>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/habits/:id" element={<HabitDetailPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}

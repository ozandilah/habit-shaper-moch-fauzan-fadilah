import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.tsx';
import { AuthForm } from './AuthForm.tsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  return (
    <AuthForm
      title="Welcome back"
      subtitle="Log in to keep your streaks going."
      submitLabel="Log in"
      onSubmit={async (email, password) => {
        await login(email, password);
        navigate(from, { replace: true });
      }}
      footer={
        <>
          No account yet? <Link to="/register">Create one</Link>
        </>
      }
    />
  );
}

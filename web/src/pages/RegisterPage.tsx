import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.tsx';
import { AuthForm } from './AuthForm.tsx';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  return (
    <AuthForm
      title="Create your account"
      subtitle="Start tracking in under a minute. No email verification needed."
      submitLabel="Create account"
      passwordHint="At least 8 characters"
      onSubmit={async (email, password) => {
        await register(email, password);
        navigate('/', { replace: true });
      }}
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    />
  );
}

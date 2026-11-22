import { useState, type FormEvent, type ReactNode } from 'react';
import { ErrorMessage, fieldError } from '../components/ErrorMessage.tsx';

interface Props {
  title: string;
  submitLabel: string;
  passwordHint?: string;
  onSubmit: (email: string, password: string) => Promise<void>;
  footer: ReactNode;
}

/** Shared email + password form for the login and register pages. */
export function AuthForm({ title, submitLabel, passwordHint, onSubmit, footer }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(email, password);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const emailError = fieldError(error, 'email');
  const passwordError = fieldError(error, 'password');

  return (
    <div className="auth">
      <h1>{title}</h1>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        {error && !emailError && !passwordError ? <ErrorMessage error={error} /> : null}
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-invalid={Boolean(emailError)}
          />
          {emailError ? <small className="field__error">{emailError}</small> : null}
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete={submitLabel === 'Log in' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            aria-invalid={Boolean(passwordError)}
          />
          {passwordError ? (
            <small className="field__error">{passwordError}</small>
          ) : passwordHint ? (
            <small className="muted">{passwordHint}</small>
          ) : null}
        </label>
        <button className="button button--primary" type="submit" disabled={submitting}>
          {submitting ? 'Please wait…' : submitLabel}
        </button>
      </form>
      <p className="auth__footer">{footer}</p>
    </div>
  );
}

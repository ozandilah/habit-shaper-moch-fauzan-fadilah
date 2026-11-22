import { useState, type FormEvent, type ReactNode } from 'react';
import { ErrorMessage, fieldError } from '../components/ErrorMessage.tsx';
import { Icon, type IconName } from '../components/Icon.tsx';
import { Logo } from '../components/Logo.tsx';

interface Props {
  title: string;
  subtitle: string;
  submitLabel: string;
  passwordHint?: string;
  onSubmit: (email: string, password: string) => Promise<void>;
  footer: ReactNode;
}

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'flame', title: 'Streaks that motivate', text: 'See your run grow every day you show up.' },
  { icon: 'shield', title: 'Break bad habits', text: 'Count clean days and bounce back after a slip.' },
  { icon: 'target', title: 'Goals with live progress', text: '30 days smoke-free? Track every step there.' },
];

/** Split-screen auth layout: brand story on the left, email + password form on the right. */
export function AuthForm({ title, subtitle, submitLabel, passwordHint, onSubmit, footer }: Props) {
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
      <aside className="auth__brand">
        <Logo />
        <div className="auth__pitch">
          <h1>Small daily wins, big change.</h1>
          <p>Build the habits you want and break the ones you don't — one day at a time.</p>
        </div>
        <ul className="auth__features">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <span className="auth__feature-icon">
                <Icon name={feature.icon} />
              </span>
              <span>
                <strong>{feature.title}</strong>
                <span>{feature.text}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="auth__preview" aria-hidden="true">
          <div className="auth__preview-row">
            <span className="auth__preview-icon">
              <Icon name="flame" />
            </span>
            <span>
              <strong>Meditate</strong>
              <small>12-day streak</small>
            </span>
            <span className="auth__preview-check">
              <Icon name="check" />
            </span>
          </div>
          <div className="auth__preview-dots">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
              <span key={i} className={i < 6 ? 'is-done' : ''}>
                {day}
              </span>
            ))}
          </div>
        </div>
      </aside>

      <section className="auth__panel">
        <div className="auth__card">
          <div className="auth__mobile-logo">
            <Logo />
          </div>
          <h2>{title}</h2>
          <p className="auth__subtitle">{subtitle}</p>
          <form className="form" onSubmit={handleSubmit} noValidate>
            {error && !emailError && !passwordError ? <ErrorMessage error={error} /> : null}
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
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
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                aria-invalid={Boolean(passwordError)}
              />
              {passwordError ? (
                <small className="field__error">{passwordError}</small>
              ) : passwordHint ? (
                <small className="field__hint">{passwordHint}</small>
              ) : null}
            </label>
            <button className="button button--primary button--block button--lg" type="submit" disabled={submitting}>
              {submitting ? 'Please wait…' : submitLabel}
            </button>
          </form>
          <p className="auth__footer">{footer}</p>
        </div>
      </section>
    </div>
  );
}

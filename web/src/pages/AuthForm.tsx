import { useState, type FormEvent, type ReactNode } from 'react';
import { AccentLast } from '../components/AccentLast.tsx';
import { ErrorMessage, useFieldError } from '../components/ErrorMessage.tsx';
import { Icon, type IconName } from '../components/Icon.tsx';
import { Logo } from '../components/Logo.tsx';
import { Preferences } from '../components/Preferences.tsx';
import type { MessageKey } from '../i18n/en.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { localToday, recentDays, weekdayNarrow } from '../lib/date.ts';

interface Props {
  title: string;
  subtitle: string;
  submitLabel: string;
  passwordHint?: string;
  autoCompletePassword: 'current-password' | 'new-password';
  onSubmit: (email: string, password: string) => Promise<void>;
  footer: ReactNode;
  /** Extra content under the form, e.g. the demo account hint on the login page. */
  aside?: ReactNode;
}

const FEATURES: { icon: IconName; title: MessageKey; text: MessageKey }[] = [
  { icon: 'flame', title: 'auth.featureStreaksTitle', text: 'auth.featureStreaksText' },
  { icon: 'shield', title: 'auth.featureBreakTitle', text: 'auth.featureBreakText' },
  { icon: 'target', title: 'auth.featureGoalsTitle', text: 'auth.featureGoalsText' },
];

/** Split-screen auth layout: brand story on the left, email + password form on the right. */
export function AuthForm({ title, subtitle, submitLabel, passwordHint, autoCompletePassword, onSubmit, footer, aside }: Props) {
  const { t, locale } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const fieldError = useFieldError(error);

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

  const emailError = fieldError('email');
  const passwordError = fieldError('password');
  const previewWeek = recentDays(7).reverse();

  return (
    <div className="auth">
      <aside className="auth__brand">
        <Logo />
        <div className="auth__pitch">
          <p className="eyebrow">{t('auth.pitchEyebrow')}</p>
          <h1>
            <AccentLast text={t('auth.pitchTitle')} />
          </h1>
          <p>{t('auth.pitchText')}</p>
        </div>
        <ul className="auth__features">
          {FEATURES.map((feature, index) => (
            <li key={feature.title}>
              <span className="auth__feature-icon">
                <Icon name={feature.icon} size={15} /> {String(index + 1).padStart(2, '0')}
              </span>
              <span>
                <strong>{t(feature.title)}</strong>
                <span>{t(feature.text)}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="auth__preview brackets" aria-hidden="true">
          <div className="auth__preview-bar">
            <span>{t('auth.previewBar')}</span>
            <span>{t('common.today')}</span>
          </div>
          <div className="auth__preview-row">
            <span className="auth__preview-icon">
              <Icon name="flame" />
            </span>
            <span>
              <strong>{t('auth.previewHabit')}</strong>
              <small>{t('auth.previewStreak')}</small>
            </span>
            <span className="auth__preview-check">
              <Icon name="check" />
            </span>
          </div>
          <div className="auth__preview-dots">
            {previewWeek.map((day) => (
              <span key={day} className={day === localToday() ? '' : 'is-done'}>
                {weekdayNarrow(day, locale)}
              </span>
            ))}
          </div>
        </div>
      </aside>

      <section className="auth__panel">
        <div className="auth__toolbar">
          <span className="auth__mobile-logo">
            <Logo />
          </span>
          <Preferences />
        </div>
        <div className="auth__card">
          <h2>{title}</h2>
          <p className="auth__subtitle">{subtitle}</p>
          <form className="form" onSubmit={handleSubmit} noValidate>
            {error && !emailError && !passwordError ? <ErrorMessage error={error} /> : null}
            <label className="field">
              <span className="field__label">{t('auth.email')}</span>
              <input
                type="email"
                autoComplete="email"
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-invalid={Boolean(emailError)}
              />
              {emailError ? <small className="field__error">{emailError}</small> : null}
            </label>
            <label className="field">
              <span className="field__label">{t('auth.password')}</span>
              <input
                type="password"
                autoComplete={autoCompletePassword}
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
              {submitting ? t('auth.wait') : submitLabel}
            </button>
          </form>
          {aside}
          <p className="auth__footer">{footer}</p>
        </div>
      </section>
    </div>
  );
}

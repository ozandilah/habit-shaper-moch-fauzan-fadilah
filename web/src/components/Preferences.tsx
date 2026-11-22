import { useI18n, type Language } from '../i18n/I18nProvider.tsx';
import { useTheme } from '../theme/ThemeProvider.tsx';
import { Icon } from './Icon.tsx';

const LANGUAGES: { value: Language; label: string; name: string }[] = [
  { value: 'en', label: 'EN', name: 'English' },
  { value: 'id', label: 'ID', name: 'Bahasa Indonesia' },
];

/** Language switch (EN / ID) and light/dark toggle, shown in the top bar and on auth pages. */
export function Preferences() {
  const { language, setLanguage, t } = useI18n();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="preferences">
      <div className="lang-switch" role="group" aria-label={t('pref.language')}>
        {LANGUAGES.map((option) => (
          <button
            key={option.value}
            type="button"
            className={language === option.value ? 'lang-switch__option is-active' : 'lang-switch__option'}
            aria-pressed={language === option.value}
            title={option.name}
            lang={option.value}
            onClick={() => setLanguage(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="icon-button icon-button--bordered"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? t('pref.themeLight') : t('pref.themeDark')}
        title={theme === 'dark' ? t('pref.themeLight') : t('pref.themeDark')}
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
      </button>
    </div>
  );
}

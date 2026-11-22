import { ApiError } from '../api/client.ts';
import type { MessageKey } from '../i18n/en.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';

/** Shows an error from a failed request or mutation, translated by error code; renders nothing when there is none. */
export function ErrorMessage({ error }: { error: unknown }) {
  const { t } = useI18n();
  if (!error) return null;
  let message = t('error.generic');
  if (error instanceof ApiError) {
    const key = `error.${error.code}` as MessageKey;
    const translated = t(key);
    message = translated === key ? error.message : translated;
  }
  return (
    <p className="alert alert--error" role="alert">
      {message}
    </p>
  );
}

/** Translated validation message for one field, if the server reported one. */
export function useFieldError(error: unknown) {
  const { tServer } = useI18n();
  return (path: string): string | undefined => {
    if (!(error instanceof ApiError)) return undefined;
    const message = error.fieldError(path);
    return message ? tServer(message) : undefined;
  };
}

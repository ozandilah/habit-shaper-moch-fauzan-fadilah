import { ApiError } from '../api/client.ts';

/** Shows an error from a failed request or mutation; renders nothing when there is none. */
export function ErrorMessage({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : 'Something went wrong';
  return (
    <p className="alert alert--error" role="alert">
      {message}
    </p>
  );
}

export function fieldError(error: unknown, path: string): string | undefined {
  return error instanceof ApiError ? error.fieldError(path) : undefined;
}

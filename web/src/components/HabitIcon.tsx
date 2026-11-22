import type { HabitType } from '../api/types.ts';
import { Icon } from './Icon.tsx';

/** Coloured tile identifying a habit: flame for build habits, shield for break habits. */
export function HabitIcon({ type, size = 'md' }: { type: HabitType; size?: 'md' | 'lg' }) {
  return (
    <span className={`habit-icon habit-icon--${type} habit-icon--${size}`} aria-hidden="true">
      <Icon name={type === 'build' ? 'flame' : 'shield'} size={size === 'lg' ? 26 : 20} />
    </span>
  );
}

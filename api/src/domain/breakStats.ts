import { addDays, diffDays, type IsoDate } from './dates.js';

/** Relapses that count: on or after the start date and not in the future, sorted ascending. */
function relevantRelapses(relapses: ReadonlySet<IsoDate>, startDate: IsoDate, today: IsoDate): IsoDate[] {
  return [...relapses].filter((date) => date >= startDate && date <= today).sort();
}

/**
 * FR-BRK-2: days in [cleanFrom, today], where cleanFrom is the day after the latest relapse
 * (or the start date if there is none). The start date is day 1; a relapse today gives 0.
 */
export function cleanStreak(relapses: ReadonlySet<IsoDate>, startDate: IsoDate, today: IsoDate): number {
  const latest = relevantRelapses(relapses, startDate, today).at(-1);
  const cleanFrom = latest === undefined ? startDate : addDays(latest, 1);
  return Math.max(0, diffDays(today, cleanFrom) + 1);
}

/** FR-BRK-3: the longest run of relapse-free days between the start date and today. */
export function longestCleanStreak(relapses: ReadonlySet<IsoDate>, startDate: IsoDate, today: IsoDate): number {
  if (startDate > today) return 0;

  let longest = 0;
  let lastUnclean = addDays(startDate, -1);
  for (const relapse of relevantRelapses(relapses, startDate, today)) {
    longest = Math.max(longest, diffDays(relapse, lastUnclean) - 1);
    lastUnclean = relapse;
  }
  return Math.max(longest, diffDays(today, lastUnclean));
}

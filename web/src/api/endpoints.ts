import { localToday, type IsoDate } from '../lib/date.ts';
import { request } from './client.ts';
import type { Goal, GoalTargetType, HabitDetail, HabitSummary, HabitType, User } from './types.ts';

const withToday = (path: string) => `${path}${path.includes('?') ? '&' : '?'}today=${localToday()}`;

export const authApi = {
  me: () => request<{ user: User }>('GET', '/auth/me').then((r) => r.user),
  login: (email: string, password: string) =>
    request<{ user: User }>('POST', '/auth/login', { email, password }).then((r) => r.user),
  register: (email: string, password: string) =>
    request<{ user: User }>('POST', '/auth/register', { email, password }).then((r) => r.user),
  logout: () => request<void>('POST', '/auth/logout'),
};

export const habitsApi = {
  list: () => request<{ habits: HabitSummary[] }>('GET', withToday('/habits')).then((r) => r.habits),
  get: (id: number) => request<{ habit: HabitDetail }>('GET', withToday(`/habits/${id}`)).then((r) => r.habit),
  /** `startDate` defaults to today on the server; it may be up to 6 days back. */
  create: (input: { name: string; description?: string; type: HabitType; startDate?: IsoDate }) =>
    request<{ habit: HabitSummary }>('POST', withToday('/habits'), input).then((r) => r.habit),
  update: (id: number, input: { name?: string; description?: string | null }) =>
    request<{ habit: HabitSummary }>('PATCH', withToday(`/habits/${id}`), input).then((r) => r.habit),
  remove: (id: number) => request<void>('DELETE', `/habits/${id}`),
  /** Marks a day as completed (build) or relapsed (break), or clears it. */
  setEntry: (id: number, date: IsoDate, marked: boolean) =>
    request<void>(marked ? 'PUT' : 'DELETE', withToday(`/habits/${id}/entries/${date}`)),
};

export interface GoalInput {
  habitId: number;
  title: string;
  targetType: GoalTargetType;
  targetValue: number;
  notes?: string | null;
}

export const goalsApi = {
  list: () => request<{ goals: Goal[] }>('GET', withToday('/goals')).then((r) => r.goals),
  create: (input: GoalInput) => request<{ goal: Goal }>('POST', withToday('/goals'), input).then((r) => r.goal),
  update: (id: number, input: { title?: string; targetValue?: number; notes?: string | null }) =>
    request<{ goal: Goal }>('PATCH', withToday(`/goals/${id}`), input).then((r) => r.goal),
  remove: (id: number) => request<void>('DELETE', `/goals/${id}`),
};

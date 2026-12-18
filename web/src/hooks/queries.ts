import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { goalsApi, habitsApi, type GoalInput, type HabitUpdate, type NewHabitInput } from '../api/endpoints.ts';
import { localToday, type IsoDate } from '../lib/date.ts';

// "today" is part of every key, so data refreshes when the local date changes.
export const keys = {
  habits: () => ['habits', localToday()] as const,
  habit: (id: number) => ['habit', id, localToday()] as const,
  goals: () => ['goals', localToday()] as const,
};

/** Stats on every screen derive from habits, entries and goals, so any change refreshes all of them. */
function useInvalidateAll() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(['habits', 'habit', 'goals'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
}

export const useHabits = () => useQuery({ queryKey: keys.habits(), queryFn: habitsApi.list });

export const useHabit = (id: number) => useQuery({ queryKey: keys.habit(id), queryFn: () => habitsApi.get(id) });

export const useGoals = () => useQuery({ queryKey: keys.goals(), queryFn: goalsApi.list });

export function useCreateHabit() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: NewHabitInput) => habitsApi.create(input),
    onSuccess: invalidate,
  });
}

export function useUpdateHabit(id: number) {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: HabitUpdate) => habitsApi.update(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteHabit() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: number) => habitsApi.remove(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ['habit', id] });
      return invalidate();
    },
  });
}

/**
 * Marks or clears a day: completed for build habits, relapsed for break habits. `note` (when
 * marking) sets or clears that day's note; leave it out to keep the existing one.
 */
export function useSetEntry() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ habitId, date, marked, note }: { habitId: number; date: IsoDate; marked: boolean; note?: string | null }) =>
      habitsApi.setEntry(habitId, date, marked, note),
    onSuccess: invalidate,
  });
}

export function useCreateGoal() {
  const invalidate = useInvalidateAll();
  return useMutation({ mutationFn: (input: GoalInput) => goalsApi.create(input), onSuccess: invalidate });
}

export function useUpdateGoal() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: number; title?: string; targetValue?: number; notes?: string | null }) =>
      goalsApi.update(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteGoal() {
  const invalidate = useInvalidateAll();
  return useMutation({ mutationFn: (id: number) => goalsApi.remove(id), onSuccess: invalidate });
}

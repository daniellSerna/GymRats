import Storage from 'expo-sqlite/kv-store';

export type TrainingDayId = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface RoutineExerciseDraft {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number;
}

export type RoutinePlanDraft = Record<TrainingDayId, RoutineExerciseDraft[]>;

export const TRAINING_DAYS: Array<{ id: TrainingDayId; label: string; name: string }> = [
  { id: 'monday', label: 'L', name: 'Lunes' },
  { id: 'tuesday', label: 'M', name: 'Martes' },
  { id: 'wednesday', label: 'X', name: 'Miércoles' },
  { id: 'thursday', label: 'J', name: 'Jueves' },
  { id: 'friday', label: 'V', name: 'Viernes' },
  { id: 'saturday', label: 'S', name: 'Sábado' },
  { id: 'sunday', label: 'D', name: 'Domingo' },
];

export function createEmptyPlan(): RoutinePlanDraft {
  return {
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
    sunday: [],
  };
}

const DRAFT_KEY = 'gymrats.routineDraft.v1';

export interface RoutineDraft {
  selectedDayIds: TrainingDayId[];
  plan: RoutinePlanDraft;
}

export async function getRoutineDraft(): Promise<RoutineDraft | null> {
  const raw = await Storage.getItem(DRAFT_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<RoutineDraft>;
    if (!Array.isArray(parsed.selectedDayIds) || typeof parsed.plan !== 'object' || parsed.plan === null) {
      return null;
    }
    return {
      selectedDayIds: parsed.selectedDayIds.filter((value): value is TrainingDayId =>
        TRAINING_DAYS.some((day) => day.id === value),
      ),
      plan: { ...createEmptyPlan(), ...(parsed.plan as Partial<RoutinePlanDraft>) },
    };
  } catch {
    return null;
  }
}

export async function saveRoutineDraft(draft: RoutineDraft): Promise<void> {
  await Storage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

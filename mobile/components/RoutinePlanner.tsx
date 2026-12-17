import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { listExercises } from '../db/repositories/exerciseRepository';
import type { Exercise } from '../db/types';
import { useDatabase } from './DatabaseProvider';
import { AppScreen, BottomNavigation, LoadingState, PageTitle } from './ui';
import { theme } from './theme';

const TRAINING_DAYS = [
  { id: 'monday', label: 'L', name: 'Lunes' },
  { id: 'tuesday', label: 'M', name: 'Martes' },
  { id: 'wednesday', label: 'M', name: 'Miércoles' },
  { id: 'thursday', label: 'J', name: 'Jueves' },
  { id: 'friday', label: 'V', name: 'Viernes' },
  { id: 'saturday', label: 'S', name: 'Sábado' },
  { id: 'sunday', label: 'D', name: 'Domingo' },
] as const;

type TrainingDayId = (typeof TRAINING_DAYS)[number]['id'];

const EMPTY_ASSIGNMENTS: Record<TrainingDayId, string[]> = {
  monday: [],
  tuesday: [],
  wednesday: [],
  thursday: [],
  friday: [],
  saturday: [],
  sunday: [],
};

export default function RoutinePlanner() {
  const { database, isReady, error: databaseError } = useDatabase();
  const [activeDay, setActiveDay] = useState<TrainingDayId>('monday');
  const [exerciseIdsByDay, setExerciseIdsByDay] =
    useState<Record<TrainingDayId, string[]>>(EMPTY_ASSIGNMENTS);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState('Todos');

  const loadCatalog = useCallback(async () => {
    if (!database) {
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      setExercises(await listExercises(database));
    } catch {
      setLoadError('No se pudo cargar el catálogo de ejercicios.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(
    useCallback(() => {
      if (isReady) {
        void loadCatalog();
      }
    }, [isReady, loadCatalog]),
  );

  const groups = useMemo(
    () => ['Todos', ...Array.from(new Set(exercises.map((exercise) => exercise.muscleGroup))).sort()],
    [exercises],
  );
  const filteredExercises = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('es');
    return exercises.filter((exercise) => {
      const matchesGroup = activeGroup === 'Todos' || exercise.muscleGroup === activeGroup;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${exercise.name} ${exercise.muscleGroup}`
          .toLocaleLowerCase('es')
          .includes(normalizedQuery);
      return matchesGroup && matchesQuery;
    });
  }, [activeGroup, exercises, query]);

  const activeDayDetails = TRAINING_DAYS.find((day) => day.id === activeDay);
  const selectedIds = exerciseIdsByDay[activeDay];
  const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const selectedExercises = selectedIds
    .map((id) => exerciseById.get(id))
    .filter((exercise): exercise is Exercise => exercise !== undefined);
  const plannedDayCount = TRAINING_DAYS.filter(
    (day) => exerciseIdsByDay[day.id].length > 0,
  ).length;

  function toggleExercise(exerciseId: string): void {
    setExerciseIdsByDay((current) => {
      const currentIds = current[activeDay];
      const nextIds = currentIds.includes(exerciseId)
        ? currentIds.filter((id) => id !== exerciseId)
        : [...currentIds, exerciseId];
      return { ...current, [activeDay]: nextIds };
    });
  }

  return (
    <>
      <AppScreen>
        <PageTitle
          eyebrow="PLAN SEMANAL"
          title="Rutinas"
          subtitle="Elige los días de entrenamiento y asigna ejercicios a cada uno."
        />

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Días de entrenamiento</Text>
            <Text style={styles.sectionMeta}>{plannedDayCount}/7</Text>
          </View>
          <View style={styles.daySelector}>
            {TRAINING_DAYS.map((day) => {
              const isActive = activeDay === day.id;
              const hasExercises = exerciseIdsByDay[day.id].length > 0;
              return (
                <Pressable
                  accessibilityLabel={`${day.name}${hasExercises ? ', con ejercicios asignados' : ''}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  key={day.id}
                  onPress={() => setActiveDay(day.id)}
                  style={[styles.dayButton, isActive && styles.dayButtonActive]}
                >
                  <Text style={[styles.dayLabel, isActive && styles.dayLabelActive]}>
                    {day.label}
                  </Text>
                  <Text
                    accessibilityLabel={hasExercises ? 'Ejercicios asignados' : undefined}
                    style={[styles.dayStatus, hasExercises && styles.dayStatusPlanned]}
                  >
                    {hasExercises ? '✓' : '·'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.sectionHint}>
            Selecciona un día para ver y editar sus ejercicios.
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.exerciseHeading}>
            <View style={styles.exerciseHeadingText}>
              <Text style={styles.sectionTitle}>Ejercicios</Text>
              <Text style={styles.dayName}>{activeDayDetails?.name}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: pickerOpen }}
              onPress={() => setPickerOpen((open) => !open)}
              style={styles.addButton}
            >
              <Text style={styles.addButtonLabel}>
                {pickerOpen ? 'Cerrar' : '+ Añadir'}
              </Text>
            </Pressable>
          </View>

          {databaseError ? <Text style={styles.errorText}>{databaseError}</Text> : null}
          {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
          {!isReady || loading ? <LoadingState label="Cargando ejercicios…" /> : null}

          {isReady && !loading && selectedExercises.length === 0 ? (
            <Text style={styles.emptyText}>Aún no hay ejercicios para este día.</Text>
          ) : null}
          {selectedExercises.map((exercise, index) => (
            <View key={exercise.id}>
              {index > 0 ? <View style={styles.separator} /> : null}
              <View style={styles.exerciseRow}>
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{exercise.name}</Text>
                  <Text style={styles.muscleGroup}>{exercise.muscleGroup}</Text>
                </View>
                <Pressable
                  accessibilityLabel={`Quitar ${exercise.name} de ${activeDayDetails?.name}`}
                  accessibilityRole="button"
                  onPress={() => toggleExercise(exercise.id)}
                  style={styles.removeButton}
                >
                  <Text style={styles.removeButtonLabel}>Quitar</Text>
                </Pressable>
              </View>
            </View>
          ))}

          {pickerOpen && isReady && !loading ? (
            <View style={styles.picker}>
              <View style={styles.pickerHeading}>
                <Text style={styles.pickerTitle}>Catálogo de ejercicios</Text>
                <Text style={styles.pickerCount}>{selectedIds.length} seleccionados</Text>
              </View>
              <TextInput
                accessibilityLabel="Buscar ejercicios"
                onChangeText={setQuery}
                placeholder="Buscar ejercicio"
                placeholderTextColor={theme.colors.muted}
                returnKeyType="search"
                style={styles.searchInput}
                value={query}
              />
              <ScrollView
                contentContainerStyle={styles.groupSelector}
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
              >
                {groups.map((group) => {
                  const isActive = activeGroup === group;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      key={group}
                      onPress={() => setActiveGroup(group)}
                      style={[styles.groupButton, isActive && styles.groupButtonActive]}
                    >
                      <Text style={[styles.groupLabel, isActive && styles.groupLabelActive]}>
                        {group}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {filteredExercises.length === 0 ? (
                <Text style={styles.emptyText}>No hay ejercicios con ese filtro.</Text>
              ) : (
                filteredExercises.map((exercise, index) => {
                  const isSelected = selectedIds.includes(exercise.id);
                  return (
                    <View key={exercise.id}>
                      {index > 0 ? <View style={styles.separator} /> : null}
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => toggleExercise(exercise.id)}
                        style={styles.catalogRow}
                      >
                        <View style={styles.exerciseInfo}>
                          <Text style={styles.exerciseName}>{exercise.name}</Text>
                          <Text style={styles.muscleGroup}>{exercise.muscleGroup}</Text>
                        </View>
                        <Text style={[styles.catalogCheck, isSelected && styles.catalogCheckSelected]}>
                          {isSelected ? '✓' : '+'}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })
              )}
            </View>
          ) : null}
        </View>
      </AppScreen>
      <BottomNavigation active="routines" />
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    color: theme.colors.ink,
    fontSize: theme.typography.sectionTitle,
    fontWeight: '600',
  },
  sectionMeta: {
    color: theme.colors.muted,
    fontSize: theme.typography.caption,
  },
  daySelector: {
    flexDirection: 'row',
    gap: theme.spacing.xxs,
    justifyContent: 'space-between',
  },
  dayButton: {
    alignItems: 'center',
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flex: 1,
    height: theme.dimensions.dayControl,
    justifyContent: 'center',
    minWidth: theme.spacing.touch,
  },
  dayButtonActive: {
    backgroundColor: theme.colors.darkMuted,
    borderColor: theme.colors.darkMuted,
  },
  dayLabel: {
    color: theme.colors.muted,
    fontSize: theme.typography.body,
    fontWeight: '500',
  },
  dayLabelActive: {
    color: theme.colors.ink,
  },
  dayStatus: {
    color: theme.colors.border,
    fontSize: theme.typography.status,
    height: theme.dimensions.statusMark,
    lineHeight: theme.dimensions.statusMark,
  },
  dayStatusPlanned: {
    color: theme.colors.accent,
    fontWeight: '700',
  },
  sectionHint: {
    color: theme.colors.muted,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.xs,
  },
  exerciseHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  exerciseHeadingText: {
    gap: theme.spacing.xxs,
  },
  dayName: {
    color: theme.colors.muted,
    fontSize: theme.typography.secondary,
  },
  addButton: {
    alignItems: 'center',
    borderColor: theme.colors.border,
    borderRadius: theme.radius.button,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    minHeight: theme.spacing.touch,
    paddingHorizontal: theme.spacing.sm,
  },
  addButtonLabel: {
    color: theme.colors.ink,
    fontSize: theme.typography.secondary,
    fontWeight: '500',
  },
  emptyText: {
    color: theme.colors.muted,
    fontSize: theme.typography.secondary,
    paddingVertical: theme.spacing.md,
  },
  exerciseRow: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: theme.spacing.xs,
  },
  exerciseInfo: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  exerciseName: {
    color: theme.colors.ink,
    fontSize: theme.typography.body,
    fontWeight: '500',
  },
  muscleGroup: {
    color: theme.colors.muted,
    fontSize: theme.typography.caption,
  },
  removeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.spacing.touch,
    minWidth: theme.spacing.touch,
    paddingHorizontal: theme.spacing.xxs,
  },
  removeButtonLabel: {
    color: theme.colors.muted,
    fontSize: theme.typography.caption,
  },
  separator: {
    backgroundColor: theme.colors.border,
    height: StyleSheet.hairlineWidth,
  },
  picker: {
    borderTopColor: theme.colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.md,
  },
  pickerHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pickerTitle: {
    color: theme.colors.ink,
    fontSize: theme.typography.body,
    fontWeight: '600',
  },
  pickerCount: {
    color: theme.colors.muted,
    fontSize: theme.typography.caption,
  },
  searchInput: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    color: theme.colors.ink,
    fontSize: theme.typography.body,
    minHeight: theme.spacing.touch,
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
  },
  groupSelector: {
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
  },
  groupButton: {
    alignItems: 'center',
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    minHeight: theme.spacing.touch,
    paddingHorizontal: theme.spacing.sm,
  },
  groupButtonActive: {
    backgroundColor: theme.colors.darkMuted,
    borderColor: theme.colors.darkMuted,
  },
  groupLabel: {
    color: theme.colors.muted,
    fontSize: theme.typography.caption,
  },
  groupLabelActive: {
    color: theme.colors.ink,
  },
  catalogRow: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: theme.spacing.touch,
  },
  catalogCheck: {
    color: theme.colors.muted,
    fontSize: theme.typography.icon,
    minWidth: theme.spacing.touch,
    textAlign: 'right',
  },
  catalogCheckSelected: {
    color: theme.colors.accent,
    fontWeight: '700',
  },
  errorText: {
    color: theme.colors.danger,
    fontSize: theme.typography.secondary,
    paddingVertical: theme.spacing.sm,
  },
});

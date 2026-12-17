import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  LinearTransition,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listExercises } from '../db/repositories/exerciseRepository';
import { getRoutineWithDays, listRoutines, saveRoutine } from '../db/repositories/routineRepository';
import type { Exercise } from '../db/types';
import { useDatabase, LOCAL_USER_ID } from './DatabaseProvider';
import { ActionButton, Card } from './ui';
import { theme } from './theme';
import {
  createEmptyPlan,
  TRAINING_DAYS,
  type RoutineExerciseDraft,
  type RoutinePlanDraft,
  type TrainingDayId,
} from '../lib/routineDraftRepository';

interface RoutineEditorProps {
  onSaved: () => void;
  showBack?: boolean;
  onBack?: () => void;
  bottomPadding?: number;
}

interface EditTarget {
  dayId: TrainingDayId;
  index: number;
}

const DEFAULT_SETS = 3;
const DEFAULT_REPS = 10;
const DEFAULT_WEIGHT = 0;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const DAY_TO_WEEKDAY: Record<TrainingDayId, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
};

const WEEKDAY_TO_DAY = Object.fromEntries(
  Object.entries(DAY_TO_WEEKDAY).map(([dayId, weekday]) => [weekday, dayId as TrainingDayId]),
) as Record<number, TrainingDayId>;

function toDraft(exercise: Exercise): RoutineExerciseDraft {
  return {
    exerciseId: exercise.id,
    name: exercise.name,
    muscleGroup: exercise.muscleGroup || exercise.muscle,
    targetSets: DEFAULT_SETS,
    targetReps: DEFAULT_REPS,
    targetWeightKg: DEFAULT_WEIGHT,
  };
}

function formatTarget(item: RoutineExerciseDraft): string {
  const weight = Number.isInteger(item.targetWeightKg)
    ? String(item.targetWeightKg)
    : item.targetWeightKg.toFixed(1);
  return `${item.targetSets} x ${item.targetReps} · ${weight} kg`;
}

function snapshotPlan(selectedDayIds: TrainingDayId[], plan: RoutinePlanDraft): string {
  return JSON.stringify(
    selectedDayIds.map((dayId) => ({
      dayId,
      exercises: plan[dayId].map((e) => ({
        exerciseId: e.exerciseId,
        targetSets: e.targetSets,
        targetReps: e.targetReps,
        targetWeightKg: e.targetWeightKg,
      })),
    })),
  );
}

function parsePositiveInt(raw: string): number | null {
  const value = Number(raw.trim());
  return Number.isInteger(value) && value > 0 ? value : null;
}

function parseNonNegativeNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function PressableScale({
  children,
  style,
  onPress,
  disabled,
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  hitSlop,
}: {
  children: React.ReactNode;
  style?: any;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'checkbox';
  accessibilityState?: { selected?: boolean; checked?: boolean; disabled?: boolean; expanded?: boolean };
  hitSlop?: number;
}) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityState}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withTiming(reduceMotion ? 1 : theme.motion.pressScale, { duration: theme.motion.pressDuration });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: theme.motion.pressDuration });
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

function DayButton({ label, name, selected, hasExercises, incomplete, onPress }: { label: string; name: string; selected: boolean; hasExercises: boolean; incomplete: boolean; onPress: () => void; }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(selected ? 1 : 0);
  const scale = useSharedValue(1);

  useEffect(() => {
    progress.value = withTiming(selected ? 1 : 0, { duration: reduceMotion ? 0 : theme.motion.colorDuration });
    if (selected && !reduceMotion) {
      scale.value = withSequence(withTiming(1.04, { duration: 90 }), withTiming(1, { duration: 90 }));
    }
  }, [progress, reduceMotion, scale, selected]);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [theme.colors.surface, theme.colors.accent]),
    borderColor: interpolateColor(progress.value, [0, 1], [incomplete ? theme.colors.danger : theme.colors.border, theme.colors.accent]),
    transform: [{ scale: scale.value }],
  }));
  const labelStyle = useAnimatedStyle(() => ({ color: interpolateColor(progress.value, [0, 1], [theme.colors.muted, theme.colors.ink]) }));

  return (
    <AnimatedPressable
      accessibilityLabel={name}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withTiming(reduceMotion ? 1 : theme.motion.pressScale, { duration: theme.motion.pressDuration });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: theme.motion.pressDuration });
      }}
      style={[styles.dayButton, animatedStyle]}
    >
      <Animated.Text style={[styles.dayLabel, labelStyle]}>{label}</Animated.Text>
      <View style={[styles.dayDot, hasExercises && !selected && styles.dayDotVisible, hasExercises && selected && styles.dayDotVisibleSelected]} />
    </AnimatedPressable>
  );
}

export function RoutineEditor({ onSaved, showBack = false, onBack, bottomPadding = 0 }: RoutineEditorProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { database, isReady, error: databaseError } = useDatabase();
  const [catalog, setCatalog] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [routineId, setRoutineId] = useState<string | null>(null);
  const [selectedDayIds, setSelectedDayIds] = useState<TrainingDayId[]>(['monday']);
  const [activeDayId, setActiveDayId] = useState<TrainingDayId>('monday');
  const [plan, setPlan] = useState<RoutinePlanDraft>(createEmptyPlan());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState('Todos');
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [editSets, setEditSets] = useState('');
  const [editReps, setEditReps] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showValidation, setShowValidation] = useState(false);
  const [rowMenu, setRowMenu] = useState<EditTarget | null>(null);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState('');
  const [saveConfirmed, setSaveConfirmed] = useState(false);

  const load = useCallback(async () => {
    if (!database) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [exercises, routines] = await Promise.all([listExercises(database), listRoutines(database, LOCAL_USER_ID)]);
      setCatalog(exercises);
      const existing = routines[0];
      if (existing) {
        setRoutineId(existing.id);
        const detail = await getRoutineWithDays(database, existing.id);
        if (detail && detail.days.length > 0) {
          const nextPlan = createEmptyPlan();
          const nextSelected: TrainingDayId[] = [];
          for (const day of detail.days) {
            const dayId = WEEKDAY_TO_DAY[day.weekday];
            if (!dayId) continue;
            nextSelected.push(dayId);
            nextPlan[dayId] = day.exercises.map((exercise) => ({
              exerciseId: exercise.exerciseId,
              name: exercise.exerciseName,
              muscleGroup: exercise.muscle,
              targetSets: exercise.targetSets,
              targetReps: exercise.targetReps,
              targetWeightKg: exercise.targetWeightKg,
            }));
          }
          if (nextSelected.length > 0) {
            setSelectedDayIds(nextSelected);
            setPlan(nextPlan);
            setActiveDayId(nextSelected[0]);
            setLastSavedSnapshot(snapshotPlan(nextSelected, nextPlan));
            setSaveConfirmed(true);
          } else {
            setLastSavedSnapshot(snapshotPlan(['monday'], createEmptyPlan()));
          }
        } else {
          setLastSavedSnapshot(snapshotPlan(['monday'], createEmptyPlan()));
        }
      } else {
        setLastSavedSnapshot(snapshotPlan(['monday'], createEmptyPlan()));
      }
    } catch {
      setLoadError('No se pudo cargar la rutina.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useEffect(() => {
    if (isReady) void load();
  }, [isReady, load]);

  const groups = useMemo(() => ['Todos', ...Array.from(new Set(catalog.map((item) => item.muscleGroup))).sort()], [catalog]);

  const filteredCatalog = useMemo(() => {
    const normalized = pickerQuery.trim().toLocaleLowerCase('es');
    return catalog.filter((exercise) => {
      const matchesGroup = activeGroup === 'Todos' || exercise.muscleGroup === activeGroup;
      const matchesQuery =
        normalized.length === 0 || `${exercise.name} ${exercise.muscleGroup}`.toLocaleLowerCase('es').includes(normalized);
      return matchesGroup && matchesQuery;
    });
  }, [activeGroup, catalog, pickerQuery]);

  const selectedDays = useMemo(() => TRAINING_DAYS.filter((day) => selectedDayIds.includes(day.id)), [selectedDayIds]);
  const activeDay = TRAINING_DAYS.find((day) => day.id === activeDayId) ?? TRAINING_DAYS[0];
  const activeExercises = plan[activeDayId];
  const incompleteDayIds = useMemo(() => selectedDayIds.filter((dayId) => plan[dayId].length === 0), [plan, selectedDayIds]);
  const currentSnapshot = useMemo(() => snapshotPlan(selectedDayIds, plan), [plan, selectedDayIds]);
  const hasChanges = currentSnapshot !== lastSavedSnapshot;
  const canSave = selectedDayIds.length > 0 && incompleteDayIds.length === 0 && !saving && Boolean(database) && hasChanges;

  function selectActiveDay(dayId: TrainingDayId): void { setActiveDayId(dayId); }

  function toggleDay(dayId: TrainingDayId): void {
    const isSelected = selectedDayIds.includes(dayId);
    if (isSelected) {
      if (selectedDayIds.length === 1) return;
      const day = TRAINING_DAYS.find((item) => item.id === dayId);
      const hasExercises = plan[dayId].length > 0;
      const removeDay = () => {
        setSaveConfirmed(false);
        setSelectedDayIds((current) => {
          const next = current.filter((id) => id !== dayId);
          if (activeDayId === dayId) setActiveDayId(next[0]);
          return next;
        });
      };
      if (hasExercises) {
        Alert.alert('Quitar día', `Si quitas ${day?.name ?? 'este día'} se eliminarán los ejercicios asignados.`, [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Quitar día', style: 'destructive', onPress: () => { setSaveConfirmed(false); setPlan((current) => ({ ...current, [dayId]: [] })); removeDay(); } },
        ]);
        return;
      }
      removeDay();
      return;
    }
    setSaveConfirmed(false);
    setSelectedDayIds((current) => {
      const next = [...current, dayId];
      next.sort((a, b) => TRAINING_DAYS.findIndex((d) => d.id === a) - TRAINING_DAYS.findIndex((d) => d.id === b));
      return next;
    });
    setActiveDayId(dayId);
  }

  function addExercise(exercise: Exercise): void {
    setSaveConfirmed(false);
    setPlan((current) => ({ ...current, [activeDayId]: [...current[activeDayId], toDraft(exercise)] }));
  }
  function removeExercise(dayId: TrainingDayId, index: number): void {
    setSaveConfirmed(false);
    setPlan((current) => ({ ...current, [dayId]: current[dayId].filter((_, itemIndex) => itemIndex !== index) }));
    setRowMenu(null);
  }
  function moveExercise(dayId: TrainingDayId, index: number, direction: -1 | 1): void {
    setSaveConfirmed(false);
    setPlan((current) => {
      const items = [...current[dayId]];
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= items.length) return current;
      const [moved] = items.splice(index, 1);
      items.splice(nextIndex, 0, moved);
      return { ...current, [dayId]: items };
    });
    setRowMenu(null);
  }
  function openEdit(dayId: TrainingDayId, index: number): void {
    const item = plan[dayId][index];
    if (!item) return;
    setEditTarget({ dayId, index });
    setEditSets(String(item.targetSets));
    setEditReps(String(item.targetReps));
    setEditWeight(String(item.targetWeightKg));
    setEditError(null);
  }
  function closeEdit(): void { setEditTarget(null); setEditError(null); }
  function saveEdit(): void {
    if (!editTarget) return;
    const sets = parsePositiveInt(editSets);
    const reps = parsePositiveInt(editReps);
    const weight = parseNonNegativeNumber(editWeight);
    if (sets === null || reps === null || weight === null) {
      setEditError('Revisa los valores. Series y repeticiones deben ser mayores que cero.');
      return;
    }
    setSaveConfirmed(false);
    setPlan((current) => {
      const items = [...current[editTarget.dayId]];
      const existing = items[editTarget.index];
      if (!existing) return current;
      items[editTarget.index] = { ...existing, targetSets: sets, targetReps: reps, targetWeightKg: weight };
      return { ...current, [editTarget.dayId]: items };
    });
    closeEdit();
  }

  async function handleSave(): Promise<void> {
    setShowValidation(true);
    if (!canSave || !database) return;
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await saveRoutine(database, {
        id: routineId ?? undefined,
        userId: LOCAL_USER_ID,
        name: 'Mi rutina',
        days: selectedDayIds.map((dayId) => ({
          weekday: DAY_TO_WEEKDAY[dayId],
          exercises: plan[dayId].map((exercise, index) => ({
            exerciseId: exercise.exerciseId,
            order: index + 1,
            targetSets: exercise.targetSets,
            targetReps: exercise.targetReps,
            targetWeightKg: exercise.targetWeightKg,
          })),
        })),
      });
      // Confirmar que quedó persistida leyéndola de DB (reflejada en datos / Entrenamiento).
      const confirmed = await getRoutineWithDays(database, saved.id);
      if (!confirmed || confirmed.days.length === 0) {
        throw new Error('La rutina se guardó pero no se pudo confirmar.');
      }
      const confirmedPlan = createEmptyPlan();
      const confirmedSelected: TrainingDayId[] = [];
      for (const day of confirmed.days) {
        const dayId = WEEKDAY_TO_DAY[day.weekday];
        if (!dayId) continue;
        confirmedSelected.push(dayId);
        confirmedPlan[dayId] = day.exercises.map((exercise) => ({
          exerciseId: exercise.exerciseId,
          name: exercise.exerciseName,
          muscleGroup: exercise.muscle,
          targetSets: exercise.targetSets,
          targetReps: exercise.targetReps,
          targetWeightKg: exercise.targetWeightKg,
        }));
      }
      if (confirmedSelected.length > 0) {
        setSelectedDayIds(confirmedSelected);
        setPlan(confirmedPlan);
        setActiveDayId((current) => (confirmedSelected.includes(current) ? current : confirmedSelected[0]));
        setLastSavedSnapshot(snapshotPlan(confirmedSelected, confirmedPlan));
      } else {
        setLastSavedSnapshot(snapshotPlan(selectedDayIds, plan));
      }
      setRoutineId(saved.id);
      setSaveConfirmed(true);
      onSaved();
    } catch (error) {
      console.error('Error guardando rutina:', error);
      const message = error instanceof Error ? error.message : 'Error desconocido.';
      setSaveError(`No se pudo guardar la rutina. ${message}`);
    } finally {
      setSaving(false);
    }
  }

  const editItem = editTarget ? plan[editTarget.dayId][editTarget.index] : null;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.screenContent, { paddingTop: insets.top + theme.spacing.md, paddingBottom: 120 + bottomPadding }]} keyboardShouldPersistTaps="handled">
        {showBack ? (
          <PressableScale accessibilityRole="button" onPress={onBack} style={styles.backButton}>
            <Text style={styles.backLabel}>Volver</Text>
          </PressableScale>
        ) : null}

        <Text style={styles.title}>Tu rutina</Text>

        <Card style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.sectionTitle}>Días de entreno</Text>
            <Text style={styles.counterText}>{selectedDayIds.length} de 7</Text>
          </View>
          <Text style={styles.sectionHint}>Elige de 1 a 7 días</Text>
          <View style={styles.dayRow}>
            {TRAINING_DAYS.map((day) => {
              const isSelected = selectedDayIds.includes(day.id);
              const isIncomplete = showValidation && isSelected && plan[day.id].length === 0;
              return (
                <DayButton
                  key={day.id}
                  label={day.label}
                  name={day.name}
                  selected={isSelected}
                  hasExercises={plan[day.id].length > 0}
                  incomplete={isIncomplete}
                  onPress={() => toggleDay(day.id)}
                />
              );
            })}
          </View>
        </Card>

        <Card style={[styles.card, styles.exercisesCard]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.sectionTitle}>Ejercicios</Text>
            <PressableScale accessibilityRole="button" accessibilityLabel="Añadir ejercicio" onPress={() => setPickerOpen(true)} style={styles.addIconButton}>
              <Feather name="plus" size={22} color={theme.colors.ink} />
            </PressableScale>
          </View>

          {selectedDays.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayTabs}>
              {selectedDays.map((day) => {
                const isActive = day.id === activeDayId;
                const isIncomplete = showValidation && plan[day.id].length === 0;
                return (
                  <DayChip key={day.id} label={day.name} count={plan[day.id].length} active={isActive} incomplete={isIncomplete} reduceMotion={Boolean(reduceMotion)} onPress={() => selectActiveDay(day.id)} />
                );
              })}
            </ScrollView>
          ) : null}

          <View style={styles.cardDivider} />

          {databaseError ? <Text style={styles.errorText}>{databaseError}</Text> : null}
          {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
          {!isReady || loading ? <Text style={styles.emptyText}>Cargando ejercicios...</Text> : null}

          {isReady && !loading && activeExercises.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconWrap}>
                <Feather name="clipboard" size={30} color={theme.colors.muted} />
              </View>
              <Text style={styles.emptyTitle}>Aún no hay ejercicios</Text>
              <ActionButton label="Añadir ejercicio" onPress={() => setPickerOpen(true)} secondary />
            </View>
          ) : null}

          {activeExercises.map((item, index) => (
            <Animated.View key={`${item.exerciseId}-${index}`} entering={reduceMotion ? undefined : FadeInDown.delay(Math.min(index, theme.motion.staggerMax) * theme.motion.staggerDelay).duration(200)} layout={reduceMotion ? undefined : LinearTransition.duration(150)}>
              {index > 0 ? <View style={styles.separator} /> : null}
              <PressableScale accessibilityRole="button" accessibilityLabel={`Editar ${item.name}`} onPress={() => openEdit(activeDayId, index)} style={styles.exerciseRow}>
                <Text style={styles.orderNumber}>{index + 1}</Text>
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{item.name}</Text>
                  <Text style={styles.exerciseMeta}>{formatTarget(item)}</Text>
                </View>
                <PressableScale accessibilityRole="button" accessibilityLabel={`Opciones para ${item.name}`} hitSlop={8} onPress={() => setRowMenu({ dayId: activeDayId, index })} style={styles.dragHandle}>
                  <Feather name="menu" size={22} color={theme.colors.muted} />
                </PressableScale>
              </PressableScale>
            </Animated.View>
          ))}
        </Card>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(theme.spacing.sm, bottomPadding) }]}>
        {showValidation && incompleteDayIds.length > 0 ? <Text style={styles.validationText}>Añade al menos un ejercicio a cada día</Text> : null}
        {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
        <ActionButton disabled={!canSave} label={saving ? 'Guardando...' : (!hasChanges && saveConfirmed ? 'Guardado ✓' : 'Guardar rutina')} onPress={() => void handleSave()} />
      </View>

      <Modal visible={pickerOpen} animationType="slide" transparent onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Añadir ejercicio</Text>
              <PressableScale accessibilityRole="button" onPress={() => setPickerOpen(false)} style={styles.modalClose}>
                <Text style={styles.modalCloseText}>Cerrar</Text>
              </PressableScale>
            </View>
            <Text style={styles.modalSubtitle}>{activeDay.name}</Text>
            <TextInput accessibilityLabel="Buscar ejercicio" onChangeText={setPickerQuery} placeholder="Buscar ejercicio" placeholderTextColor={theme.colors.muted} style={styles.searchInput} value={pickerQuery} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupRow}>
              {groups.map((group) => {
                const isActive = activeGroup === group;
                return (
                  <PressableScale key={group} accessibilityRole="button" accessibilityState={{ selected: isActive }} onPress={() => setActiveGroup(group)} style={[styles.groupChip, isActive && styles.groupChipActive]}>
                    <Text style={[styles.groupChipLabel, isActive && styles.groupChipLabelActive]}>{group}</Text>
                  </PressableScale>
                );
              })}
            </ScrollView>
            <ScrollView style={styles.catalogList} keyboardShouldPersistTaps="handled">
              {filteredCatalog.length === 0 ? <Text style={styles.emptyText}>No hay ejercicios con ese filtro.</Text> : filteredCatalog.map((exercise, index) => (
                <View key={exercise.id}>
                  {index > 0 ? <View style={styles.separator} /> : null}
                  <PressableScale accessibilityRole="button" accessibilityLabel={`Añadir ${exercise.name}`} onPress={() => addExercise(exercise)} style={styles.catalogRow}>
                    <View style={styles.exerciseInfo}>
                      <Text style={styles.exerciseName}>{exercise.name}</Text>
                      <Text style={styles.exerciseMeta}>{exercise.muscleGroup}</Text>
                    </View>
                    <Feather name="plus" size={22} color={theme.colors.muted} />
                  </PressableScale>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={editTarget !== null} animationType="slide" transparent onRequestClose={closeEdit}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar ejercicio</Text>
              <PressableScale accessibilityRole="button" onPress={closeEdit} style={styles.modalClose}>
                <Text style={styles.modalCloseText}>Cerrar</Text>
              </PressableScale>
            </View>
            <Text style={styles.modalSubtitle}>{editItem?.name ?? ''}</Text>
            <View style={styles.field}>
              <Text style={styles.label}>Series</Text>
              <TextInput accessibilityLabel="Series objetivo" keyboardType="number-pad" onChangeText={setEditSets} style={styles.input} value={editSets} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Repeticiones</Text>
              <TextInput accessibilityLabel="Repeticiones objetivo" keyboardType="number-pad" onChangeText={setEditReps} style={styles.input} value={editReps} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Peso objetivo (kg)</Text>
              <TextInput accessibilityLabel="Peso objetivo en kilogramos" keyboardType="numeric" onChangeText={setEditWeight} style={styles.input} value={editWeight} />
            </View>
            {editError ? <Text style={styles.errorText}>{editError}</Text> : null}
            <View style={styles.modalActions}><ActionButton label="Guardar cambios" onPress={saveEdit} /></View>
          </View>
        </View>
      </Modal>

      <Modal visible={rowMenu !== null} animationType="fade" transparent onRequestClose={() => setRowMenu(null)}>
        <Pressable style={styles.menuOverlay} onPress={() => setRowMenu(null)}>
          <View style={styles.menuSheet}>
            <Text style={styles.menuTitle}>{rowMenu ? plan[rowMenu.dayId][rowMenu.index]?.name : ''}</Text>
            <PressableScale accessibilityRole="button" onPress={() => rowMenu && moveExercise(rowMenu.dayId, rowMenu.index, -1)} style={styles.menuItem}><Text style={styles.menuItemText}>Subir</Text></PressableScale>
            <PressableScale accessibilityRole="button" onPress={() => rowMenu && moveExercise(rowMenu.dayId, rowMenu.index, 1)} style={styles.menuItem}><Text style={styles.menuItemText}>Bajar</Text></PressableScale>
            <PressableScale accessibilityRole="button" onPress={() => rowMenu && removeExercise(rowMenu.dayId, rowMenu.index)} style={styles.menuItem}><Text style={[styles.menuItemText, styles.menuDanger]}>Quitar</Text></PressableScale>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function DayChip({ label, count, active, incomplete, reduceMotion, onPress }: { label: string; count: number; active: boolean; incomplete: boolean; reduceMotion: boolean; onPress: () => void; }) {
  const progress = useSharedValue(active ? 1 : 0);
  const scale = useSharedValue(1);
  useEffect(() => { progress.value = withTiming(active ? 1 : 0, { duration: reduceMotion ? 0 : theme.motion.slideDuration }); }, [active, progress, reduceMotion]);
  const animatedStyle = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(progress.value, [0, 1], [theme.colors.surface, theme.colors.darkMuted]), borderColor: interpolateColor(progress.value, [0, 1], [incomplete ? theme.colors.danger : theme.colors.border, theme.colors.darkMuted]), transform: [{ scale: scale.value }] }));
  const textStyle = useAnimatedStyle(() => ({ color: interpolateColor(progress.value, [0, 1], [theme.colors.muted, theme.colors.ink]) }));
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} onPressIn={() => { scale.value = withTiming(reduceMotion ? 1 : theme.motion.pressScale, { duration: theme.motion.pressDuration }); }} onPressOut={() => { scale.value = withTiming(1, { duration: theme.motion.pressDuration }); }} style={[styles.dayChip, animatedStyle]}>
      <Animated.Text style={[styles.dayChipLabel, textStyle]}>{label} · {count}</Animated.Text>
      {active ? <Animated.View style={styles.dayChipIndicator} /> : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  screenContent: { paddingHorizontal: theme.spacing.page, paddingTop: theme.spacing.md },
  backButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingVertical: theme.spacing.xs },
  backLabel: { color: theme.colors.muted, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.secondary },
  title: { color: theme.colors.ink, fontFamily: theme.fontFamily.bold, fontSize: theme.typography.screenTitle, lineHeight: 38, marginBottom: theme.spacing.lg, marginTop: theme.spacing.xs },
  card: { marginBottom: theme.spacing.sm },
  exercisesCard: { flex: 1, minHeight: 280 },
  cardHeaderRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm },
  sectionTitle: { color: theme.colors.ink, fontFamily: theme.fontFamily.semibold, fontSize: theme.typography.sectionTitle, lineHeight: 28 },
  counterText: { color: theme.colors.muted, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.secondary },
  sectionHint: { color: theme.colors.muted, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.secondary, marginTop: theme.spacing.xs, marginBottom: theme.spacing.md },
  dayRow: { flexDirection: 'row', gap: 8 },
  dayButton: { alignItems: 'center', borderRadius: 14, borderWidth: 1, flex: 1, height: 52, justifyContent: 'center' },
  dayLabel: { fontFamily: theme.fontFamily.semibold, fontSize: theme.typography.secondary },
  dayDot: { width: 4, height: 4, borderRadius: 2, marginTop: 4, backgroundColor: 'transparent' },
  dayDotVisible: { backgroundColor: theme.colors.muted },
  dayDotVisibleSelected: { backgroundColor: theme.colors.ink },
  dayTabs: { gap: theme.spacing.xs, marginTop: theme.spacing.md, paddingBottom: theme.spacing.sm },
  dayChip: { borderRadius: theme.radius.pill, borderWidth: 1, minHeight: 48, justifyContent: 'center', paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs },
  dayChipLabel: { fontFamily: theme.fontFamily.medium, fontSize: theme.typography.caption },
  dayChipIndicator: { position: 'absolute', bottom: 6, alignSelf: 'center', width: 14, height: 2, borderRadius: 1, backgroundColor: theme.colors.ink, opacity: 0.6 },
  cardDivider: { backgroundColor: theme.colors.borderSubtle, height: 1, marginBottom: theme.spacing.xs },
  separator: { backgroundColor: theme.colors.borderSubtle, height: 1 },
  exerciseRow: { alignItems: 'center', flexDirection: 'row', minHeight: 60, paddingVertical: theme.spacing.sm },
  orderNumber: { color: theme.colors.muted, fontFamily: theme.fontFamily.medium, fontSize: theme.typography.secondary, width: 28 },
  exerciseInfo: { flex: 1, gap: 4, paddingRight: theme.spacing.sm },
  exerciseName: { color: theme.colors.ink, fontFamily: theme.fontFamily.medium, fontSize: theme.typography.body, lineHeight: 24 },
  exerciseMeta: { color: theme.colors.muted, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.secondary, lineHeight: 22 },
  dragHandle: { alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44 },
  addIconButton: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44, borderRadius: theme.radius.button, borderWidth: 1, borderColor: theme.colors.border },
  emptyState: { alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.xl, paddingHorizontal: theme.spacing.sm },
  emptyIconWrap: { width: 64, height: 64, borderRadius: 32, backgroundColor: theme.colors.darkMuted, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.xs },
  emptyTitle: { color: theme.colors.ink, fontFamily: theme.fontFamily.semibold, fontSize: theme.typography.body, marginBottom: theme.spacing.xs },
  emptyText: { color: theme.colors.muted, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.secondary, paddingVertical: theme.spacing.md },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: theme.spacing.page, paddingTop: theme.spacing.sm, backgroundColor: theme.colors.background, borderTopColor: theme.colors.borderSubtle, borderTopWidth: 1 },
  validationText: { color: theme.colors.muted, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.secondary, marginBottom: theme.spacing.sm, textAlign: 'center' },
  errorText: { color: theme.colors.danger, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.caption, marginBottom: theme.spacing.sm },
  modalOverlay: { backgroundColor: theme.colors.overlay, flex: 1, justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border, borderTopLeftRadius: theme.radius.large, borderTopRightRadius: theme.radius.large, borderTopWidth: 1, maxHeight: '88%', paddingBottom: theme.spacing.xl, paddingHorizontal: theme.spacing.page, paddingTop: theme.spacing.md },
  modalHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.xxs },
  modalTitle: { color: theme.colors.ink, fontFamily: theme.fontFamily.semibold, fontSize: theme.typography.sectionTitle },
  modalClose: { minHeight: 44, justifyContent: 'center', paddingLeft: theme.spacing.sm },
  modalCloseText: { color: theme.colors.muted, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.secondary },
  modalSubtitle: { color: theme.colors.muted, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.secondary, marginBottom: theme.spacing.md },
  searchInput: { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderRadius: 14, borderWidth: 1, color: theme.colors.ink, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.body, minHeight: 52, paddingHorizontal: theme.spacing.md },
  groupRow: { gap: theme.spacing.xs, paddingVertical: theme.spacing.md },
  groupChip: { borderColor: theme.colors.border, borderRadius: theme.radius.pill, borderWidth: 1, minHeight: 48, justifyContent: 'center', paddingHorizontal: theme.spacing.md },
  groupChipActive: { backgroundColor: theme.colors.darkMuted, borderColor: theme.colors.darkMuted },
  groupChipLabel: { color: theme.colors.muted, fontFamily: theme.fontFamily.medium, fontSize: theme.typography.caption },
  groupChipLabelActive: { color: theme.colors.ink },
  catalogList: { flexGrow: 0 },
  catalogRow: { alignItems: 'center', flexDirection: 'row', minHeight: 60, paddingVertical: theme.spacing.sm },
  field: { marginBottom: theme.spacing.md },
  label: { color: theme.colors.ink, fontFamily: theme.fontFamily.medium, fontSize: theme.typography.secondary, marginBottom: theme.spacing.xs },
  input: { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderRadius: 14, borderWidth: 1, color: theme.colors.ink, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.body, minHeight: 52, paddingHorizontal: theme.spacing.md },
  modalActions: { marginTop: theme.spacing.sm },
  menuOverlay: { backgroundColor: theme.colors.overlaySoft, flex: 1, justifyContent: 'flex-end', padding: theme.spacing.page },
  menuSheet: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.card, borderWidth: 1, padding: theme.spacing.md },
  menuTitle: { color: theme.colors.ink, fontFamily: theme.fontFamily.semibold, fontSize: theme.typography.body, marginBottom: theme.spacing.sm },
  menuItem: { justifyContent: 'center', minHeight: 48 },
  menuItemText: { color: theme.colors.ink, fontFamily: theme.fontFamily.regular, fontSize: theme.typography.body },
  menuDanger: { color: theme.colors.danger },
});

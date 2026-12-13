import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { listExercises } from '../../db/repositories/exerciseRepository';
import { addRoutineExercise, createRoutine } from '../../db/repositories/routineRepository';
import type { Exercise } from '../../db/types';
import { AppScreen, ActionButton, Card, PageTitle } from '../../components/ui';
import { useDatabase, LOCAL_USER_ID } from '../../components/DatabaseProvider';
import { theme } from '../../components/theme';

export default function NewRoutineScreen() {
  const router = useRouter();
  const { database } = useDatabase();
  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!database) {
      return;
    }
    void listExercises(database).then(setExercises).catch(() => {
      setError('No se pudo cargar el catálogo de ejercicios.');
    });
  }, [database]);

  function toggleExercise(exerciseId: string): void {
    setSelectedIds((current) =>
      current.includes(exerciseId)
        ? current.filter((id) => id !== exerciseId)
        : [...current, exerciseId],
    );
  }

  async function saveRoutine(): Promise<void> {
    if (!database || !name.trim() || selectedIds.length === 0 || saving) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const routine = await createRoutine(database, { name, userId: LOCAL_USER_ID });
      for (const [index, exerciseId] of selectedIds.entries()) {
        await addRoutineExercise(database, {
          routineId: routine.id,
          exerciseId,
          order: index,
          targetSets: 3,
          restSecs: 90,
        });
      }
      router.replace('/');
    } catch {
      setError('No se pudo guardar la rutina. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppScreen>
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backLabel}>‹  Volver</Text>
      </Pressable>
      <PageTitle
        eyebrow="NUEVO PLAN"
        title="Crear rutina"
        subtitle="Elige los ejercicios que quieres tener a mano en tu próximo entrenamiento."
      />

      <Text style={styles.fieldLabel}>Nombre de la rutina</Text>
      <TextInput
        accessibilityLabel="Nombre de la rutina"
        maxLength={60}
        onChangeText={setName}
        placeholder="Ej. Empuje A"
        placeholderTextColor={theme.colors.muted}
        style={styles.nameInput}
        value={name}
      />

      <View style={styles.exerciseHeading}>
        <Text style={styles.fieldLabel}>Ejercicios</Text>
        <Text style={styles.selectedCount}>{selectedIds.length} seleccionados</Text>
      </View>

      <View style={styles.exerciseList}>
        {exercises.map((exercise, index) => {
          const selected = selectedIds.includes(exercise.id);
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              key={exercise.id}
              onPress={() => toggleExercise(exercise.id)}
              style={[styles.exerciseRow, selected && styles.exerciseRowSelected]}
            >
              <View style={[styles.orderBadge, selected && styles.orderBadgeSelected]}>
                <Text style={[styles.orderText, selected && styles.orderTextSelected]}>
                  {selected ? selectedIds.indexOf(exercise.id) + 1 : String(index + 1).padStart(2, '0')}
                </Text>
              </View>
              <View style={styles.exerciseInfo}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.muscleGroup}>{exercise.muscleGroup}</Text>
              </View>
              <Text style={[styles.checkMark, selected && styles.checkMarkSelected]}>
                {selected ? '✓' : '+'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <Card style={styles.defaultsCard}>
        <Text style={styles.defaultsTitle}>Ajustes iniciales</Text>
        <Text style={styles.defaultsText}>3 series por ejercicio · 90 s de descanso</Text>
      </Card>
      <ActionButton
        disabled={!name.trim() || selectedIds.length === 0 || saving}
        label={saving ? 'Guardando…' : 'Guardar rutina'}
        onPress={() => void saveRoutine()}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 14,
    paddingVertical: 6,
  },
  backLabel: {
    color: theme.colors.accentDark,
    fontSize: 14,
    fontWeight: '800',
  },
  fieldLabel: {
    color: theme.colors.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  nameInput: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.small,
    borderWidth: 1,
    color: theme.colors.ink,
    fontSize: 16,
    marginBottom: 24,
    marginTop: 9,
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  exerciseHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  selectedCount: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  exerciseList: {
    gap: 8,
    marginBottom: 20,
  },
  exerciseRow: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 11,
  },
  exerciseRowSelected: {
    borderColor: theme.colors.accentDark,
  },
  orderBadge: {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 12,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  orderBadgeSelected: {
    backgroundColor: theme.colors.accent,
  },
  orderText: {
    color: theme.colors.muted,
    fontSize: 11,
    fontWeight: '900',
  },
  orderTextSelected: {
    color: theme.colors.ink,
  },
  exerciseInfo: {
    flex: 1,
    gap: 3,
  },
  exerciseName: {
    color: theme.colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  muscleGroup: {
    color: theme.colors.muted,
    fontSize: 12,
  },
  checkMark: {
    color: theme.colors.muted,
    fontSize: 22,
    fontWeight: '500',
    paddingHorizontal: 7,
  },
  checkMarkSelected: {
    color: theme.colors.accentDark,
  },
  defaultsCard: {
    backgroundColor: theme.colors.surfaceMuted,
    borderColor: 'transparent',
    gap: 4,
    marginBottom: 16,
  },
  defaultsTitle: {
    color: theme.colors.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  defaultsText: {
    color: theme.colors.muted,
    fontSize: 12,
  },
  errorText: {
    color: theme.colors.danger,
    marginBottom: 10,
  },
});

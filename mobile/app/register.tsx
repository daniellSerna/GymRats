import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppScreen, ActionButton } from '../components/ui';
import { theme } from '../components/theme';
import { getLocalProfile, saveLocalProfile } from '../lib/profileRepository';
import { useDatabase, LOCAL_USER_ID } from '../components/DatabaseProvider';
import { getLocalUser, upsertLocalUser } from '../db/repositories/userRepository';

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) ? value : Number.NaN;
}

export default function RegisterScreen() {
  const router = useRouter();
  const { database, isReady } = useDatabase();
  const [name, setName] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [touched, setTouched] = useState({ name: false, weight: false, height: false });
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'name' | 'weight' | 'height' | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const localProfile = await getLocalProfile();
        if (!active) return;
        if (localProfile) {
          router.replace('/');
          return;
        }
        if (database) {
          const dbUser = await getLocalUser(database, LOCAL_USER_ID);
          if (!active) return;
          if (dbUser && dbUser.name.trim().length > 0) {
            router.replace('/');
            return;
          }
        }
        if (active) setChecking(false);
      } catch {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [database, router]);

  const trimmedName = name.trim();
  const nameError =
    touched.name && trimmedName.length === 0
      ? 'El nombre es obligatorio.'
      : touched.name && trimmedName.length > 30
        ? 'El nombre debe tener 30 caracteres o menos.'
        : null;

  const weightValue = parseOptionalNumber(weight);
  const weightError =
    touched.weight && weight.trim().length > 0 && (Number.isNaN(weightValue) || weightValue === null || weightValue < 20 || weightValue > 300)
      ? 'El peso debe estar entre 20 y 300 kg.'
      : null;

  const heightValue = parseOptionalNumber(height);
  const heightError =
    touched.height && height.trim().length > 0 && (Number.isNaN(heightValue) || heightValue === null || heightValue < 100 || heightValue > 250)
      ? 'La altura debe estar entre 100 y 250 cm.'
      : null;

  const isNameValid = trimmedName.length > 0 && trimmedName.length <= 30;
  const isWeightValid = weight.trim().length === 0 || (!Number.isNaN(weightValue) && weightValue !== null && weightValue >= 20 && weightValue <= 300);
  const isHeightValid = height.trim().length === 0 || (!Number.isNaN(heightValue) && heightValue !== null && heightValue >= 100 && heightValue <= 250);
  const canSubmit = isNameValid && isWeightValid && isHeightValid && !saving && !checking && isReady;

  async function handleContinue(): Promise<void> {
    setTouched({ name: true, weight: true, height: true });
    if (!isNameValid || !isWeightValid || !isHeightValid || saving || !database) {
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const profile = {
        name: trimmedName,
        weightKg: weight.trim().length === 0 ? null : (weightValue as number),
        heightCm: height.trim().length === 0 ? null : (heightValue as number),
      };
      await upsertLocalUser(database, { id: LOCAL_USER_ID, ...profile, email: null });
      await saveLocalProfile(profile);
      router.replace('/routine/new?onboarding=1');
    } catch {
      setSaveError('No se pudo guardar el perfil. Inténtalo de nuevo.');
      setSaving(false);
    }
  }

  if (checking) {
    return <View style={styles.loadingScreen} />;
  }

  return (
    <AppScreen contentStyle={styles.content}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <View style={styles.body}>
          <View style={styles.header}>
            <Text style={styles.title}>Crea tu perfil</Text>
            <Text style={styles.subtitle}>Solo lo básico.</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Nombre</Text>
            <TextInput
              accessibilityLabel="Nombre"
              autoCapitalize="words"
              maxLength={30}
              onBlur={() => setTouched((current) => ({ ...current, name: true }))}
              onChangeText={setName}
              onFocus={() => setFocusedField('name')}
              placeholder="Tu nombre"
              placeholderTextColor={theme.colors.muted}
              returnKeyType="next"
              style={[styles.input, focusedField === 'name' && styles.inputFocused, nameError ? styles.inputError : null]}
              value={name}
            />
            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              Peso (kg) <Text style={styles.optional}>· Opcional</Text>
            </Text>
            <TextInput
              accessibilityLabel="Peso en kilogramos"
              keyboardType="numeric"
              onBlur={() => setTouched((current) => ({ ...current, weight: true }))}
              onChangeText={setWeight}
              onFocus={() => setFocusedField('weight')}
              placeholder="70"
              placeholderTextColor={theme.colors.muted}
              returnKeyType="next"
              style={[styles.input, focusedField === 'weight' && styles.inputFocused, weightError ? styles.inputError : null]}
              value={weight}
            />
            {weightError ? <Text style={styles.errorText}>{weightError}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              Altura (cm) <Text style={styles.optional}>· Opcional</Text>
            </Text>
            <TextInput
              accessibilityLabel="Altura en centímetros"
              keyboardType="numeric"
              onBlur={() => setTouched((current) => ({ ...current, height: true }))}
              onChangeText={setHeight}
              onFocus={() => setFocusedField('height')}
              placeholder="175"
              placeholderTextColor={theme.colors.muted}
              returnKeyType="done"
              style={[styles.input, focusedField === 'height' && styles.inputFocused, heightError ? styles.inputError : null]}
              value={height}
            />
            {heightError ? <Text style={styles.errorText}>{heightError}</Text> : null}
          </View>

          {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
        </View>

        <View style={styles.footer}>
          <ActionButton
            disabled={!canSubmit}
            label={saving ? 'Guardando...' : 'Continuar'}
            onPress={() => void handleContinue()}
          />
        </View>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: theme.spacing.lg,
  },
  keyboard: {
    flex: 1,
    justifyContent: 'space-between',
  },
  body: {
    flex: 1,
  },
  header: {
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xl,
    marginTop: theme.spacing.xl,
  },
  title: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.typography.screenTitle,
    lineHeight: 38,
  },
  subtitle: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.typography.secondary,
    lineHeight: theme.typography.secondaryLineHeight,
  },
  field: {
    marginBottom: theme.spacing.md,
  },
  label: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.typography.secondary,
    marginBottom: theme.spacing.xs,
  },
  optional: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.regular,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.button,
    borderWidth: 1,
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.typography.body,
    minHeight: 52,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  inputFocused: {
    borderColor: theme.colors.accent,
  },
  inputError: {
    borderColor: theme.colors.danger,
  },
  errorText: {
    color: theme.colors.danger,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.xs,
  },
  footer: {
    paddingTop: theme.spacing.lg,
  },
});

import { useRouter } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { theme } from './theme';

interface AppScreenProps extends PropsWithChildren {
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

export function AppScreen({ children, scroll = true, contentStyle }: AppScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  compact?: boolean;
}

export function ActionButton({
  label,
  onPress,
  disabled = false,
  secondary = false,
  compact = false,
}: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondaryButton,
        compact && styles.compactButton,
        disabled && styles.disabledButton,
        pressed && !disabled && styles.pressedButton,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function PageTitle({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.pageTitle}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function BottomNavigation({ active }: { active: 'routines' | 'history' }) {
  const router = useRouter();
  const items: { label: string; route: '/' | '/history'; key: 'routines' | 'history' }[] = [
    { label: 'Rutinas', route: '/', key: 'routines' },
    { label: 'Historial', route: '/history', key: 'history' },
  ];

  return (
    <View style={styles.bottomNav}>
      {items.map((item) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: active === item.key }}
          key={item.key}
          onPress={() => router.navigate(item.route)}
          style={[styles.navItem, active === item.key && styles.navItemActive]}
        >
          <Text style={[styles.navText, active === item.key && styles.navTextActive]}>
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function LoadingState({ label = 'Cargando…' }: { label?: string }) {
  return (
    <View style={styles.centerState}>
      <ActivityIndicator color={theme.colors.accentDark} />
      <Text style={styles.subtitle}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <Card style={styles.emptyCard}>
      <View style={styles.emptyMark}>
        <Text style={styles.emptyMarkText}>+</Text>
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.subtitle}>{message}</Text>
      {action}
    </Card>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.page,
    paddingTop: 16,
    paddingBottom: 28,
  },
  fill: {
    flex: 1,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.medium,
    borderWidth: 1,
    padding: 18,
  },
  button: {
    alignItems: 'center',
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.pill,
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: 22,
  },
  secondaryButton: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  compactButton: {
    minHeight: 44,
    paddingHorizontal: 16,
  },
  disabledButton: {
    opacity: 0.45,
  },
  pressedButton: {
    opacity: 0.76,
  },
  buttonText: {
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButtonText: {
    color: theme.colors.ink,
  },
  pageTitle: {
    gap: 7,
    marginBottom: 24,
    marginTop: 10,
  },
  eyebrow: {
    color: theme.colors.accentDark,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  title: {
    color: theme.colors.ink,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  subtitle: {
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  bottomNav: {
    backgroundColor: theme.colors.surface,
    borderTopColor: theme.colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 10,
    paddingBottom: 8,
    paddingHorizontal: theme.spacing.page,
    paddingTop: 10,
  },
  navItem: {
    alignItems: 'center',
    borderRadius: theme.radius.pill,
    flex: 1,
    paddingVertical: 13,
  },
  navItemActive: {
    backgroundColor: theme.colors.dark,
  },
  navText: {
    color: theme.colors.muted,
    fontSize: 14,
    fontWeight: '700',
  },
  navTextActive: {
    color: theme.colors.accent,
  },
  centerState: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 180,
  },
  emptyCard: {
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 24,
  },
  emptyMark: {
    alignItems: 'center',
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.pill,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  emptyMarkText: {
    color: theme.colors.ink,
    fontSize: 26,
    fontWeight: '500',
    marginTop: -2,
  },
  cardTitle: {
    color: theme.colors.ink,
    fontSize: 18,
    fontWeight: '800',
  },
});

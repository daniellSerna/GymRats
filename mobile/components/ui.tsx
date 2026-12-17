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

export function BottomNavigation({ active }: { active: 'routines' | 'training' }) {
  const router = useRouter();
  const items: { label: string; route: '/' | '/history'; key: 'routines' | 'training' }[] = [
    { label: 'Rutinas', route: '/', key: 'routines' },
    { label: 'Entrenamiento', route: '/history', key: 'training' },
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
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  fill: {
    flex: 1,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.medium,
    borderWidth: StyleSheet.hairlineWidth,
    padding: theme.spacing.md,
  },
  button: {
    alignItems: 'center',
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.button,
    justifyContent: 'center',
    minHeight: theme.spacing.button,
    paddingHorizontal: theme.spacing.lg,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderColor: theme.colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  compactButton: {
    minHeight: theme.spacing.touch,
    paddingHorizontal: theme.spacing.md,
  },
  disabledButton: {
    opacity: 0.45,
  },
  pressedButton: {
    opacity: 0.76,
  },
  buttonText: {
    color: theme.colors.ink,
    fontSize: theme.typography.body,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: theme.colors.ink,
  },
  pageTitle: {
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
    marginTop: theme.spacing.xs,
  },
  eyebrow: {
    color: theme.colors.accentDark,
    fontSize: theme.typography.status,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  title: {
    color: theme.colors.ink,
    fontSize: theme.typography.screenTitle,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: theme.colors.muted,
    fontSize: theme.typography.secondary,
    lineHeight: theme.typography.secondaryLineHeight,
  },
  bottomNav: {
    backgroundColor: theme.colors.surface,
    borderTopColor: theme.colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: theme.spacing.xs,
    paddingBottom: theme.spacing.xs,
    paddingHorizontal: theme.spacing.page,
    paddingTop: theme.spacing.xs,
  },
  navItem: {
    alignItems: 'center',
    borderRadius: theme.radius.small,
    flex: 1,
    justifyContent: 'center',
    minHeight: theme.spacing.touch,
  },
  navItemActive: {
    backgroundColor: theme.colors.dark,
  },
  navText: {
    color: theme.colors.muted,
    fontSize: theme.typography.caption,
    fontWeight: '500',
  },
  navTextActive: {
    color: theme.colors.accent,
    fontWeight: '600',
  },
  centerState: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    justifyContent: 'center',
    minHeight: theme.dimensions.emptyStateMinHeight,
  },
  emptyCard: {
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.lg,
  },
  emptyMark: {
    alignItems: 'center',
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.pill,
    height: theme.dimensions.emptyMark,
    justifyContent: 'center',
    width: theme.dimensions.emptyMark,
  },
  emptyMarkText: {
    color: theme.colors.ink,
    fontSize: theme.typography.emptyMark,
    fontWeight: '500',
    marginTop: -theme.spacing.xxs / 2,
  },
  cardTitle: {
    color: theme.colors.ink,
    fontSize: theme.typography.cardTitle,
    fontWeight: '800',
  },
});

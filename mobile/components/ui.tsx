import { useRouter } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { theme } from './theme';

interface AppScreenProps extends PropsWithChildren {
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function AppScreen({ children, scroll = true, contentStyle }: AppScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.safeArea}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + theme.spacing.md },
            contentStyle,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.content,
            styles.fill,
            { paddingTop: insets.top + theme.spacing.md },
            contentStyle,
          ]}
        >
          {children}
        </View>
      )}
    </View>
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
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const enabledValue = useSharedValue(disabled ? 0 : 1);

  enabledValue.value = withTiming(disabled ? 0 : 1, {
    duration: reduceMotion ? 0 : theme.motion.fadeDuration,
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: secondary ? 1 : 0.4 + enabledValue.value * 0.6,
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        if (disabled) return;
        scale.value = withTiming(reduceMotion ? 1 : theme.motion.pressScale, {
          duration: theme.motion.pressDuration,
        });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: theme.motion.pressDuration });
      }}
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        compact && styles.compactButton,
        secondary && disabled && styles.secondaryDisabled,
        animatedStyle,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{label}</Text>
    </AnimatedPressable>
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

type TabKey = 'routines' | 'training';

const TAB_ITEMS: Array<{
  key: TabKey;
  label: string;
  route: '/' | '/history';
  icon: React.ComponentProps<typeof Feather>['name'];
}> = [
  { key: 'routines', label: 'Rutinas', route: '/', icon: 'list' },
  { key: 'training', label: 'Entrenamiento', route: '/history', icon: 'activity' },
];

export function BottomNavigation({ active }: { active: TabKey }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  return (
    <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, theme.spacing.xs) }]}>
      {TAB_ITEMS.map((item) => {
        const isActive = active === item.key;
        const color = isActive ? theme.colors.accent : 'rgba(242, 242, 242, 0.65)';
        return (
          <TabButton
            key={item.key}
            label={item.label}
            icon={item.icon}
            color={color}
            active={isActive}
            reduceMotion={Boolean(reduceMotion)}
            onPress={() => router.navigate(item.route)}
          />
        );
      })}
    </View>
  );
}

function TabButton({
  label,
  icon,
  color,
  active,
  reduceMotion,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  color: string;
  active: boolean;
  reduceMotion: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withTiming(reduceMotion ? 1 : theme.motion.pressScale, {
          duration: theme.motion.pressDuration,
        });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: theme.motion.pressDuration });
      }}
      style={[styles.navItem, animatedStyle]}
    >
      <Feather name={icon} size={26} color={color} />
      <Text style={[styles.navText, { color }]}>{label}</Text>
      <View style={[styles.navIndicator, active && styles.navIndicatorActive]} />
    </AnimatedPressable>
  );
}

export function LoadingState({ label = 'Cargando...' }: { label?: string }) {
  return (
    <View style={styles.centerState}>
      <ActivityIndicator color={theme.colors.accent} />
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
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.subtitle}>{message}</Text>
      {action}
    </View>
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
    paddingBottom: theme.spacing.lg,
  },
  fill: {
    flex: 1,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    padding: theme.spacing.md,
  },
  button: {
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.button,
    justifyContent: 'center',
    minHeight: 56,
    paddingHorizontal: theme.spacing.lg,
  },
  secondaryButton: {
    alignSelf: 'stretch',
    backgroundColor: 'transparent',
    borderColor: theme.colors.border,
    borderWidth: 1,
    minHeight: 52,
  },
  compactButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: theme.spacing.md,
  },
  secondaryDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.typography.body,
  },
  secondaryButtonText: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
  },
  pageTitle: {
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
    marginTop: theme.spacing.xs,
  },
  eyebrow: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.typography.status,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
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
  bottomNav: {
    backgroundColor: theme.colors.background,
    borderTopColor: theme.colors.borderSubtle,
    borderTopWidth: 1,
    flexDirection: 'row',
    minHeight: theme.dimensions.tabBarHeight,
    paddingHorizontal: theme.spacing.page,
    paddingTop: theme.spacing.xs,
  },
  navItem: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
    justifyContent: 'center',
    minHeight: 56,
    paddingVertical: theme.spacing.xs,
  },
  navText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.typography.caption,
  },
  navIndicator: {
    borderRadius: theme.radius.pill,
    height: 3,
    marginTop: 2,
    width: 18,
    backgroundColor: 'transparent',
  },
  navIndicatorActive: {
    backgroundColor: theme.colors.accent,
  },
  centerState: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    justifyContent: 'center',
    minHeight: theme.dimensions.emptyStateMinHeight,
  },
  emptyState: {
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.lg,
  },
  emptyTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.typography.sectionTitle,
  },
});

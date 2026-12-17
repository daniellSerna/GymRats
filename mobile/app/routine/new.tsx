import { useRouter, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoutineEditor } from '../../components/RoutineEditor';
import { theme } from '../../components/theme';

export default function NewRoutineScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { onboarding } = useLocalSearchParams<{ onboarding?: string }>();

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <RoutineEditor
        onSaved={() => router.replace('/')}
        showBack={onboarding !== '1'}
        onBack={() => router.back()}
        bottomPadding={Math.max(insets.bottom, theme.spacing.md)}
      />
    </View>
  );
}

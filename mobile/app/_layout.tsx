import { Stack } from 'expo-router';
import { DatabaseProvider } from '../components/DatabaseProvider';
import { theme } from '../components/theme';

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
          animation: 'slide_from_right',
        }}
      />
    </DatabaseProvider>
  );
}

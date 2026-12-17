import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { RoutineEditor } from '../components/RoutineEditor';
import { BottomNavigation } from '../components/ui';
import { getLocalProfile } from '../lib/profileRepository';
import { theme } from '../components/theme';

export default function RoutinesScreen() {
  const router = useRouter();
  const [checkingProfile, setCheckingProfile] = useState(true);

  useEffect(() => {
    let active = true;
    void getLocalProfile()
      .then((profile) => {
        if (!active) {
          return;
        }
        if (!profile) {
          router.replace('/register');
          return;
        }
        setCheckingProfile(false);
      })
      .catch(() => {
        if (active) {
          // Si falla la lectura local, no bloqueamos la pantalla de rutinas.
          setCheckingProfile(false);
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (checkingProfile) {
    return <View style={{ flex: 1, backgroundColor: theme.colors.background }} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <RoutineEditor onSaved={() => {}} bottomPadding={0} />
      <BottomNavigation active="routines" />
    </View>
  );
}

import Storage from 'expo-sqlite/kv-store';

export interface LocalProfile {
  name: string;
  weightKg: number | null;
  heightCm: number | null;
}

const PROFILE_KEY = 'gymrats.localProfile';

export async function getLocalProfile(): Promise<LocalProfile | null> {
  const raw = await Storage.getItem(PROFILE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    if (typeof parsed.name !== 'string' || parsed.name.trim().length === 0) {
      return null;
    }
    return {
      name: parsed.name,
      weightKg: typeof parsed.weightKg === 'number' ? parsed.weightKg : null,
      heightCm: typeof parsed.heightCm === 'number' ? parsed.heightCm : null,
    };
  } catch {
    return null;
  }
}

export async function saveLocalProfile(profile: LocalProfile): Promise<void> {
  await Storage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

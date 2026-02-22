import { useCallback, useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HAPTICS_KEY = '@flashcards_haptics';

export function useHaptics() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(HAPTICS_KEY).then((v) => {
      setEnabled(v !== 'false');
    });
  }, []);

  const triggerMedium = useCallback(() => {
    if (enabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [enabled]);

  const triggerTabHaptic = useCallback(() => {
    if (enabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [enabled]);

  return { triggerMedium, triggerTabHaptic, hapticsEnabled: enabled, setHapticsEnabled: setEnabled };
}

export async function getHapticsEnabled(): Promise<boolean> {
  const v = await AsyncStorage.getItem(HAPTICS_KEY);
  return v !== 'false';
}

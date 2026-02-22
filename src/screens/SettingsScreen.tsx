import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Switch, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../services/firebase';
import { colors } from '../theme/colors';

const HAPTICS_KEY = '@flashcards_haptics';
const NOTIFICATIONS_KEY = '@flashcards_notifications';

export default function SettingsScreen() {
  const { user, signInWithGoogle, signOut } = useAuth();
  const [haptics, setHaptics] = useState(true);
  const [notifications, setNotifications] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(HAPTICS_KEY).then((v) => setHaptics(v !== 'false'));
    AsyncStorage.getItem(NOTIFICATIONS_KEY).then((v) => setNotifications(v === 'true'));
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, 'users', user.uid)).then((snap) => {
      const data = snap.data();
      if (data?.settings?.haptics !== undefined) setHaptics(data.settings.haptics);
      if (data?.settings?.notifications !== undefined) setNotifications(data.settings.notifications);
    });
  }, [user?.uid]);

  const onHapticsChange = async (v: boolean) => {
    setHaptics(v);
    await AsyncStorage.setItem(HAPTICS_KEY, String(v));
    if (user?.uid) {
      await setDoc(doc(db, 'users', user.uid), { settings: { haptics: v, notifications } }, { merge: true });
    }
  };

  const onNotificationsChange = async (v: boolean) => {
    setNotifications(v);
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, String(v));
    if (user?.uid) {
      await setDoc(doc(db, 'users', user.uid), { settings: { haptics, notifications: v } }, { merge: true });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Account</Text>
          <View style={styles.row}>
            {user ? (
              <>
                <Text style={styles.label}>{user.email ?? user.uid}</Text>
                <Pressable style={styles.button} onPress={signOut}>
                  <Text style={styles.buttonText}>Sign Out</Text>
                </Pressable>
              </>
            ) : (
              <Pressable style={[styles.button, styles.primaryButton]} onPress={signInWithGoogle}>
                <Text style={styles.primaryButtonText}>Google Sign-In</Text>
              </Pressable>
            )}
          </View>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Preferences</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Haptic Feedback</Text>
            <Switch value={haptics} onValueChange={onHapticsChange} trackColor={{ false: colors.card, true: colors.primary }} thumbColor="#fff" />
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Notifications</Text>
            <Switch value={notifications} onValueChange={onNotificationsChange} trackColor={{ false: colors.card, true: colors.primary }} thumbColor="#fff" />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  section: { marginBottom: 24 },
  sectionHeader: { color: colors.textSecondary, fontSize: 13, marginBottom: 8, marginLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.card, borderRadius: colors.radius, padding: 16, marginBottom: 8 },
  label: { color: colors.text, fontSize: 16 },
  button: { paddingVertical: 8, paddingHorizontal: 16 },
  buttonText: { color: colors.primary, fontSize: 16 },
  primaryButton: { backgroundColor: colors.primary, borderRadius: 8 },
  primaryButtonText: { color: colors.text, fontSize: 16 },
});

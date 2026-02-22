import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, ListRenderItem } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight, ArrowLeft, MoreVertical } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { useHaptics } from '../hooks/useHaptics';
import { getDecks, getCardsForTodayCount } from '../services/data';
import type { HomeStackParamList } from '../navigation/types';
import type { Folder, Deck } from '../types';
import { colors } from '../theme/colors';

type Nav = NativeStackNavigationProp<HomeStackParamList, 'Folder'>;
type Route = RouteProp<HomeStackParamList, 'Folder'>;

export default function FolderView() {
  const { user } = useAuth();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { folder } = route.params;
  const { triggerMedium } = useHaptics();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [todayCounts, setTodayCounts] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    if (!user?.uid) return;
    const list = await getDecks(user.uid, folder.id);
    setDecks(list);
    const counts: Record<string, number> = {};
    for (const d of list) {
      counts[d.id] = await getCardsForTodayCount(user.uid, d.id);
    }
    setTodayCounts(counts);
  }, [user?.uid, folder.id]);

  useEffect(() => {
    load();
  }, [load]);

  const onDeckPress = useCallback(
    (deck: Deck) => {
      triggerMedium();
      navigation.navigate('Deck', { deck });
    },
    [triggerMedium, navigation]
  );

  const renderItem: ListRenderItem<Deck> = useCallback(
    ({ item }) => (
      <Pressable style={styles.row} onPress={() => onDeckPress(item)}>
        <View style={styles.rowCenter}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.rowSubtitle}>Cards for today: {todayCounts[item.id] ?? 0}</Text>
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </Pressable>
    ),
    [onDeckPress, todayCounts]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {folder.name}
        </Text>
        <Pressable hitSlop={12}>
          <MoreVertical size={24} color={colors.text} />
        </Pressable>
      </View>

      <FlatList
        data={decks}
        keyExtractor={(d) => d.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.empty}>No decks in this folder.</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { color: colors.text, fontSize: 18, flex: 1, textAlign: 'center', marginHorizontal: 8 },
  listContent: { padding: 16, paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: colors.radius,
    padding: 16,
    marginBottom: 10,
  },
  rowCenter: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 16 },
  rowSubtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  empty: { color: colors.textSecondary, textAlign: 'center', marginTop: 24 },
});

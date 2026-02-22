import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  ActionSheetIOS,
  Alert,
  ListRenderItem,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DraggableFlatList, { RenderItemParams, ScaleDecorator } from 'react-native-draggable-flatlist';
import BottomSheet from '@gorhom/bottom-sheet';
import { Flame, Pencil, Check, Folder, ChevronRight, GripVertical } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { useHaptics } from '../hooks/useHaptics';
import {
  getHomeList,
  getHomeOrder,
  setHomeOrder,
  createFolder,
  createDeck,
  deleteFolder,
  deleteDeck,
  renameFolder,
  renameDeck,
  getCardsForTodayCount,
} from '../services/data';
import type { HomeStackParamList } from '../navigation/types';
import type { HomeListItem, Folder, Deck } from '../types';
import { AddContentSheet } from '../components/AddContentSheet';
import { colors } from '../theme/colors';

type Nav = NativeStackNavigationProp<HomeStackParamList, 'Home'>;

function homeListId(item: HomeListItem): string {
  return item.type === 'folder' ? `f:${item.folder.id}` : `d:${item.deck.id}`;
}

export default function HomeScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<Nav>();
  const { triggerMedium } = useHaptics();
  const [items, setItems] = useState<HomeListItem[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [streak, setStreak] = useState(0);
  const [deckTodayCount, setDeckTodayCount] = useState<Record<string, number>>({});
  const bottomSheetRef = React.useRef<BottomSheet>(null);

  const load = useCallback(async () => {
    if (!user?.uid) {
      setItems([]);
      return;
    }
    const [list, order] = await Promise.all([getHomeList(user.uid), getHomeOrder(user.uid)]);
    const folderMap = new Map(list.folders.map((f) => [f.id, f]));
    const deckMap = new Map(list.rootDecks.map((d) => [d.id, d]));
    const merged: HomeListItem[] = [];
    if (order.length) {
      for (const id of order) {
        if (id.startsWith('f:')) {
          const f = folderMap.get(id.slice(2));
          if (f) merged.push({ type: 'folder', folder: f });
        } else if (id.startsWith('d:')) {
          const d = deckMap.get(id.slice(2));
          if (d) merged.push({ type: 'deck', deck: d });
        }
      }
    }
    list.folders.forEach((f) => {
      if (!order.includes(`f:${f.id}`)) merged.push({ type: 'folder', folder: f });
    });
    list.rootDecks.forEach((d) => {
      if (!order.includes(`d:${d.id}`)) merged.push({ type: 'deck', deck: d });
    });
    setItems(merged);
    const counts: Record<string, number> = {};
    for (const d of list.rootDecks) {
      counts[d.id] = await getCardsForTodayCount(user.uid, d.id);
    }
    setDeckTodayCount(counts);
  }, [user?.uid]);

  useEffect(() => {
    load();
  }, [load]);

  const onPlus = useCallback(() => {
    triggerMedium();
    bottomSheetRef.current?.expand();
  }, [triggerMedium]);

  const onEditToggle = useCallback(() => {
    setIsEditing((e) => !e);
  }, []);

  const onCreateDeck = useCallback(
    async (name: string) => {
      if (!user?.uid) return;
      await createDeck(user.uid, name, null);
      load();
    },
    [user?.uid, load]
  );

  const onCreateFolder = useCallback(
    async (name: string) => {
      if (!user?.uid) return;
      await createFolder(user.uid, name);
      load();
    },
    [user?.uid, load]
  );

  const onImport = useCallback(() => {
    Alert.alert('Import', 'Import from Anki, Quizlet or CSV – coming soon.');
  }, []);

  const onItemPress = useCallback(
    (item: HomeListItem) => {
      if (isEditing) return;
      triggerMedium();
      if (item.type === 'folder') {
        navigation.navigate('Folder', { folder: item.folder });
      } else {
        navigation.navigate('Deck', { deck: item.deck });
      }
    },
    [isEditing, triggerMedium, navigation]
  );

  const onDragEnd = useCallback(
    async ({ data }: { data: HomeListItem[] }) => {
      setItems(data);
      if (!user?.uid) return;
      await setHomeOrder(
        user.uid,
        data.map((i) => homeListId(i))
      );
    },
    [user?.uid]
  );

  const showItemActions = useCallback(
    (item: HomeListItem) => {
      const name = item.type === 'folder' ? item.folder.name : item.deck.name;
      const doRename = () => {
        if (!user?.uid) return;
        if (Platform.OS === 'ios') {
          Alert.prompt('Rename', 'New name', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'OK',
              onPress: async (value) => {
                if (!value?.trim()) return;
                if (item.type === 'folder') {
                  await renameFolder(user.uid, item.folder.id, value.trim());
                } else {
                  await renameDeck(user.uid, item.deck.id, value.trim());
                }
                load();
              },
            },
          ]);
        } else {
          Alert.alert('Rename', 'Use edit to rename (or add a modal).');
        }
      };
      const doDelete = () => {
        if (!user?.uid) return;
        Alert.alert('Delete', `Delete "${name}"?`, [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              if (item.type === 'folder') {
                await deleteFolder(user.uid, item.folder.id);
              } else {
                await deleteDeck(user.uid, item.deck.id);
              }
              load();
            },
          },
        ]);
      };
      if (Platform.OS === 'ios') {
        ActionSheetIOS.showActionSheetWithOptions(
          {
            options: ['Cancel', 'Rename', 'Delete'],
            destructiveButtonIndex: 2,
            cancelButtonIndex: 0,
            title: name,
          },
          (idx) => {
            if (idx === 1) doRename();
            else if (idx === 2) doDelete();
          }
        );
      } else {
        Alert.alert(name, undefined, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Rename', onPress: doRename },
          { text: 'Delete', style: 'destructive', onPress: doDelete },
        ]);
      }
    },
    [user?.uid, load]
  );

  const renderItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<HomeListItem>) => {
      const isFolder = item.type === 'folder';
      const name = isFolder ? item.folder.name : item.deck.name;
      const id = homeListId(item);
      const todayCount = !isFolder ? deckTodayCount[item.deck.id] ?? 0 : null;

      return (
        <ScaleDecorator>
          <Pressable
            style={[styles.row, isActive && styles.rowActive]}
            onPress={() => onItemPress(item)}
            onLongPress={isEditing ? drag : undefined}
          >
            {isEditing && (
              <Pressable onPressIn={drag} style={styles.handle}>
                <GripVertical size={22} color={colors.textSecondary} />
              </Pressable>
            )}
            {isFolder && (
              <View style={styles.iconWrap}>
                <Folder size={24} color={colors.primary} />
              </View>
            )}
            <View style={styles.rowCenter}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {name}
              </Text>
              {!isFolder && todayCount !== null && (
                <Text style={styles.rowSubtitle}>Cards for today: {todayCount}</Text>
              )}
            </View>
            {!isEditing && <ChevronRight size={20} color={colors.textSecondary} />}
            {isEditing && (
              <Pressable onPress={() => showItemActions(item)} style={styles.menuBtn}>
                <Text style={styles.menuBtnText}>⋯</Text>
              </Pressable>
            )}
          </Pressable>
        </ScaleDecorator>
      );
    },
    [isEditing, onItemPress, showItemActions, deckTodayCount]
  );

  const renderFlatItem: ListRenderItem<HomeListItem> = useCallback(
    ({ item }) => {
      const isFolder = item.type === 'folder';
      const name = isFolder ? item.folder.name : item.deck.name;
      const todayCount = !isFolder ? deckTodayCount[item.deck.id] ?? 0 : null;
      return (
        <Pressable style={styles.row} onPress={() => onItemPress(item)}>
          {isFolder && (
            <View style={styles.iconWrap}>
              <Folder size={24} color={colors.primary} />
            </View>
          )}
          <View style={styles.rowCenter}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              {name}
            </Text>
            {!isFolder && todayCount !== null && (
              <Text style={styles.rowSubtitle}>Cards for today: {todayCount}</Text>
            )}
          </View>
          <ChevronRight size={20} color={colors.textSecondary} />
        </Pressable>
      );
    },
    [onItemPress, deckTodayCount]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Flame size={22} color={colors.text} />
          <Text style={styles.streak}>{streak}</Text>
        </View>
        <Pressable onPress={onEditToggle} hitSlop={12}>
          {isEditing ? (
            <Check size={24} color={colors.primary} />
          ) : (
            <Pencil size={24} color={colors.text} />
          )}
        </Pressable>
      </View>

      <View style={styles.listWrap}>
        {isEditing ? (
          <DraggableFlatList
            data={items}
            keyExtractor={(i) => homeListId(i)}
            onDragEnd={onDragEnd}
            renderItem={renderItem}
          />
        ) : (
          <FlatList
            data={items}
            keyExtractor={homeListId}
            renderItem={renderFlatItem}
            contentContainerStyle={styles.listContent}
            bounces={false}
            overScrollMode="never"
            ListEmptyComponent={
              <Text style={styles.empty}>No folders or decks. Tap + to add.</Text>
            }
          />
        )}
      </View>

      <Pressable style={styles.fab} onPress={onPlus}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      <BottomSheet
        ref={bottomSheetRef}
        index={-1}
        snapPoints={['45%']}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: colors.card }}
        handleIndicatorStyle={{ backgroundColor: colors.textSecondary }}
      >
        <AddContentSheet
          onCreateDeck={onCreateDeck}
          onCreateFolder={onCreateFolder}
          onImport={onImport}
          onClose={() => bottomSheetRef.current?.close()}
        />
      </BottomSheet>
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  streak: { color: colors.text, fontSize: 18 },
  listWrap: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 100 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: colors.radius,
    padding: 16,
    marginBottom: 10,
    marginHorizontal: 16,
  },
  rowActive: { opacity: 0.9 },
  handle: { marginRight: 12 },
  iconWrap: { marginRight: 12 },
  rowCenter: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 16 },
  rowSubtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  menuBtn: { padding: 4 },
  menuBtnText: { color: colors.text, fontSize: 18 },
  empty: { color: colors.textSecondary, textAlign: 'center', marginTop: 24 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 100,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabText: { color: colors.text, fontSize: 28, fontWeight: '300' },
});

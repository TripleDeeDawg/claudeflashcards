import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  ListRenderItem,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import BottomSheet from '@gorhom/bottom-sheet';
import {
  ArrowLeft,
  Search,
  Upload,
  MoreVertical,
  Plus,
  Clock,
  GraduationCap,
  ChevronDown,
  Filter,
  Info,
  Check,
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { useHaptics } from '../hooks/useHaptics';
import {
  getDeckStats,
  getCards,
  addCard,
  deleteCard,
} from '../services/data';
import type { HomeStackParamList } from '../navigation/types';
import type { Deck, Card } from '../types';
import type { SortOption, LearningFilter } from '../types';
import { colors } from '../theme/colors';

type Nav = NativeStackNavigationProp<HomeStackParamList, 'Deck'>;
type Route = RouteProp<HomeStackParamList, 'Deck'>;

export default function DeckOverview() {
  const { user } = useAuth();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { deck } = route.params;
  const { triggerMedium } = useHaptics();
  const [stats, setStats] = useState<{
    cardsForToday: number;
    notStudied: number;
    learning: number;
    mastered: number;
    total: number;
    newCount: number;
    learningCount: number;
    reviewingCount: number;
  } | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [sort, setSort] = useState<SortOption>('newest');
  const [learningFilter, setLearningFilter] = useState<LearningFilter>('All');
  const [activeOnly, setActiveOnly] = useState(true);
  const sortSheetRef = React.useRef<BottomSheet>(null);
  const filterSheetRef = React.useRef<BottomSheet>(null);
  const addSheetRef = React.useRef<BottomSheet>(null);

  const load = useCallback(async () => {
    if (!user?.uid) return;
    const [s, list] = await Promise.all([
      getDeckStats(user.uid, deck.id),
      getCards(user.uid, deck.id),
    ]);
    setStats(s);
    setCards(list);
  }, [user?.uid, deck.id]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredAndSortedCards = React.useMemo(() => {
    let list = [...cards];
    if (learningFilter === 'Not studied') {
      list = list.filter((c) => c.repetition_count === 0);
    } else if (learningFilter === 'Learning') {
      list = list.filter((c) => c.status === 'Learning' && c.repetition_count > 0);
    } else if (learningFilter === 'Mastered') {
      list = list.filter((c) => c.status === 'Reviewing');
    }
    if (activeOnly) {
      list = list.filter((c) => !c.frozen);
    }
    if (sort === 'newest') {
      list.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
    } else if (sort === 'oldest') {
      list.sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1));
    } else if (sort === 'a-z') {
      list.sort((a, b) => a.front.localeCompare(b.front));
    } else if (sort === 'z-a') {
      list.sort((a, b) => b.front.localeCompare(a.front));
    } else if (sort === 'nextReview') {
      list.sort((a, b) => (a.nextReviewDate > b.nextReviewDate ? 1 : -1));
    }
    return list;
  }, [cards, sort, learningFilter, activeOnly]);

  const onStudy = useCallback(() => {
    triggerMedium();
    navigation.navigate('Study', { deck });
  }, [triggerMedium, navigation, deck]);

  const onAddCards = useCallback(() => {
    addSheetRef.current?.expand();
  }, []);

  const renderCard: ListRenderItem<Card> = useCallback(
    ({ item }) => (
      <View style={styles.cardRow}>
        <View style={styles.cardRowContent}>
          <Text style={styles.cardFront} numberOfLines={1}>
            {item.front}
          </Text>
          <Text style={styles.cardBack} numberOfLines={1}>
            {item.back}
          </Text>
        </View>
        <Pressable hitSlop={8}>
          <MoreVertical size={20} color={colors.textSecondary} />
        </Pressable>
      </View>
    ),
    []
  );

  if (!stats) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text style={styles.loading}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const total = stats.total;
  const newPct = total ? stats.newCount / total : 0;
  const learningPct = total ? stats.learningCount / total : 0;
  const reviewingPct = total ? stats.reviewingCount / total : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <View style={styles.headerIcons}>
          <Pressable hitSlop={8}><Search size={22} color={colors.text} /></Pressable>
          <Pressable hitSlop={8} style={{ marginLeft: 16 }}><Upload size={22} color={colors.text} /></Pressable>
          <Pressable hitSlop={8} style={{ marginLeft: 16 }}><MoreVertical size={22} color={colors.text} /></Pressable>
        </View>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.deckName}>{deck.name}</Text>
        <View style={styles.subtitleRow}>
          <Text style={styles.subtitle}>Learning algorithm: Spaced repetition</Text>
          <Info size={14} color={colors.textSecondary} />
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.statsNumber}>{stats.cardsForToday}</Text>
          <Text style={styles.statsLabel}>cards for today</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Plus size={18} color={colors.textSecondary} />
              <Text style={styles.statNum}>{stats.notStudied}</Text>
              <Text style={styles.statLabel}>Not studied</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Clock size={18} color={colors.textSecondary} />
              <Text style={styles.statNum}>{stats.learning}</Text>
              <Text style={styles.statLabel}>Learning</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <GraduationCap size={18} color={colors.textSecondary} />
              <Text style={styles.statNum}>{stats.mastered}</Text>
              <Text style={styles.statLabel}>Mastered</Text>
            </View>
          </View>
          <Pressable style={styles.studyButton} onPress={onStudy}>
            <Text style={styles.studyButtonText}>Study cards</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Cards in deck ({stats.total})</Text>
            <Info size={14} color={colors.textSecondary} />
          </View>
          <View style={styles.barWrap}>
            <View style={styles.bar}>
              <View style={[styles.barSeg, styles.barNew, { flex: newPct }]} />
              <View style={[styles.barSeg, styles.barLearning, { flex: learningPct }]} />
              <View style={[styles.barSeg, styles.barReviewing, { flex: reviewingPct }]} />
            </View>
          </View>
          <View style={styles.barLegend}>
            <Text style={styles.barLegendText}>{stats.newCount} Not studied</Text>
            <Text style={styles.barLegendText}>{stats.learningCount} Learning</Text>
            <Text style={styles.barLegendText}>{stats.reviewingCount} Mastered</Text>
          </View>
          <View style={styles.sortRow}>
            <Pressable
              style={styles.sortButton}
              onPress={() => sortSheetRef.current?.expand()}
            >
              <ChevronDown size={16} color={colors.text} />
              <Text style={styles.sortButtonText}>
                {sort === 'newest' ? 'Newest' : sort === 'oldest' ? 'Oldest' : sort === 'a-z' ? 'A-Z' : sort === 'z-a' ? 'Z-A' : 'Next review'}
              </Text>
            </Pressable>
            <Pressable
              style={styles.sortButton}
              onPress={() => filterSheetRef.current?.expand()}
            >
              <Filter size={16} color={colors.text} />
              <Text style={styles.sortButtonText}>Filters</Text>
            </Pressable>
          </View>
          <FlatList
            data={filteredAndSortedCards}
            keyExtractor={(c) => c.id}
            renderItem={renderCard}
            scrollEnabled={false}
            ListEmptyComponent={
              <Text style={styles.empty}>This deck has no cards.</Text>
            }
          />
        </View>
      </ScrollView>

      <Pressable style={styles.addPill} onPress={onAddCards}>
        <Text style={styles.addPillText}>Add cards</Text>
      </Pressable>

      <BottomSheet
        ref={sortSheetRef}
        index={-1}
        snapPoints={['40%']}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: colors.card }}
        handleIndicatorStyle={{ backgroundColor: colors.textSecondary }}
      >
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Sort by</Text>
          {(['nextReview', 'newest', 'oldest', 'a-z', 'z-a'] as const).map((opt) => (
            <Pressable
              key={opt}
              style={styles.sheetRow}
              onPress={() => {
                setSort(opt);
                sortSheetRef.current?.close();
              }}
            >
              <Text style={styles.sheetRowText}>
                {opt === 'newest' ? 'Newest' : opt === 'oldest' ? 'Oldest' : opt === 'a-z' ? 'A-Z' : opt === 'z-a' ? 'Z-A' : 'Next review'}
              </Text>
              {sort === opt && <Check size={20} color={colors.primary} />}
            </Pressable>
          ))}
        </View>
      </BottomSheet>

      <BottomSheet
        ref={filterSheetRef}
        index={-1}
        snapPoints={['50%']}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: colors.card }}
        handleIndicatorStyle={{ backgroundColor: colors.textSecondary }}
      >
        <View style={styles.sheetContent}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Filter by</Text>
            <Pressable
              onPress={() => {
                setLearningFilter('All');
                setActiveOnly(true);
                filterSheetRef.current?.close();
              }}
            >
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>
          </View>
          <Text style={styles.filterSection}>Learning status</Text>
          {(['Not studied', 'Learning', 'Mastered', 'All'] as const).map((opt) => (
            <Pressable
              key={opt}
              style={styles.filterChip}
              onPress={() => setLearningFilter(opt)}
            >
              <Text style={styles.filterChipText}>{opt}</Text>
            </Pressable>
          ))}
          <Text style={styles.filterSection}>Card status</Text>
          <Pressable
            style={styles.filterChip}
            onPress={() => setActiveOnly(true)}
          >
            <Text style={styles.filterChipText}>Active</Text>
          </Pressable>
          <Pressable
            style={styles.filterChip}
            onPress={() => setActiveOnly(false)}
          >
            <Text style={styles.filterChipText}>Frozen</Text>
          </Pressable>
          <Pressable
            style={styles.applyButton}
            onPress={() => filterSheetRef.current?.close()}
          >
            <Text style={styles.applyButtonText}>Apply</Text>
          </Pressable>
        </View>
      </BottomSheet>

      <BottomSheet
        ref={addSheetRef}
        index={-1}
        snapPoints={['50%']}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: colors.card }}
        handleIndicatorStyle={{ backgroundColor: colors.textSecondary }}
      >
        <AddCardSheet
          deckId={deck.id}
          userId={user?.uid ?? ''}
          onAdded={() => {
            load();
            addSheetRef.current?.close();
          }}
          onClose={() => addSheetRef.current?.close()}
        />
      </BottomSheet>
    </SafeAreaView>
  );
}

function AddCardSheet({
  deckId,
  userId,
  onAdded,
}: {
  deckId: string;
  userId: string;
  onAdded: () => void;
  onClose: () => void;
}) {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  const handleAdd = async () => {
    if (!front.trim() || !back.trim() || !userId) return;
    await addCard(userId, deckId, front.trim(), back.trim());
    setFront('');
    setBack('');
    onAdded();
  };

  return (
    <View style={styles.sheetContent}>
      <Text style={styles.sheetTitle}>Add card</Text>
      <TextInput
        style={styles.input}
        placeholder="Front"
        placeholderTextColor={colors.textSecondary}
        value={front}
        onChangeText={setFront}
      />
      <TextInput
        style={styles.input}
        placeholder="Back"
        placeholderTextColor={colors.textSecondary}
        value={back}
        onChangeText={setBack}
      />
      <Pressable style={styles.applyButton} onPress={handleAdd}>
        <Text style={styles.applyButtonText}>Add</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { color: colors.text, textAlign: 'center', marginTop: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerIcons: { flexDirection: 'row', alignItems: 'center' },
  deckName: { color: colors.text, fontSize: 24, fontWeight: '600', textAlign: 'center', marginTop: 8 },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  statsCard: {
    backgroundColor: colors.card,
    borderRadius: colors.radiusCard,
    padding: 24,
    marginHorizontal: 16,
    marginTop: 20,
    alignItems: 'center',
  },
  statsNumber: { color: colors.text, fontSize: 36, fontWeight: '700' },
  statsLabel: { color: colors.textSecondary, fontSize: 14, marginTop: 4 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 20, width: '100%' },
  statCol: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 32, backgroundColor: colors.textSecondary, opacity: 0.5 },
  statNum: { color: colors.text, fontSize: 18, marginTop: 4 },
  statLabel: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  studyButton: {
    backgroundColor: colors.primary,
    borderRadius: colors.radius,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
  },
  studyButtonText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  section: { marginHorizontal: 16, marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  sectionTitle: { color: colors.text, fontSize: 16, flex: 1 },
  barWrap: { marginBottom: 8 },
  bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.background },
  barSeg: { minWidth: 4 },
  barNew: { backgroundColor: colors.new },
  barLearning: { backgroundColor: colors.learning },
  barReviewing: { backgroundColor: colors.reviewing },
  barLegend: { flexDirection: 'row', gap: 16, marginBottom: 12 },
  barLegendText: { color: colors.textSecondary, fontSize: 12 },
  sortRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.card,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: colors.radius,
  },
  sortButtonText: { color: colors.text, fontSize: 14 },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: colors.radius,
    padding: 16,
    marginBottom: 10,
  },
  cardRowContent: { flex: 1 },
  cardFront: { color: colors.text, fontSize: 16 },
  cardBack: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
  empty: { color: colors.textSecondary, textAlign: 'center', marginTop: 12, marginBottom: 24 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 100 },
  addPill: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    right: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addPillText: { color: '#121212', fontSize: 16 },
  sheetContent: { padding: 24, paddingBottom: 40 },
  sheetTitle: { color: colors.text, fontSize: 18, marginBottom: 16 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sheetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  sheetRowText: { color: colors.text, fontSize: 16 },
  resetText: { color: colors.primary, fontSize: 16 },
  filterSection: { color: colors.textSecondary, fontSize: 13, marginTop: 16, marginBottom: 8 },
  filterChip: {
    backgroundColor: colors.background,
    borderRadius: colors.radius,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  filterChipText: { color: colors.text, fontSize: 15 },
  applyButton: {
    backgroundColor: colors.primary,
    borderRadius: colors.radius,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  applyButtonText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  input: {
    backgroundColor: colors.background,
    borderRadius: colors.radius,
    padding: 16,
    color: colors.text,
    fontSize: 16,
    marginBottom: 12,
  },
});
</think>
Fixing DeckOverview: correcting AddCardSheet (sync import, TextInput) and adding the missing import.
<｜tool▁calls▁begin｜><｜tool▁call▁begin｜>
StrReplace
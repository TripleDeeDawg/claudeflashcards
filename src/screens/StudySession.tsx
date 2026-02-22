import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { X, MoreVertical, Keyboard, RotateCcw } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { useHaptics } from '../hooks/useHaptics';
import { getCardsForToday, updateCard } from '../services/data';
import { applyRating, getPreviews, type Rating } from '../services/srs';
import type { HomeStackParamList } from '../navigation/types';
import type { Deck, Card } from '../types';
import { colors } from '../theme/colors';

type Nav = NativeStackNavigationProp<HomeStackParamList, 'Study'>;
type Route = RouteProp<HomeStackParamList, 'Study'>;

type QueueItem = {
  card: Card;
  showAgainAt?: number; // timestamp (ms) for learning requeue
};

const today = () => new Date().toISOString().slice(0, 10);

function nextReviewDateFromInterval(intervalDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.round(intervalDays));
  return d.toISOString().slice(0, 10);
}

export default function StudySession() {
  const { user } = useAuth();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { deck } = route.params;
  const { triggerMedium } = useHaptics();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({ new: 0, learning: 0, reviewing: 0 });
  const [initialTotal, setInitialTotal] = useState(0);
  const queueRef = useRef<QueueItem[]>([]);

  const loadSession = useCallback(async () => {
    if (!user?.uid) return;
    const cards = await getCardsForToday(user.uid, deck.id);
    const now = Date.now();
    const items: QueueItem[] = cards
      .filter((c) => !c.frozen)
      .map((c) => ({ card: c }));
    queueRef.current = items;
    setQueue(items);
    setCurrentIndex(0);
    setRevealed(false);
    const newCount = items.filter((i) => i.card.repetition_count === 0).length;
    const learningCount = items.filter(
      (i) => i.card.status === 'Learning' && i.card.repetition_count > 0
    ).length;
    const reviewingCount = items.filter((i) => i.card.status === 'Reviewing').length;
    setCounts({ new: newCount, learning: learningCount, reviewing: reviewingCount });
    setInitialTotal(items.length);
    setLoading(false);
  }, [user?.uid, deck.id]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const now = Date.now();
  const dueIndex = queue.findIndex((i) => !i.showAgainAt || i.showAgainAt <= now);
  const displayIndex = dueIndex >= 0 ? dueIndex : 0;
  const current = queue[displayIndex];
  const total = queue.length;
  const completed = initialTotal - total;
  const progressDisplay = `${completed}/${initialTotal || total}`;

  const handleRate = useCallback(
    async (rating: Rating) => {
      if (!current || !user?.uid) return;
      triggerMedium();
      const card = current.card;
      const state = {
        ease_factor: card.ease_factor,
        interval: card.interval,
        repetition_count: card.repetition_count,
        status: card.status,
      };
      const result = applyRating(rating, state);

      if (result.requeueMinutes != null) {
        const showAgainAt = Date.now() + result.requeueMinutes * 60 * 1000;
        const updatedCard: Card = {
          ...card,
          ease_factor: result.ease_factor,
          interval: result.interval,
          repetition_count: result.repetition_count,
          status: result.status,
        };
        await updateCard(user.uid, deck.id, card.id, {
          ease_factor: result.ease_factor,
          interval: result.interval,
          repetition_count: result.repetition_count,
          status: result.status,
        });
        const idx = queue.findIndex((i) => i.card.id === card.id);
        const newQueue = [...queue];
        newQueue.splice(idx, 1);
        const insertAt = newQueue.findIndex(
          (i) => (i.showAgainAt ?? 0) > showAgainAt
        );
        const newItem: QueueItem = { card: updatedCard, showAgainAt };
        if (insertAt === -1) newQueue.push(newItem);
        else newQueue.splice(insertAt, 0, newItem);
        queueRef.current = newQueue;
        setQueue(newQueue);
        setRevealed(false);
        return;
      }

      const nextDate = nextReviewDateFromInterval(result.interval);
      await updateCard(user.uid, deck.id, card.id, {
        ease_factor: result.ease_factor,
        interval: result.interval,
        repetition_count: result.repetition_count,
        status: result.status,
        nextReviewDate: nextDate,
      });

      const idx = queue.findIndex((i) => i.card.id === card.id);
      const newQueue = queue.filter((_, i) => i !== idx);
      queueRef.current = newQueue;
      setQueue(newQueue);
      if (newQueue.length === 0) {
        navigation.goBack();
        return;
      }
      setRevealed(false);
    },
    [current, currentIndex, queue, user?.uid, deck.id, triggerMedium, navigation]
  );

  const handleUndo = useCallback(() => {
    // Simplified: just hide answer
    setRevealed(false);
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      </SafeAreaView>
    );
  }

  if (total === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
            <X size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.progress}>0/0</Text>
          <Pressable hitSlop={12}><MoreVertical size={24} color={colors.text} /></Pressable>
        </View>
        <View style={styles.centered}>
          <Text style={styles.emptyText}>No cards for today.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const item = queue[currentIndex];
  const card = item?.card;
  const previews = card
    ? getPreviews({
        ease_factor: card.ease_factor,
        interval: card.interval,
        repetition_count: card.repetition_count,
        status: card.status,
      })
    : null;

  const totalNew = counts.new;
  const totalLearning = counts.learning;
  const totalReviewing = counts.reviewing;
  const segTotal = totalNew + totalLearning + totalReviewing || 1;
  const newF = totalNew / segTotal;
  const learningF = totalLearning / segTotal;
  const reviewingF = totalReviewing / segTotal;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <X size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.progress}>{progressDisplay}</Text>
        <Pressable hitSlop={12}><MoreVertical size={24} color={colors.text} /></Pressable>
      </View>
      <View style={styles.bar}>
        <View style={[styles.barSeg, styles.barNew, { flex: newF }]} />
        <View style={[styles.barSeg, styles.barLearning, { flex: learningF }]} />
        <View style={[styles.barSeg, styles.barReviewing, { flex: reviewingF }]} />
      </View>

      <Pressable
        style={styles.card}
        onPress={() => setRevealed((r) => !r)}
      >
        <Text style={styles.cardFront}>{card?.front}</Text>
        {revealed && (
          <View style={styles.cardDivider} />
        )}
        {revealed && (
          <Text style={styles.cardBack}>{card?.back}</Text>
        )}
      </Pressable>

      {!revealed ? (
        <View style={styles.footer}>
          <Keyboard size={22} color={colors.textSecondary} />
          <Text style={styles.footerHint}>Tap to show answer</Text>
          <Pressable onPress={handleUndo}>
            <RotateCcw size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.srsRow}>
          <Pressable
            style={[styles.srsBtn, styles.again]}
            onPress={() => handleRate('again')}
          >
            <Text style={styles.srsLabel}>Again</Text>
            <Text style={styles.srsInterval}>{previews?.again ?? '1m'}</Text>
          </Pressable>
          <Pressable
            style={[styles.srsBtn, styles.hard]}
            onPress={() => handleRate('hard')}
          >
            <Text style={styles.srsLabel}>Hard</Text>
            <Text style={styles.srsInterval}>{previews?.hard ?? '6m'}</Text>
          </Pressable>
          <Pressable
            style={[styles.srsBtn, styles.good]}
            onPress={() => handleRate('good')}
          >
            <Text style={styles.srsLabel}>Good</Text>
            <Text style={styles.srsInterval}>{previews?.good ?? '1d'}</Text>
          </Pressable>
          <Pressable
            style={[styles.srsBtn, styles.easy]}
            onPress={() => handleRate('easy')}
          >
            <Text style={styles.srsLabel}>Easy</Text>
            <Text style={styles.srsInterval}>{previews?.easy ?? '4d'}</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loader: { flex: 1, justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  progress: { color: colors.text, fontSize: 16 },
  bar: {
    flexDirection: 'row',
    height: 4,
    marginHorizontal: 16,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: colors.card,
    marginBottom: 16,
  },
  barSeg: { minWidth: 4 },
  barNew: { backgroundColor: colors.new },
  barLearning: { backgroundColor: colors.learning },
  barReviewing: { backgroundColor: colors.reviewing },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: colors.textSecondary, fontSize: 16 },
  card: {
    flex: 1,
    marginHorizontal: 20,
    marginBottom: 24,
    backgroundColor: colors.card,
    borderRadius: colors.radiusCard,
    padding: 24,
    justifyContent: 'center',
    minHeight: 200,
  },
  cardFront: { color: colors.text, fontSize: 22, textAlign: 'center' },
  cardDivider: {
    height: 1,
    backgroundColor: colors.textSecondary,
    opacity: 0.3,
    marginVertical: 16,
  },
  cardBack: { color: colors.text, fontSize: 18, textAlign: 'center' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  footerHint: { color: colors.textSecondary, fontSize: 14 },
  srsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 24,
    gap: 8,
  },
  srsBtn: {
    flex: 1,
    borderRadius: colors.radius,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  srsLabel: { color: colors.text, fontSize: 13, fontWeight: '600' },
  srsInterval: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 4 },
  again: { backgroundColor: colors.again },
  hard: { backgroundColor: colors.hard },
  good: { backgroundColor: colors.good },
  easy: { backgroundColor: colors.easy },
});

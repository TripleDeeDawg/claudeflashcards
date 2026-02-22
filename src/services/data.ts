import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  setDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  writeBatch,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Folder, Deck, Card } from '../types';

function usersRef(userId: string) {
  return collection(db, 'users', userId);
}

function foldersRef(userId: string) {
  return collection(usersRef(userId), 'folders');
}

function decksRef(userId: string) {
  return collection(usersRef(userId), 'decks');
}

function cardsRef(userId: string, deckId: string) {
  return collection(usersRef(userId), 'decks', deckId, 'cards');
}

function toDate(v: unknown): string {
  if (v instanceof Timestamp) return v.toDate().toISOString().slice(0, 10);
  if (typeof v === 'string') return v.slice(0, 10);
  return '';
}

export async function getFolders(userId: string): Promise<Folder[]> {
  const q = query(foldersRef(userId), orderBy('order', 'asc'), orderBy('createdAt', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name ?? '',
      createdAt: toDate(data.createdAt) || new Date().toISOString(),
      order: data.order,
    };
  });
}

export async function getDecks(userId: string, folderId: string | null): Promise<Deck[]> {
  const q = folderId
    ? query(decksRef(userId), where('folderId', '==', folderId), orderBy('order', 'asc'), orderBy('createdAt', 'asc'))
    : query(decksRef(userId), where('folderId', '==', null), orderBy('order', 'asc'), orderBy('createdAt', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name ?? '',
      folderId: data.folderId ?? null,
      createdAt: toDate(data.createdAt) || new Date().toISOString(),
      order: data.order,
    };
  });
}

const HOME_ORDER_KEY = 'homeOrder';

export async function getHomeList(userId: string): Promise<{ folders: Folder[]; rootDecks: Deck[] }> {
  const [folders, rootDecks] = await Promise.all([
    getFolders(userId),
    getDecks(userId, null),
  ]);
  return { folders, rootDecks };
}

export async function getHomeOrder(userId: string): Promise<string[]> {
  const userRef = doc(db, 'users', userId);
  const snap = await getDoc(userRef);
  return (snap.data()?.homeOrder as string[]) ?? [];
}

export async function setHomeOrder(userId: string, orderedIds: string[]): Promise<void> {
  await setDoc(doc(db, 'users', userId), { homeOrder: orderedIds }, { merge: true });
}

export async function createFolder(userId: string, name: string): Promise<Folder> {
  const ref = await addDoc(foldersRef(userId), {
    name,
    createdAt: serverTimestamp(),
    order: (await getDocs(foldersRef(userId))).size,
  });
  const created = await getDoc(ref);
  const data = created.data()!;
  return {
    id: ref.id,
    name: data.name ?? name,
    createdAt: toDate(data.createdAt) || new Date().toISOString(),
    order: data.order,
  };
}

export async function createDeck(userId: string, name: string, folderId: string | null): Promise<Deck> {
  const ref = await addDoc(decksRef(userId), {
    name,
    folderId,
    createdAt: serverTimestamp(),
    order: folderId ? (await getDocs(query(decksRef(userId), where('folderId', '==', folderId)))).size : (await getDocs(query(decksRef(userId), where('folderId', '==', null)))).size,
  });
  const created = await getDoc(ref);
  const data = created.data()!;
  return {
    id: ref.id,
    name: data.name ?? name,
    folderId: data.folderId ?? null,
    createdAt: toDate(data.createdAt) || new Date().toISOString(),
    order: data.order,
  };
}

export async function updateFolderOrder(userId: string, folderIds: string[]): Promise<void> {
  const batch = writeBatch(db);
  folderIds.forEach((id, index) => {
    batch.update(doc(db, 'users', userId, 'folders', id), { order: index });
  });
  await batch.commit();
}

export async function updateDeckOrder(userId: string, folderId: string | null, deckIds: string[]): Promise<void> {
  const batch = writeBatch(db);
  deckIds.forEach((id, index) => {
    batch.update(doc(db, 'users', userId, 'decks', id), { order: index });
  });
  await batch.commit();
}

export async function renameFolder(userId: string, folderId: string, name: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'folders', folderId), { name });
}

export async function renameDeck(userId: string, deckId: string, name: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'decks', deckId), { name });
}

export async function deleteFolder(userId: string, folderId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, 'folders', folderId));
}

export async function deleteDeck(userId: string, deckId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, 'decks', deckId));
}

const today = () => new Date().toISOString().slice(0, 10);

export async function getCards(userId: string, deckId: string): Promise<Card[]> {
  const q = query(cardsRef(userId, deckId), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      front: data.front ?? '',
      back: data.back ?? '',
      ease_factor: data.ease_factor ?? 2.5,
      interval: data.interval ?? 0,
      repetition_count: data.repetition_count ?? 0,
      status: (data.status as Card['status']) ?? 'Learning',
      nextReviewDate: toDate(data.nextReviewDate) || today(),
      createdAt: toDate(data.createdAt) || new Date().toISOString(),
      frozen: data.frozen ?? false,
    };
  });
}

export async function getCardsForToday(userId: string, deckId: string): Promise<Card[]> {
  const q = query(
    cardsRef(userId, deckId),
    where('nextReviewDate', '<=', today()),
    orderBy('nextReviewDate', 'asc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      front: data.front ?? '',
      back: data.back ?? '',
      ease_factor: data.ease_factor ?? 2.5,
      interval: data.interval ?? 0,
      repetition_count: data.repetition_count ?? 0,
      status: (data.status as Card['status']) ?? 'Learning',
      nextReviewDate: toDate(data.nextReviewDate) || today(),
      createdAt: toDate(data.createdAt) || new Date().toISOString(),
      frozen: data.frozen ?? false,
    };
  });
}

export async function getCardsForTodayCount(userId: string, deckId: string): Promise<number> {
  const q = query(cardsRef(userId, deckId), where('nextReviewDate', '<=', today()));
  const snap = await getDocs(q);
  return snap.size;
}

export async function getDeckStats(userId: string, deckId: string): Promise<{
  cardsForToday: number;
  notStudied: number;
  learning: number;
  mastered: number;
  total: number;
  newCount: number;
  learningCount: number;
  reviewingCount: number;
}> {
  const all = await getCards(userId, deckId);
  const todayStr = today();
  const forToday = all.filter((c) => c.nextReviewDate <= todayStr && !c.frozen);
  const notStudied = all.filter((c) => c.repetition_count === 0).length;
  const learning = all.filter((c) => c.status === 'Learning' && c.repetition_count > 0).length;
  const mastered = all.filter((c) => c.status === 'Reviewing').length;
  const newCount = all.filter((c) => c.repetition_count === 0).length;
  const learningCount = all.filter((c) => c.status === 'Learning' && c.repetition_count > 0).length;
  const reviewingCount = all.filter((c) => c.status === 'Reviewing').length;
  return {
    cardsForToday: forToday.length,
    notStudied,
    learning,
    mastered,
    total: all.length,
    newCount,
    learningCount,
    reviewingCount,
  };
}

export async function addCard(
  userId: string,
  deckId: string,
  front: string,
  back: string
): Promise<Card> {
  const now = new Date().toISOString();
  const ref = await addDoc(cardsRef(userId, deckId), {
    front,
    back,
    ease_factor: 2.5,
    interval: 0,
    repetition_count: 0,
    status: 'Learning',
    nextReviewDate: now.slice(0, 10),
    createdAt: now,
    frozen: false,
  });
  return {
    id: ref.id,
    front,
    back,
    ease_factor: 2.5,
    interval: 0,
    repetition_count: 0,
    status: 'Learning',
    nextReviewDate: now.slice(0, 10),
    createdAt: now,
    frozen: false,
  };
}

export async function updateCard(
  userId: string,
  deckId: string,
  cardId: string,
  updates: Partial<Pick<Card, 'front' | 'back' | 'ease_factor' | 'interval' | 'repetition_count' | 'status' | 'nextReviewDate' | 'frozen'>>
): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'decks', deckId, 'cards', cardId), updates as Record<string, unknown>);
}

export async function deleteCard(userId: string, deckId: string, cardId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, 'decks', deckId, 'cards', cardId));
}

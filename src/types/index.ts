export type CardStatus = 'Learning' | 'Reviewing';

export interface Card {
  id: string;
  front: string;
  back: string;
  ease_factor: number;
  interval: number;
  repetition_count: number;
  status: CardStatus;
  nextReviewDate: string; // ISO date
  createdAt: string;
  frozen?: boolean;
}

export interface Deck {
  id: string;
  name: string;
  folderId: string | null;
  createdAt: string;
  order?: number;
}

export interface Folder {
  id: string;
  name: string;
  createdAt: string;
  order?: number;
}

export type HomeListItem = 
  | { type: 'folder'; folder: Folder }
  | { type: 'deck'; deck: Deck };

export type SortOption = 'nextReview' | 'newest' | 'oldest' | 'a-z' | 'z-a';
export type LearningFilter = 'Not studied' | 'Learning' | 'Mastered' | 'All';

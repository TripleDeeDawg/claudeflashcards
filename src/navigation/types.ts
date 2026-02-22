import type { Card, Deck, Folder } from '../types';

export type HomeStackParamList = {
  Home: undefined;
  Folder: { folder: Folder };
  Deck: { deck: Deck };
  Study: { deck: Deck };
};

export type RootTabParamList = {
  HomeTab: undefined;
  Library: undefined;
  Settings: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends HomeStackParamList, RootTabParamList {}
  }
}

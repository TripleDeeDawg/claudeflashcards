# Flashcards – Noji-Style iOS PWA

React Native (Expo) flashcard app with strict dark mode, dynamic SM-2 SRS, and Firebase.

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Firebase**
   - Create a Firebase project and enable Authentication (Google) and Firestore.
   - Copy `.env.example` to `.env` and set `EXPO_PUBLIC_FIREBASE_*` from your Firebase config.
   - Deploy rules and indexes:
     ```bash
     firebase deploy --only firestore:rules
     firebase deploy --only firestore:indexes
     ```

3. **Assets**
   - Add `assets/icon.png` and `assets/adaptive-icon.png` (Expo expects these for native builds).

## Run

- **iOS:** `npx expo start --ios`
- **Web:** `npx expo start --web`
- **PWA:** Build with `npx expo export -p web`, then serve the `dist` folder. Add to Home Screen in Safari for standalone install. Ensure your HTML has:
   - `apple-mobile-web-app-capable=yes`
   - `viewport-fit=cover`
   - `theme-color` / `background_color` `#121212`

## Features

- Home → Folder → Deck → Study navigation
- Folders and root-level decks; reorder in edit mode (pencil → check)
- Create deck / folder / import (no AI) via + bottom sheet
- Deck overview: stats, sort (Newest, Oldest, A–Z, Z–A, Next review), filter (Not studied, Learning, Mastered; Active/Frozen)
- Study session: tap to reveal, SRS buttons (Again/Hard/Good/Easy) with dynamic interval preview
- SRS: learning steps (1m, 6m, 10m, 1d, 4d) and reviewing with interval × ease_factor
- Settings: Google Sign-In, haptic and notification toggles (AsyncStorage + Firebase sync)

## Tech

- Expo, React Navigation (native stack + bottom tabs), Firebase (auth + Firestore)
- @gorhom/bottom-sheet, react-native-draggable-flatlist, lucide-react-native, expo-haptics
# claudeflashcards
# claudeflashcards
# claudeflashcards

import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
import { ChevronRight, FolderPlus, FileStack, Download } from 'lucide-react-native';
import { colors } from '../theme/colors';

type AddContentSheetProps = {
  onCreateDeck: (name: string) => void;
  onCreateFolder: (name: string) => void;
  onImport: () => void;
  onClose: () => void;
};

export function AddContentSheet({ onCreateDeck, onCreateFolder, onImport, onClose }: AddContentSheetProps) {
  const [mode, setMode] = useState<'menu' | 'deck' | 'folder'>('menu');
  const [name, setName] = useState('');

  const handleCreateDeck = () => {
    if (name.trim()) {
      onCreateDeck(name.trim());
      setName('');
      setMode('menu');
      onClose();
    }
  };

  const handleCreateFolder = () => {
    if (name.trim()) {
      onCreateFolder(name.trim());
      setName('');
      setMode('menu');
      onClose();
    }
  };

  if (mode === 'deck') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Create deck</Text>
        <TextInput
          style={styles.input}
          placeholder="Deck name"
          placeholderTextColor={colors.textSecondary}
          value={name}
          onChangeText={setName}
          autoFocus
          onSubmitEditing={handleCreateDeck}
        />
        <Pressable style={[styles.button, styles.primaryButton]} onPress={handleCreateDeck}>
          <Text style={styles.primaryButtonText}>Create</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => { setMode('menu'); setName(''); }}>
          <Text style={styles.buttonText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  if (mode === 'folder') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Create folder</Text>
        <TextInput
          style={styles.input}
          placeholder="Folder name"
          placeholderTextColor={colors.textSecondary}
          value={name}
          onChangeText={setName}
          autoFocus
          onSubmitEditing={handleCreateFolder}
        />
        <Pressable style={[styles.button, styles.primaryButton]} onPress={handleCreateFolder}>
          <Text style={styles.primaryButtonText}>Create</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => { setMode('menu'); setName(''); }}>
          <Text style={styles.buttonText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.row} onPress={() => setMode('deck')}>
        <FileStack size={24} color={colors.text} />
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>Create deck</Text>
          <Text style={styles.rowSubtitle}>Organize flashcards into decks</Text>
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </Pressable>
      <Pressable style={styles.row} onPress={onImport}>
        <Download size={24} color={colors.text} />
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>Import cards</Text>
          <Text style={styles.rowSubtitle}>Import from Anki, Quizlet or CSV</Text>
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </Pressable>
      <Pressable style={styles.row} onPress={() => setMode('folder')}>
        <FolderPlus size={24} color={colors.text} />
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>Create folder</Text>
          <Text style={styles.rowSubtitle}>Organize decks into folders</Text>
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingBottom: 40 },
  title: { color: colors.text, fontSize: 18, marginBottom: 16 },
  input: {
    backgroundColor: colors.card,
    borderRadius: colors.radius,
    padding: 16,
    color: colors.text,
    fontSize: 16,
    marginBottom: 16,
  },
  button: { padding: 16, alignItems: 'center', marginBottom: 8 },
  buttonText: { color: colors.primary },
  primaryButton: { backgroundColor: colors.primary, borderRadius: colors.radius, marginBottom: 16 },
  primaryButtonText: { color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: colors.radius,
    padding: 16,
    marginBottom: 12,
  },
  rowText: { flex: 1, marginLeft: 16 },
  rowTitle: { color: colors.text, fontSize: 16 },
  rowSubtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
});

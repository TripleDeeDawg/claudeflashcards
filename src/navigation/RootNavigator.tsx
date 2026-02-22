import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { useHaptics } from '../hooks/useHaptics';

import HomeScreen from '../screens/HomeScreen';
import FolderView from '../screens/FolderView';
import DeckOverview from '../screens/DeckOverview';
import StudySession from '../screens/StudySession';
import LibraryPlaceholder from '../screens/LibraryPlaceholder';
import SettingsScreen from '../screens/SettingsScreen';

import { colors } from '../theme/colors';
import { HomeStackParamList, RootTabParamList } from './types';
import { Home, Library, Settings } from 'lucide-react-native';

const Stack = createNativeStackNavigator<HomeStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();

function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Folder" component={FolderView} />
      <Stack.Screen name="Deck" component={DeckOverview} />
      <Stack.Screen name="Study" component={StudySession} />
    </Stack.Navigator>
  );
}

function TabNavigator() {
  const { triggerTabHaptic } = useHaptics();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.card,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: { fontSize: 12 },
        listeners: {
          tabPress: () => triggerTabHaptic(),
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeStack}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Library"
        component={LibraryPlaceholder}
        options={{
          title: 'Library',
          tabBarIcon: ({ color, size }) => <Library size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <Settings size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <NavigationContainer>
        <TabNavigator />
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});

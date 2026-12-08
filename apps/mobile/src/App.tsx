import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from './context/AppContext';
import { AuthConsentScreen } from './screens/AuthConsentScreen';
import { ReadingScreen } from './screens/ReadingScreen';
import { MatchScreen } from './screens/MatchScreen';
import { PaywallScreen } from './screens/PaywallScreen';
import { CheckinScreen } from './screens/CheckinScreen';
import { WorldScreen } from './screens/WorldScreen';
import { ChatScreen } from './screens/ChatScreen';
import { MemoryNotebookScreen } from './screens/MemoryNotebookScreen';
import { NameScreen } from './screens/NameScreen';
import { VoiceScreen } from './screens/VoiceScreen';
import { JournalScreen } from './screens/JournalScreen';
import { colors } from './theme/tokens';

function ScreenRouter() {
  const { booting, screen } = useApp();

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  switch (screen) {
    case 'auth':
      return <AuthConsentScreen />;
    case 'reading':
      return <ReadingScreen />;
    case 'match':
      return <MatchScreen />;
    case 'name':
      return <NameScreen />;
    case 'voice':
      return <VoiceScreen />;
    case 'paywall':
      return <PaywallScreen />;
    case 'checkin':
      return <CheckinScreen />;
    case 'world':
      return <WorldScreen />;
    case 'chat':
      return <ChatScreen />;
    case 'notebook':
      return <MemoryNotebookScreen />;
    case 'journal':
      return <JournalScreen />;
  }
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        {/* safe-area-context pads for the status and navigation bars on Android too. */}
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
          <StatusBar style="dark" />
          <ScreenRouter />
        </SafeAreaView>
      </AppProvider>
    </SafeAreaProvider>
  );
}

import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from './context/AppContext';
import { AuthConsentScreen } from './screens/AuthConsentScreen';
import { ReadingScreen } from './screens/ReadingScreen';
import { MatchScreen } from './screens/MatchScreen';
import { PaywallScreen } from './screens/PaywallScreen';
import { CheckinScreen } from './screens/CheckinScreen';
import { WorldScreen } from './screens/WorldScreen';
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
    case 'chat':
      return <WorldScreen />;
    case 'notebook':
      return <MemoryNotebookScreen />;
    case 'journal':
      return <JournalScreen />;
  }
}

export default function App() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (!document.getElementById('kac-google-fonts')) {
      const link = document.createElement('link');
      link.id = 'kac-google-fonts';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Vazirmatn:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);
    }
    if (!document.getElementById('kac-font-style')) {
      const style = document.createElement('style');
      style.id = 'kac-font-style';
      style.textContent =
        "body, input, textarea, button, div, span { font-family: 'Plus Jakarta Sans', 'Vazirmatn', system-ui, -apple-system, sans-serif; }";
      document.head.appendChild(style);
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      if (__DEV__) {
        // In development the worker would serve the previous bundle, so edits
        // only appeared a reload late. Remove it and its caches instead.
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .then(() => (typeof caches !== 'undefined' ? caches.keys() : []))
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .catch(() => undefined);
      } else {
        navigator.serviceWorker.register('/sw.js').catch(() => undefined);
      }
    }
  }, []);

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

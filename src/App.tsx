import { useState, useEffect } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { GameState } from './types';
import { ConfigScreen } from './components/ConfigScreen';
import { ScoreboardScreen } from './components/ScoreboardScreen';
import { ResultScreen } from './components/ResultScreen';
import { LanguageProvider } from './contexts/LanguageContext';

const STORAGE_KEY = 'basketball_scoreboard_state_v1';

const initialGameState: GameState = {
  config: {
    homeName: 'HOME',
    guestName: 'GUEST',
    periodCount: 4,
    periodDurationMinutes: 10,
    shotClockEnabled: true,
    overtimeEnabled: true,
  },
  currentPeriod: 1,
  isOvertime: false,
  overtimeCount: 0,
  possession: 'none',
  home: {
    score: 0,
    fouls: 0,
    timeouts: 3,
  },
  guest: {
    score: 0,
    fouls: 0,
    timeouts: 3,
  },
  periodScores: [],
  isGameOver: false,
  isConfigSaved: false,
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(initialGameState);
  const [isInitialized, setIsInitialized] = useState(false);

  // マウント時に localStorage から復元
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setGameState(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load scoreboard state from localStorage:', e);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  // 状態が更新されたら保存するヘルパー関数
  const updateGameState = (updatedFields: Partial<GameState>) => {
    setGameState((prev) => {
      const newState = { ...prev, ...updatedFields };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      } catch (e) {
        console.error('Failed to save scoreboard state to localStorage:', e);
      }
      return newState;
    });
  };

  const handleSaveConfig = (config: GameState['config']) => {
    updateGameState({
      config,
      isConfigSaved: true,
      isGameOver: false,
      currentPeriod: 1,
      isOvertime: false,
      overtimeCount: 0,
      possession: 'none',
      home: { score: 0, fouls: 0, timeouts: 3 },
      guest: { score: 0, fouls: 0, timeouts: 3 },
      periodScores: [],
    });
  };

  const handleReset = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error('Failed to clear state from localStorage:', e);
    }
    setGameState(initialGameState);
  };

  if (!isInitialized) {
    return <View style={styles.loadingContainer} />;
  }

  // 画面遷移ルーティング
  let content;
  if (!gameState.isConfigSaved) {
    content = <ConfigScreen onSave={handleSaveConfig} />;
  } else if (!gameState.isGameOver) {
    content = (
      <ScoreboardScreen
        gameState={gameState}
        onUpdateState={updateGameState}
        onNavigateToConfig={() => updateGameState({ isConfigSaved: false })}
        onNavigateToResult={() => updateGameState({ isGameOver: true })}
      />
    );
  } else {
    content = <ResultScreen gameState={gameState} onReset={handleReset} />;
  }

  return (
    <LanguageProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#050608" />
        <View style={styles.container}>{content}</View>
      </SafeAreaView>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#050608',
  },
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#050608',
  },
});

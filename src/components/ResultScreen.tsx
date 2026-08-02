import { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import html2canvas from 'html2canvas';
import { GameState } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface ResultScreenProps {
  gameState: GameState;
  onReset: () => void;
}

export function ResultScreen({ gameState, onReset }: ResultScreenProps) {
  const { t } = useLanguage();
  const { config, home, guest, periodScores } = gameState;
  const resultRef = useRef<View>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const winner = home.score > guest.score ? config.homeName : guest.score > home.score ? config.guestName : 'DRAW';
  const scoreDiff = Math.abs(home.score - guest.score);

  const handleCapture = async () => {
    if (!resultRef.current) return;
    setIsCapturing(true);

    try {
      // React Native Web では、View の ref は直接 DOM 要素を取得できます。
      // 型アサーションで HTMLDivElement として扱います。
      const element = resultRef.current as unknown as HTMLDivElement;

      // フォントの読み込み待ちを考慮し、少し遅延を入れてレンダリングクオリティを保証します。
      const canvas = await html2canvas(element, {
        useCORS: true,
        backgroundColor: '#050608',
        scale: 2, // 高解像度でキャプチャ
      });

      const dataUrl = canvas.toDataURL('image/png');
      setCapturedImage(dataUrl);
    } catch (error) {
      console.error('Failed to capture result screen:', error);
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* キャプチャ対象エリア */}
      <View
        ref={resultRef}
        style={styles.captureArea}
        collapsable={false} // React Native の最適化で View が省略されるのを防止
      >
        <Text style={styles.headerTitle}>{t('result.headerTitle')}</Text>

        {/* 勝者発表 */}
        <View style={styles.winnerContainer}>
          <Text style={styles.winnerLabel}>
            {winner === 'DRAW' ? t('result.matchDraw') : t('result.winner')}
          </Text>
          <Text style={styles.winnerName}>
            {winner === 'DRAW' ? t('result.noWinner') : winner}
          </Text>
          {winner !== 'DRAW' && (
            <Text style={styles.winnerDiff}>
              {t('result.pointDiff', { diff: scoreDiff, plural: scoreDiff > 1 ? 's' : '' })}
            </Text>
          )}
        </View>

        {/* メインスコア表示 */}
        <View style={styles.scoreRow}>
          <View style={styles.teamContainer}>
            <Text style={styles.teamName} numberOfLines={1}>
              {config.homeName}
            </Text>
            <Text style={[styles.scoreText, styles.homeGlow]}>{home.score}</Text>
          </View>
          <Text style={styles.vsText}>{t('scoreboard.vs')}</Text>
          <View style={styles.teamContainer}>
            <Text style={styles.teamName} numberOfLines={1}>
              {config.guestName}
            </Text>
            <Text style={[styles.scoreText, styles.guestGlow]}>{guest.score}</Text>
          </View>
        </View>

        {/* クォーター別の詳細スコア表 */}
        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 2 }]}>
              {t('result.period')}
            </Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 3 }]}>
              {config.homeName}
            </Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 3 }]}>
              {config.guestName}
            </Text>
          </View>

          {periodScores.map((score, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={[styles.tableCell, { flex: 2, fontWeight: '700' }]}>
                {score.periodLabel}
              </Text>
              <Text style={[styles.tableCell, { flex: 3, color: '#f87171' }]}>
                {score.homeScore}
              </Text>
              <Text style={[styles.tableCell, { flex: 3, color: '#60a5fa' }]}>
                {score.guestScore}
              </Text>
            </View>
          ))}

          {periodScores.length === 0 && (
            <View style={styles.noDataRow}>
              <Text style={styles.noDataText}>{t('result.noPeriodData')}</Text>
            </View>
          )}
        </View>

        {/* フッター情報 */}
        <Text style={styles.footerText}>{t('result.footer')}</Text>
      </View>

      {/* 操作ボタン */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.actionButton, styles.captureButton]}
          onPress={handleCapture}
          disabled={isCapturing}
        >
          <Text style={styles.buttonText}>
            {isCapturing ? t('result.capturing') : t('result.captureResult')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.resetButton]}
          onPress={onReset}
        >
          <Text style={styles.buttonText}>{t('result.newGame')}</Text>
        </TouchableOpacity>
      </View>

      {/* キャプチャ画像表示用モーダル（独自実装オーバーレイ） */}
      {capturedImage && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('result.imageGenerated')}</Text>
            <Text style={styles.modalSub}>{t('result.imageInstruction')}</Text>

            <View style={styles.imageWrapper}>
              <Image
                source={{ uri: capturedImage }}
                style={styles.capturedImagePreview}
                resizeMode="contain"
              />
            </View>

            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={() => setCapturedImage(null)}
            >
              <Text style={styles.closeModalButtonText}>{t('result.close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#050608',
  },
  captureArea: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#0d0f14',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1f2937',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 3,
    marginBottom: 16,
  },
  winnerContainer: {
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 10,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(168, 85, 247, 0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.2)',
  },
  winnerLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#a855f7',
    letterSpacing: 2,
  },
  winnerName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 2,
    letterSpacing: 1,
  },
  winnerDiff: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 2,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginVertical: 16,
    paddingHorizontal: 10,
  },
  teamContainer: {
    flex: 1,
    alignItems: 'center',
  },
  teamName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#9ca3af',
    marginBottom: 6,
    letterSpacing: 1,
    width: '100%',
    textAlign: 'center',
  },
  scoreText: {
    fontFamily: 'Orbitron',
    fontSize: 48,
    fontWeight: '900',
  },
  homeGlow: {
    color: '#f87171',
    textShadowColor: 'rgba(248, 113, 113, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  guestGlow: {
    color: '#60a5fa',
    textShadowColor: 'rgba(96, 165, 250, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  vsText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#4b5563',
    marginHorizontal: 12,
  },
  tableContainer: {
    width: '100%',
    backgroundColor: '#11131a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1f2937',
    overflow: 'hidden',
    marginTop: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#161922',
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
    paddingVertical: 8,
  },
  tableCell: {
    fontSize: 12,
    color: '#e5e7eb',
    textAlign: 'center',
    paddingVertical: 6,
  },
  tableHeaderCell: {
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 1,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
    paddingVertical: 8,
  },
  noDataRow: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  noDataText: {
    color: '#4b5563',
    fontSize: 12,
  },
  footerText: {
    fontSize: 9,
    color: '#4b5563',
    marginTop: 20,
    letterSpacing: 1,
  },
  buttonContainer: {
    width: '100%',
    maxWidth: 400,
    marginTop: 24,
  },
  actionButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  captureButton: {
    backgroundColor: '#a855f7',
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  resetButton: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 999,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0d0f14',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  modalSub: {
    fontSize: 11,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 16,
  },
  imageWrapper: {
    width: '100%',
    height: 320,
    backgroundColor: '#050608',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1f2937',
    overflow: 'hidden',
    marginBottom: 20,
  },
  capturedImagePreview: {
    width: '100%',
    height: '100%',
  },
  closeModalButton: {
    backgroundColor: '#a855f7',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  closeModalButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
});

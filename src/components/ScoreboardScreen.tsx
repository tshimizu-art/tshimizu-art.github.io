import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { GameState } from '../types';
import { useBasketballTimer } from '../hooks/useBasketballTimer';
import { useShotClock } from '../hooks/useShotClock';
import { formatBasketballTime } from '../utils/formatBasketballTime';
import { useLanguage } from '../contexts/LanguageContext';

interface ScoreboardScreenProps {
  gameState: GameState;
  onUpdateState: (updatedState: Partial<GameState>) => void;
  onNavigateToConfig: () => void;
  onNavigateToResult: () => void;
}

export function ScoreboardScreen({
  gameState,
  onUpdateState,
  onNavigateToConfig,
  onNavigateToResult,
}: ScoreboardScreenProps) {
  const { t } = useLanguage();
  const { config, currentPeriod, possession, home, guest, periodScores } = gameState;

  // Web Audio API によるブザー音合成
  const playBuzzerSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const dest = ctx.destination;
      const gainNode = ctx.createGain();

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 0.05);
      gainNode.gain.setValueAtTime(0.8, ctx.currentTime + 1.0);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.3);
      gainNode.connect(dest);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(100, ctx.currentTime);
      osc1.connect(gainNode);

      const osc2 = ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(150, ctx.currentTime);
      osc2.connect(gainNode);

      const osc3 = ctx.createOscillator();
      osc3.type = 'sawtooth';
      osc3.frequency.setValueAtTime(220, ctx.currentTime);
      osc3.connect(gainNode);

      osc1.start(ctx.currentTime);
      osc2.start(ctx.currentTime);
      osc3.start(ctx.currentTime);

      osc1.stop(ctx.currentTime + 1.3);
      osc2.stop(ctx.currentTime + 1.3);
      osc3.stop(ctx.currentTime + 1.3);
    } catch (e) {
      console.error('Buzzer playback failed:', e);
    }
  };

  const [isShotClockViolation, setIsShotClockViolation] = useState(false);
  const [isPeriodEnd, setIsPeriodEnd] = useState(false);

  // マッチタイマーのコールバック
  const handleTimeOut = () => {
    playBuzzerSound();
    setIsPeriodEnd(true);
    // クォーターの終了時の記録処理
    recordPeriodScore();
    // 3秒後にフラッシュ等を元に戻す
    setTimeout(() => {
      setIsPeriodEnd(false);
    }, 3000);
  };

  const recordPeriodScore = () => {
    const label = getPeriodLabel(currentPeriod);
    const exists = periodScores.some((ps) => ps.periodLabel === label);
    if (!exists) {
      const prevHomeTotal = periodScores.reduce((sum, ps) => sum + ps.homeScore, 0);
      const prevGuestTotal = periodScores.reduce((sum, ps) => sum + ps.guestScore, 0);
      const newRecord = {
        periodLabel: label,
        homeScore: Math.max(0, home.score - prevHomeTotal),
        guestScore: Math.max(0, guest.score - prevGuestTotal),
      };
      onUpdateState({
        periodScores: [...periodScores, newRecord],
      });
    } else {
      const otherScores = periodScores.filter((ps) => ps.periodLabel !== label);
      const prevHomeTotal = otherScores.reduce((sum, ps) => sum + ps.homeScore, 0);
      const prevGuestTotal = otherScores.reduce((sum, ps) => sum + ps.guestScore, 0);
      const updatedScores = periodScores.map((ps) => {
        if (ps.periodLabel === label) {
          return {
            periodLabel: label,
            homeScore: Math.max(0, home.score - prevHomeTotal),
            guestScore: Math.max(0, guest.score - prevGuestTotal),
          };
        }
        return ps;
      });
      onUpdateState({
        periodScores: updatedScores,
      });
    }
  };

  // メインタイマー
  const mainTimer = useBasketballTimer({
    initialDurationMs: config.periodDurationMinutes * 60 * 1000,
    onTimeOut: handleTimeOut,
  });

  // ショットクロックのコールバック
  const handleShotClockViolation = () => {
    playBuzzerSound();
    setIsShotClockViolation(true);
    mainTimer.stop(); // ショットクロック0でメインタイマーも自動停止

    setTimeout(() => {
      setIsShotClockViolation(false);
    }, 3000);
  };

  const shotClock = useShotClock({
    enabled: config.shotClockEnabled,
    mainTimerRunning: mainTimer.isRunning,
    onViolation: handleShotClockViolation,
  });

  // ショットクロック自動リセットと再開の連動ロジック
  const handleStartTimer = () => {
    if (config.shotClockEnabled && shotClock.shotTime <= 0) {
      shotClock.reset24();
    }
    mainTimer.start();
  };

  // スコア管理
  const updateScore = (team: 'home' | 'guest', delta: number) => {
    const target = team === 'home' ? home : guest;
    const newScore = Math.max(0, target.score + delta);
    onUpdateState({
      [team]: { ...target, score: newScore },
    });
  };

  // ファウル管理
  const updateFouls = (team: 'home' | 'guest', delta: number) => {
    const target = team === 'home' ? home : guest;
    const newFouls = Math.max(0, target.fouls + delta);
    onUpdateState({
      [team]: { ...target, fouls: newFouls },
    });
  };

  // タイムアウト管理
  const updateTimeouts = (team: 'home' | 'guest', delta: number) => {
    const target = team === 'home' ? home : guest;
    const newTimeouts = Math.max(0, target.timeouts + delta);
    onUpdateState({
      [team]: { ...target, timeouts: newTimeouts },
    });
  };

  // ピリオド切り替え (1Q -> 2Q -> 3Q -> 4Q -> OT1 -> ...)
  const handlePeriodSwitch = () => {
    // 現在のピリオドのスコアを記録
    recordPeriodScore();

    const maxPeriod = config.periodCount;
    let nextPeriod = currentPeriod + 1;
    let nextIsOvertime = gameState.isOvertime;
    let nextOvertimeCount = gameState.overtimeCount;

    if (nextPeriod > maxPeriod) {
      if (config.overtimeEnabled) {
        nextIsOvertime = true;
        nextOvertimeCount += 1;
      } else {
        // OT無効の場合は最後のピリオドで留める、または終了処理
        return;
      }
    }

    // 次のピリオドに向けて状態を更新し、チームファウルをリセット
    onUpdateState({
      currentPeriod: nextPeriod,
      isOvertime: nextIsOvertime,
      overtimeCount: nextOvertimeCount,
      home: { ...home, fouls: 0 },
      guest: { ...guest, fouls: 0 },
    });

    // タイマーもリセット
    const periodMins = nextIsOvertime ? 5 : config.periodDurationMinutes; // OTは通常5分
    mainTimer.reset(periodMins * 60 * 1000);
    if (config.shotClockEnabled) {
      shotClock.reset24();
    }
  };

  // ピリオド表示用ラベルの取得
  const getPeriodLabel = (p: number) => {
    if (p <= config.periodCount) {
      return `${p}Q`;
    }
    const otIdx = p - config.periodCount;
    return `OT${otIdx}`;
  };

  // 試合終了確認
  const handleEndGame = () => {
    const confirmed = window.confirm(t('scoreboard.endGameConfirm'));
    if (confirmed) {
      mainTimer.stop();
      recordPeriodScore();
      onUpdateState({ isGameOver: true });
      onNavigateToResult();
    }
  };

  // 設定ボタンの表示判定（第1ピリオド、かつタイマー未始動、かつ両チームのスコアが0）
  const isBeforeMatchStarts =
    currentPeriod === 1 &&
    home.score === 0 &&
    guest.score === 0 &&
    !mainTimer.isRunning &&
    mainTimer.remainingTime === config.periodDurationMinutes * 60 * 1000;

  return (
    <View
      style={[
        styles.container,
        isShotClockViolation && styles.violationBackground,
        isPeriodEnd && styles.periodEndBackground,
      ]}
    >
      {/* 1. スコアボード表示エリア (上部) */}
      <View style={styles.scoreboardContainer}>
        {/* Row 1: チーム名 */}
        <View style={styles.teamNamesRow}>
          <Text style={styles.teamNameText} numberOfLines={1}>
            {config.homeName}
          </Text>
          <Text style={styles.vsText}>{t('scoreboard.vs')}</Text>
          <Text style={styles.teamNameText} numberOfLines={1}>
            {config.guestName}
          </Text>
        </View>

        {/* Row 2: ポゼッション＆メインタイマー＆タイムアウト回数 */}
        <View style={styles.timerRow}>
          {/* HOMEタイムアウト */}
          <View style={[styles.infoBlock]}>
            <Text style={styles.infoLabel}>{t('scoreboard.timeout')}</Text>
            <Text style={[styles.infoValue]}>
              {home.timeouts}
            </Text>
          </View>
          
          <TouchableOpacity
            style={styles.possessionButton}
            onPress={() => onUpdateState({ possession: 'home' })}
          >
            <Text
              style={[
                styles.arrowText,
                possession === 'home' && styles.arrowActiveHome,
              ]}
            >
              ◀
            </Text>
          </TouchableOpacity>

          <View style={styles.timerDisplay}>
            <Text
              style={[
                styles.timerText,
                mainTimer.remainingTime < 60000 ? styles.timerWarning : styles.timerNormal,
              ]}
            >
              {formatBasketballTime(mainTimer.remainingTime)}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.possessionButton}
            onPress={() => onUpdateState({ possession: 'guest' })}
          >
            <Text
              style={[
                styles.arrowText,
                possession === 'guest' && styles.arrowActiveGuest,
              ]}
            >
              ▶
            </Text>
          </TouchableOpacity>

          {/* GUESTタイムアウト */}
          <View style={[styles.infoBlock]}>
            <Text style={styles.infoLabel}>{t('scoreboard.timeout')}</Text>
            <Text style={[styles.infoValue]}>
              {guest.timeouts}
            </Text>
          </View>
        </View>

        {/* Row 3: スコア＆ピリオド */}
        <View style={styles.scoreRow}>
          <View style={styles.scoreBlock}>
            <Text style={[styles.scoreText, styles.homeGlow]}>{home.score}</Text>
          </View>

          <View style={styles.periodBlock}>
            <Text style={styles.periodLabelText}>{t('scoreboard.period')}</Text>
            <Text style={styles.periodValueText}>
              {getPeriodLabel(currentPeriod)}
            </Text>
          </View>

          <View style={styles.scoreBlock}>
            <Text style={[styles.scoreText, styles.guestGlow]}>{guest.score}</Text>
          </View>
        </View>

        {/* Row 4: チームファウル＆ショットクロック */}
        <View style={styles.infoRow}>
          {/* HOMEファウル */}
          <View style={[styles.infoBlock, home.fouls >= 5 && styles.bonusContainer]}>
            <Text style={styles.infoLabel}>{t('scoreboard.fouls')}</Text>
            <Text style={[styles.infoValue, home.fouls >= 5 && styles.bonusValue]}>
              {home.fouls}
            </Text>
            {home.fouls >= 5 && <Text style={styles.bonusLabel}>{t('scoreboard.bonus')}</Text>}
          </View>

          {/* ショットクロック */}
          {config.shotClockEnabled && (
            <View style={styles.shotClockBlock}>
              <Text style={styles.infoLabel}>{t('scoreboard.shotClock')}</Text>
              <Text
                style={[
                  styles.shotClockValue,
                  shotClock.shotTime <= 5000 && styles.shotClockWarning,
                ]}
              >
                {Math.ceil(shotClock.shotTime / 1000)}
              </Text>
            </View>
          )}

          {/* GUESTファウル */}
          <View style={[styles.infoBlock, guest.fouls >= 5 && styles.bonusContainer]}>
            <Text style={styles.infoLabel}>{t('scoreboard.fouls')}</Text>
            <Text style={[styles.infoValue, guest.fouls >= 5 && styles.bonusValue]}>
              {guest.fouls}
            </Text>
            {guest.fouls >= 5 && <Text style={styles.bonusLabel}>{t('scoreboard.bonus')}</Text>}
          </View>
        </View>
      </View>

      {/* 2. コントローラーパネル (下部) */}
      <View style={styles.controlPanel}>

        <View style={styles.teamNamesRow}>
          <Text style={styles.controlPanelText}>{t('scoreboard.controlPanel')}</Text>
        </View>

        {/* Row 1: タイマー＆ポゼッション＆ショットクロック操作 */}
        <View style={styles.controlRow}>
          <TouchableOpacity
            style={[styles.btn, styles.btnPossession]}
            onPress={() =>
              onUpdateState({
                possession:
                  possession === 'home'
                    ? 'guest'
                    : possession === 'guest'
                    ? 'home'
                    : 'home',
              })
            }
          >
            <Text style={styles.btnTextSmall}>{t('scoreboard.poss')}</Text>
          </TouchableOpacity>

          {mainTimer.isRunning ? (
            <TouchableOpacity
              style={[styles.btn, styles.btnStop]}
              onPress={mainTimer.stop}
            >
              <Text style={styles.btnText}>{t('scoreboard.stop')}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.btn, styles.btnStart]}
              onPress={handleStartTimer}
            >
              <Text style={styles.btnText}>{t('scoreboard.start')}</Text>
            </TouchableOpacity>
          )}

          {config.shotClockEnabled && (
            <>
              <TouchableOpacity
                style={[styles.btn, styles.btnShotClock]}
                onPress={shotClock.reset24}
              >
                <Text style={styles.btnTextSmall}>24s</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnShotClock]}
                onPress={shotClock.reset14}
              >
                <Text style={styles.btnTextSmall}>14s</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Row 2: スコアコントロール */}
        <View style={styles.controlRow}>
          {/* HOME スコア */}
          <View style={styles.homeScoreControlGroup}>
            <Text style={styles.controlPanelWhiteText}>{t('scoreboard.homeScore')}</Text>
            <TouchableOpacity
              style={styles.scoreSubBtn}
              onPress={() => updateScore('home', -1)}
            >
              <Text style={styles.controlBtnText}>-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.scoreAddBtn}
              onPress={() => updateScore('home', 1)}
            >
              <Text style={styles.controlBtnText}>+1</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.scoreAddBtn}
              onPress={() => updateScore('home', 2)}
            >
              <Text style={styles.controlBtnText}>+2</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.scoreAddBtn}
              onPress={() => updateScore('home', 3)}
            >
              <Text style={styles.controlBtnText}>+3</Text>
            </TouchableOpacity>
          </View>

          {/* GUEST スコア */}
          <View style={styles.guestScoreControlGroup}>
            <Text style={styles.controlPanelWhiteText}>{t('scoreboard.guestScore')}</Text>
            <TouchableOpacity
              style={styles.scoreSubBtn}
              onPress={() => updateScore('guest', -1)}
            >
              <Text style={styles.controlBtnText}>-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.scoreAddBtn}
              onPress={() => updateScore('guest', 1)}
            >
              <Text style={styles.controlBtnText}>+1</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.scoreAddBtn}
              onPress={() => updateScore('guest', 2)}
            >
              <Text style={styles.controlBtnText}>+2</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.scoreAddBtn}
              onPress={() => updateScore('guest', 3)}
            >
              <Text style={styles.controlBtnText}>+3</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Row 3: ファウル＆タイムアウトコントロール */}
        <View style={styles.controlRow}>
          {/* HOME ファウル */}
          <View style={[styles.homeControlBlock]}>
            <Text style={styles.adjusterWhiteLabel}>{t('scoreboard.foul')}</Text>
            <TouchableOpacity
              style={styles.adjBtn}
              onPress={() => updateFouls('home', -1)}
            >
              <Text style={styles.adjBtnText}>-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.adjBtn}
              onPress={() => updateFouls('home', 1)}
            >
              <Text style={styles.adjBtnText}>+</Text>
            </TouchableOpacity>
          </View>
          {/* HOME タイムアウト */}
          <View style={[styles.homeControlBlock]}>
            <Text style={styles.adjusterWhiteLabel}>{t('scoreboard.to')}</Text>
            <TouchableOpacity
              style={styles.adjBtn}
              onPress={() => updateTimeouts('home', -1)}
            >
              <Text style={styles.adjBtnText}>-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.adjBtn}
              onPress={() => updateTimeouts('home', 1)}
            >
              <Text style={styles.adjBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          {/* GUEST ファウル */}
          <View style={[styles.guestControlBlock]}>
            <Text style={styles.adjusterWhiteLabel}>{t('scoreboard.foul')}</Text>
            <TouchableOpacity
              style={styles.adjBtn}
            onPress={() => updateFouls('guest', -1)}
              >
              <Text style={styles.adjBtnText}>-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.adjBtn}
                onPress={() => updateFouls('guest', 1)}
              >
              <Text style={styles.adjBtnText}>+</Text>
            </TouchableOpacity>
          </View>
          {/* GUEST タイムアウト */}
          <View style={[styles.guestControlBlock]}>
            <Text style={styles.adjusterWhiteLabel}>{t('scoreboard.to')}</Text>
            <TouchableOpacity
              style={styles.adjBtn}
            onPress={() => updateTimeouts('guest', -1)}
              >
              <Text style={styles.adjBtnText}>-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.adjBtn}
                onPress={() => updateTimeouts('guest', 1)}
              >
              <Text style={styles.adjBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Row 4: システム設定＆ピリオド変更＆終了 */}
        <View style={styles.controlRow}>
          {isBeforeMatchStarts ? (
            <TouchableOpacity
              style={[styles.btnSystem, styles.btnSettings]}
              onPress={onNavigateToConfig}
            >
              <Text style={styles.btnTextSmall}>{t('scoreboard.configSettings')}</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.flexDummy} />
          )}

          {/* ピリオド変更 */}
          <TouchableOpacity
            style={styles.btnPeriod}
            onPress={handlePeriodSwitch}
          >
            <Text style={styles.btnTextSmall}>{t('scoreboard.periodNext')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnSystem, styles.btnEndGame]}
            onPress={handleEndGame}
          >
            <Text style={styles.btnSystemText}>{t('scoreboard.endGame')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050608',
    paddingTop: 10,
    paddingBottom: 20,
    justifyContent: 'space-between',
  },
  violationBackground: {
    backgroundColor: '#3b0712', // ショットクロックバイオレーション時の点滅背景
  },
  periodEndBackground: {
    backgroundColor: '#1e1b4b', // クォーター終了時の点滅背景
  },
  scoreboardContainer: {
    flex: 1.2,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  teamNamesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  teamNameText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#9ca3af',
    maxWidth: '40%',
    textAlign: 'center',
    letterSpacing: 1,
  },
  vsText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#4b5563',
    marginHorizontal: 12,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  possessionButton: {
    padding: 10,
  },
  arrowText: {
    fontSize: 24,
    color: '#1f2937',
  },
  arrowActiveHome: {
    color: '#ef4444',
    textShadowColor: 'rgba(239, 68, 68, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  arrowActiveGuest: {
    color: '#3b82f6',
    textShadowColor: 'rgba(59, 130, 246, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  timerDisplay: {
    paddingHorizontal: 20,
    paddingVertical: 4,
    backgroundColor: '#0d0f14',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1f2937',
    minWidth: 160,
    alignItems: 'center',
  },
  timerText: {
    fontFamily: 'Orbitron',
    fontSize: 34,
    fontWeight: '900',
  },
  timerNormal: {
    color: '#10b981',
    textShadowColor: 'rgba(16, 185, 129, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  timerWarning: {
    color: '#f59e0b',
    textShadowColor: 'rgba(245, 158, 11, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  scoreBlock: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: {
    fontFamily: 'Orbitron',
    fontSize: 56,
    fontWeight: '900',
  },
  homeGlow: {
    color: '#ef4444',
    textShadowColor: 'rgba(239, 68, 68, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  guestGlow: {
    color: '#3b82f6',
    textShadowColor: 'rgba(59, 130, 246, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  periodBlock: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#0d0f14',
    borderRadius: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  periodLabelText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#4b5563',
    letterSpacing: 1,
  },
  periodValueText: {
    fontFamily: 'Orbitron',
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  infoBlock: {
    flex: 1,
    backgroundColor: '#0d0f14',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginHorizontal: 4,
  },
  bonusContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  infoLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: '#4b5563',
    letterSpacing: 1,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 2,
  },
  bonusValue: {
    color: '#ef4444',
  },
  bonusLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#ef4444',
    marginTop: 1,
    letterSpacing: 0.5,
  },
  shotClockBlock: {
    flex: 1.2,
    backgroundColor: '#0d0f14',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginHorizontal: 4,
  },
  shotClockValue: {
    fontFamily: 'Orbitron',
    fontSize: 20,
    fontWeight: '900',
    color: '#ef4444',
    textShadowColor: 'rgba(239, 68, 68, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
    marginTop: 1,
  },
  shotClockWarning: {
    color: '#ef4444',
    textShadowColor: 'rgba(239, 68, 68, 0.8)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  timeoutRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 8,
    marginTop: 4,
  },
  timeoutText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9ca3af',
  },
  timeoutSpacer: {
    width: 60,
  },
  controlPanel: {
    flex: 1.1,
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    paddingTop: 12,
    paddingHorizontal: 6,
    backgroundColor: '#a1a2a5',
  },
  controlPanelText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#4b5563',
    marginHorizontal: 12,
  },
  controlPanelWhiteText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ebf0f6',
    marginHorizontal: 12,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  homeControlBlock: {
    flexDirection: 'column',
    gap: 4,
    flex: 1,
    backgroundColor: '#b2646b',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginHorizontal: 4,
  },
  guestControlBlock: {
    flexDirection: 'column',
    gap: 4,
    flex: 1,
    backgroundColor: '#4c6197',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginHorizontal: 4,
  },
  btn: {
    flex: 1,
    height: 38,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3,
  },
  btnPossession: {
    backgroundColor: '#374151',
  },
  btnStart: {
    backgroundColor: '#10b981',
    flex: 1.8,
  },
  btnStop: {
    backgroundColor: '#ef4444',
    flex: 1.8,
  },
  btnShotClock: {
    backgroundColor: '#4b5563',
  },
  btnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  btnTextSmall: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  homeScoreControlGroup: {
    flexDirection: 'column',
    gap: 4,
    flex: 1,
    backgroundColor: '#b2646b',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginHorizontal: 4,
  },
  guestScoreControlGroup: {
    flexDirection: 'column',
    gap: 4,
    flex: 1,
    backgroundColor: '#4c6197',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginHorizontal: 4,
  },
  scoreSubBtn: {
    backgroundColor: '#1e293b',
    width: 32,
    height: 32,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
  },
  scoreAddBtn: {
    backgroundColor: '#1e293b',
    width: 32,
    height: 32,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
  },
  controlBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  btnPeriod: {
    flex: 1.2,
    backgroundColor: '#6b21a8',
    height: 38,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: '#8b5cf6',
  },
  adjusterGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161922',
    borderRadius: 6,
    paddingHorizontal: 8,
    height: 38,
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  adjusterLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9ca3af',
    marginRight: 6,
  },
  adjusterWhiteLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#f8f9fb',
    marginRight: 6,
  },
  adjBtn: {
    width: 32,
    height: 32,
    backgroundColor: '#1f2937',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
  },
  adjBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: '#374151',
    marginHorizontal: 8,
  },
  btnSystem: {
    flex: 1,
    height: 36,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3,
  },
  btnSettings: {
    backgroundColor: '#374151',
  },
  btnEndGame: {
    backgroundColor: '#ef4444',
  },
  btnSystemText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  flexDummy: {
    flex: 1,
    marginHorizontal: 3,
  },
});

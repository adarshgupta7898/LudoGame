import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  Vibration,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getResponsiveBoardSize } from '@/components/board-geometry';
import { LudoBoard } from '@/components/ludo-board';
import { SetupScreen } from '@/components/setup-screen';
import { COLOR_HEX, COLOR_NAMES, getSeatingConfig, type BoardColor } from '@/game/board';
import { chooseBotMoveForDifficulty, rollDie } from '@/game/bot';
import { getDiceDisplayValue } from '@/game/dice-display';
import {
  DICE_REST_ORIENTATION,
  getDiceFaceMatrix,
  getDiceLandingOrientation,
  getDicePipCenters,
} from '@/game/dice-layout';
import {
  DICE_RESULT_MIN_DISPLAY_MS,
  getRemainingTurnSeconds,
  TURN_TIMEOUT_SECONDS,
} from '@/game/gameplay-timing';
import { applyMove, createGame, passTurn, roll } from '@/game/engine';
import { getTrophyEntranceOffset } from '@/game/trophy-animation';
import {
  getCaptureReturnSteps,
  getTokenMovementSteps,
  TOKEN_STEP_INTERVAL_MS,
} from '@/game/animation-config';
import { DEFAULT_LOCAL_DATA, type LocalData, type PlayerSettings } from '@/game/local-data';
import { soundForGameEvent } from '@/game/sound-events';
import {
  loadLocalData,
  saveLocalData,
} from '@/game/storage';
import { loadSounds, playSound, setSoundEnabled as setSoundPreferenceEnabled, unloadSounds } from '@/game/sound';
import type { Difficulty, GameState, TokenId } from '@/game/types';

const palette = {
  ink: '#28271F',
  muted: '#77756D',
  paper: '#F7F4ED',
  card: '#FFFEFA',
  red: '#E85D5D',
  blue: '#4F82E8',
  gold: '#D7AA43',
  line: '#E7E1D6',
};

interface DiceHistoryEntry {
  sequence: number;
  playerName: string;
  playerColor: BoardColor;
  result: number;
}

function getDiceFaceTransform(rotateX: number, rotateY: number): object[] {
  if (Platform.OS === 'web') {
    return [
      { rotateX: `${rotateX}deg` },
      { rotateY: `${rotateY}deg` },
      { translateZ: 22 },
    ];
  }
  return [{ matrix: getDiceFaceMatrix(rotateX, rotateY) }];
}

const webDiceCubeStyle: ViewStyle & { transformStyle: 'preserve-3d' } = {
  transformStyle: 'preserve-3d',
};

function DiceCubeFace({ faceValue, transform }: { faceValue: number; transform: object[] }) {
  return (
    <View
      collapsable={false}
      accessibilityElementsHidden
      style={[
        diceStyles.face,
        transform.length === 0 && diceStyles.restFace,
        transform.length > 0 && { transform },
      ]}
    >
      {getDicePipCenters(faceValue).map((pip, index) => (
        <View
          key={index}
          style={[
            diceStyles.pip,
            { left: `${pip.x * 100}%`, top: `${pip.y * 100}%` },
          ]}
        />
      ))}
    </View>
  );
}

function DiceFace({
  value,
  targetValue,
  rolling = false,
  onRollingFinished,
}: {
  value: number;
  targetValue: number;
  rolling?: boolean;
  onRollingFinished: () => void;
}) {
  const [rotateX] = useState(() => new Animated.Value(0));
  const [rotateY] = useState(() => new Animated.Value(0));
  const [rotateZ] = useState(() => new Animated.Value(0));
  const onRollingFinishedRef = useRef(onRollingFinished);
  const nativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    rotateX.stopAnimation();
    rotateY.stopAnimation();
    rotateZ.stopAnimation();

    if (!rolling) {
      rotateX.setValue(0);
      rotateY.setValue(0);
      rotateZ.setValue(0);
      return;
    }

    const [x, y, z] = getDiceLandingOrientation(targetValue);
    rotateX.setValue(0);
    rotateY.setValue(0);
    rotateZ.setValue(0);
    const rollAnimation = Animated.parallel([
      Animated.timing(rotateX, {
        toValue: 720 + x,
        duration: 660,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: nativeDriver,
      }),
      Animated.timing(rotateY, {
        toValue: 1080 + y,
        duration: 660,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      }),
      Animated.timing(rotateZ, {
        toValue: 540 + z,
        duration: 660,
        easing: Easing.out(Easing.quad),
        useNativeDriver: nativeDriver,
      }),
    ]);
    const settleAnimation = Animated.parallel([
      Animated.timing(rotateX, {
        toValue: DICE_REST_ORIENTATION[0],
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      }),
      Animated.timing(rotateY, {
        toValue: DICE_REST_ORIENTATION[1],
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      }),
      Animated.timing(rotateZ, {
        toValue: DICE_REST_ORIENTATION[2],
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      }),
    ]);
    const animation = Animated.sequence([rollAnimation, settleAnimation]);
    animation.start(({ finished }) => {
      if (finished) onRollingFinishedRef.current();
    });
    return () => animation.stop();
  }, [nativeDriver, onRollingFinishedRef, rotateX, rotateY, rotateZ, rolling, targetValue]);

  const faceTransform = [
    { perspective: 220 },
    { rotateX: rotateX.interpolate({ inputRange: [0, 1080], outputRange: ['0deg', '1080deg'] }) },
    { rotateY: rotateY.interpolate({ inputRange: [0, 1080], outputRange: ['0deg', '1080deg'] }) },
    { rotateZ: rotateZ.interpolate({ inputRange: [0, 1080], outputRange: ['0deg', '1080deg'] }) },
  ];

  return (
    <View collapsable={false} style={diceStyles.cubeStage}>
      {rolling ? (
        <Animated.View
          collapsableChildren={false}
          accessibilityElementsHidden
          style={[
            diceStyles.cube,
            Platform.OS === 'web' && webDiceCubeStyle,
            { transform: faceTransform },
          ]}
        >
          <DiceCubeFace faceValue={value} transform={getDiceFaceTransform(0, 0)} />
          <DiceCubeFace faceValue={6} transform={getDiceFaceTransform(0, 180)} />
          <DiceCubeFace faceValue={4} transform={getDiceFaceTransform(90, 0)} />
          <DiceCubeFace faceValue={5} transform={getDiceFaceTransform(-90, 0)} />
          <DiceCubeFace faceValue={2} transform={getDiceFaceTransform(0, 90)} />
          <DiceCubeFace faceValue={3} transform={getDiceFaceTransform(0, -90)} />
        </Animated.View>
      ) : (
        <DiceCubeFace faceValue={value} transform={[]} />
      )}
    </View>
  );
}

const VICTORY_PARTICLES = [
  { left: '13%', color: '#E85D5D' },
  { left: '25%', color: '#F3BD48' },
  { left: '38%', color: '#4F82E8' },
  { left: '62%', color: '#43B883' },
  { left: '75%', color: '#E85D5D' },
  { left: '87%', color: '#F3BD48' },
] as const;

function VictoryCelebration({ reducedMotion }: { reducedMotion: boolean }) {
  const [progress] = useState(() => new Animated.Value(0));
  const [particleProgress] = useState(() => VICTORY_PARTICLES.map(() => new Animated.Value(0)));

  useEffect(() => {
    if (reducedMotion) {
      progress.setValue(1);
      particleProgress.forEach((value) => value.setValue(1));
      return;
    }

    progress.setValue(0);
    particleProgress.forEach((value) => value.setValue(0));
    const animation = Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: 560, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ...particleProgress.map((value, index) =>
        Animated.sequence([
          Animated.delay(index * 35),
          Animated.timing(value, { toValue: 1, duration: 780, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]),
      ),
    ]);
    animation.start();
    return () => animation.stop();
  }, [particleProgress, progress, reducedMotion]);

  return (
    <View pointerEvents="none" style={styles.victoryCelebration}>
      {VICTORY_PARTICLES.map((particle, index) => {
        const value = particleProgress[index];
        return (
          <Animated.View
            key={particle.left}
            style={[
              styles.victoryParticle,
              {
                left: particle.left,
                backgroundColor: particle.color,
                opacity: value.interpolate({ inputRange: [0, 0.18, 1], outputRange: [0, 1, 0] }),
                transform: [
                  { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [-18, 94] }) },
                  { rotate: value.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '270deg'] }) },
                ],
              },
            ]}
          />
        );
      })}
      <Animated.View
        style={[
          styles.victoryBanner,
          {
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [getTrophyEntranceOffset(0), getTrophyEntranceOffset(1)],
                }),
              },
              { scale: progress.interpolate({ inputRange: [0, 0.84, 1], outputRange: [0.94, 1.035, 1] }) },
            ],
          },
        ]}
      >
        <Text style={styles.victoryTrophy}>🏆</Text>
        <Text style={styles.victoryText}>YOU WIN!</Text>
      </Animated.View>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  disabled,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        secondary && styles.secondaryButton,
        disabled && styles.disabledButton,
        pressed && !disabled && styles.pressedButton,
      ]}
    >
      <Text style={[styles.actionButtonText, secondary && styles.secondaryButtonText]}>{label}</Text>
    </Pressable>
  );
}

function PlayerCard({
  title,
  subtitle,
  color,
  active,
  tokensHome,
}: {
  title: string;
  subtitle: string;
  color: string;
  active: boolean;
  tokensHome: number;
}) {
  return (
    <View style={[styles.playerCard, active && { borderColor: color, backgroundColor: '#FFFFFF' }]}>
      <View style={[styles.playerDot, { backgroundColor: color }]} />
      <View style={styles.playerDetails}>
        <Text style={styles.playerTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.playerSubtitle} numberOfLines={1}>
          {subtitle} · {tokensHome}/4 home
        </Text>
      </View>
      {active && (
        <View style={[styles.turnPill, { backgroundColor: color }]}>
          <Text style={styles.turnPillText}>TURN</Text>
        </View>
      )}
    </View>
  );
}

function PreferenceRow({
  title,
  description,
  value,
  onValueChange,
  disabled = false,
}: {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.preferenceRow}>
      <View style={styles.preferenceCopy}>
        <Text style={styles.preferenceTitle}>{title}</Text>
        <Text style={styles.preferenceDescription}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: '#D7D3CA', true: '#75BC91' }}
        thumbColor={value ? '#2D9156' : '#FFFFFF'}
      />
    </View>
  );
}

export default function HomeScreen() {
  const [screenMode, setScreenMode] = useState<'setup' | 'game'>('setup');
  const [boardSize, setBoardSize] = useState(0);
  const [selectedColor, setSelectedColor] = useState<BoardColor>('red');
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(2);
  const [game, setGame] = useState<GameState>(() => createGame(getSeatingConfig('red', 2)));
  const [localData, setLocalData] = useState<LocalData>(DEFAULT_LOCAL_DATA);
  const [matchDifficulty, setMatchDifficulty] = useState<Difficulty>('normal');
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [logsVisible, setLogsVisible] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [isResultPauseActive, setIsResultPauseActive] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [displayDie, setDisplayDie] = useState(1);
  const [lastDiceResult, setLastDiceResult] = useState<number | null>(null);
  const [rollingResult, setRollingResult] = useState(1);
  const [diceHistory, setDiceHistory] = useState<DiceHistoryEntry[]>([]);
  const [turnSecondsRemaining, setTurnSecondsRemaining] = useState(TURN_TIMEOUT_SECONDS);
  const [rollOpportunity, setRollOpportunity] = useState(0);
  const [preview, setPreview] = useState<{ tokenId: TokenId; step: number; startStep: number }[]>([]);
  const [message, setMessage] = useState(game.message);
  const gameRef = useRef(game);
  const localRef = useRef(localData);
  const busyRef = useRef(false);
  const runAnimatedMoveRef = useRef<(tokenId: TokenId) => void>(() => {});
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const generationRef = useRef(0);
  const activeRollRef = useRef(0);
  const pendingRollAnimationRef = useRef<{ result: number; generation: number; onSettled: () => void } | null>(null);
  const resultPauseRef = useRef(false);
  const rollSequenceRef = useRef(0);
  const turnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const turnTimerGenerationRef = useRef(0);
  const turnDeadlineRef = useRef(0);
  const recordedGenerationRef = useRef(-1);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const diceTumbleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const diceCompletionFrameRef = useRef<number | null>(null);
  const pendingSaveRef = useRef(false);

  const resetTurnCountdown = useCallback(() => {
    turnDeadlineRef.current = Date.now() + TURN_TIMEOUT_SECONDS * 1000;
    setTurnSecondsRemaining(TURN_TIMEOUT_SECONDS);
  }, []);

  const commit = useCallback((next: GameState) => {
    gameRef.current = next;
    setGame(next);
    setMessage(next.message);
  }, []);

  const schedule = useCallback(
    (callback: () => void, delay: number, generation = generationRef.current) => {
      const timer = setTimeout(() => {
        timersRef.current.delete(timer);
        if (generation === generationRef.current) callback();
      }, delay);
      timersRef.current.add(timer);
      return timer;
    },
    [],
  );

  const stopTurnTimer = useCallback(() => {
    if (turnTimerRef.current) {
      clearInterval(turnTimerRef.current);
      turnTimerRef.current = null;
    }
    turnTimerGenerationRef.current += 1;
  }, []);

  const cancelPendingActions = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current.clear();
    generationRef.current += 1;
    activeRollRef.current += 1;
    pendingRollAnimationRef.current = null;
    resultPauseRef.current = false;
    stopTurnTimer();
    busyRef.current = false;
    setIsBusy(false);
    setIsRolling(false);
    setIsResultPauseActive(false);
    setPreview([]);
    if (diceTumbleTimerRef.current) {
      clearInterval(diceTumbleTimerRef.current);
      diceTumbleTimerRef.current = null;
    }
  }, [stopTurnTimer]);

  const persist = useCallback((next: LocalData) => {
    localRef.current = next;
    setLocalData(next);
    pendingSaveRef.current = true;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      pendingSaveRef.current = false;
      void saveLocalData(next);
    }, 200);
  }, []);

  useEffect(() => {
    let mounted = true;
    const pendingTimers = timersRef.current;
    void loadLocalData().then((saved) => {
      if (!mounted) return;
      localRef.current = saved;
      setLocalData(saved);
      setSelectedColor(saved.settings.selectedColor);
      setPlayerCount(saved.settings.playerCount);
      setMatchDifficulty(saved.settings.difficulty);
      setSoundPreferenceEnabled(saved.settings.soundEnabled);
    });
    loadSounds();
    return () => {
      mounted = false;
      generationRef.current += 1;
      activeRollRef.current += 1;
      unloadSounds();
      pendingTimers.forEach(clearTimeout);
      pendingTimers.clear();
      if (diceCompletionFrameRef.current !== null) {
        cancelAnimationFrame(diceCompletionFrameRef.current);
        diceCompletionFrameRef.current = null;
      }
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (diceTumbleTimerRef.current) {
        clearInterval(diceTumbleTimerRef.current);
        diceTumbleTimerRef.current = null;
      }
      if (turnTimerRef.current) {
        clearInterval(turnTimerRef.current);
        turnTimerRef.current = null;
      }
      if (pendingSaveRef.current) {
        pendingSaveRef.current = false;
        void saveLocalData(localRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setSystemReducedMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReducedMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const humanPlayer = game.players.find((p) => p.type === 'human') ?? game.players[0];
  const humanPlayerId = humanPlayer?.id ?? 'human';

  const completeDiceAnimation = useCallback(() => {
    const pending = pendingRollAnimationRef.current;
    if (!pending || pending.generation !== generationRef.current) return;
    pendingRollAnimationRef.current = null;
    if (diceTumbleTimerRef.current) {
      clearInterval(diceTumbleTimerRef.current);
      diceTumbleTimerRef.current = null;
    }
    setDisplayDie(pending.result);
    setLastDiceResult(pending.result);
    setIsRolling(false);
    diceCompletionFrameRef.current = requestAnimationFrame(() => {
      diceCompletionFrameRef.current = null;
      if (pending.generation === generationRef.current) pending.onSettled();
    });
  }, []);

  const animateDiceRoll = useCallback(
    (result: number, generation: number, onSettled: () => void) => {
      pendingRollAnimationRef.current = { result, generation, onSettled };
      setRollingResult(result);
      setIsRolling(true);

      if (localRef.current.settings.reducedMotion || systemReducedMotion) {
        completeDiceAnimation();
        return;
      }

      const tumbleTimer = setInterval(() => setDisplayDie(rollDie()), 90);
      diceTumbleTimerRef.current = tumbleTimer;
    },
    [completeDiceAnimation, systemReducedMotion],
  );

  const resolveCompletedRoll = useCallback(
    (result: number, generation: number, onResolved?: (rolled: GameState) => boolean) => {
      if (generation !== generationRef.current) return;

      const current = gameRef.current;
      const player = current.players.find((candidate) => candidate.id === current.currentPlayer);
      if (!player || current.phase !== 'roll') return;

      const sequence = ++rollSequenceRef.current;
      setDiceHistory((history) => [
        ...history,
        {
          sequence,
          playerName: player.type === 'human'
            ? 'You'
            : player.name.replace(` (${COLOR_NAMES[player.color]})`, ''),
          playerColor: player.color,
          result,
        },
      ]);
      resultPauseRef.current = true;
      setIsResultPauseActive(true);

      const rollId = ++activeRollRef.current;
      schedule(() => {
        if (activeRollRef.current !== rollId) return;
        resultPauseRef.current = false;
        setIsResultPauseActive(false);
        const rolled = roll(gameRef.current, result);
        if (rolled.phase === 'roll') resetTurnCountdown();
        commit(rolled);

        if (rolled.phase === 'roll' && rolled.currentPlayer === current.currentPlayer) {
          setRollOpportunity((opportunity) => opportunity + 1);
        }

        const keepBusy = onResolved?.(rolled) ?? false;
        busyRef.current = keepBusy;
        setIsBusy(keepBusy);
      }, DICE_RESULT_MIN_DISPLAY_MS, generation);
    },
    [commit, resetTurnCountdown, schedule],
  );

  useEffect(() => {
    stopTurnTimer();
    if (screenMode !== 'game' || game.phase !== 'roll' || game.winner !== null) return;

    const playerId = game.currentPlayer;
    const turnNumber = game.turnNumber;
    const player = game.players.find((candidate) => candidate.id === playerId);
    if (!player) return;

    const generation = turnTimerGenerationRef.current;
    turnDeadlineRef.current = Date.now() + TURN_TIMEOUT_SECONDS * 1000;
    const timer = setInterval(() => {
      if (generation !== turnTimerGenerationRef.current) return;
      const remaining = getRemainingTurnSeconds(turnDeadlineRef.current, Date.now());
      setTurnSecondsRemaining(remaining);
      if (remaining > 0) return;

      clearInterval(timer);
      if (turnTimerRef.current === timer) turnTimerRef.current = null;
      turnTimerGenerationRef.current += 1;
      const current = gameRef.current;
      if (
        current.phase !== 'roll'
        || current.currentPlayer !== playerId
        || current.turnNumber !== turnNumber
        || busyRef.current
        || resultPauseRef.current
        || pendingRollAnimationRef.current
      ) return;

      const message = player.type === 'human'
        ? 'Your turn timed out — turn passed.'
        : `${player.name} timed out — turn passed.`;
      busyRef.current = true;
      setIsBusy(true);
      resetTurnCountdown();
      commit(passTurn(current, playerId, turnNumber, message));
      busyRef.current = false;
      setIsBusy(false);
    }, 1000);
    turnTimerRef.current = timer;

    return () => {
      if (turnTimerRef.current === timer) {
        clearInterval(timer);
        turnTimerRef.current = null;
      }
      if (turnTimerGenerationRef.current === generation) turnTimerGenerationRef.current += 1;
    };
  }, [
    commit,
    game.currentPlayer,
    game.phase,
    game.players,
    game.turnNumber,
    game.winner,
    resetTurnCountdown,
    rollOpportunity,
    screenMode,
    stopTurnTimer,
  ]);

  const handleDiceAnimationFinished = useCallback(() => {
    completeDiceAnimation();
  }, [completeDiceAnimation]);

  useEffect(() => {
    if (game.phase !== 'game-over' || game.winner === null || recordedGenerationRef.current === generationRef.current)
      return;
    recordedGenerationRef.current = generationRef.current;
    const won = game.winner === humanPlayerId;
    persist({
      ...localRef.current,
      stats: {
        gamesPlayed: localRef.current.stats.gamesPlayed + 1,
        wins: localRef.current.stats.wins + (won ? 1 : 0),
        losses: localRef.current.stats.losses + (won ? 0 : 1),
        currentWinStreak: won ? localRef.current.stats.currentWinStreak + 1 : 0,
        bestWinStreak: Math.max(
          localRef.current.stats.bestWinStreak,
          won ? localRef.current.stats.currentWinStreak + 1 : 0,
        ),
      },
    });
    playSound(soundForGameEvent(won ? 'victory' : 'defeat'), localRef.current.settings.soundEnabled);
    if (localRef.current.settings.hapticsEnabled) Vibration.vibrate([0, 50, 80, 100]);
  }, [game.phase, game.winner, humanPlayerId, persist]);

  // Automated bot turn execution
  useEffect(() => {
    const activePlayerConfig = game.players.find((p) => p.id === game.currentPlayer);
    if (!activePlayerConfig || activePlayerConfig.type !== 'bot' || game.phase !== 'roll' || game.winner !== null || isBusy)
      return;

    const generation = generationRef.current;
    const pendingTimers = timersRef.current;
    const timer = schedule(() => {
      if (busyRef.current) return;
      busyRef.current = true;
      setIsBusy(true);
      stopTurnTimer();
      const result = rollDie();
      playSound(soundForGameEvent('diceRoll'), localRef.current.settings.soundEnabled);
      animateDiceRoll(result, generation, () => {
        resolveCompletedRoll(result, generation, (rolled) => {
          if (rolled.phase === 'move') {
            const currentBot = rolled.players.find((p) => p.id === rolled.currentPlayer);
            if (currentBot && currentBot.type === 'bot') {
              const chosen = chooseBotMoveForDifficulty(rolled, matchDifficulty);
              if (chosen) {
                schedule(() => runAnimatedMoveRef.current(chosen.tokenId), 380, generation);
                return true;
              }
            }
          }
          return false;
        });
      });
    }, 620, generation);
    return () => {
      clearTimeout(timer);
      pendingTimers.delete(timer);
    };
  }, [
    game.currentPlayer,
    game.phase,
    game.turnNumber,
    game.winner,
    game.diceValue,
    game.consecutiveSixes,
    game.players,
    isBusy,
    matchDifficulty,
    animateDiceRoll,
    resolveCompletedRoll,
    schedule,
    stopTurnTimer,
  ]);

  const vibrate = useCallback((pattern: number | number[] = 15) => {
    if (localRef.current.settings.hapticsEnabled) Vibration.vibrate(pattern);
  }, []);

  const handleRoll = useCallback(() => {
    const current = gameRef.current;
    if (
      busyRef.current
      || resultPauseRef.current
      || current.currentPlayer !== humanPlayerId
      || current.phase !== 'roll'
      || current.winner
    )
      return;
    busyRef.current = true;
    setIsBusy(true);
    stopTurnTimer();
    vibrate(18);
    const result = rollDie();
    playSound(soundForGameEvent('diceRoll'), localRef.current.settings.soundEnabled);
    const generation = generationRef.current;
    animateDiceRoll(result, generation, () => resolveCompletedRoll(result, generation));
  }, [animateDiceRoll, humanPlayerId, resolveCompletedRoll, stopTurnTimer, vibrate]);

  const runAnimatedMove = useCallback(
    (tokenId: TokenId) => {
      const current = gameRef.current;
      const move = current.legalMoves.find((candidate) => candidate.tokenId === tokenId);
      if (!move) {
        busyRef.current = false;
        setIsBusy(false);
        return;
      }
      const finishMove = () => {
        setPreview([]);
        const result = applyMove(gameRef.current, tokenId);
        if (result.accepted) {
          playSound(soundForGameEvent('tokenMoved'), localRef.current.settings.soundEnabled);
          if (result.captured > 0) playSound(soundForGameEvent('tokenCaptured'), localRef.current.settings.soundEnabled);
          vibrate(result.captured > 0 ? [0, 30, 40, 45] : 12);
          if (result.state.phase === 'roll') resetTurnCountdown();
          if (result.state.phase === 'roll' && result.state.currentPlayer === current.currentPlayer) {
            setRollOpportunity((opportunity) => opportunity + 1);
          }
          commit(result.state);
        }
        busyRef.current = false;
        setIsBusy(false);
      };
      if (localRef.current.settings.reducedMotion || systemReducedMotion) {
        finishMove();
        return;
      }
      const generation = generationRef.current;
      const capturedTokens = move.capturedTokenIds.flatMap((capturedId) => {
        const capturedToken = current.tokens.find((candidate) => candidate.id === capturedId);
        return capturedToken ? [capturedToken] : [];
      });
      setPreview([
        { tokenId, step: move.fromStep, startStep: move.fromStep },
        ...capturedTokens.map((token) => ({ tokenId: token.id, step: token.step, startStep: token.step })),
      ]);

      const animateSteps = (movingTokenId: TokenId, steps: number[], index: number, onComplete: () => void) => {
        if (index >= steps.length) {
          onComplete();
          return;
        }
        const nextStep = steps[index];
        setPreview((currentPreview) =>
          currentPreview.map((item) => item.tokenId === movingTokenId ? { ...item, step: nextStep } : item),
        );
        const next = () => animateSteps(movingTokenId, steps, index + 1, onComplete);
        schedule(index + 1 < steps.length ? next : onComplete, index + 1 < steps.length ? TOKEN_STEP_INTERVAL_MS : 130, generation);
      };

      const animateCaptures = (index: number) => {
        const capturedToken = capturedTokens[index];
        if (!capturedToken) {
          finishMove();
          return;
        }
        animateSteps(capturedToken.id, getCaptureReturnSteps(capturedToken.step), 0, () => animateCaptures(index + 1));
      };

      const movementSteps = getTokenMovementSteps(move.fromStep, move.toStep);
      schedule(
        () => animateSteps(tokenId, movementSteps, 0, () => animateCaptures(0)),
        TOKEN_STEP_INTERVAL_MS,
        generation,
      );
    },
    [commit, resetTurnCountdown, schedule, systemReducedMotion, vibrate],
  );
  useEffect(() => {
    runAnimatedMoveRef.current = runAnimatedMove;
  }, [runAnimatedMove]);

  // Forced move auto-execution
  useEffect(() => {
    if (game.currentPlayer !== humanPlayerId || game.phase !== 'move' || game.winner !== null || isBusy) return;
    if (game.legalMoves.length !== 1) return;
    const onlyMove = game.legalMoves[0];
    const generation = generationRef.current;
    const pendingTimers = timersRef.current;
    const timer = schedule(() => {
      busyRef.current = true;
      setIsBusy(true);
      runAnimatedMove(onlyMove.tokenId);
    }, 180, generation);
    return () => {
      clearTimeout(timer);
      pendingTimers.delete(timer);
    };
  }, [game.currentPlayer, game.phase, game.legalMoves, game.winner, humanPlayerId, isBusy, runAnimatedMove, schedule]);

  const handleSelectToken = useCallback(
    (tokenId: TokenId) => {
      const current = gameRef.current;
      if (
        busyRef.current
        || resultPauseRef.current
        || current.currentPlayer !== humanPlayerId
        || current.phase !== 'move'
      ) return;
      if (!current.legalMoves.some((move) => move.tokenId === tokenId)) return;
      busyRef.current = true;
      setIsBusy(true);
      vibrate(10);
      playSound(soundForGameEvent('tokenSelected'), localRef.current.settings.soundEnabled);
      runAnimatedMove(tokenId);
    },
    [humanPlayerId, runAnimatedMove, vibrate],
  );

  const startNewMatchWithConfig = useCallback(
    (color: BoardColor, count: 2 | 3 | 4) => {
      cancelPendingActions();
      setMatchDifficulty(localRef.current.settings.difficulty);
      setDisplayDie(1);
      setLastDiceResult(null);
      setRollingResult(1);
      setDiceHistory([]);
      rollSequenceRef.current = 0;
      resetTurnCountdown();
      setRollOpportunity((opportunity) => opportunity + 1);
      setSettingsVisible(false);
      const seating = getSeatingConfig(color, count);
      commit(createGame(seating));
      setScreenMode('game');
    },
    [cancelPendingActions, commit, resetTurnCountdown],
  );

  const handleStartGameFromSetup = useCallback(() => {
    const nextSettings = {
      ...localRef.current.settings,
      selectedColor,
      playerCount,
    };
    persist({ ...localRef.current, settings: nextSettings });
    startNewMatchWithConfig(selectedColor, playerCount);
  }, [persist, playerCount, selectedColor, startNewMatchWithConfig]);

  const handleReturnToSetup = useCallback(() => {
    cancelPendingActions();
    setScreenMode('setup');
  }, [cancelPendingActions]);

  const newGame = useCallback(() => {
    startNewMatchWithConfig(selectedColor, playerCount);
  }, [selectedColor, playerCount, startNewMatchWithConfig]);

  const updateSetting = useCallback(
    <K extends keyof PlayerSettings>(key: K, value: PlayerSettings[K]) => {
      const next = { ...localRef.current, settings: { ...localRef.current.settings, [key]: value } };
      persist(next);
      if (key === 'soundEnabled') setSoundPreferenceEnabled(next.settings.soundEnabled);
    },
    [persist],
  );

  const activePlayerConfig = game.players.find((p) => p.id === game.currentPlayer);
  const isHumanTurn = game.currentPlayer === humanPlayerId && game.phase !== 'game-over';
  const isBotTurn = activePlayerConfig?.type === 'bot' && game.phase !== 'game-over';
  const isThinking = isBotTurn;
  const activeColorHex = activePlayerConfig ? COLOR_HEX[activePlayerConfig.color] : palette.red;
  const turnCountdown = `0:${String(turnSecondsRemaining).padStart(2, '0')}`;

  const handleBoardContainerLayout = useCallback((e: { nativeEvent: { layout: { width: number } } }) => {
    const nextSize = getResponsiveBoardSize(e.nativeEvent.layout.width);
    setBoardSize((currentSize) => (currentSize === nextSize ? currentSize : nextSize));
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.content, { maxWidth: 560 }]}>
          {screenMode === 'setup' ? (
            <SetupScreen
              selectedColor={selectedColor}
              playerCount={playerCount}
              onSelectColor={setSelectedColor}
              onSelectPlayerCount={setPlayerCount}
              onStartGame={handleStartGameFromSetup}
              onOpenSettings={() => setSettingsVisible(true)}
            />
          ) : (
            <>
              {/* Game Screen Header */}
              <View style={styles.header}>
                <View>
                  <Text style={styles.brandEyebrow}>A CLASSIC BOARD GAME</Text>
                  <Text style={styles.brandTitle}>
                    Ludo<Text style={styles.brandPeriod}>.</Text>
                  </Text>
                </View>
                <View style={styles.headerButtonsRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Return to setup screen"
                    onPress={handleReturnToSetup}
                    style={styles.setupNavButton}
                  >
                    <Text style={styles.setupNavText}>⚙ SETUP</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Game settings"
                    onPress={() => setSettingsVisible(true)}
                    style={styles.settingsButton}
                  >
                    <Text style={styles.settingsGlyph}>⚙</Text>
                  </Pressable>
                </View>
              </View>

              {/* Score Strip */}
              <View style={styles.scoreStrip}>
                <View style={styles.scoreItem}>
                  <Text style={styles.scoreNumber}>{localData.stats.wins}</Text>
                  <Text style={styles.scoreLabel}>WINS</Text>
                </View>
                <View style={styles.scoreDivider} />
                <View style={styles.scoreItem}>
                  <Text style={styles.scoreNumber}>{localData.stats.gamesPlayed}</Text>
                  <Text style={styles.scoreLabel}>MATCHES</Text>
                </View>
                <View style={styles.scoreDivider} />
                <View style={styles.scoreItem}>
                  <Text style={styles.scoreNumber}>{localData.stats.bestWinStreak}</Text>
                  <Text style={styles.scoreLabel}>BEST STREAK</Text>
                </View>
              </View>

              {/* Dynamic Players Row */}
              <View style={styles.playersRow}>
                {game.players.map((player) => {
                  const tokensHome = game.tokens.filter((t) => t.owner === player.id && t.step === 57).length;
                  const isActive = game.currentPlayer === player.id && game.phase !== 'game-over';
                  const colorHex = COLOR_HEX[player.color];
                  return (
                    <View key={player.id} style={styles.playerCardSlot}>
                      <PlayerCard
                        title={player.name}
                        subtitle={COLOR_NAMES[player.color]}
                        color={colorHex}
                        active={isActive}
                        tokensHome={tokensHome}
                      />
                    </View>
                  );
                })}
              </View>

              {/* Status Line */}
              <View style={styles.statusLine} accessibilityLiveRegion="polite">
                {isThinking ? (
                  <ActivityIndicator size="small" color={activeColorHex} />
                ) : (
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: game.winner ? palette.gold : activeColorHex },
                    ]}
                  />
                )}
                <Text style={styles.statusText} numberOfLines={2}>
                  {isResultPauseActive
                    ? `${lastDiceResult} — showing result`
                    : isRolling
                      ? `${activePlayerConfig?.name ?? 'Player'} is rolling…`
                      : message.includes('timed out')
                        ? message
                        : isThinking
                      ? `${activePlayerConfig?.name ?? 'Bot'} is thinking…`
                      : message}
                </Text>
                {game.phase === 'roll' && (
                  <View
                    accessibilityLabel={`Turn timer: ${isRolling ? 'rolling' : isResultPauseActive ? 'showing dice result' : `${turnSecondsRemaining} seconds remaining`}`}
                    style={[styles.turnTimer, turnSecondsRemaining <= 5 && !isRolling && !isResultPauseActive && styles.turnTimerUrgent]}
                  >
                    <Text style={[styles.turnTimerText, turnSecondsRemaining <= 5 && styles.turnTimerTextUrgent]}>
                      {isRolling ? 'ROLL' : isResultPauseActive ? 'RESULT' : turnCountdown}
                    </Text>
                  </View>
                )}
              </View>

              {/* Ludo Board Container */}
              <View style={[styles.boardFrame, { aspectRatio: 1 }]} onLayout={handleBoardContainerLayout}>
                {boardSize > 0 && (
                  <LudoBoard
                    size={boardSize}
                    state={game}
                    enabled={isHumanTurn && !isBusy && !isResultPauseActive}
                    onSelectToken={handleSelectToken}
                    preview={preview}
                    reducedMotion={localData.settings.reducedMotion || systemReducedMotion}
                  />
                )}
                {game.phase === 'game-over' && game.winner === humanPlayerId && (
                  <VictoryCelebration reducedMotion={localData.settings.reducedMotion || systemReducedMotion} />
                )}
              </View>

              {/* Control Panel */}
              <View style={styles.controlPanel}>
                <View style={styles.diceColumn}>
                  <Text style={styles.controlEyebrow}>
                    {isRolling ? 'ROLLING' : isResultPauseActive ? 'RESULT' : lastDiceResult ? 'LAST ROLL' : 'YOUR DICE'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      game.phase === 'move'
                        ? `Rolled ${game.diceValue}. Choose a highlighted token`
                        : isResultPauseActive
                          ? `Dice result ${lastDiceResult}. Waiting for result display to finish`
                          : lastDiceResult
                            ? `Last dice result ${lastDiceResult}. Roll the dice`
                            : 'Roll the dice'
                    }
                    accessibilityHint={
                      isHumanTurn && game.phase === 'roll' ? 'Tap to roll a six-sided die' : undefined
                    }
                    disabled={!isHumanTurn || game.phase !== 'roll' || isBusy || isResultPauseActive}
                    onPress={handleRoll}
                    style={({ pressed }) => [
                      styles.diceButton,
                      diceStyles.shell,
                      (!isHumanTurn || game.phase !== 'roll' || isBusy || isResultPauseActive) && styles.diceDisabled,
                      pressed && styles.dicePressed,
                    ]}
                  >
                    <DiceFace
                      value={getDiceDisplayValue(isRolling, displayDie, lastDiceResult)}
                      targetValue={rollingResult}
                      rolling={isRolling}
                      onRollingFinished={handleDiceAnimationFinished}
                    />
                  </Pressable>
                  <Text style={styles.diceHelper}>
                    {isRolling
                      ? `${activePlayerConfig?.name ?? 'Player'} rolling`
                      : isResultPauseActive
                        ? `Result ${lastDiceResult}`
                        : game.phase === 'move'
                      ? `Choose a token · ${game.diceValue}`
                      : isBotTurn
                        ? `${activePlayerConfig?.name ?? 'Bot'} thinking…`
                        : 'Tap to roll'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Open game logs, ${diceHistory.length} completed rolls`}
                    onPress={() => setLogsVisible(true)}
                    style={styles.logsDiceButton}
                  >
                    <Text style={styles.logsDiceGlyph}>≡</Text>
                    <Text style={styles.logsDiceText}>Logs</Text>
                  </Pressable>
                </View>
                <View style={styles.controlDivider} />
                <View style={styles.controlCopy}>
                  <Text style={styles.controlTitle}>
                    {game.phase === 'game-over'
                      ? game.winner === humanPlayerId
                        ? 'Brilliant play!'
                        : 'Next time!'
                      : isBotTurn
                        ? `${activePlayerConfig?.name ?? 'Bot'} plays`
                        : game.phase === 'move'
                          ? 'Your move'
                          : 'Ready when you are'}
                  </Text>
                  <Text style={styles.controlDescription}>
                    {game.phase === 'game-over'
                      ? 'Every match is a fresh start.'
                      : game.phase === 'move' && isHumanTurn
                        ? `${game.legalMoves.length} legal token${game.legalMoves.length === 1 ? '' : 's'} highlighted on the board.`
                        : 'Roll a six to bring a token out.'}
                  </Text>
                  <View style={styles.actionButtonsRow}>
                    <ActionButton
                      label={game.phase === 'game-over' ? 'Play again' : 'New match'}
                      onPress={newGame}
                      secondary={game.phase !== 'game-over'}
                    />
                    <ActionButton label="Change setup" onPress={handleReturnToSetup} secondary />
                  </View>
                </View>
              </View>

              {/* Rules Hint */}
              <View style={styles.rulesHint}>
                <Text style={styles.rulesIcon}>✦</Text>
                <Text style={styles.rulesText}>
                  Safe squares protect tokens. Roll exact to reach home. Three consecutive sixes forfeit your turn.
                </Text>
              </View>
              <Text style={styles.footerNote}>Offline play · No account · No ads</Text>
            </>
          )}
        </View>
      </ScrollView>

      {/* Settings Modal */}
      <Modal visible={settingsVisible} animationType="fade" transparent onRequestClose={() => setSettingsVisible(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView
            style={styles.settingsModalScroll}
            contentContainerStyle={styles.settingsModalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.settingsModal}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalEyebrow}>MAKE IT YOURS</Text>
                  <Text style={styles.modalTitle}>Settings</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close settings"
                  onPress={() => setSettingsVisible(false)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeText}>×</Text>
                </Pressable>
              </View>
              <Text style={styles.sectionLabel}>
                BOT DIFFICULTY <Text style={styles.sectionHint}>· applies to next match</Text>
              </Text>
              <View style={styles.difficultyRow}>
                {(['beginner', 'easy', 'normal', 'hard', 'expert'] as const).map((level) => {
                  const hints: Record<string, string> = {
                    beginner: 'Random',
                    easy: 'Casual',
                    normal: 'Clever',
                    hard: 'Tactical',
                    expert: 'Sharp',
                  };
                  const selected = localData.settings.difficulty === level;
                  return (
                    <Pressable
                      key={level}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => updateSetting('difficulty', level)}
                      style={[styles.difficultyButton, selected && styles.difficultySelected]}
                    >
                      <Text style={[styles.difficultyTitle, selected && styles.difficultySelectedText]}>
                        {level[0].toUpperCase() + level.slice(1)}
                      </Text>
                      <Text style={[styles.difficultyHint, selected && styles.difficultySelectedText]}>
                        {hints[level]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[styles.sectionLabel, styles.feedbackHeading]}>FEEDBACK</Text>
              <PreferenceRow
                title="Sound effects"
                description="Dice, moves, captures, and win/loss"
                value={localData.settings.soundEnabled}
                onValueChange={(value) => updateSetting('soundEnabled', value)}
              />
              <PreferenceRow
                title="Haptic feedback"
                description="Short vibration for rolls and moves"
                value={localData.settings.hapticsEnabled}
                onValueChange={(value) => updateSetting('hapticsEnabled', value)}
              />
              <PreferenceRow
                title="Reduced animation"
                description="Skip token movement animation"
                value={localData.settings.reducedMotion}
                onValueChange={(value) => updateSetting('reducedMotion', value)}
              />
              <View style={styles.statsBox}>
                <Text style={styles.statsBoxTitle}>YOUR RECORD</Text>
                <Text style={styles.statsBoxCopy}>
                  {localData.stats.wins} wins · {localData.stats.losses} losses · {localData.stats.currentWinStreak} current streak
                </Text>
              </View>
              <ActionButton label="Done" onPress={() => setSettingsVisible(false)} />
            </View>
          </ScrollView>
        </View>
      </Modal>
      <Modal visible={logsVisible} animationType="slide" transparent onRequestClose={() => setLogsVisible(false)}>
        <View style={styles.logsModalBackdrop}>
          <View style={styles.logsModal} accessibilityViewIsModal>
            <View style={styles.logsModalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>THIS MATCH</Text>
                <Text style={styles.logsModalTitle}>Game Logs</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close game logs"
                onPress={() => setLogsVisible(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>
            <Text style={styles.logsModalCount}>{diceHistory.length} completed rolls</Text>
            {diceHistory.length === 0 ? (
              <View style={styles.logsEmptyState}>
                <Text style={styles.logsEmptyIcon}>≡</Text>
                <Text style={styles.logsEmptyTitle}>No rolls yet</Text>
                <Text style={styles.logsEmptyCopy}>Completed dice rolls will appear here.</Text>
              </View>
            ) : (
              <ScrollView
                style={styles.logsHistoryScroll}
                contentContainerStyle={styles.logsHistoryContent}
                showsVerticalScrollIndicator
              >
                {diceHistory.slice().reverse().map((entry) => (
                  <View key={entry.sequence} style={styles.logsHistoryRow}>
                    <Text style={styles.logsHistorySequence}>#{entry.sequence}</Text>
                    <View style={[styles.logsHistoryDot, { backgroundColor: COLOR_HEX[entry.playerColor] }]} />
                    <Text style={styles.logsHistoryPlayer} numberOfLines={1}>
                      {entry.playerName} ({COLOR_NAMES[entry.playerColor]})
                    </Text>
                    <Text style={styles.logsHistoryResult}>{entry.result}</Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const diceStyles = StyleSheet.create({
  shell: {
    borderColor: '#BAA16C',
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#A58A57',
    borderBottomColor: '#A58A57',
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: '#FFFDF8',
    shadowOpacity: 0.12,
    elevation: 3,
  },
  grid: {
    position: 'relative',
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5DCCB',
    backgroundColor: '#F5F0E6',
  },
  pip: {
    position: 'absolute',
    marginLeft: -4,
    marginTop: -4,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#2D4035',
  },
  cube: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  face: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#D4C8B2',
    backgroundColor: '#FFFDF7',
    backfaceVisibility: 'hidden',
    shadowColor: '#392C1E',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 2, height: 3 },
  },
  restFace: { backfaceVisibility: 'visible' },
  cubeStage: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.paper },
  scrollContent: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20 },
  content: { width: '100%', alignItems: 'stretch' },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  headerButtonsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandEyebrow: { color: palette.muted, fontSize: 9, fontWeight: '800', letterSpacing: 2 },
  brandTitle: { marginTop: -2, color: palette.ink, fontSize: 32, fontWeight: '900', letterSpacing: -1.5 },
  brandPeriod: { color: palette.red },
  setupNavButton: { minHeight: 38, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.card },
  setupNavText: { color: palette.ink, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  settingsButton: { width: 44, height: 44, borderRadius: 15, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.card },
  settingsGlyph: { color: palette.ink, fontSize: 21 },
  scoreStrip: { height: 57, borderRadius: 15, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', marginBottom: 12 },
  scoreItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1 },
  scoreNumber: { color: palette.ink, fontSize: 17, fontWeight: '900' },
  scoreLabel: { color: palette.muted, fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  scoreDivider: { width: 1, height: 28, backgroundColor: palette.line },
  playersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  playerCardSlot: { flex: 1, minWidth: 140 },
  playerCard: { minHeight: 56, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: '#EEEAE1', borderRadius: 13, paddingHorizontal: 9, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 7 },
  playerDot: { width: 12, height: 12, borderRadius: 6 },
  playerDetails: { flex: 1 },
  playerTitle: { fontSize: 11, fontWeight: '900', color: palette.ink, letterSpacing: 0.4 },
  playerSubtitle: { marginTop: 2, color: palette.muted, fontSize: 9, fontWeight: '600' },
  turnPill: { paddingHorizontal: 5, paddingVertical: 3, borderRadius: 5 },
  turnPillText: { color: '#FFFFFF', fontWeight: '900', fontSize: 7, letterSpacing: 0.7 },
  statusLine: { height: 34, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 3 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { flex: 1, color: palette.ink, fontSize: 11, fontWeight: '700' },
  turnTimer: { minWidth: 49, height: 25, paddingHorizontal: 7, borderRadius: 9, backgroundColor: '#EEEAE1', alignItems: 'center', justifyContent: 'center' },
  turnTimerUrgent: { backgroundColor: '#FCE8E5' },
  turnTimerText: { color: palette.ink, fontSize: 9, fontWeight: '900', letterSpacing: 0.4 },
  turnTimerTextUrgent: { color: '#B7443F' },
  boardFrame: { position: 'relative', width: '100%', alignItems: 'center', justifyContent: 'center', padding: 0 },
  victoryCelebration: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 12,
  },
  victoryParticle: {
    position: 'absolute',
    top: '40%',
    width: 7,
    height: 13,
    borderRadius: 3,
  },
  victoryBanner: {
    minWidth: 148,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#2D704B',
    shadowColor: '#1D3828',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
  },
  victoryTrophy: { fontSize: 25, lineHeight: 28 },
  victoryText: { marginTop: 3, color: '#FFFFFF', fontSize: 14, fontWeight: '900', letterSpacing: 2 },
  controlPanel: { marginTop: 14, minHeight: 152, padding: 14, flexDirection: 'row', alignItems: 'center', borderRadius: 17, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.card, gap: 13 },
  diceColumn: { width: 102, alignItems: 'center' },
  controlEyebrow: { marginBottom: 7, color: palette.muted, fontSize: 8, letterSpacing: 1.5, fontWeight: '900' },
  diceButton: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderRadius: 19, borderWidth: 1, borderColor: '#E3DED4', shadowColor: '#3C3020', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 },
  diceDisabled: { opacity: 0.7 },
  dicePressed: { transform: [{ scale: 0.95 }] },
  diceGrid: { width: 42, height: 42, flexDirection: 'row', flexWrap: 'wrap' },
  dicePip: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.ink },
  diceHelper: { marginTop: 7, color: palette.muted, fontSize: 9, fontWeight: '700', textAlign: 'center' },
  controlDivider: { width: 1, alignSelf: 'stretch', backgroundColor: palette.line },
  controlCopy: { flex: 1, alignItems: 'flex-start', gap: 5 },
  controlTitle: { color: palette.ink, fontSize: 15, fontWeight: '900' },
  controlDescription: { marginBottom: 3, color: palette.muted, fontSize: 10, lineHeight: 14 },
  actionButtonsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actionButton: { minHeight: 38, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: palette.ink },
  actionButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900', letterSpacing: 0.3 },
  secondaryButton: { minHeight: 34, paddingHorizontal: 10, borderWidth: 1, borderColor: palette.line, backgroundColor: 'transparent' },
  secondaryButtonText: { color: palette.ink },
  disabledButton: { opacity: 0.55 },
  pressedButton: { opacity: 0.8 },
  rulesHint: { marginTop: 13, paddingHorizontal: 3, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rulesIcon: { color: palette.gold, fontSize: 14 },
  rulesText: { flex: 1, color: palette.muted, fontSize: 10, lineHeight: 15 },
  footerNote: { marginTop: 14, color: '#9B978E', fontSize: 9, fontWeight: '700', textAlign: 'center', letterSpacing: 0.8 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(30,29,25,0.48)', justifyContent: 'center', alignItems: 'center', padding: 18 },
  logsModalBackdrop: { flex: 1, backgroundColor: 'rgba(30,29,25,0.48)', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 14, paddingBottom: 18 },
  logsModal: { width: '100%', maxWidth: 430, maxHeight: '70%', padding: 18, borderRadius: 22, backgroundColor: palette.card },
  logsModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  logsModalTitle: { marginTop: 3, color: palette.ink, fontSize: 25, fontWeight: '900' },
  logsModalCount: { marginBottom: 11, color: palette.muted, fontSize: 10, fontWeight: '700' },
  logsHistoryScroll: { maxHeight: 360 },
  logsHistoryContent: { paddingBottom: 2 },
  logsHistoryRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F0EDE6', gap: 9 },
  logsHistorySequence: { width: 28, color: palette.muted, fontSize: 9, fontWeight: '800' },
  logsHistoryDot: { width: 10, height: 10, borderRadius: 5 },
  logsHistoryPlayer: { flex: 1, color: palette.ink, fontSize: 11, fontWeight: '700' },
  logsHistoryResult: { minWidth: 26, textAlign: 'center', color: palette.ink, fontSize: 16, fontWeight: '900' },
  logsEmptyState: { minHeight: 150, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderTopColor: '#F0EDE6' },
  logsEmptyIcon: { color: palette.gold, fontSize: 27, fontWeight: '900' },
  logsEmptyTitle: { marginTop: 7, color: palette.ink, fontSize: 13, fontWeight: '900' },
  logsEmptyCopy: { marginTop: 4, color: palette.muted, fontSize: 10, fontWeight: '600' },
  logsDiceButton: { minHeight: 24, marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 9, borderRadius: 8, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FAF8F3' },
  logsDiceGlyph: { color: palette.muted, fontSize: 15, lineHeight: 16, fontWeight: '800' },
  logsDiceText: { color: palette.ink, fontSize: 9, fontWeight: '800' },
  settingsModalScroll: { width: '100%', maxWidth: 430, maxHeight: '100%' },
  settingsModalScrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  settingsModal: { width: '100%', borderRadius: 22, padding: 21, backgroundColor: palette.card },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 21 },
  modalEyebrow: { color: palette.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  modalTitle: { marginTop: 3, color: palette.ink, fontSize: 25, fontWeight: '900' },
  closeButton: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#F0EDE6', alignItems: 'center', justifyContent: 'center' },
  closeText: { marginTop: -2, color: palette.ink, fontSize: 26, fontWeight: '400' },
  sectionLabel: { marginBottom: 9, color: palette.ink, fontSize: 9, fontWeight: '900', letterSpacing: 1.1 },
  sectionHint: { color: palette.muted, fontWeight: '600', letterSpacing: 0 },
  difficultyRow: { flexDirection: 'row', gap: 8 },
  difficultyButton: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FAF8F3' },
  difficultySelected: { borderColor: '#2D9156', backgroundColor: '#2D9156' },
  difficultyTitle: { color: palette.ink, fontSize: 11, fontWeight: '900' },
  difficultyHint: { marginTop: 3, color: palette.muted, fontSize: 9, fontWeight: '600' },
  difficultySelectedText: { color: '#FFFFFF' },
  feedbackHeading: { marginTop: 22 },
  preferenceRow: { minHeight: 57, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: palette.line },
  preferenceCopy: { flex: 1, paddingRight: 8 },
  preferenceTitle: { color: palette.ink, fontSize: 12, fontWeight: '800' },
  preferenceDescription: { marginTop: 3, color: palette.muted, fontSize: 9 },
  statsBox: { marginTop: 15, marginBottom: 14, padding: 13, borderRadius: 12, backgroundColor: '#F1EEE7' },
  statsBoxTitle: { color: palette.muted, fontSize: 8, fontWeight: '900', letterSpacing: 1.2 },
  statsBoxCopy: { marginTop: 4, color: palette.ink, fontSize: 11, fontWeight: '700' },
});

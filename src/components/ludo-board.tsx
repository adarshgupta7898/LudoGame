import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';

import ReferenceLudoBoard from '@/components/LudoBoard';
import { TOKEN_STEP_TRANSITION_MS } from '@/game/animation-config';
import {
  getBoardRotationAngle,
  getPlayerPoint,
  getVisualPointForLogical,
  type BoardColor,
} from '@/game/board';
import type { GameState, Token, TokenId } from '@/game/types';
import { TOKEN_COLOR, TOKEN_DARK, TOKEN_GLOW } from '@/components/board-theme';

interface LudoBoardProps {
  size: number;
  state: GameState;
  enabled: boolean;
  onSelectToken: (id: TokenId) => void;
  preview?: readonly { tokenId: TokenId; step: number; startStep: number }[] | null;
  reducedMotion?: boolean;
}

function tokenIndex(token: Token): number {
  return Number(token.id.slice(token.id.lastIndexOf('-') + 1));
}

function tokenPosition(boardSize: number, column: number, row: number) {
  return {
    left: ((column * 100 + 68) / 1536) * boardSize,
    top: ((row * 100 + 68) / 1536) * boardSize,
  };
}

interface BoardTokenProps {
  token: Token;
  legal: boolean;
  enabled: boolean;
  stackSize: number;
  boardSize: number;
  reducedMotion: boolean;
  onSelectToken: (id: TokenId) => void;
}

const BoardToken = memo(function BoardToken({
  token,
  legal,
  enabled,
  stackSize,
  boardSize,
  reducedMotion,
  onSelectToken,
}: BoardTokenProps) {
  const [scale] = useState(() => new Animated.Value(1));
  const [pressScale] = useState(() => new Animated.Value(1));
  const nativeDriver = Platform.OS !== 'web';
  const cellWidth = boardSize * 100 / 1536;
  const normalSize = cellWidth * 0.62;
  const highlightedSize = cellWidth * 0.88;
  const tokenSize = (stackSize === 1 ? normalSize : normalSize * 0.72);

  useEffect(() => {
    scale.stopAnimation();
    if (reducedMotion) {
      scale.setValue(legal ? highlightedSize / tokenSize : 1);
      return () => scale.stopAnimation();
    }

    if (!legal) {
      const settle = Animated.timing(scale, {
        toValue: 1,
        duration: 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      });
      settle.start();
      return () => settle.stop();
    }

    const entrance = Animated.timing(scale, {
      toValue: highlightedSize / tokenSize,
      duration: 190,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    });
    entrance.start();
    return () => entrance.stop();
  }, [highlightedSize, legal, nativeDriver, reducedMotion, scale, tokenSize]);

  return (
    <Pressable
      disabled={!legal || !enabled}
      onPress={() => onSelectToken(token.id)}
      onPressIn={() => {
        if (!legal || reducedMotion) return;
        Animated.timing(pressScale, {
          toValue: 1.04,
          duration: 80,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: nativeDriver,
        }).start();
      }}
      onPressOut={() => {
        Animated.timing(pressScale, {
          toValue: 1,
          duration: 100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: nativeDriver,
        }).start();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Token ${tokenIndex(token) + 1}${legal ? ', legal move' : ''}`}
      style={[
        styles.tokenPressable,
        {
          width: tokenSize,
          height: tokenSize,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.token,
          {
            width: tokenSize,
            height: tokenSize,
            borderRadius: tokenSize / 2,
            borderWidth: boardSize * 0.005,
            backgroundColor: TOKEN_COLOR[token.color],
            borderColor: TOKEN_DARK[token.color],
            shadowColor: legal ? TOKEN_GLOW[token.color] : '#000000',
            transform: [{ scale: Animated.multiply(scale, pressScale) }],
          },
        ]}
      >
        <View
          style={[
            styles.tokenMedallion,
            {
              width: tokenSize * 0.52,
              height: tokenSize * 0.52,
              borderRadius: tokenSize,
              borderWidth: boardSize * 0.002,
            },
          ]}
        >
          <View
            style={[
              styles.tokenCentre,
              {
                width: tokenSize * 0.18,
                height: tokenSize * 0.18,
                borderRadius: tokenSize,
              },
            ]}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
});

function MovingTokenOverlay({
  token,
  step,
  startStep,
  boardSize,
  players,
  reducedMotion,
}: {
  token: Token;
  step: number;
  startStep: number;
  boardSize: number;
  players: GameState['players'];
  reducedMotion: boolean;
}) {
  const cellWidth = boardSize * 100 / 1536;
  const tokenSize = cellWidth * 0.62;
  const [x] = useState(() => new Animated.Value(0));
  const [y] = useState(() => new Animated.Value(0));
  const nativeDriver = Platform.OS !== 'web';
  const idx = tokenIndex(token);

  const positionForStep = useCallback((tokenStep: number) => {
    const [column, row] = getPlayerPoint(token.owner, tokenStep, idx, players);
    const [visualColumn, visualRow] = getVisualPointForLogical(column, row, token.owner as BoardColor);
    const position = tokenPosition(boardSize, visualColumn, visualRow);
    return position;
  }, [boardSize, idx, players, token.owner]);

  useEffect(() => {
    const initial = positionForStep(startStep);
    x.setValue(initial.left);
    y.setValue(initial.top);
  }, [positionForStep, startStep, x, y]);

  useEffect(() => {
    const destination = positionForStep(step);
    if (reducedMotion) {
      x.setValue(destination.left);
      y.setValue(destination.top);
      return;
    }
    const animation = Animated.parallel([
      Animated.timing(x, {
        toValue: destination.left,
        duration: TOKEN_STEP_TRANSITION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      }),
      Animated.timing(y, {
        toValue: destination.top,
        duration: TOKEN_STEP_TRANSITION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [nativeDriver, positionForStep, reducedMotion, step, x, y]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.movingToken,
        {
          width: tokenSize,
          height: tokenSize,
          marginLeft: -tokenSize / 2,
          marginTop: -tokenSize / 2,
          transform: [{ translateX: x }, { translateY: y }],
        },
      ]}
    >
      <BoardToken
        token={token}
        legal={false}
        enabled={false}
        stackSize={1}
        boardSize={boardSize}
        reducedMotion
        onSelectToken={() => {}}
      />
    </Animated.View>
  );
}

export const LudoBoard = memo(function LudoBoard({
  size,
  state,
  enabled,
  onSelectToken,
  preview = null,
  reducedMotion = false,
}: LudoBoardProps) {
  const humanPlayer = state.players.find((player) => player.type === 'human');
  const humanColor = humanPlayer?.color ?? 'red';
  const initialRotation = getBoardRotationAngle(humanColor);
  const previews = useMemo(() => preview ?? [], [preview]);
  const movingIds = useMemo(() => new Set(previews.map((item) => item.tokenId)), [previews]);
  const highlights = useMemo(() => {
    const legalIds = new Set<TokenId>();
    const destinations = new Set<string>();
    const tokenById = new Map(state.tokens.map((token) => [token.id, token]));
    for (const move of state.legalMoves) {
      const token = tokenById.get(move.tokenId);
      if (!token) continue;
      legalIds.add(move.tokenId);
      const idx = tokenIndex(token);
      const [column, row] = getPlayerPoint(token.owner, move.toStep, idx, state.players);
      destinations.add(`${column}-${row}`);
    }
    return { legalIds, destinations };
  }, [state.legalMoves, state.players, state.tokens]);

  const occupied = useMemo(() => {
    const result = new Map<string, Token[]>();
    for (const token of state.tokens) {
      if (movingIds.has(token.id)) continue;
      const idx = tokenIndex(token);
      const [column, row] = getPlayerPoint(token.owner, token.step, idx, state.players);
      const [visualColumn, visualRow] = getVisualPointForLogical(column, row, token.owner as BoardColor);
      const key = `${visualColumn}-${visualRow}`;
      result.set(key, [...(result.get(key) ?? []), token]);
    }
    return result;
  }, [state.tokens, state.players, movingIds]);

  const children = useMemo(() => {
    const elements = [];
    for (const [key, tokens] of occupied) {
      const [column, row] = key.split('-').map(Number);
      const position = tokenPosition(size, column, row);
      elements.push(
        <View
          key={key}
          pointerEvents="box-none"
          style={[
            styles.tokenCell,
            {
              left: position.left - size * 0.1,
              top: position.top - size * 0.05,
              width: size * 0.2,
              height: size * 0.1,
            },
          ]}
        >
          {tokens.map((token) => (
            <BoardToken
              key={token.id}
              token={token}
              legal={highlights.legalIds.has(token.id)}
              enabled={enabled}
              stackSize={tokens.length}
              boardSize={size}
              reducedMotion={reducedMotion}
              onSelectToken={onSelectToken}
            />
          ))}
        </View>,
      );
    }
    for (const previewItem of previews) {
      const token = state.tokens.find((candidate) => candidate.id === previewItem.tokenId);
      if (token) {
        elements.push(
          <MovingTokenOverlay
            key={`moving-${token.id}`}
            token={token}
            step={previewItem.step}
            startStep={previewItem.startStep}
            boardSize={size}
            players={state.players}
            reducedMotion={reducedMotion}
          />,
        );
      }
    }
    return elements;
  }, [occupied, previews, highlights, enabled, size, reducedMotion, onSelectToken, state.tokens, state.players]);

  return (
    <View
      style={[
        styles.board,
        {
          width: size,
          height: size,
          transform: [{ rotate: `${initialRotation}deg` }],
        },
      ]}
    >
      <ReferenceLudoBoard>{children}</ReferenceLudoBoard>
    </View>
  );
});

const styles = StyleSheet.create({
  board: {
    alignSelf: 'center',
  },
  tokenCell: {
    position: 'absolute',
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenPressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  token: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  tokenMedallion: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenCentre: {
    backgroundColor: '#FFFFFF',
  },
  movingToken: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 30,
  },
});

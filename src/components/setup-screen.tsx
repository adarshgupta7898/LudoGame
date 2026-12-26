import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  COLOR_HEX,
  COLOR_NAMES,
  type BoardColor,
} from '@/game/board';
import {
  TOKEN_COLOR,
  TOKEN_DARK,
  TOKEN_CENTER_HIGHLIGHT,
  TOKEN_SHINE,
} from '@/components/board-theme';

const palette = {
  ink: '#28271F',
  muted: '#77756D',
  paper: '#F7F4ED',
  card: '#FFFEFA',
  line: '#E7E1D6',
  gold: '#D7AA43',
};

interface SetupScreenProps {
  selectedColor: BoardColor;
  playerCount: 2 | 3 | 4;
  onSelectColor: (color: BoardColor) => void;
  onSelectPlayerCount: (count: 2 | 3 | 4) => void;
  onStartGame: () => void;
  onOpenSettings?: () => void;
}

const COLOR_OPTIONS: readonly { color: BoardColor; title: string; subtitle: string }[] = [
  { color: 'red', title: 'Ruby', subtitle: 'Red' },
  { color: 'blue', title: 'Sapphire', subtitle: 'Blue' },
  { color: 'green', title: 'Emerald', subtitle: 'Green' },
  { color: 'yellow', title: 'Gold', subtitle: 'Yellow' },
];

const PLAYER_COUNT_OPTIONS: readonly { count: 2 | 3 | 4; title: string; subtitle: string }[] = [
  { count: 2, title: '2 Players', subtitle: '1 Human vs 1 Bot' },
  { count: 3, title: '3 Players', subtitle: '1 Human vs 2 Bots' },
  { count: 4, title: '4 Players', subtitle: '1 Human vs 3 Bots' },
];

const Coin3DPreview = memo(function Coin3DPreview({ color, selected }: { color: BoardColor; selected: boolean }) {
  return (
    <View style={[styles.coinShell, selected && { transform: [{ scale: 1.08 }] }]}>
      <View
        style={[
          styles.coinBody,
          {
            backgroundColor: TOKEN_COLOR[color],
            borderColor: TOKEN_DARK[color],
          },
        ]}
      >
        <View pointerEvents="none" style={styles.coinMedallion}>
          <View style={styles.coinCenter} />
          <View style={styles.coinShine} />
        </View>
      </View>
    </View>
  );
});

export const SetupScreen = memo(function SetupScreen({
  selectedColor,
  playerCount,
  onSelectColor,
  onSelectPlayerCount,
  onStartGame,
  onOpenSettings,
}: SetupScreenProps) {
  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <View style={styles.brandGroup}>
          <Text style={styles.brandEyebrow}>MATCH SETUP</Text>
          <Text style={styles.brandTitle}>
            Ludo<Text style={styles.brandPeriod}>.</Text>
          </Text>
        </View>
        {onOpenSettings && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Game settings"
            onPress={onOpenSettings}
            style={({ pressed }) => [styles.settingsBtn, pressed && styles.pressedState]}
          >
            <Text style={styles.settingsGlyph}>⚙</Text>
          </Pressable>
        )}
      </View>

      {/* Main Copy */}
      <View style={styles.headingBlock}>
        <Text style={styles.headingTitle}>Set Up Your Game</Text>
        <Text style={styles.headingSubtitle}>Choose your colour and get ready to play.</Text>
      </View>

      {/* Colour Selection Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          YOUR COLOUR <Text style={styles.sectionSub}>· Select 1</Text>
        </Text>

        <View style={styles.colorGrid}>
          {COLOR_OPTIONS.map((item) => {
            const isSelected = selectedColor === item.color;
            const accentColor = COLOR_HEX[item.color];

            return (
              <Pressable
                key={item.color}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${item.title} ${item.subtitle}`}
                onPress={() => onSelectColor(item.color)}
                style={({ pressed }) => [
                  styles.colorCard,
                  isSelected && [styles.colorCardSelected, { borderColor: accentColor }],
                  pressed && styles.pressedState,
                ]}
              >
                {isSelected && (
                  <View style={[styles.badgeIndicator, { backgroundColor: accentColor }]}>
                    <Text style={styles.badgeCheck}>✓</Text>
                  </View>
                )}

                <Coin3DPreview color={item.color} selected={isSelected} />

                <Text style={[styles.colorTitle, isSelected && { color: palette.ink, fontWeight: '900' }]}>
                  {item.title}
                </Text>
                <Text style={styles.colorSubtitle}>{item.subtitle}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Player Count Selection Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          NUMBER OF PLAYERS <Text style={styles.sectionSub}>· You vs Computer Bots</Text>
        </Text>

        <View style={styles.countColumn}>
          {PLAYER_COUNT_OPTIONS.map((item) => {
            const isSelected = playerCount === item.count;

            return (
              <Pressable
                key={item.count}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${item.title}, ${item.subtitle}`}
                onPress={() => onSelectPlayerCount(item.count)}
                style={({ pressed }) => [
                  styles.countCard,
                  isSelected && styles.countCardSelected,
                  pressed && styles.pressedState,
                ]}
              >
                <View style={styles.countCardInfo}>
                  <Text style={[styles.countTitle, isSelected && styles.countTitleSelected]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.countSub, isSelected && styles.countSubSelected]}>
                    {item.subtitle}
                  </Text>
                </View>

                <View style={[styles.radioOutline, isSelected && styles.radioOutlineSelected]}>
                  {isSelected && <View style={styles.radioDot} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Start Button */}
      <View style={styles.footerSection}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Start Game"
          onPress={onStartGame}
          style={({ pressed }) => [styles.startButton, pressed && styles.startButtonPressed]}
        >
          <Text style={styles.startButtonText}>START GAME</Text>
          <Text style={styles.startButtonArrow}>➔</Text>
        </Pressable>
        <Text style={styles.footerHint}>Opponents will be assigned based on standard board seating.</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 20,
  },
  topHeader: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandGroup: {},
  brandEyebrow: {
    color: palette.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
  },
  brandTitle: {
    marginTop: -2,
    color: palette.ink,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -1.5,
  },
  brandPeriod: {
    color: '#E85D5D',
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.card,
  },
  settingsGlyph: {
    color: palette.ink,
    fontSize: 21,
  },

  headingBlock: {
    gap: 4,
  },
  headingTitle: {
    color: palette.ink,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  headingSubtitle: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '600',
  },

  section: {
    gap: 10,
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  sectionSub: {
    color: palette.muted,
    fontWeight: '600',
    letterSpacing: 0,
  },

  // 4 Color Cards
  colorGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  colorCard: {
    flex: 1,
    minHeight: 110,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: palette.line,
    backgroundColor: palette.card,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    position: 'relative',
    shadowColor: '#3C3020',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  colorCardSelected: {
    borderWidth: 2.5,
    backgroundColor: '#FFFFFF',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  badgeIndicator: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCheck: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },

  // 3D Coin Preview inside card
  coinShell: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinBody: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  coinMedallion: {
    width: '50%',
    height: '50%',
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TOKEN_CENTER_HIGHLIGHT,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  coinCenter: {
    width: '42%',
    height: '42%',
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  coinShine: {
    position: 'absolute',
    top: '16%',
    left: '17%',
    width: '26%',
    height: '16%',
    borderRadius: 99,
    backgroundColor: TOKEN_SHINE,
  },

  colorTitle: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  colorSubtitle: {
    color: palette.muted,
    fontSize: 9,
    fontWeight: '700',
  },

  // Player Count Options
  countColumn: {
    gap: 8,
  },
  countCard: {
    minHeight: 58,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: palette.line,
    backgroundColor: palette.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countCardSelected: {
    borderColor: palette.ink,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    shadowColor: '#3C3020',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  countCardInfo: {
    gap: 2,
  },
  countTitle: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  countTitleSelected: {
    fontWeight: '900',
  },
  countSub: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  countSubSelected: {
    color: palette.ink,
  },

  radioOutline: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#D7D3CA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOutlineSelected: {
    borderColor: palette.ink,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: palette.ink,
  },

  // Footer / Start Button
  footerSection: {
    marginTop: 8,
    gap: 8,
    alignItems: 'center',
  },
  startButton: {
    width: '100%',
    minHeight: 54,
    borderRadius: 17,
    backgroundColor: palette.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#28271F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  startButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },
  startButtonArrow: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  footerHint: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  pressedState: {
    opacity: 0.85,
  },
});

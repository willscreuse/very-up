import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { Button, Muted, Screen, Title } from '@/components/ui';
import { cardById, currentPlayer, currentTeam, turnPoints } from '@/game/selectors';
import { type CardResult, type GameState, ROUND_COUNT } from '@/game/types';
import { feedback } from '@/services/feedback';
import { useGameStore } from '@/store/gameStore';
import { colors, font, radius, spacing } from '@/theme/tokens';

export function TurnSummaryScreen({ game }: { game: GameState }) {
  const dispatch = useGameStore((s) => s.dispatch);
  const team = currentTeam(game);
  const player = currentPlayer(game);
  const points = turnPoints(game.currentTurn, game.settings.skipPenalty);
  const roundOver = game.pile.length === 0;
  const timedOutIndex = game.currentTurn.findIndex((e) => e.timedOut);
  const timedOut = timedOutIndex >= 0 ? game.currentTurn[timedOutIndex] : null;
  const timedOutCard = timedOut ? cardById(game, timedOut.cardId) : null;
  // Gagnée par ailleurs dans le récap (une ligne « passée » corrigée) : plus marquable « trouvée ».
  const canMarkFound = timedOut ? timedOut.result === 'found' || game.pile.includes(timedOut.cardId) : false;
  const mark = (result: CardResult) => {
    feedback.tap();
    dispatch({
      type: 'SET_EVENT_RESULT',
      index: timedOutIndex,
      result: timedOut?.result === result ? 'pending' : result,
    });
  };

  // Écran figé une seconde : évite qu'un appui de trop valide le tour par erreur.
  const [locked, setLocked] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setLocked(false), 1000);
    return () => clearTimeout(id);
  }, []);

  return (
    <Screen scroll>
      <Text style={[styles.over, { color: team.color }]}>
        {roundOver ? '🎉 Paquet terminé !' : '⏰ Temps écoulé !'}
      </Text>
      <Title>
        {player.name} : {points > 0 ? '+' : ''}
        {points} point{Math.abs(points) > 1 ? 's' : ''}
      </Title>
      {timedOut && timedOutCard && (
        <Animated.View entering={FadeInUp} style={styles.timedOut}>
          <Text style={styles.timedOutLabel}>⏰ Carte en main à la sonnerie</Text>
          <Text style={styles.timedOutText}>{timedOutCard.text}</Text>
          <Text style={styles.timedOutHint}>
            La bonne réponse a été donnée à temps ? Marque-la « Trouvée ». Sinon, laisse-la : elle
            retourne dans le paquet.
          </Text>
          <View style={styles.timedOutActions}>
            <MarkButton
              label="✅ Trouvée"
              color={colors.found}
              active={timedOut.result === 'found'}
              disabled={locked || !canMarkFound}
              onPress={() => mark('found')}
            />
            <MarkButton
              label="⏭️ Passée"
              color={colors.skip}
              active={timedOut.result === 'skipped'}
              disabled={locked}
              onPress={() => mark('skipped')}
            />
          </View>
        </Animated.View>
      )}

      <Muted>Touchez une carte pour corriger son résultat.</Muted>

      <View style={styles.list}>
        {game.currentTurn.every((e) => e.timedOut) && (
          <Muted>Aucune carte trouvée ou passée pendant ce tour.</Muted>
        )}
        {game.currentTurn.map((event, index) => {
          if (event.timedOut) return null;
          const card = cardById(game, event.cardId);
          const isFound = event.result === 'found';
          return (
            <Animated.View key={`${event.cardId}-${index}`} entering={FadeInUp.delay(index * 40)}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${card?.text}, ${isFound ? 'trouvée' : 'passée'}`}
              disabled={locked}
              onPress={() => {
                feedback.tap();
                dispatch({ type: 'TOGGLE_EVENT', index });
              }}
              style={[styles.item, { borderColor: isFound ? colors.found : colors.skip }]}>
              <Text style={styles.itemText} numberOfLines={1}>
                {card?.text}
              </Text>
              <Text style={[styles.badge, { color: isFound ? colors.found : colors.skip }]}>
                {isFound ? '✅ Trouvée' : '⏭️ Passée'}
              </Text>
            </Pressable>
            </Animated.View>
          );
        })}
      </View>

      <Button
        label={roundOver ? 'Voir les scores' : 'Valider le tour'}
        size="lg"
        disabled={locked}
        onPress={() => {
          if (roundOver) {
            if (game.round + 1 >= ROUND_COUNT) feedback.victory();
            else feedback.roundEnd();
          }
          dispatch({ type: 'CONFIRM_TURN' });
        }}
      />
    </Screen>
  );
}

function MarkButton({
  label,
  color,
  active,
  disabled,
  onPress,
}: {
  label: string;
  color: string;
  active: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.mark,
        { borderColor: color },
        active && { backgroundColor: color },
        disabled && styles.markDisabled,
      ]}>
      <Text style={[styles.markText, { color: active ? colors.primaryText : color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  timedOut: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  timedOutLabel: {
    color: colors.primary,
    fontSize: font.caption,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  timedOutText: { color: colors.text, fontSize: font.title, fontWeight: '900' },
  timedOutHint: { color: colors.textMuted, fontSize: font.caption + 1, lineHeight: 20 },
  timedOutActions: { flexDirection: 'row', gap: spacing.sm },
  mark: {
    flex: 1,
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markDisabled: { opacity: 0.35 },
  markText: { fontSize: font.body, fontWeight: '900' },
  over: { fontSize: font.title, fontWeight: '900' },
  list: { gap: spacing.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  itemText: { flex: 1, color: colors.text, fontSize: font.body + 1, fontWeight: '700' },
  badge: { fontSize: font.caption + 1, fontWeight: '800' },
});

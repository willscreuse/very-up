import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, ChipGroup, Muted, Screen, Title } from '@/components/ui';
import { buildPool, effectiveSelection, RANDOM_PACKS, selectedPacks } from '@/data/packs';
import type { Settings, Team } from '@/game/types';
import { useCustomCards } from '@/store/customCardsStore';
import { feedback } from '@/services/feedback';
import { DEFAULT_SETTINGS, useGameStore } from '@/store/gameStore';
import { useSetupDraft } from '@/store/setupDraft';
import { colors, font, radius, spacing, teamPalette } from '@/theme/tokens';

const MAX_TEAMS = teamPalette.length;
const DEFAULT_TEAM_NAMES = ['Les Fusées', 'Les Tornades', 'Les Comètes', 'Les Volcans', 'Les Ouragans', 'Les Étoiles'];

let idCounter = 0;
const uid = (prefix: string) => `${prefix}${Date.now().toString(36)}${(idCounter++).toString(36)}`;

function makeTeam(index: number): Team {
  return {
    id: uid('t'),
    name: DEFAULT_TEAM_NAMES[index],
    color: teamPalette[index],
    players: [
      { id: uid('p'), name: '' },
      { id: uid('p'), name: '' },
    ],
  };
}

export default function Setup() {
  const lastSetup = useGameStore((s) => s.lastSetup);
  const newGame = useGameStore((s) => s.newGame);
  const playerCards = useCustomCards((s) => s.cards);
  // Catégories : partagées avec la page « Catégories » (préparées par l'accueil).
  const draft = useSetupDraft();

  const [teams, setTeams] = useState<Team[]>(() => lastSetup?.teams ?? [makeTeam(0), makeTeam(1)]);
  const [settings, setSettings] = useState<Settings>(() => lastSetup?.settings ?? DEFAULT_SETTINGS);
  const updateTeam = (teamId: string, fn: (t: Team) => Team) =>
    setTeams((ts) => ts.map((t) => (t.id === teamId ? fn(t) : t)));

  const cleanedTeams = teams.map((t) => ({
    ...t,
    name: t.name.trim() || 'Équipe sans nom',
    players: t.players.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim() })),
  }));
  const playerCount = cleanedTeams.reduce((n, t) => n + t.players.length, 0);

  const perPlayer = settings.customCardsPerPlayer ?? 0;
  const customTotal = perPlayer * playerCount;
  const { selection, eras } = effectiveSelection({
    packIds: draft.selection,
    packEras: draft.eras,
    randomMode: draft.randomMode,
  });
  const chosenPacks = selectedPacks(selection);
  const available = buildPool(selection, eras, playerCards).length;
  const playerCardsInPacks = playerCards.filter((c) =>
    chosenPacks.some((p) => p.id === c.packId),
  ).length;
  const countOptions = [20, 30, 40, 60].filter((n) => n <= available + customTotal);
  if (available > 0 && countOptions.length === 0) countOptions.push(available + customTotal);
  // Si le nombre choisi dépasse ce que les paquets offrent, on prend la plus grande option possible.
  const cardCount =
    [...countOptions].reverse().find((n) => n <= settings.cardCount) ?? countOptions[0] ?? 0;
  const fromPacks = Math.min(available, Math.max(0, cardCount - customTotal));

  const emptyTeam = cleanedTeams.find((t) => t.players.length === 0);
  const problem = emptyTeam
    ? `Ajoute au moins un joueur dans « ${emptyTeam.name} ».`
    : selection.length === 0 && perPlayer === 0
      ? 'Choisis au moins une catégorie, ou active les cartes des joueurs.'
      : null;

  const start = () => {
    if (problem) return;
    newGame(cleanedTeams, {
      ...settings,
      cardCount,
      packIds: draft.selection,
      packEras: draft.eras,
      randomMode: draft.randomMode,
    });
    router.replace('/game');
  };

  return (
    <Screen scroll>
      <Title>Nouvelle partie</Title>

      {teams.map((team, ti) => (
        <Card key={team.id} style={{ borderColor: team.color, borderWidth: 2 }}>
          <View style={styles.teamHeader}>
            <View style={[styles.dot, { backgroundColor: team.color }]} />
            <TextInput
              value={team.name}
              onChangeText={(name) => updateTeam(team.id, (t) => ({ ...t, name }))}
              style={styles.teamName}
              placeholder={`Équipe ${ti + 1}`}
              placeholderTextColor={colors.textMuted}
              maxLength={24}
            />
            {teams.length > 2 && (
              <Pressable
                accessibilityLabel={`Supprimer ${team.name}`}
                hitSlop={12}
                onPress={() => setTeams((ts) => ts.filter((t) => t.id !== team.id))}>
                <Text style={styles.remove}>✕</Text>
              </Pressable>
            )}
          </View>

          {team.players.map((player, pi) => (
            <View key={player.id} style={styles.playerRow}>
              <TextInput
                value={player.name}
                onChangeText={(name) =>
                  updateTeam(team.id, (t) => ({
                    ...t,
                    players: t.players.map((p) => (p.id === player.id ? { ...p, name } : p)),
                  }))
                }
                style={styles.input}
                placeholder={`Joueur ${pi + 1}`}
                placeholderTextColor={colors.textMuted}
                maxLength={20}
                returnKeyType="next"
              />
              {team.players.length > 1 && (
                <Pressable
                  accessibilityLabel="Retirer ce joueur"
                  hitSlop={12}
                  onPress={() =>
                    updateTeam(team.id, (t) => ({
                      ...t,
                      players: t.players.filter((p) => p.id !== player.id),
                    }))
                  }>
                  <Text style={styles.remove}>✕</Text>
                </Pressable>
              )}
            </View>
          ))}

          <Pressable
            onPress={() =>
              updateTeam(team.id, (t) => ({
                ...t,
                players: [...t.players, { id: uid('p'), name: '' }],
              }))
            }>
            <Text style={[styles.add, { color: team.color }]}>+ Ajouter un joueur</Text>
          </Pressable>
        </Card>
      ))}

      {teams.length < MAX_TEAMS && (
        <Button
          label="+ Ajouter une équipe"
          variant="secondary"
          onPress={() => {
            const used = new Set(teams.map((t) => t.color));
            const index = teamPalette.findIndex((c) => !used.has(c));
            setTeams((ts) => [...ts, makeTeam(index)]);
          }}
        />
      )}

      <Card>
        <Text style={styles.label}>Cartes</Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: draft.randomMode }}
          onPress={() => {
            feedback.tap();
            draft.setRandomMode(!draft.randomMode);
          }}
          style={[styles.option, draft.randomMode && styles.optionOn]}>
          <Text style={styles.optionEmoji}>🎲</Text>
          <View style={styles.flex}>
            <Text style={styles.optionTitle}>Mode aléatoire</Text>
            <Text style={styles.optionHint}>
              Pioche au hasard dans toutes les catégories, sauf Soirée (16+).
            </Text>
          </View>
          <View style={[styles.switch, draft.randomMode && styles.switchOn]}>
            <View style={[styles.knob, draft.randomMode && styles.knobOn]} />
          </View>
        </Pressable>

        {draft.randomMode ? (
          <Muted>
            🎲 Les cartes seront tirées dans {RANDOM_PACKS.length} catégories, toutes époques
            confondues. Soirée (16+) n’en fait pas partie.
          </Muted>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Ouvre la page des catégories"
            onPress={() => {
              feedback.tap();
              router.push('/categories');
            }}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
            <Text style={styles.optionEmoji}>🗂️</Text>
            <View style={styles.flex}>
              <Text style={styles.optionTitle}>Catégories</Text>
              <Text style={styles.optionHint} numberOfLines={1}>
                {chosenPacks.length === 0
                  ? 'Aucune catégorie choisie'
                  : chosenPacks.map((p) => p.emoji).join('  ')}
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
        <Muted>
          {available} carte{available > 1 ? 's' : ''} disponible{available > 1 ? 's' : ''}
          {playerCardsInPacks > 0
            ? `, dont ${playerCardsInPacks} créée${playerCardsInPacks > 1 ? 's' : ''} par les joueurs`
            : ''}
        </Muted>
      </Card>

      <Card>
        <Text style={styles.label}>✍️ Cartes écrites par les joueurs</Text>
        <Muted>
          Avant la partie, chacun écrit quelques cartes en secret. Elles sont gardées pour les
          parties suivantes.
        </Muted>
        <ChipGroup
          options={[0, 2, 3, 4, 5]}
          value={perPlayer}
          onChange={(customCardsPerPlayer) => setSettings((s) => ({ ...s, customCardsPerPlayer }))}
          format={(v) => (v === 0 ? 'Non' : `${v} / joueur`)}
        />
        {perPlayer > 0 && (
          <Muted>
            {selection.length === 0
              ? `Uniquement les ${customTotal} cartes des joueurs.`
              : `${customTotal} cartes des joueurs + ${fromPacks} des catégories.`}
          </Muted>
        )}
      </Card>

      <Card>
        <Text style={styles.label}>Durée d’un tour</Text>
        <ChipGroup
          options={[20, 30, 45, 60]}
          value={settings.turnSeconds}
          onChange={(turnSeconds) => setSettings((s) => ({ ...s, turnSeconds }))}
          format={(v) => `${v} s`}
        />
        {countOptions.length > 0 && (
          <>
            <Text style={styles.label}>Nombre de cartes</Text>
            <ChipGroup
              options={countOptions}
              value={cardCount}
              onChange={(cardCount) => setSettings((s) => ({ ...s, cardCount }))}
            />
          </>
        )}
        <Text style={styles.label}>Pénalité par carte passée</Text>
        <ChipGroup
          options={[0, 1]}
          value={settings.skipPenalty}
          onChange={(skipPenalty) => setSettings((s) => ({ ...s, skipPenalty }))}
          format={(v) => (v === 0 ? 'Aucune' : '−1 point')}
        />
      </Card>

      {problem && <Muted>{problem}</Muted>}
      <Button label="C’est parti !" size="lg" disabled={!!problem} onPress={start} />
      <Button label="Annuler" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  teamHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 16, height: 16, borderRadius: 8 },
  teamName: { flex: 1, color: colors.text, fontSize: font.title, fontWeight: '800', paddingVertical: spacing.xs },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: font.body,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  remove: { color: colors.textMuted, fontSize: font.title, paddingHorizontal: spacing.xs },
  add: { fontWeight: '800', fontSize: font.body, paddingVertical: spacing.sm },
  label: { color: colors.text, fontWeight: '800', fontSize: font.body, marginTop: spacing.xs },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
  },
  optionOn: { borderColor: colors.primary },
  pressed: { transform: [{ scale: 0.98 }] },
  optionEmoji: { fontSize: font.heading - 4 },
  flex: { flex: 1, gap: 2 },
  optionTitle: { color: colors.text, fontWeight: '900', fontSize: font.body + 1 },
  optionHint: { color: colors.textMuted, fontSize: font.caption + 1 },
  chevron: { color: colors.primary, fontSize: font.heading, fontWeight: '900' },
  switch: {
    width: 52,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.border,
    padding: 3,
  },
  switchOn: { backgroundColor: colors.primary },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.text },
  knobOn: { transform: [{ translateX: 22 }], backgroundColor: colors.primaryText },
});

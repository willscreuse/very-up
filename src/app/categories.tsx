import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EraTimeline } from '@/components/era-timeline';
import { Button, Muted, Title } from '@/components/ui';
import {
  buildPool,
  groupCards,
  isDated,
  type Pack,
  type PackGroup,
  packGroups,
  PACKS,
  rangeLabel,
} from '@/data/packs';
import { feedback } from '@/services/feedback';
import { useCustomCards } from '@/store/customCardsStore';
import { useSetupDraft } from '@/store/setupDraft';
import { colors, font, radius, spacing } from '@/theme/tokens';

type CheckState = 'all' | 'some' | 'none';

/** Choix des catégories et sous-catégories d'une nouvelle partie. */
export default function Categories() {
  const selection = useSetupDraft((s) => s.selection);
  const eras = useSetupDraft((s) => s.eras);
  const setSelection = useSetupDraft((s) => s.setSelection);
  const setEras = useSetupDraft((s) => s.setEras);
  const playerCards = useCustomCards((s) => s.cards);

  const selected = new Set(selection);
  const total = buildPool(selection, eras, playerCards).length;
  const allKeys = PACKS.flatMap(packGroups).map((g) => g.key);
  const everything = allKeys.every((k) => selected.has(k));

  const toggleKeys = (keys: string[], on: boolean) => {
    feedback.tap();
    setSelection(on ? [...selection, ...keys] : selection.filter((k) => !keys.includes(k)));
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Title>Catégories</Title>
        <Muted>
          Touche une catégorie pour tout cocher, ou choisis ses sous-catégories une par une.
        </Muted>

        <View style={styles.summary}>
          <Text style={styles.summaryText}>
            {selected.size === 0
              ? 'Aucune catégorie'
              : `${total} carte${total > 1 ? 's' : ''} · ${selected.size} choix`}
          </Text>
          <Pressable hitSlop={8} onPress={() => toggleKeys(allKeys, !everything)}>
            <Text style={styles.link}>{everything ? 'Tout retirer' : 'Tout choisir'}</Text>
          </Pressable>
        </View>

        {PACKS.map((pack) => (
          <PackSection
            key={pack.id}
            pack={pack}
            selected={selected}
            eras={eras}
            playerCount={playerCards.filter((c) => c.packId === pack.id).length}
            onToggle={toggleKeys}
            onErasChange={(range) => {
              const { [pack.id]: _old, ...rest } = eras;
              setEras(range ? { ...rest, [pack.id]: range } : rest);
            }}
          />
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={selected.size === 0 ? 'Valider' : `Valider · ${total} cartes`}
          size="lg"
          onPress={() => router.back()}
        />
      </View>
    </SafeAreaView>
  );
}

function PackSection({
  pack,
  selected,
  eras,
  playerCount,
  onToggle,
  onErasChange,
}: {
  pack: Pack;
  selected: Set<string>;
  eras: Record<string, [number, number]>;
  playerCount: number;
  onToggle: (keys: string[], on: boolean) => void;
  onErasChange: (range: [number, number] | undefined) => void;
}) {
  const groups = packGroups(pack);
  const keys = groups.map((g) => g.key);
  const on = groups.filter((g) => selected.has(g.key));
  const state: CheckState = on.length === 0 ? 'none' : on.length === groups.length ? 'all' : 'some';
  const count = (g: PackGroup) => groupCards(g, eras).length;
  const selectedCount = on.reduce((n, g) => n + count(g), 0) + (on.length > 0 ? playerCount : 0);
  const totalCount = groups.reduce((n, g) => n + count(g), 0) + playerCount;
  const dated = isDated(pack);

  return (
    <View style={[styles.pack, state !== 'none' && styles.packOn]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: state === 'all' ? true : state === 'some' ? 'mixed' : false }}
        accessibilityLabel={`${pack.name}. ${pack.description}`}
        onPress={() => onToggle(keys, state !== 'all')}
        style={({ pressed }) => [styles.packHeader, pressed && styles.pressed]}>
        <View style={styles.emojiBox}>
          <Text style={styles.emoji}>{pack.emoji}</Text>
        </View>
        <View style={styles.flex}>
          <View style={styles.nameRow}>
            <Text style={styles.packName}>{pack.name}</Text>
            {pack.badge && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{pack.badge}</Text>
              </View>
            )}
          </View>
          <Text style={styles.packDesc} numberOfLines={2}>
            {pack.description}
          </Text>
          <Text style={[styles.packCount, state !== 'none' && styles.packCountOn]}>
            {state === 'none' ? `${totalCount} cartes` : `${selectedCount} / ${totalCount} cartes`}
            {dated && eras[pack.id] ? ` · 📅 ${rangeLabel(eras[pack.id])}` : ''}
          </Text>
        </View>
        <Check state={state} />
      </Pressable>

      {pack.subpacks && (
        <View style={styles.subGrid}>
          {groups.map((g) => {
            const checked = selected.has(g.key);
            return (
              <Pressable
                key={g.key}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                accessibilityLabel={`${g.name}, ${count(g)} cartes. ${g.description ?? ''}`}
                onPress={() => onToggle([g.key], !checked)}
                style={({ pressed }) => [styles.sub, checked && styles.subOn, pressed && styles.pressed]}>
                <View style={styles.subTop}>
                  <Text style={styles.subEmoji}>{g.emoji}</Text>
                  <Check state={checked ? 'all' : 'none'} small />
                </View>
                <Text style={styles.subName} numberOfLines={2}>
                  {g.name}
                </Text>
                <Text style={styles.subCount}>{count(g)} cartes</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {dated && on.length > 0 && (
        <View style={styles.eras}>
          <EraTimeline
            pack={pack}
            cards={on.flatMap((g) => g.cards)}
            title="📅 Période"
            range={eras[pack.id]}
            onChange={onErasChange}
          />
        </View>
      )}
    </View>
  );
}

function Check({ state, small = false }: { state: CheckState; small?: boolean }) {
  const size = small ? 22 : 30;
  return (
    <View
      style={[
        styles.check,
        { width: size, height: size, borderRadius: size / 2 },
        state !== 'none' && styles.checkOn,
      ]}>
      {state !== 'none' && (
        <Text style={[styles.checkText, small && styles.checkTextSmall]}>
          {state === 'all' ? '✓' : '–'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  footer: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  summaryText: { color: colors.text, fontWeight: '800', fontSize: font.caption + 1 },
  link: { color: colors.primary, fontWeight: '800', fontSize: font.caption + 1 },
  pack: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  packOn: { borderColor: colors.primary },
  packHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pressed: { transform: [{ scale: 0.98 }] },
  emojiBox: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 28 },
  flex: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  packName: { color: colors.text, fontSize: font.body + 2, fontWeight: '900' },
  packDesc: { color: colors.textMuted, fontSize: font.caption, lineHeight: 18 },
  packCount: { color: colors.textMuted, fontSize: font.caption, fontWeight: '700', marginTop: 2 },
  packCountOn: { color: colors.primary },
  badge: {
    backgroundColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
  },
  badgeText: { color: colors.text, fontSize: font.caption - 2, fontWeight: '800' },
  subGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sub: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: spacing.sm + 2,
    gap: 2,
    opacity: 0.7,
  },
  subOn: { borderColor: colors.primary, opacity: 1 },
  subTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subEmoji: { fontSize: font.title },
  subName: { color: colors.text, fontWeight: '800', fontSize: font.body - 1 },
  subCount: { color: colors.textMuted, fontSize: font.caption - 1 },
  eras: { paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  check: {
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkText: { color: colors.primaryText, fontWeight: '900', fontSize: font.body },
  checkTextSmall: { fontSize: font.caption },
});

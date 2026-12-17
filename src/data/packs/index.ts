// Registre des catégories de cartes.
// Pour ajouter une catégorie : créer un fichier sur le modèle des autres, puis l'ajouter à PACKS.
// Une catégorie a soit des cartes, soit des sous-catégories (« subpacks ») que l'on coche séparément.
import { cardKey } from '@/game/text';
import type { Card, Settings } from '@/game/types';

import { animaux } from './animaux';
import { celebrites } from './celebrites';
import { cuisine } from './cuisine';
import { divertissement } from './divertissement';
import { enfants } from './enfants';
import { geographie } from './geographie';
import { internet } from './internet';
import { metiers } from './metiers';
import { objets } from './objets';
import { personnages } from './personnages';
import { soiree } from './soiree';
import { sport } from './sport';
import { type EraRange, inRange, isDated } from './eras';
import { allCards, cardText, cardYear, type Pack, type PackGroup, packGroups } from './types';

export * from './eras';
export {
  allCards,
  cardText,
  cardYear,
  type Pack,
  type PackCard,
  type PackGroup,
  packGroups,
  type SubPack,
} from './types';

/** Période choisie pour chaque catégorie datée (absent = toutes les époques). */
export type PackEras = Record<string, EraRange>;

export const PACKS: Pack[] = [
  celebrites,
  personnages,
  divertissement,
  sport,
  geographie,
  internet,
  animaux,
  metiers,
  objets,
  cuisine,
  enfants,
  soiree,
];

/** Tout ce qu'on peut cocher, dans l'ordre d'affichage. */
export const ALL_GROUPS: PackGroup[] = PACKS.flatMap(packGroups);
export const ALL_KEYS: string[] = ALL_GROUPS.map((g) => g.key);

/** Catégories réservées aux adultes : jamais tirées en mode aléatoire. */
const isAdult = (pack: Pack) => pack.badge === '16+';

/** Catégories du mode aléatoire : toutes, sauf celles réservées aux adultes. */
export const RANDOM_PACKS: Pack[] = PACKS.filter((p) => !isAdult(p));
export const RANDOM_KEYS: string[] = RANDOM_PACKS.flatMap(packGroups).map((g) => g.key);

/** Sélection par défaut : Célébrités, Personnages et Divertissement en entier. */
export const DEFAULT_SELECTION: string[] = ALL_GROUPS.filter((g) =>
  ['celebrites', 'personnages', 'divertissement'].includes(g.pack.id),
).map((g) => g.key);

/** Anciens identifiants de catégories (versions 1.0 et 1.1). */
const RENAMED_PACKS: Record<string, string> = { films: 'divertissement' };

/** Identifiant de catégorie à jour (« films » → « divertissement »). */
export const currentPackId = (id: string) => RENAMED_PACKS[id] ?? id;

export function packById(id: string): Pack | undefined {
  return PACKS.find((p) => p.id === currentPackId(id));
}

export function groupByKey(key: string): PackGroup | undefined {
  return ALL_GROUPS.find((g) => g.key === key);
}

/**
 * Remet une sélection sauvegardée au goût du jour : un identifiant de catégorie
 * (ancienne version, ou catégorie qui a reçu des sous-catégories) coche toutes
 * ses sous-catégories, et ce qui n'existe plus est ignoré.
 */
export function normalizeSelection(ids: string[]): string[] {
  const keys = new Set<string>();
  for (const id of ids) {
    const group = groupByKey(id);
    if (group) {
      keys.add(group.key);
      continue;
    }
    const pack = packById(id);
    if (pack) for (const g of packGroups(pack)) keys.add(g.key);
  }
  return ALL_KEYS.filter((k) => keys.has(k));
}

/** Périodes sauvegardées, pour les seules catégories datées qui existent encore. */
export function normalizeEras(eras: PackEras | undefined): PackEras {
  const out: PackEras = {};
  for (const [id, range] of Object.entries(eras ?? {})) {
    const pack = packById(id);
    if (pack && isDated(pack)) out[pack.id] = range;
  }
  return out;
}

/** Libellé d'une catégorie (« 🎬 Divertissement »). */
export const packLabel = (pack: Pack) => `${pack.emoji} ${pack.name}`;
/** Libellé affiché sur les cartes (« 🏅 Sportifs »). */
export const groupLabel = (group: PackGroup) => `${group.emoji} ${group.name}`;

/** Cartes d'un groupe restant dans la période choisie pour sa catégorie. */
export function groupCards(group: PackGroup, eras?: PackEras): string[] {
  const range = eras?.[group.pack.id];
  return group.cards.filter((c) => !range || inRange(cardYear(c), range)).map(cardText);
}

/** Catégories dont au moins une partie est cochée. */
export function selectedPacks(selection: string[]): Pack[] {
  const keys = new Set(normalizeSelection(selection));
  return PACKS.filter((p) => packGroups(p).some((g) => keys.has(g.key)));
}

/** Carte créée par un joueur et rangée dans une catégorie (voir le store des cartes perso). */
export interface PlayerCard {
  text: string;
  packId: string;
}

/**
 * Réunit les cartes cochées, filtrées par période, et les cartes créées par
 * les joueurs dans les catégories concernées, sans doublon. Les cartes des
 * joueurs n'ont pas de date : elles sont gardées quelle que soit la période.
 */
export function buildPool(
  selection: string[],
  eras?: PackEras,
  playerCards: PlayerCard[] = [],
): Omit<Card, 'id'>[] {
  const keys = new Set(normalizeSelection(selection));
  const seen = new Set<string>();
  const pool: Omit<Card, 'id'>[] = [];
  const add = (card: Omit<Card, 'id'>) => {
    const key = cardKey(card.text);
    if (seen.has(key)) return;
    seen.add(key);
    pool.push(card);
  };
  for (const pack of PACKS) {
    const groups = packGroups(pack).filter((g) => keys.has(g.key));
    if (groups.length === 0) continue;
    for (const group of groups) {
      for (const text of groupCards(group, eras)) add({ text, category: groupLabel(group) });
    }
    for (const c of playerCards) {
      if (currentPackId(c.packId) === pack.id) {
        add({ text: c.text, category: packLabel(pack), custom: true });
      }
    }
  }
  return pool;
}

/**
 * Sélection réellement jouée : en mode aléatoire, toutes les catégories sauf
 * Soirée (16+), sans filtre d'époque ; sinon les catégories cochées.
 */
export function effectiveSelection(settings: Pick<Settings, 'packIds' | 'packEras' | 'randomMode'>): {
  selection: string[];
  eras: PackEras;
} {
  if (settings.randomMode) return { selection: RANDOM_KEYS, eras: {} };
  return {
    selection: normalizeSelection(settings.packIds ?? DEFAULT_SELECTION),
    eras: normalizeEras(settings.packEras),
  };
}

let packIndex: Map<string, Pack> | null = null;

/**
 * Cherche une carte déjà existante (même texte, aux accents, majuscules et
 * articles près) dans les catégories puis dans les cartes des joueurs.
 * Renvoie où elle se trouve, ou null si la carte est nouvelle.
 */
export function findExisting(
  text: string,
  playerCards: PlayerCard[] = [],
): { pack: Pack; byPlayer: boolean } | null {
  const key = cardKey(text);
  if (!key) return null;
  if (!packIndex) {
    packIndex = new Map();
    for (const pack of PACKS) {
      for (const c of allCards(pack)) {
        const k = cardKey(cardText(c));
        if (!packIndex.has(k)) packIndex.set(k, pack);
      }
    }
  }
  const pack = packIndex.get(key);
  if (pack) return { pack, byPlayer: false };
  const mine = playerCards.find((c) => cardKey(c.text) === key);
  const minePack = mine && packById(mine.packId);
  return minePack ? { pack: minePack, byPlayer: true } : null;
}

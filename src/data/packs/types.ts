/**
 * Une carte de paquet : un simple texte, ou un texte daté.
 * L'année est celle où la personne, le personnage ou l'œuvre est devenu célèbre
 * auprès du grand public (sortie du film, début de la série, pic de notoriété…).
 */
export type PackCard = string | { text: string; year: number };

export interface SubPack {
  /** Identifiant stable dans le paquet : il est sauvegardé, ne pas le renommer. */
  id: string;
  name: string;
  emoji: string;
  description?: string;
  cards: PackCard[];
}

/** Une catégorie : soit des cartes directement, soit des sous-catégories à cocher. */
export interface Pack {
  /** Identifiant stable : il est sauvegardé dans les parties, ne pas le renommer. */
  id: string;
  name: string;
  emoji: string;
  description: string;
  /** Petite étiquette facultative (« Facile », « 16+ »…). */
  badge?: string;
  cards?: PackCard[];
  subpacks?: SubPack[];
}

/** Ce qu'on peut cocher : une sous-catégorie, ou une catégorie sans sous-catégorie. */
export interface PackGroup {
  /** « animaux » ou « celebrites/sportifs ». */
  key: string;
  pack: Pack;
  name: string;
  emoji: string;
  description?: string;
  cards: PackCard[];
}

export const cardText = (card: PackCard) => (typeof card === 'string' ? card : card.text);
export const cardYear = (card: PackCard) => (typeof card === 'string' ? null : card.year);

export function packGroups(pack: Pack): PackGroup[] {
  if (pack.subpacks) {
    return pack.subpacks.map((s) => ({
      key: `${pack.id}/${s.id}`,
      pack,
      name: s.name,
      emoji: s.emoji,
      description: s.description,
      cards: s.cards,
    }));
  }
  return [
    {
      key: pack.id,
      pack,
      name: pack.name,
      emoji: pack.emoji,
      description: pack.description,
      cards: pack.cards ?? [],
    },
  ];
}

/** Toutes les cartes d'une catégorie, sous-catégories comprises. */
export const allCards = (pack: Pack): PackCard[] => packGroups(pack).flatMap((g) => g.cards);

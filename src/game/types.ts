// Types du moteur de jeu Very Up.
// Le moteur est pur (aucune dépendance React / Expo) : il peut être testé seul
// et réutilisé tel quel quand on ajoutera swipe, sons, stats, etc.

export interface Card {
  id: string;
  text: string;
  category?: string;
  /** Joueur qui a écrit la carte pendant la partie. */
  authorId?: string;
  /** Carte créée par un joueur (pendant cette partie ou une précédente). */
  custom?: boolean;
}

export interface Player {
  id: string;
  name: string;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  players: Player[];
}

export interface Settings {
  /** Durée d'un tour en secondes. */
  turnSeconds: number;
  /** Nombre de cartes dans le paquet de la partie. */
  cardCount: number;
  /** Points retirés par carte passée (0 = pas de pénalité). */
  skipPenalty: number;
  /**
   * Catégories choisies : identifiant d'un paquet (« animaux ») ou d'une
   * sous-catégorie (« celebrites/sportifs »). Absent dans les parties d'avant la V3.
   */
  packIds?: string[];
  /** Période (plage d'époques) choisie pour les paquets datés. Absent = toutes. */
  packEras?: Record<string, [number, number]>;
  /** Mode aléatoire : on pioche dans toutes les catégories, sans tenir compte du choix. */
  randomMode?: boolean;
  /** Cartes écrites par chaque joueur avant la partie (0 ou absent = désactivé). */
  customCardsPerPlayer?: number;
}

export type Phase =
  | 'writing' // chaque joueur écrit ses cartes en secret
  | 'turnIntro' // « Passe le téléphone à … »
  | 'playing' // chrono en cours
  | 'turnSummary' // récap du tour (modifiable)
  | 'roundSummary' // fin de manche
  | 'finished'; // podium

export type CardResult = 'found' | 'skipped';

/** « pending » : carte en main quand le chrono a sonné, pas encore marquée. */
export type EventResult = CardResult | 'pending';

export interface TurnEvent {
  cardId: string;
  result: EventResult;
  /** Carte que le joueur avait en main à la fin du chrono. */
  timedOut?: boolean;
}

export interface TurnRecord {
  round: number;
  teamId: string;
  playerId: string;
  events: TurnEvent[];
}

export interface GameState {
  phase: Phase;
  settings: Settings;
  teams: Team[];
  /** Toutes les cartes de la partie (identiques pour les 3 manches). */
  deck: Card[];
  /** Manche en cours : 0, 1 ou 2. */
  round: number;
  /** Cartes restant à faire deviner dans la manche ; pile[0] = carte affichée. */
  pile: string[];
  /** Index de l'équipe qui joue. */
  teamIndex: number;
  /** Pour chaque équipe, index du prochain joueur qui fait deviner. */
  playerCursor: number[];
  /** Tour en cours (pas encore validé). */
  currentTurn: TurnEvent[];
  /** Horodatage (ms) de fin du tour en cours, null hors phase « playing ». */
  turnEndsAt: number | null;
  /**
   * Étape d'écriture des cartes perso (null si désactivée ou terminée).
   * Pendant cette étape, `deck` contient les cartes des paquets qui serviront
   * à compléter le jeu.
   */
  writing?: WritingState | null;
  /** Tours validés. Les scores sont dérivés de cet historique. */
  history: TurnRecord[];
  /** État du générateur aléatoire (déterministe, donc testable). */
  rng: number;
}

export interface WritingState {
  /** Index (dans l'ordre des équipes puis des joueurs) du joueur qui écrit. */
  playerIndex: number;
  cards: WrittenCard[];
}

export interface WrittenCard {
  authorId: string;
  text: string;
  /** Libellé de la catégorie choisie (« 🎬 Films & séries »…). */
  category?: string;
}

export type GameAction =
  | { type: 'SUBMIT_CUSTOM_CARDS'; cards: { text: string; category?: string }[] }
  | { type: 'START_TURN'; now: number }
  | { type: 'FOUND'; now: number }
  | { type: 'SKIP' }
  | { type: 'UNDO' }
  /** `withCard` : faux si le joueur n'a pas eu le temps de voir la carte du dessus. */
  | { type: 'TIME_UP'; withCard?: boolean }
  | { type: 'TOGGLE_EVENT'; index: number }
  | { type: 'SET_EVENT_RESULT'; index: number; result: EventResult }
  | { type: 'CONFIRM_TURN' }
  | { type: 'NEXT_ROUND' };

export const ROUND_COUNT = 3;

export const CUSTOM_CATEGORY = '✍️ Cartes des joueurs';
export const CUSTOM_CARD_MAX_LENGTH = 40;

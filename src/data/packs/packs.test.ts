import { cardKey } from '@/game/text';

import {
  ALL_ERAS,
  ALL_GROUPS,
  ALL_KEYS,
  allCards,
  buildPool,
  effectiveSelection,
  groupByKey,
  normalizeEras,
  normalizeSelection,
  PACKS,
  selectedPacks,
  findExisting,
  cardText,
  cardYear,
  ERAS,
  eraCounts,
  isDated,
  packById,
  rangeLabel,
  tapEra,
} from '@/data/packs';

describe('données des catégories', () => {
  it('aucune carte en double, toutes catégories confondues', () => {
    const seen = new Map<string, string>();
    const doubles: string[] = [];
    for (const group of ALL_GROUPS) {
      for (const c of group.cards) {
        const k = cardKey(cardText(c));
        if (seen.has(k)) doubles.push(`${cardText(c)} (${group.key} / ${seen.get(k)})`);
        else seen.set(k, group.key);
      }
    }
    expect(doubles).toEqual([]);
  });

  it.each(ALL_GROUPS.map((g) => [g.key, g] as const))('%s : au moins 100 cartes', (_key, group) => {
    expect(group.cards.length).toBeGreaterThanOrEqual(100);
  });

  it('les sous-catégories demandées existent', () => {
    expect(ALL_KEYS).toEqual(
      expect.arrayContaining([
        'celebrites/acteurs', 'celebrites/chanteurs', 'celebrites/sportifs',
        'personnages/fiction', 'personnages/historiques',
        'divertissement/films', 'divertissement/animation', 'divertissement/series', 'divertissement/emissions',
        'sport/classiques', 'sport/extremes',
        'geographie/pays', 'geographie/capitales', 'geographie/monuments',
        'internet/jeux-video', 'internet/animes',
      ]),
    );
  });

  it('les catégories datées sont Célébrités, Personnages et Divertissement, avec une année pour chaque carte', () => {
    const dated = PACKS.filter(isDated);
    expect(dated.map((p) => p.id).sort()).toEqual(['celebrites', 'divertissement', 'personnages']);
    for (const pack of dated) {
      for (const card of allCards(pack)) {
        const year = cardYear(card);
        expect(year).not.toBeNull();
        expect(year!).toBeLessThanOrEqual(new Date().getFullYear());
      }
    }
  });

  it('chaque époque contient de quoi jouer', () => {
    for (const pack of PACKS.filter(isDated)) {
      eraCounts(pack).forEach((n, i) => {
        // Pas de cinéma ni de télé avant 1900 : seule exception autorisée.
        if (pack.id === 'divertissement' && i === 0) return;
        expect(n).toBeGreaterThanOrEqual(10);
      });
    }
  });
});

describe('frise des époques', () => {
  it('choisit une époque, puis étend la période', () => {
    let r = tapEra(undefined, 2); // depuis « toutes » : une seule époque
    expect(r).toEqual([2, 2]);
    r = tapEra(r, 4);
    expect(r).toEqual([2, 4]);
    r = tapEra(r, 1);
    expect(r).toEqual([1, 4]);
  });

  it('réduit à une époque si on touche dans la période, puis revient à toutes', () => {
    let r = tapEra([1, 4], 3);
    expect(r).toEqual([3, 3]);
    r = tapEra(r, 3);
    expect(r).toEqual(ALL_ERAS);
  });

  it('affiche des libellés lisibles', () => {
    expect(rangeLabel(undefined)).toBe('Toutes les époques');
    expect(rangeLabel([2, 3])).toBe('1960 – 1999');
    expect(rangeLabel([0, 1])).toBe('Avant 1960');
    expect(rangeLabel([3, ERAS.length - 1])).toBe('Depuis 1980');
    expect(rangeLabel([5, 5])).toBe('Depuis 2015');
  });
});

describe('construction de la pioche', () => {
  it('ne prend que les sous-catégories cochées', () => {
    const pool = buildPool(['celebrites/sportifs']);
    expect(pool).toHaveLength(groupByKey('celebrites/sportifs')!.cards.length);
    expect(pool.every((c) => c.category === '🏅 Sportifs')).toBe(true);
  });

  it('filtre les catégories datées par période et garde les autres intactes', () => {
    const films = groupByKey('divertissement/films')!;
    const pool = buildPool(['divertissement/films', 'animaux'], { divertissement: [2, 2] });
    const filmTexts = pool.filter((c) => c.category === '🎬 Films').map((c) => c.text);
    const expected = films.cards.filter((c) => {
      const y = cardYear(c)!;
      return y >= 1960 && y <= 1979;
    });
    expect(filmTexts).toHaveLength(expected.length);
    expect(pool.filter((c) => c.category?.includes('Animaux'))).toHaveLength(packById('animaux')!.cards!.length);
  });

  it('un identifiant de catégorie coche toutes ses sous-catégories', () => {
    expect(normalizeSelection(['sport', 'animaux'])).toEqual(['sport/classiques', 'sport/extremes', 'animaux']);
  });

  it('reprend la sélection d’une ancienne version (« films » → Divertissement)', () => {
    expect(normalizeSelection(['films', 'inconnu'])).toEqual(
      ['divertissement/films', 'divertissement/animation', 'divertissement/series', 'divertissement/emissions'],
    );
    expect(normalizeEras({ films: [2, 3], animaux: [0, 1] })).toEqual({ divertissement: [2, 3] });
    expect(packById('films')!.id).toBe('divertissement');
  });

  it('le mode aléatoire pioche dans toutes les catégories sauf Soirée (16+), sans filtre d’époque', () => {
    const { selection, eras } = effectiveSelection({ randomMode: true, packIds: ['animaux'], packEras: { celebrites: [0, 0] } });
    expect(eras).toEqual({});
    expect(selectedPacks(selection).map((p) => p.id)).toEqual(PACKS.map((p) => p.id).filter((id) => id !== 'soiree'));
    expect(selection).toEqual(ALL_KEYS.filter((k) => k !== 'soiree'));
  });
});

describe('cartes créées par les joueurs', () => {
  const playerCards = [
    { text: 'Shrek 2', packId: 'divertissement' },
    { text: 'Tonton Michel', packId: 'personnages' },
  ];

  it('rejoignent la pioche de leur catégorie, marquées comme créées par un joueur', () => {
    const pool = buildPool(['divertissement/series'], undefined, playerCards);
    const shrek = pool.find((c) => c.text === 'Shrek 2')!;
    expect(shrek.custom).toBe(true);
    expect(shrek.category).toBe('🎬 Divertissement');
    // Pas de carte d'un paquet non choisi.
    expect(pool.some((c) => c.text === 'Tonton Michel')).toBe(false);
  });

  it('restent dans la pioche quelle que soit la période choisie', () => {
    const pool = buildPool(['divertissement'], { divertissement: [0, 0] }, playerCards);
    expect(pool.some((c) => c.text === 'Shrek 2')).toBe(true);
  });

  it('repère une carte qui existe déjà, aux accents, majuscules et articles près', () => {
    expect(findExisting('roi lion')?.pack.id).toBe('divertissement');
    expect(findExisting('LE ROI-LION !')?.byPlayer).toBe(false);
    expect(findExisting('zinedine zidane')?.pack.id).toBe('celebrites');
    expect(findExisting('tonton michel', playerCards)).toEqual({ pack: packById('personnages'), byPlayer: true });
    expect(findExisting('Une carte toute neuve', playerCards)).toBeNull();
  });
});

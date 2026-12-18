// The four suits of Emberfall and the 24-card duelling deck both sides draw from.
// A card is pure data: cost in energy, a headline power number, and one effect kind
// the engine knows how to resolve. Suit identity is colour + shape, never text alone.

export const SUITS = {
  ember: { label: 'Ember', color: '#ff6a3d', resonance: 'Resonance: 3 damage to the foe' },
  tide: { label: 'Tide', color: '#3fa7d6', resonance: 'Resonance: draw a card' },
  thorn: { label: 'Thorn', color: '#7bc96f', resonance: 'Resonance: mend 3 life' },
  gilt: { label: 'Gilt', color: '#f2c14e', resonance: 'Resonance: gain 1 energy' },
};

// Inline SVG sigils, one unmistakable silhouette per suit.
export const SUIT_SIGILS = {
  ember: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 Q62 30 76 44 Q90 60 84 78 Q78 96 50 96 Q22 96 16 78 Q10 60 26 42 Q30 54 40 58 Q34 34 50 4Z"/></svg>',
  tide: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 Q78 44 84 64 Q88 88 50 94 Q12 88 16 64 Q22 44 50 4Z"/><path d="M34 66 Q42 58 50 66 Q58 74 66 66 L66 76 Q58 84 50 76 Q42 68 34 76Z" fill="#1d5f86"/></svg>',
  thorn: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 96 Q46 60 50 22 L42 34 L50 8 L58 34 L50 22 Q54 60 50 96Z"/><path d="M50 62 Q26 58 14 34 Q40 36 50 54Z"/><path d="M50 48 Q74 44 86 20 Q60 22 50 40Z"/></svg>',
  gilt: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="19"/><path d="M50 2 L57 26 L43 26Z"/><path d="M50 98 L43 74 L57 74Z"/><path d="M2 50 L26 43 L26 57Z"/><path d="M98 50 L74 57 L74 43Z"/><path d="M16 16 L34 30 L26 40Z"/><path d="M84 16 L74 40 L66 30Z"/><path d="M16 84 L26 60 L34 70Z"/><path d="M84 84 L66 70 L74 60Z"/></svg>',
};

const C = (id, name, suit, cost, power, kind, text) => ({ id, name, suit, cost, power, kind, text });

// Ember burns: cheap, honest damage that begs to be paired.
const EMBER = [
  C('cinder-jab', 'Cinder Jab', 'ember', 1, 3, 'strike', 'Deal 3 damage.'),
  C('cinder-jab-2', 'Cinder Jab', 'ember', 1, 3, 'strike', 'Deal 3 damage.'),
  C('flame-lance', 'Flame Lance', 'ember', 2, 5, 'strike', 'Deal 5 damage.'),
  C('flame-lance-2', 'Flame Lance', 'ember', 2, 5, 'strike', 'Deal 5 damage.'),
  C('pyre-nova', 'Pyre Nova', 'ember', 4, 9, 'strike', 'Deal 9 damage. The table shakes.'),
  C('kindle', 'Kindle', 'ember', 1, 2, 'draw', 'Draw 2 cards, then the fire decides.'),
];
// Tide controls: shields and fresh cards, winning the long game.
const TIDE = [
  C('foam-ward', 'Foam Ward', 'tide', 1, 4, 'guard', 'Gain 4 shield.'),
  C('foam-ward-2', 'Foam Ward', 'tide', 1, 4, 'guard', 'Gain 4 shield.'),
  C('undertow', 'Undertow', 'tide', 2, 4, 'strike', 'Deal 4 damage and draw a card.',),
  C('deep-current', 'Deep Current', 'tide', 2, 3, 'draw', 'Draw 3 cards.'),
  C('breakwater', 'Breakwater', 'tide', 3, 9, 'guard', 'Gain 9 shield.'),
  C('moonwell', 'Moonwell', 'tide', 2, 5, 'heal', 'Mend 5 life.'),
];
// Thorn festers: poison and drain, damage that keeps working.
const THORN = [
  C('briar-prick', 'Briar Prick', 'thorn', 1, 2, 'poison', 'Deal 2 damage. Apply 2 poison.'),
  C('briar-prick-2', 'Briar Prick', 'thorn', 1, 2, 'poison', 'Deal 2 damage. Apply 2 poison.'),
  C('sapping-roots', 'Sapping Roots', 'thorn', 2, 3, 'drain', 'Deal 3 damage. Mend 3 life.'),
  C('sapping-roots-2', 'Sapping Roots', 'thorn', 2, 3, 'drain', 'Deal 3 damage. Mend 3 life.'),
  C('nightshade', 'Nightshade', 'thorn', 3, 4, 'poison', 'Deal 4 damage. Apply 3 poison.'),
  C('old-growth', 'Old Growth', 'thorn', 3, 8, 'heal', 'Mend 8 life. Roots hold.'),
];
// Gilt accelerates: energy now, haymakers next.
const GILT = [
  C('gilded-coin', 'Gilded Coin', 'gilt', 0, 1, 'surge', 'Gain 1 energy. It spends itself.'),
  C('gilded-coin-2', 'Gilded Coin', 'gilt', 0, 1, 'surge', 'Gain 1 energy. It spends itself.'),
  C('sunbrand', 'Sunbrand', 'gilt', 3, 7, 'strike', 'Deal 7 damage.'),
  C('sunbrand-2', 'Sunbrand', 'gilt', 3, 7, 'strike', 'Deal 7 damage.'),
  C('aegis-of-dawn', 'Aegis of Dawn', 'gilt', 2, 6, 'guard', 'Gain 6 shield.'),
  C('crownfall', 'Crownfall', 'gilt', 5, 12, 'strike', 'Deal 12 damage. A crown, falling.'),
];

export const DECK = [...EMBER, ...TIDE, ...THORN, ...GILT];
export const cardById = (id) => DECK.find((c) => c.id === id);

// Secondary effects the headline number does not show, keyed by card id.
export const BONUS_DRAW = { undertow: 1 };
export const POISON_AMOUNT = { 'briar-prick': 2, 'briar-prick-2': 2, nightshade: 3 };

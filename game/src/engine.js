// Emberfall Duels engine: pure rules, no DOM. The same functions drive the
// player's clicks, the Regent's AI, and the seeded screenshot states.
import { DECK, BONUS_DRAW, POISON_AMOUNT, cardById } from './cards.js';

export const DIFFICULTY = {
  novice: { foeHp: 26, label: 'Novice' },
  adept: { foeHp: 30, label: 'Adept' },
  archon: { foeHp: 34, label: 'Archon' },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const energyForRound = (round) => Math.min(3 + Math.floor((round - 1) / 2), 6);
const HAND_LIMIT = 7;
const SHIELD_CAP = 14;

function shuffledDeck(rng) {
  const ids = DECK.map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

function makeDuelist(maxHp, rng) {
  const deck = shuffledDeck(rng);
  return {
    hp: maxHp, maxHp, shield: 0, poison: 0,
    energy: 3, maxEnergy: 3,
    hand: deck.splice(0, 5), deck, discard: [],
    suitsPlayed: {}, resonated: [],
  };
}

export function createDuel({ difficulty = 'adept', seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const state = {
    difficulty, seed, rng, round: 1, phase: 'player', winner: null,
    player: makeDuelist(30, rng),
    foe: makeDuelist(DIFFICULTY[difficulty].foeHp, rng),
    played: [], log: [], score: 0,
    stats: { damageDealt: 0, resonances: 0, cardsPlayed: 0 },
  };
  log(state, 'The duel begins. <b>Your move</b>, Ember Knight.');
  return state;
}

export function log(state, html, cls = '') {
  state.log.unshift({ html, cls });
  state.log = state.log.slice(0, 5);
}

const other = (side) => (side === 'player' ? 'foe' : 'player');
const nameOf = (side) => (side === 'player' ? 'You' : 'The Regent');
const verb = (side, base) => (side === 'player' ? base : `${base}s`);

function drawCards(state, side, count, events) {
  const d = state[side];
  for (let i = 0; i < count; i++) {
    if (d.hand.length >= HAND_LIMIT) break;
    if (d.deck.length === 0) {
      d.deck = d.discard.splice(0);
      for (let k = d.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [d.deck[k], d.deck[j]] = [d.deck[j], d.deck[k]];
      }
      if (d.deck.length === 0) break;
      log(state, `${nameOf(side)} ${verb(side, 'reshuffle')} the discard pile.`);
    }
    d.hand.push(d.deck.pop());
  }
  events.push({ type: 'draw', side });
}

// Damage eats shield first; returns the life actually lost.
function dealDamage(state, targetSide, amount, events, source) {
  const t = state[targetSide];
  const absorbed = Math.min(t.shield, amount);
  t.shield -= absorbed;
  const lost = amount - absorbed;
  t.hp = Math.max(0, t.hp - lost);
  if (source === 'player') {
    state.stats.damageDealt += lost;
    state.score += lost * 10;
  }
  events.push({ type: 'damage', side: targetSide, amount, lost, absorbed });
  checkEnd(state);
  return lost;
}

function mend(state, side, amount, events) {
  const d = state[side];
  const healed = Math.min(amount, d.maxHp - d.hp);
  d.hp += healed;
  events.push({ type: 'heal', side, amount: healed });
  return healed;
}

function gainShield(state, side, amount, events) {
  const d = state[side];
  d.shield = Math.min(SHIELD_CAP, d.shield + amount);
  events.push({ type: 'shield', side, amount });
}

function checkEnd(state) {
  if (state.winner) return;
  if (state.foe.hp <= 0) {
    state.winner = 'player'; state.phase = 'over';
    state.score += 500 + state.player.hp * 15;
  } else if (state.player.hp <= 0) {
    state.winner = 'foe'; state.phase = 'over';
  }
}

// Second card of a suit in one turn ignites that suit's Resonance, once per suit.
function triggerResonance(state, side, suit, events) {
  const foeSide = other(side);
  events.push({ type: 'resonance', side, suit });
  if (side === 'player') { state.stats.resonances++; state.score += 50; }
  if (suit === 'ember') {
    log(state, `<b>Ember Resonance!</b> ${nameOf(side)} ${side === 'player' ? 'scorch' : 'scorches'} for 3.`, 'res');
    dealDamage(state, foeSide, 3, events, side);
  } else if (suit === 'tide') {
    log(state, `<b>Tide Resonance!</b> ${nameOf(side)} ${verb(side, 'draw')} a card.`, 'res');
    drawCards(state, side, 1, events);
  } else if (suit === 'thorn') {
    log(state, `<b>Thorn Resonance!</b> ${nameOf(side)} ${verb(side, 'mend')} 3.`, 'res');
    mend(state, side, 3, events);
  } else {
    log(state, `<b>Gilt Resonance!</b> ${nameOf(side)} ${verb(side, 'gain')} 1 energy.`, 'res');
    state[side].energy += 1;
  }
}

// Play hand[index] for a side. Returns the event list, or null when illegal.
export function playFromHand(state, side, index) {
  if (state.winner) return null;
  const me = state[side];
  const foeSide = other(side);
  const card = cardById(me.hand[index]);
  if (!card || card.cost > me.energy) return null;
  const events = [];
  me.hand.splice(index, 1);
  me.energy -= card.cost;
  me.discard.push(card.id);
  state.played = [...state.played.slice(-2), { card, by: side }];
  if (side === 'player') state.stats.cardsPlayed++;
  events.push({ type: 'play', side, card });

  if (card.kind === 'strike') {
    log(state, `${nameOf(side)} ${verb(side, 'play')} <b>${card.name}</b> for ${card.power}.`);
    dealDamage(state, foeSide, card.power, events, side);
  } else if (card.kind === 'guard') {
    log(state, `${nameOf(side)} ${verb(side, 'raise')} <b>${card.name}</b> (+${card.power} shield).`);
    gainShield(state, side, card.power, events);
  } else if (card.kind === 'heal') {
    log(state, `${nameOf(side)} ${verb(side, 'cast')} <b>${card.name}</b>, mending ${card.power}.`);
    mend(state, side, card.power, events);
  } else if (card.kind === 'draw') {
    log(state, `${nameOf(side)} ${verb(side, 'play')} <b>${card.name}</b> and ${verb(side, 'draw')} ${card.power}.`);
    drawCards(state, side, card.power, events);
  } else if (card.kind === 'drain') {
    log(state, `${nameOf(side)} ${verb(side, 'play')} <b>${card.name}</b>: drain ${card.power}.`);
    dealDamage(state, foeSide, card.power, events, side);
    if (!state.winner) mend(state, side, card.power, events);
  } else if (card.kind === 'poison') {
    const stacks = POISON_AMOUNT[card.id] || 2;
    log(state, `${nameOf(side)} ${verb(side, 'play')} <b>${card.name}</b>: ${card.power} damage, ${stacks} poison.`);
    dealDamage(state, foeSide, card.power, events, side);
    if (!state.winner) {
      state[foeSide].poison += stacks;
      events.push({ type: 'poison', side: foeSide, amount: stacks });
    }
  } else if (card.kind === 'surge') {
    log(state, `${nameOf(side)} ${verb(side, 'spend')} a <b>${card.name}</b> (+1 energy).`);
    me.energy += 1;
    events.push({ type: 'surge', side });
  }
  if (BONUS_DRAW[card.id] && !state.winner) drawCards(state, side, BONUS_DRAW[card.id], events);

  me.suitsPlayed[card.suit] = (me.suitsPlayed[card.suit] || 0) + 1;
  if (!state.winner && me.suitsPlayed[card.suit] === 2 && !me.resonated.includes(card.suit)) {
    me.resonated.push(card.suit);
    triggerResonance(state, side, card.suit, events);
  }
  checkEnd(state);
  return events;
}

// Start of a side's turn: poison ticks, energy refills, one card drawn.
export function beginTurn(state, side) {
  const events = [];
  const d = state[side];
  d.suitsPlayed = {};
  d.resonated = [];
  if (d.poison > 0) {
    const tick = d.poison;
    d.poison = Math.max(0, d.poison - 1);
    log(state, `Poison bites ${side === 'player' ? 'you' : 'the Regent'} for ${tick}.`);
    dealDamage(state, side, tick, events, other(side));
    if (state.winner) return events;
  }
  d.maxEnergy = energyForRound(state.round);
  d.energy = d.maxEnergy;
  drawCards(state, side, 1, events);
  return events;
}

export function endPlayerTurn(state) {
  if (state.winner) return [];
  state.phase = 'foe';
  log(state, 'You lower your hand. <b>The Regent answers.</b>');
  return beginTurn(state, 'foe');
}

export function endFoeTurn(state) {
  if (state.winner) return [];
  state.round++;
  state.phase = 'player';
  log(state, `Round ${state.round}. <b>Your move.</b>`);
  return beginTurn(state, 'player');
}

// ---- The Ashen Regent's brain ---------------------------------------------
// Scores every affordable card; difficulty bends how greedy and how farsighted
// the pick is. The intent line reads the same scoring, so it never lies.
function cardValue(state, card) {
  const foe = state.foe;
  const player = state.player;
  const lethal = (card.kind === 'strike' || card.kind === 'drain' || card.kind === 'poison')
    && card.power >= player.hp + player.shield;
  if (lethal) return 1000;
  let v = 0;
  if (card.kind === 'strike') v = card.power * 2.1;
  else if (card.kind === 'drain') v = card.power * 3.2;
  else if (card.kind === 'poison') v = card.power * 2 + (POISON_AMOUNT[card.id] || 2) * 2.4;
  else if (card.kind === 'guard') v = card.power * (foe.hp < 14 ? 1.5 : 0.9);
  else if (card.kind === 'heal') v = Math.min(card.power, foe.maxHp - foe.hp) * (foe.hp < 14 ? 2.4 : 0.7);
  else if (card.kind === 'draw') v = card.power * 2.6;
  else if (card.kind === 'surge') v = 3.4;
  if (foe.suitsPlayed[card.suit] === 1) v += 4.5; // completes a Resonance
  if (state.difficulty === 'archon' && card.kind === 'heal' && foe.hp > 20) v -= 6;
  return v - card.cost * 0.6;
}

export function aiChoose(state) {
  const foe = state.foe;
  const options = foe.hand
    .map((id, index) => ({ index, card: cardById(id) }))
    .filter(({ card }) => card.cost <= foe.energy);
  if (!options.length) return -1;
  for (const o of options) o.value = cardValue(state, o.card);
  options.sort((a, b) => b.value - a.value);
  if (state.difficulty === 'novice' && options.length > 1 && state.rng() < 0.45) {
    return options[Math.floor(state.rng() * options.length)].index;
  }
  // A sane duellist stops rather than waste a heal at full life.
  if (options[0].value < 1.2) return -1;
  return options[0].index;
}

export function foeIntent(state) {
  const foe = state.foe;
  const affordable = foe.hand.map(cardById).filter((c) => c.cost <= foe.energy);
  if (!affordable.length) return 'Intent: Gathering strength';
  const best = affordable.sort((a, b) => cardValue(state, b) - cardValue(state, a))[0];
  const word = { strike: 'Attack', drain: 'Drain', poison: 'Poison', guard: 'Guard', heal: 'Mend', draw: 'Scheme', surge: 'Scheme' }[best.kind];
  const pair = foe.hand.filter((id) => cardById(id).suit === best.suit).length >= 2;
  return `Intent: ${word}${pair ? ' · Resonance threatened' : ''}`;
}

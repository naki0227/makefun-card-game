// Rendering: turns engine state into the table you see. Cards are DOM, so
// hover lift, fan rotation and the deal animation are plain CSS transitions.
import { SUITS, SUIT_SIGILS, cardById } from './cards.js';
import { foeIntent } from './engine.js';

const $ = (id) => document.getElementById(id);
const POWER_CLASS = { guard: 'guard', heal: 'heal', draw: 'utility', surge: 'utility' };

export function cardElement(card, { keyHint = null, affordable = true } = {}) {
  const el = document.createElement('div');
  el.className = `card ${card.suit}${affordable ? '' : ' unaffordable'}`;
  el.title = `${card.name} — ${card.text} ${SUITS[card.suit].resonance}.`;
  el.innerHTML = `
    <span class="cost">${card.cost}</span>
    ${keyHint ? `<span class="key">${keyHint}</span>` : ''}
    <div class="suit-band">${SUIT_SIGILS[card.suit]}</div>
    <h3>${card.name}</h3>
    <div class="kind">${SUITS[card.suit].label} · ${card.kind}</div>
    <p class="text">${card.text}</p>
    <span class="power ${POWER_CLASS[card.kind] || ''}">${card.power}</span>`;
  return el;
}

function statusChips(d) {
  const chips = [];
  if (d.shield > 0) chips.push(`<span class="chip shield">Shield ${d.shield}</span>`);
  if (d.poison > 0) chips.push(`<span class="chip poison">Poison ${d.poison}</span>`);
  if (!chips.length) chips.push('<span class="chip none">No shield · no poison</span>');
  return chips.join('');
}

function renderDuelist(prefix, d) {
  $(`${prefix}-hp-fill`).style.width = `${(d.hp / d.maxHp) * 100}%`;
  $(`${prefix}-hp-text`).textContent = `${d.hp} / ${d.maxHp} life`;
  $(`${prefix}-status`).innerHTML = statusChips(d);
  $(`${prefix}-deck-count`).textContent = `Deck ${d.deck.length} · Discard ${d.discard.length}`;
}

export function render(state, onPlayCard) {
  $('round-banner').textContent = state.winner
    ? (state.winner === 'player' ? 'Victory' : 'Defeat')
    : `Round ${state.round} · ${state.phase === 'player' ? 'Your turn' : "Regent's turn"}`;
  renderDuelist('foe', state.foe);
  renderDuelist('player', state.player);
  $('foe-intent').textContent = foeIntent(state);
  $('score').textContent = `Score ${state.score}`;

  const foeHand = $('foe-hand');
  foeHand.innerHTML = '';
  state.foe.hand.forEach(() => {
    const back = document.createElement('div');
    back.className = 'card back-face';
    foeHand.appendChild(back);
  });

  const played = $('played-zone');
  played.innerHTML = '';
  if (!state.played.length) {
    played.innerHTML = '<div class="played-by">THE TABLE AWAITS THE FIRST CARD</div>';
  }
  for (const { card, by } of state.played) {
    const wrap = document.createElement('div');
    wrap.appendChild(cardElement(card));
    const label = document.createElement('div');
    label.className = 'played-by';
    label.textContent = by === 'player' ? 'YOU PLAYED' : 'REGENT PLAYED';
    wrap.appendChild(label);
    played.appendChild(wrap);
  }

  $('turn-banner').textContent = state.winner
    ? (state.winner === 'player' ? 'The Ashen Regent falls' : 'The table goes dark')
    : state.phase === 'player' ? 'Your turn — play your cards' : 'The Regent is playing…';

  document.querySelectorAll('.res-pip').forEach((pip) => {
    const suit = pip.dataset.suit;
    const lit = state.phase === 'player'
      ? (state.player.suitsPlayed[suit] || 0) >= 1
      : (state.foe.suitsPlayed[suit] || 0) >= 1;
    pip.classList.toggle('lit', lit);
  });
  const primed = Object.entries(state.player.suitsPlayed).find(([, n]) => n === 1);
  $('res-text').textContent = state.phase === 'player' && primed
    ? `one more ${SUITS[primed[0]].label} card ignites Resonance`
    : 'two of a suit ignites a bonus';

  $('log').innerHTML = state.log.map((e) => `<li class="${e.cls}">${e.html}</li>`).join('');

  const energy = $('energy');
  energy.innerHTML = '';
  const gems = Math.max(state.player.maxEnergy, state.player.energy);
  for (let i = 0; i < gems; i++) {
    const gem = document.createElement('span');
    gem.className = `gem${i < state.player.energy ? ' full' : ''}`;
    energy.appendChild(gem);
  }
  energy.title = `Energy ${state.player.energy} of ${state.player.maxEnergy}`;

  $('btn-end').disabled = state.phase !== 'player' || !!state.winner;

  const hand = $('player-hand');
  hand.innerHTML = '';
  const n = state.player.hand.length;
  state.player.hand.forEach((id, index) => {
    const card = cardById(id);
    const el = cardElement(card, {
      keyHint: index + 1,
      affordable: card.cost <= state.player.energy && state.phase === 'player' && !state.winner,
    });
    const tilt = n > 1 ? (index - (n - 1) / 2) * 3.6 : 0;
    const lift = n > 1 ? Math.abs(index - (n - 1) / 2) * 5 : 0;
    el.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
    el.addEventListener('click', () => onPlayCard(index));
    hand.appendChild(el);
  });
}

// Floating combat numbers over the duelist they hit.
export function floatText(side, text, cls) {
  const zone = $(side === 'player' ? 'player-zone' : 'foe-zone');
  const rect = zone.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${rect.left + 210 + Math.random() * 60}px`;
  el.style.top = `${rect.top + rect.height / 2}px`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1200);
  if (cls === 'dmg') {
    zone.classList.remove('shake');
    void zone.offsetWidth;
    zone.classList.add('shake');
  }
}

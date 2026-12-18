// Emberfall Duels — boot, input, overlays and the Regent's turn choreography.
import { SUITS, SUIT_SIGILS, cardById } from './cards.js';
import { createDuel, playFromHand, endPlayerTurn, endFoeTurn, aiChoose, log } from './engine.js';
import { render, floatText } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let difficulty = 'adept';
let state = null;
let busy = false;

const RULES_HTML = `
  <p>Reduce <b>Vesskar, the Ashen Regent</b> to 0 life before he does the same to you.
  Each turn your energy refills and grows; click cards to play them, then end your turn.</p>
  <div class="rule-grid">
    <span><span class="dot" style="background:${SUITS.ember.color}"></span><b>Ember</b> burns — Resonance scorches for 3.</span>
    <span><span class="dot" style="background:${SUITS.tide.color}"></span><b>Tide</b> shields &amp; draws — Resonance draws.</span>
    <span><span class="dot" style="background:${SUITS.thorn.color}"></span><b>Thorn</b> poisons &amp; drains — Resonance mends 3.</span>
    <span><span class="dot" style="background:${SUITS.gilt.color}"></span><b>Gilt</b> accelerates — Resonance grants energy.</span>
  </div>
  <p><b>Resonance:</b> the second card of one suit you play in a turn ignites its bonus.
  Shield absorbs damage, poison ticks at turn start, and the Regent's <b>Intent</b> line
  always tells the truth — plan around it.</p>`;

function showOverlay({ title, sub, body, startLabel, showDifficulty }) {
  $('overlay-title').textContent = title;
  $('overlay-sub').textContent = sub;
  $('overlay-body').innerHTML = body;
  $('btn-start').textContent = startLabel;
  $('difficulty').style.display = showDifficulty ? 'flex' : 'none';
  $('overlay-suits').innerHTML = Object.entries(SUIT_SIGILS)
    .map(([suit, svg]) => `<span style="color:${SUITS[suit].color}">${svg.replace('<svg', `<svg fill="${SUITS[suit].color}"`)}</span>`)
    .join('');
  $('overlay').hidden = false;
}
const hideOverlay = () => { $('overlay').hidden = true; };

function showTitle() {
  showOverlay({
    title: 'Emberfall Duels',
    sub: 'Four suits. One table. Outplay the Ashen Regent.',
    body: RULES_HTML,
    startLabel: 'Begin the duel',
    showDifficulty: true,
  });
}

function showEnd() {
  const won = state.winner === 'player';
  const stats = `
    <div class="final-stats">
      <div><div class="num">${state.score}</div><div class="lab">Score</div></div>
      <div><div class="num">${state.round}</div><div class="lab">Rounds</div></div>
      <div><div class="num">${state.stats.damageDealt}</div><div class="lab">Damage dealt</div></div>
      <div><div class="num">${state.stats.resonances}</div><div class="lab">Resonances</div></div>
    </div>`;
  showOverlay({
    title: won ? 'Victory at Emberfall' : 'Defeat — the Ash Prevails',
    sub: won
      ? `The Regent's crown hits the felt. You stand at ${state.player.hp} life.`
      : 'Your cards scatter. The Regent gathers them, smiling.',
    body: stats + `<p style="text-align:center">${won
      ? 'Try Archon, or win faster for a higher score.'
      : 'Watch the Intent line, pair your suits, and shield before his big turns.'}</p>`,
    startLabel: 'Duel again',
    showDifficulty: true,
  });
  (won ? sfx.win : sfx.lose)();
}

function announce(events) {
  for (const e of events) {
    if (e.type === 'damage' && e.amount > 0) {
      floatText(e.side, e.absorbed >= e.amount ? `Blocked ${e.amount}` : `-${e.lost}`, 'dmg');
      sfx.strike();
    } else if (e.type === 'heal' && e.amount > 0) { floatText(e.side, `+${e.amount}`, 'heal'); sfx.heal(); }
    else if (e.type === 'shield') { floatText(e.side, `Shield +${e.amount}`, 'shield'); sfx.guard(); }
    else if (e.type === 'poison') { floatText(e.side, `Poison +${e.amount}`, 'heal'); sfx.poison(); }
    else if (e.type === 'resonance') { floatText(e.side, 'RESONANCE', 'res'); sfx.resonance(); }
    else if (e.type === 'draw') sfx.draw();
    else if (e.type === 'play') sfx.play();
  }
}

const draw = () => render(state, playCard);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function playCard(index) {
  if (busy || !state || state.phase !== 'player' || state.winner) return;
  const events = playFromHand(state, 'player', index);
  if (!events) { $('hint').textContent = 'Not enough energy for that card — end your turn or play a cheaper one.'; return; }
  $('hint').textContent = 'Click a card (or press 1–7) to play it. Match two cards of one suit in a turn for Resonance.';
  announce(events);
  draw();
  if (state.winner) setTimeout(showEnd, 900);
}

async function endTurn() {
  if (busy || !state || state.phase !== 'player' || state.winner) return;
  busy = true;
  announce(endPlayerTurn(state));
  draw();
  await wait(650);
  // The Regent plays one card at a time so every choice can be read.
  while (!state.winner) {
    const index = aiChoose(state);
    if (index < 0) break;
    const events = playFromHand(state, 'foe', index);
    if (!events) break;
    announce(events);
    draw();
    await wait(780);
  }
  if (!state.winner) {
    announce(endFoeTurn(state));
    draw();
  }
  busy = false;
  if (state.winner) setTimeout(showEnd, 900);
}

function newGame(seed = Math.floor(Math.random() * 1e9)) {
  state = createDuel({ difficulty, seed });
  busy = false;
  hideOverlay();
  draw();
}

// A hand-arranged mid-duel tableau, used for the entry screenshots (?shot=…).
// Every element is a real game state the engine itself produces in play.
function tableau(kind) {
  difficulty = 'adept';
  state = createDuel({ difficulty, seed: 7 });
  state.round = 4;
  Object.assign(state.player, {
    hp: 24, shield: 5, poison: 0, energy: 4, maxEnergy: 4,
    hand: ['flame-lance', 'foam-ward', 'sapping-roots', 'sunbrand', 'kindle'],
    suitsPlayed: { ember: 1 }, resonated: [],
  });
  Object.assign(state.foe, {
    hp: 19, shield: 3, poison: 2, energy: 4, maxEnergy: 4,
    hand: ['pyre-nova', 'breakwater', 'nightshade', 'gilded-coin', 'moonwell'],
  });
  state.player.deck = state.player.deck.slice(0, 14);
  state.foe.deck = state.foe.deck.slice(0, 13);
  state.played = [
    { card: cardById('nightshade'), by: 'foe' },
    { card: cardById('cinder-jab'), by: 'player' },
  ];
  state.score = 340;
  state.stats = { damageDealt: 14, resonances: 2, cardsPlayed: 9 };
  state.log = [];
  log(state, 'The Regent plays <b>Nightshade</b>: 4 damage, 3 poison.');
  log(state, '<b>Tide Resonance!</b> The Regent draws a card.', 'res');
  log(state, 'You play <b>Cinder Jab</b> for 3. One more Ember ignites Resonance.');
  if (kind === 'victory') {
    state.foe.hp = 0; state.winner = 'player'; state.phase = 'over'; state.score = 1240;
    state.stats = { damageDealt: 31, resonances: 4, cardsPlayed: 17 };
    state.round = 7;
  }
  if (kind === 'defeat') {
    state.player.hp = 0; state.winner = 'foe'; state.phase = 'over'; state.score = 290;
    state.round = 8;
  }
  draw();
  if (kind === 'victory' || kind === 'defeat') showEnd();
}

function boot() {
  $('btn-end').addEventListener('click', endTurn);
  $('btn-start').addEventListener('click', () => newGame());
  $('btn-restart').addEventListener('click', () => { newGame(); });
  $('btn-rules').addEventListener('click', showTitle);
  $('btn-sound').addEventListener('click', (e) => {
    setMuted(!isMuted());
    e.currentTarget.textContent = isMuted() ? 'Sound off' : 'Sound on';
    e.currentTarget.setAttribute('aria-pressed', String(!isMuted()));
  });
  $('difficulty').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-diff]');
    if (!btn) return;
    difficulty = btn.dataset.diff;
    document.querySelectorAll('#difficulty button').forEach((b) => b.classList.toggle('chosen', b === btn));
  });
  document.addEventListener('keydown', (e) => {
    if (!$('overlay').hidden) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); newGame(); }
      return;
    }
    if (e.key >= '1' && e.key <= '7') playCard(Number(e.key) - 1);
    else if (e.key === ' ') { e.preventDefault(); endTurn(); }
    else if (e.key === 'r' || e.key === 'R') newGame();
    else if (e.key === 'm' || e.key === 'M') $('btn-sound').click();
  });

  const shot = params.get('shot');
  if (shot === 'battle' || shot === 'victory' || shot === 'defeat') tableau(shot);
  else {
    state = createDuel({ difficulty, seed: 7 });
    draw();
    showTitle();
  }
}

boot();

// Butterfly Space Rescue — Atomic App Bundle (compiled from src/*.js)

(function () {

"use strict";

// --- cards.js ---
// Butterfly Space Rescue — Official 50-Card Deck Catalog
// Generated from the master files in Google Drive.
const SPECIES_INFO = {
  chrysalis_shamans: {
    id: 'chrysalis_shamans',
    name: 'Chrysalis Shamans',
    shortName: 'Shamans',
    accent: '#22d3ee',
    shortEffect: 'Pick 1 card from the Deck face-down; add it to hand next turn instead of drawing (stacks).',
    effectText: 'Pick 1 card from the Deck and place it face down. Next turn, add that card to your hand instead of drawing a card for your turn. (This effect may be stacked)',
  },
  moon_explorers: {
    id: 'moon_explorers',
    name: 'Moon Explorers',
    shortName: 'Explorers',
    accent: '#60a5fa',
    shortEffect: 'Draw 2 cards.',
    effectText: 'Draw 2 cards',
  },
  quantum_butterflies: {
    id: 'quantum_butterflies',
    name: 'Quantum Butterflies',
    shortName: 'Quantum',
    accent: '#f472b6',
    shortEffect: 'All players discard their hands and draw 5 new cards.',
    effectText: 'All players discard their hands and draw 5 new cards',
  },
  cocoon_guardians: {
    id: 'cocoon_guardians',
    name: 'Guardians of the Cocoon Kingdom',
    shortName: 'Guardians',
    accent: '#fbbf24',
    shortEffect: 'May return 1 Alien Species card from any Planet to its owner\'s hand.',
    effectText: 'You may return 1 Alien Species card to its players hand',
  },
  caterpillar_queens: {
    id: 'caterpillar_queens',
    name: 'Caterpillar Queens',
    shortName: 'Queens',
    accent: '#34d399',
    shortEffect: 'Add 1 Spaceship from Deck to your Planet (ignore its effect). No other Spaceship this turn.',
    effectText: 'Add 1 Spaceship card from the Deck to your Planet. Ignore that cards effect. Place it into the Discard pile after 3 turns. You may not play another Spaceship card this turn.',
  },
  crystal_moths: {
    id: 'crystal_moths',
    name: 'Crystal Moths',
    shortName: 'Crystal Moths',
    accent: '#38bdf8',
    shortEffect: 'May: discard 1 -> opponents discard 2; OR discard 2 -> destroy 1 card on an opponent\'s Planet.',
    effectText: 'You may select 1 effect: -Discard 1 card, then your opponent(s) Discards 2 cards or -Discard 2 cards, then Destroy 1 card on an opponent\'s Planet',
  },
};
const HAZARD_INFO = {
  asteroid_field: {
    id: 'asteroid_field',
    name: 'Asteroid Field',
    accent: '#fb7185',
    shortEffect: 'Destroy 1 Spaceship card on any Planet.',
    effectText: 'Destroy 1 Spaceship card',
  },
  meteor_shower: {
    id: 'meteor_shower',
    name: 'Meteor Shower',
    accent: '#f97316',
    shortEffect: 'Destroy all opponent Spaceship cards.',
    effectText: 'Destroy all opponent Spaceship cards',
  },
  alien_crisis: {
    id: 'alien_crisis',
    name: 'Alien Crisis',
    accent: '#ef4444',
    shortEffect: 'Destroy all opponent Alien Species cards.',
    effectText: 'Destroy all opponent Alien Species cards',
  },
  alien_abduction: {
    id: 'alien_abduction',
    name: 'Alien Abduction',
    accent: '#ec4899',
    shortEffect: 'Take control of 1 opponent\'s Alien Species card and move it to your Planet.',
    effectText: 'Select one of your opponents Alien Species cards and take control of it. Move it to your Planet.',
  },
};
const SPACESHIP_INFO = {
  id: 'spaceship',
  name: 'Butterfly Shuttle',
  accent: '#f59e0b',
  shortEffect: 'Add 1 Alien Species from Deck to your Planet (effect activates). Destroyed after 3 turns.',
  effectText: 'Add 1 Alien Species card from the Deck to your Planet. That cards effects (if any) activate as normal. Destroy this Spaceship card after 3 turns.',
};

const SPECIES_ORDER = [
  'chrysalis_shamans',
  'moon_explorers',
  'quantum_butterflies',
  'cocoon_guardians',
  'caterpillar_queens',
  'crystal_moths',
];

const HAZARD_SLOTS = [
  'asteroid_field',
  'asteroid_field',
  'asteroid_field',
  'asteroid_field',
  'meteor_shower',
  'alien_crisis',
  'alien_abduction',
  'alien_abduction',
  'alien_abduction',
  'alien_abduction',
];
function createOfficialDeck() {
  const deck = [];

  // 30 Alien Species cards (6 species x 5 unique-art cards)
  let alienNum = 1;
  for (const speciesId of SPECIES_ORDER) {
    const info = SPECIES_INFO[speciesId];
    for (let v = 1; v <= 5; v++) {
      const padded = String(alienNum).padStart(2, '0');
      deck.push({
        uid: `alien-${padded}`,
        type: 'alien',
        speciesId,
        name: info.name,
        shortName: info.shortName,
        variant: v,
        accent: info.accent,
        shortEffect: info.shortEffect,
        effectText: info.effectText,
        imageKey: `alien-${padded}`,
        image: `assets/cards/alien-${padded}.webp`,
      });
      alienNum++;
    }
  }

  // 10 Butterfly Shuttle Spaceship cards
  for (let i = 1; i <= 10; i++) {
    const padded = String(i).padStart(2, '0');
    deck.push({
      uid: `shuttle-${padded}`,
      type: 'spaceship',
      speciesId: 'spaceship',
      name: SPACESHIP_INFO.name,
      shortName: 'Shuttle',
      variant: i,
      accent: SPACESHIP_INFO.accent,
      shortEffect: SPACESHIP_INFO.shortEffect,
      effectText: SPACESHIP_INFO.effectText,
      imageKey: `shuttle-${padded}`,
      image: `assets/cards/shuttle-${padded}.webp`,
    });
  }

  // 10 Hazard cards
  for (let i = 1; i <= 10; i++) {
    const padded = String(i).padStart(2, '0');
    const hazardId = HAZARD_SLOTS[i - 1];
    const info = HAZARD_INFO[hazardId];
    deck.push({
      uid: `hazard-${padded}`,
      type: 'hazard',
      hazardId,
      name: info.name,
      shortName: info.name,
      variant: i,
      accent: info.accent,
      shortEffect: info.shortEffect,
      effectText: info.effectText,
      imageKey: `hazard-${padded}`,
      image: `assets/cards/hazard-${padded}.webp`,
    });
  }

  return deck;
}
function resolveCardImage(imageKeyOrPath) {
  if (typeof window !== 'undefined' && window.__BSR_ASSETS__) {
    if (window.__BSR_ASSETS__[imageKeyOrPath]) {
      return window.__BSR_ASSETS__[imageKeyOrPath];
    }
  }
  if (imageKeyOrPath === 'card-back') return 'assets/cards/card-back.webp';
  if (imageKeyOrPath === 'cover') return 'assets/cards/cover.webp';
  if (imageKeyOrPath.startsWith('assets/')) return imageKeyOrPath;
  return `assets/cards/${imageKeyOrPath}.webp`;
}


// --- engine.js ---
// Butterfly Space Rescue — Official Rules Engine
// Pure state machine (zero DOM dependencies, fully deterministic & unit-testable).

const AI_PROFILES = [
  { name: 'Captain Nova', badge: 'NV', color: '#22d3ee', tagline: 'Calm navigator' },
  { name: 'Commander Orion', badge: 'OR', color: '#f59e0b', tagline: 'Bold tactician' },
  { name: 'Pilot Lyra', badge: 'LY', color: '#f472b6', tagline: 'Swift collector' },
  { name: 'Scout Vega', badge: 'VG', color: '#34d399', tagline: 'Hazard specialist' },
];

function createRng(seed) {
  let s = (seed >>> 0) || Math.floor(Math.random() * 0xffffffff) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffleArray(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function createGame(options = {}) {
  const playerCount = Math.min(5, Math.max(2, Number(options.playerCount ?? 3)));
  const winTarget = Math.min(5, Math.max(3, Number(options.winTarget ?? 3)));
  const aiDifficulty = options.aiDifficulty === 'casual' ? 'casual' : 'tactical';
  const firstPlayerMode = options.firstPlayer === 'random' ? 'random' : 'human';
  const seed = options.seed ?? ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
  const rng = createRng(seed);

  const deck = shuffleArray(createOfficialDeck(), rng);

  const players = [
    {
      index: 0,
      id: 'player-0',
      name: options.humanName || 'You',
      badge: 'YOU',
      color: '#38bdf8',
      tagline: 'Mission Commander',
      isHuman: true,
      hand: [],
      planetAliens: [],
      planetSpaceships: [], // [{ card, turnsRemaining: 3 }]
      stashedCards: [],     // Chrysalis Shamans face-down cards queued for next turn draw
    },
  ];

  for (let i = 1; i < playerCount; i++) {
    const profile = AI_PROFILES[(i - 1) % AI_PROFILES.length];
    players.push({
      index: i,
      id: `player-${i}`,
      name: profile.name,
      badge: profile.badge,
      color: profile.color,
      tagline: profile.tagline,
      isHuman: false,
      hand: [],
      planetAliens: [],
      planetSpaceships: [],
      stashedCards: [],
    });
  }

  // Official Setup: Deal 5 cards to each player
  for (let round = 0; round < 5; round++) {
    for (const p of players) {
      p.hand.push(deck.pop());
    }
  }

  const firstPlayerIndex = firstPlayerMode === 'random' ? Math.floor(rng() * playerCount) : 0;

  const state = {
    config: {
      playerCount,
      winTarget,
      aiDifficulty,
      firstPlayer: firstPlayerMode,
      seed,
    },
    _rng: rng,
    deck,
    discard: [],
    players,
    currentPlayerIndex: firstPlayerIndex,
    turnNumber: 1,
    phase: 'DRAW', // 'DRAW' | 'ACTION' | 'RESOLVING_CHOICE' | 'GAME_OVER'
    turnState: {
      aliensPlayedThisTurn: 0,
      spaceshipsPlayedThisTurn: 0,
      spaceshipLockedThisTurn: false,
    },
    choiceQueue: [],
    pendingChoice: null,
    winnerIndex: null,
    winningSpecies: null,
    lastEvent: null,
    log: [],
    stats: {
      cardsDrawn: 0,
      aliensPlayed: 0,
      spaceshipsPlayed: 0,
      hazardsPlayed: 0,
      reshuffles: 0,
    },
  };

  const firstName = players[firstPlayerIndex].name;
  pushLog(
    state,
    'system',
    `Mission launched! ${playerCount} explorers competing for ${winTarget} matching Alien Species + a Spaceship. ${firstName} ${players[firstPlayerIndex].isHuman ? 'go' : 'goes'} first.`
  );

  return state;
}
function countTotalCards(state) {
  let total = state.deck.length + state.discard.length;
  for (const p of state.players) {
    total += p.hand.length + p.planetAliens.length + p.planetSpaceships.length + p.stashedCards.length;
  }
  return total;
}
function getSpeciesCounts(player) {
  const counts = {};
  for (const c of player.planetAliens) {
    counts[c.speciesId] = (counts[c.speciesId] || 0) + 1;
  }
  return counts;
}
function getBestSpeciesProgress(player) {
  const counts = getSpeciesCounts(player);
  let bestSpecies = null;
  let bestCount = 0;
  for (const [speciesId, count] of Object.entries(counts)) {
    if (count > bestCount) {
      bestCount = count;
      bestSpecies = speciesId;
    }
  }
  return { speciesId: bestSpecies, count: bestCount, counts };
}
function checkPlayerWin(player, winTarget) {
  if (player.planetSpaceships.length < 1) return null;
  const counts = getSpeciesCounts(player);
  for (const [speciesId, count] of Object.entries(counts)) {
    if (count >= winTarget) {
      return speciesId;
    }
  }
  return null;
}

function poss(player) {
  return player.isHuman ? 'Your' : player.name + "'s";
}

function possLower(player) {
  return player.isHuman ? 'your' : player.name + "'s";
}
function pushLog(state, kind, text, card = null, actorIndex = null) {
  const entry = {
    id: state.log.length + 1,
    turn: state.turnNumber,
    kind, // 'system' | 'draw' | 'alien' | 'spaceship' | 'hazard' | 'effect' | 'discard' | 'win'
    text,
    cardUid: card ? card.uid : null,
    cardName: card ? card.name : null,
    cardImageKey: card ? card.imageKey : null,
    actorIndex,
  };
  state.log.push(entry);
  state.lastEvent = entry;
  return entry;
}

function ensureDeckHasCards(state) {
  if (state.deck.length === 0 && state.discard.length > 0) {
    state.deck.push(...state.discard.splice(0));
    shuffleArray(state.deck, state._rng);
    state.stats.reshuffles += 1;
    pushLog(state, 'system', `Draw Pile ran dry — reshuffled ${state.deck.length} Discard cards into a fresh Draw Pile.`);
  }
  return state.deck.length > 0;
}

function drawCards(state, playerIndex, count) {
  const player = state.players[playerIndex];
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (!ensureDeckHasCards(state)) break;
    const card = state.deck.pop();
    player.hand.push(card);
    drawn.push(card);
    state.stats.cardsDrawn += 1;
  }
  return drawn;
}

function advanceChoiceQueue(state) {
  if (state.choiceQueue.length > 0) {
    state.pendingChoice = state.choiceQueue.shift();
    state.phase = 'RESOLVING_CHOICE';
  } else {
    state.pendingChoice = null;
    if (state.phase !== 'GAME_OVER') {
      state.phase = 'ACTION';
    }
  }
}

function enqueueChoice(state, choice, front = false) {
  if (front) {
    state.choiceQueue.unshift(choice);
  } else {
    state.choiceQueue.push(choice);
  }
}
function performDrawStep(state) {
  if (state.phase !== 'DRAW') {
    return { ok: false, reason: 'Not in DRAW phase.' };
  }
  const player = state.players[state.currentPlayerIndex];

  // Chrysalis Shamans rule: add stashed face-down card(s) to hand instead of drawing
  if (player.stashedCards.length > 0) {
    const claimed = player.stashedCards.splice(0);
    player.hand.push(...claimed);
    pushLog(
      state,
      'draw',
      `${player.name} claimed ${claimed.length} stashed Chrysalis Vision card${claimed.length > 1 ? 's' : ''} instead of drawing.`,
      null,
      player.index
    );
  } else {
    const drawn = drawCards(state, player.index, 1);
    if (drawn.length > 0) {
      pushLog(state, 'draw', `${player.name} drew 1 card.`, null, player.index);
    } else {
      pushLog(state, 'draw', `${player.name} could not draw (no cards remaining in Deck or Discard).`, null, player.index);
    }
  }

  state.phase = 'ACTION';
  return { ok: true };
}
function getOpponentSpaceships(state, playerIndex) {
  const targets = [];
  for (const p of state.players) {
    if (p.index === playerIndex) continue;
    for (const s of p.planetSpaceships) {
      targets.push({ playerIndex: p.index, card: s.card, turnsRemaining: s.turnsRemaining });
    }
  }
  return targets;
}
function getOpponentAliens(state, playerIndex) {
  const targets = [];
  for (const p of state.players) {
    if (p.index === playerIndex) continue;
    for (const c of p.planetAliens) {
      targets.push({ playerIndex: p.index, card: c });
    }
  }
  return targets;
}
function getAllPlanetAliens(state) {
  const targets = [];
  for (const p of state.players) {
    for (const c of p.planetAliens) {
      targets.push({ playerIndex: p.index, card: c });
    }
  }
  return targets;
}
function getOpponentPlanetCards(state, playerIndex) {
  const targets = [];
  for (const p of state.players) {
    if (p.index === playerIndex) continue;
    for (const c of p.planetAliens) {
      targets.push({ playerIndex: p.index, zone: 'alien', card: c });
    }
    for (const s of p.planetSpaceships) {
      targets.push({ playerIndex: p.index, zone: 'spaceship', card: s.card, turnsRemaining: s.turnsRemaining });
    }
  }
  return targets;
}
function canPlayCard(state, playerIndex, cardUid) {
  if (state.phase !== 'ACTION' || state.pendingChoice) {
    return { playable: false, reason: state.phase === 'DRAW' ? 'Draw a card first.' : 'Resolve current effect first.' };
  }
  if (state.currentPlayerIndex !== playerIndex) {
    return { playable: false, reason: 'Wait for your turn.' };
  }
  const player = state.players[playerIndex];
  const card = player.hand.find((c) => c.uid === cardUid);
  if (!card) {
    return { playable: false, reason: 'Card not in hand.' };
  }

  if (card.type === 'alien') {
    if (state.turnState.aliensPlayedThisTurn >= 1) {
      return { playable: false, reason: 'You already played 1 Alien Species card this turn.' };
    }
    return { playable: true, reason: '' };
  }

  if (card.type === 'spaceship') {
    if (state.turnState.spaceshipLockedThisTurn) {
      return { playable: false, reason: 'Caterpillar Queens prevents playing another Spaceship this turn.' };
    }
    if (state.turnState.spaceshipsPlayedThisTurn >= 1) {
      return { playable: false, reason: 'You already played 1 Spaceship card this turn.' };
    }
    return { playable: true, reason: '' };
  }

  if (card.type === 'hazard') {
    // Hazards have no per-turn limit, only target availability checks
    if (card.hazardId === 'asteroid_field') {
      const oppShips = getOpponentSpaceships(state, playerIndex);
      if (oppShips.length === 0) {
        return { playable: false, reason: 'No opponent Spaceships on any Planet to destroy.' };
      }
      return { playable: true, reason: '' };
    }
    if (card.hazardId === 'meteor_shower') {
      const oppShips = getOpponentSpaceships(state, playerIndex);
      if (oppShips.length === 0) {
        return { playable: false, reason: 'No opponent Spaceships on any Planet to destroy.' };
      }
      return { playable: true, reason: '' };
    }
    if (card.hazardId === 'alien_crisis') {
      const oppAliens = getOpponentAliens(state, playerIndex);
      if (oppAliens.length === 0) {
        return { playable: false, reason: 'No opponent Alien Species on any Planet to destroy.' };
      }
      return { playable: true, reason: '' };
    }
    if (card.hazardId === 'alien_abduction') {
      const oppAliens = getOpponentAliens(state, playerIndex);
      if (oppAliens.length === 0) {
        return { playable: false, reason: 'No opponent Alien Species on any Planet to abduct.' };
      }
      return { playable: true, reason: '' };
    }
  }

  return { playable: false, reason: 'Cannot play this card.' };
}

function triggerAlienEffect(state, playerIndex, card) {
  const player = state.players[playerIndex];

  switch (card.speciesId) {
    case 'chrysalis_shamans': {
      if (!ensureDeckHasCards(state)) {
        pushLog(state, 'effect', `${poss(player)} Chrysalis Shamans found no cards in the Deck.`, card, playerIndex);
        return;
      }
      enqueueChoice(state, {
        type: 'CHRYSALIS_PICK',
        playerIndex,
        sourceCard: card,
        prompt: 'Chrysalis Shamans: Pick 1 card from the Deck to stash face-down for your next turn.',
      }, true);
      return;
    }

    case 'moon_explorers': {
      const drawn = drawCards(state, playerIndex, 2);
      pushLog(
        state,
        'effect',
        `${poss(player)} Moon Explorers activated — drew ${drawn.length} card${drawn.length === 1 ? '' : 's'}!`,
        card,
        playerIndex
      );
      return;
    }

    case 'quantum_butterflies': {
      for (const p of state.players) {
        if (p.hand.length > 0) {
          state.discard.push(...p.hand.splice(0));
        }
      }
      const n = state.players.length;
      for (let offset = 0; offset < n; offset++) {
        const idx = (playerIndex + offset) % n;
        drawCards(state, idx, 5);
      }
      pushLog(
        state,
        'effect',
        `${poss(player)} Quantum Butterflies warped reality — all players discarded their hands and drew 5 new cards!`,
        card,
        playerIndex
      );
      return;
    }

    case 'cocoon_guardians': {
      const allAliens = getAllPlanetAliens(state);
      if (allAliens.length === 0) {
        pushLog(state, 'effect', `${poss(player)} Guardians of the Cocoon Kingdom had no targets.`, card, playerIndex);
        return;
      }
      enqueueChoice(state, {
        type: 'GUARDIAN_RETURN',
        playerIndex,
        sourceCard: card,
        optional: true,
        prompt: 'Guardians of the Cocoon Kingdom: Select 1 Alien Species card on any Planet to return to its owner\'s hand, or Skip.',
      }, true);
      return;
    }

    case 'caterpillar_queens': {
      state.turnState.spaceshipLockedThisTurn = true;
      ensureDeckHasCards(state);
      const shipIdx = state.deck.findIndex((c) => c.type === 'spaceship');
      if (shipIdx !== -1) {
        const [ship] = state.deck.splice(shipIdx, 1);
        shuffleArray(state.deck, state._rng);
        player.planetSpaceships.push({ card: ship, turnsRemaining: 3 });
        pushLog(
          state,
          'effect',
          `${poss(player)} Caterpillar Queens summoned a Butterfly Shuttle from the Deck (effect ignored, 3 turns). No other Spaceship may be played this turn.`,
          ship,
          playerIndex
        );
      } else {
        pushLog(
          state,
          'effect',
          `${poss(player)} Caterpillar Queens searched the Deck, but no Spaceships remain in the Deck. No Spaceship may be played this turn.`,
          card,
          playerIndex
        );
      }
      return;
    }

    case 'crystal_moths': {
      const canMode1 = player.hand.length >= 1;
      const oppPlanetCards = getOpponentPlanetCards(state, playerIndex);
      const canMode2 = player.hand.length >= 2 && oppPlanetCards.length > 0;
      if (!canMode1 && !canMode2) {
        pushLog(
          state,
          'effect',
          `${poss(player)} Crystal Moths had no cards in hand to pay either discard cost.`,
          card,
          playerIndex
        );
        return;
      }
      enqueueChoice(state, {
        type: 'CRYSTAL_MODE',
        playerIndex,
        sourceCard: card,
        canMode1,
        canMode2,
        optional: true,
        prompt: 'Crystal Moths: Choose an optional effect or Skip.',
      }, true);
      return;
    }
  }
}
function playCard(state, playerIndex, cardUid) {
  const check = canPlayCard(state, playerIndex, cardUid);
  if (!check.playable) {
    return { ok: false, reason: check.reason };
  }

  const player = state.players[playerIndex];
  const idx = player.hand.findIndex((c) => c.uid === cardUid);
  const [card] = player.hand.splice(idx, 1);

  if (card.type === 'alien') {
    state.turnState.aliensPlayedThisTurn += 1;
    state.stats.aliensPlayed += 1;
    player.planetAliens.push(card);
    pushLog(state, 'alien', `${player.name} played ${card.name} to ${player.isHuman ? 'your' : 'their'} Planet.`, card, playerIndex);
    triggerAlienEffect(state, playerIndex, card);
    advanceChoiceQueue(state);
    return { ok: true, card };
  }

  if (card.type === 'spaceship') {
    state.turnState.spaceshipsPlayedThisTurn += 1;
    state.stats.spaceshipsPlayed += 1;
    player.planetSpaceships.push({ card, turnsRemaining: 3 });
    pushLog(state, 'spaceship', `${player.name} launched a Butterfly Shuttle (lasts 3 turns).`, card, playerIndex);

    ensureDeckHasCards(state);
    const aliensInDeck = state.deck.filter((c) => c.type === 'alien');
    if (aliensInDeck.length > 0) {
      enqueueChoice(state, {
        type: 'SHUTTLE_PICK_ALIEN',
        playerIndex,
        sourceCard: card,
        prompt: 'Butterfly Shuttle: Pick 1 Alien Species card from the Deck to deploy to your Planet (its effect activates!).',
      }, true);
    } else {
      pushLog(state, 'effect', `No Alien Species cards remain in the Deck for ${poss(player)} Butterfly Shuttle.`, card, playerIndex);
    }
    advanceChoiceQueue(state);
    return { ok: true, card };
  }

  if (card.type === 'hazard') {
    state.stats.hazardsPlayed += 1;
    state.discard.push(card);

    if (card.hazardId === 'meteor_shower') {
      let destroyed = 0;
      for (const opp of state.players) {
        if (opp.index === playerIndex) continue;
        while (opp.planetSpaceships.length > 0) {
          const entry = opp.planetSpaceships.pop();
          state.discard.push(entry.card);
          destroyed++;
        }
      }
      pushLog(
        state,
        'hazard',
        `${player.name} unleashed Meteor Shower — destroyed ${destroyed} opponent Spaceship${destroyed === 1 ? '' : 's'}!`,
        card,
        playerIndex
      );
      advanceChoiceQueue(state);
      return { ok: true, card };
    }

    if (card.hazardId === 'alien_crisis') {
      let destroyed = 0;
      for (const opp of state.players) {
        if (opp.index === playerIndex) continue;
        while (opp.planetAliens.length > 0) {
          state.discard.push(opp.planetAliens.pop());
          destroyed++;
        }
      }
      pushLog(
        state,
        'hazard',
        `${player.name} triggered Alien Crisis — destroyed ${destroyed} opponent Alien Species card${destroyed === 1 ? '' : 's'}!`,
        card,
        playerIndex
      );
      advanceChoiceQueue(state);
      return { ok: true, card };
    }

    if (card.hazardId === 'asteroid_field') {
      pushLog(state, 'hazard', `${player.name} played Asteroid Field — targeting an opponent Spaceship.`, card, playerIndex);
      enqueueChoice(state, {
        type: 'ASTEROID_TARGET',
        playerIndex,
        sourceCard: card,
        prompt: 'Asteroid Field: Select 1 opponent Spaceship card to destroy.',
      }, true);
      advanceChoiceQueue(state);
      return { ok: true, card };
    }

    if (card.hazardId === 'alien_abduction') {
      pushLog(state, 'hazard', `${player.name} played Alien Abduction — selecting an opponent Alien Species to steal.`, card, playerIndex);
      enqueueChoice(state, {
        type: 'ABDUCTION_TARGET',
        playerIndex,
        sourceCard: card,
        prompt: 'Alien Abduction: Select 1 opponent Alien Species card to move to your Planet.',
      }, true);
      advanceChoiceQueue(state);
      return { ok: true, card };
    }
  }

  return { ok: false, reason: 'Unhandled card type.' };
}
function resolvePendingChoice(state, answer) {
  const choice = state.pendingChoice;
  if (!choice) {
    return { ok: false, reason: 'No pending choice.' };
  }

  const actor = state.players[choice.playerIndex];

  switch (choice.type) {
    case 'CHRYSALIS_PICK': {
      const idx = state.deck.findIndex((c) => c.uid === answer.cardUid);
      if (idx === -1) return { ok: false, reason: 'Selected card not in Deck.' };
      const [picked] = state.deck.splice(idx, 1);
      shuffleArray(state.deck, state._rng);
      actor.stashedCards.push(picked);
      pushLog(
        state,
        'effect',
        `${actor.name} stashed 1 secret card face-down with Chrysalis Shamans (stacked: ${actor.stashedCards.length}).`,
        choice.sourceCard,
        actor.index
      );
      advanceChoiceQueue(state);
      return { ok: true };
    }

    case 'SHUTTLE_PICK_ALIEN': {
      const idx = state.deck.findIndex((c) => c.uid === answer.cardUid && c.type === 'alien');
      if (idx === -1) return { ok: false, reason: 'Selected Alien Species not in Deck.' };
      const [alien] = state.deck.splice(idx, 1);
      shuffleArray(state.deck, state._rng);
      actor.planetAliens.push(alien);
      pushLog(
        state,
        'alien',
        `${poss(actor)} Butterfly Shuttle deployed ${alien.name} from the Deck to ${actor.isHuman ? 'your' : 'their'} Planet!`,
        alien,
        actor.index
      );
      // Activate the fetched Alien's effect as normal!
      triggerAlienEffect(state, actor.index, alien);
      advanceChoiceQueue(state);
      return { ok: true };
    }

    case 'GUARDIAN_RETURN': {
      if (answer.skip) {
        pushLog(state, 'effect', `${actor.name} chose not to return any Alien Species card.`, choice.sourceCard, actor.index);
        advanceChoiceQueue(state);
        return { ok: true };
      }
      const targetPlayer = state.players[answer.targetPlayerIndex];
      if (!targetPlayer) return { ok: false, reason: 'Invalid target player.' };
      const idx = targetPlayer.planetAliens.findIndex((c) => c.uid === answer.cardUid);
      if (idx === -1) return { ok: false, reason: 'Target Alien not on that Planet.' };
      const [returned] = targetPlayer.planetAliens.splice(idx, 1);
      targetPlayer.hand.push(returned);
      pushLog(
        state,
        'effect',
        `${poss(actor)} Guardians returned ${possLower(targetPlayer)} ${returned.name} back to ${targetPlayer.isHuman ? 'your' : 'their'} hand.`,
        returned,
        actor.index
      );
      advanceChoiceQueue(state);
      return { ok: true };
    }

    case 'CRYSTAL_MODE': {
      if (answer.mode === 'skip') {
        pushLog(state, 'effect', `${actor.name} skipped Crystal Moths' optional effect.`, choice.sourceCard, actor.index);
        advanceChoiceQueue(state);
        return { ok: true };
      }
      if (answer.mode === 'mode1' && choice.canMode1) {
        enqueueChoice(state, {
          type: 'CRYSTAL_DISCARD_OWN',
          playerIndex: actor.index,
          mode: 'mode1',
          count: 1,
          sourceCard: choice.sourceCard,
          prompt: 'Crystal Moths: Select 1 card from your hand to discard (all opponents will then discard 2).',
        }, true);
        advanceChoiceQueue(state);
        return { ok: true };
      }
      if (answer.mode === 'mode2' && choice.canMode2) {
        enqueueChoice(state, {
          type: 'CRYSTAL_DISCARD_OWN',
          playerIndex: actor.index,
          mode: 'mode2',
          count: 2,
          sourceCard: choice.sourceCard,
          prompt: 'Crystal Moths: Select 2 cards from your hand to discard (you will then destroy 1 card on an opponent\'s Planet).',
        }, true);
        advanceChoiceQueue(state);
        return { ok: true };
      }
      return { ok: false, reason: 'Invalid Crystal Moths mode.' };
    }

    case 'CRYSTAL_DISCARD_OWN': {
      const uids = Array.isArray(answer.cardUids) ? [...new Set(answer.cardUids)] : [];
      if (uids.length !== choice.count) {
        return { ok: false, reason: `Select exactly ${choice.count} card(s) to discard.` };
      }
      for (const uid of uids) {
        if (!actor.hand.some((c) => c.uid === uid)) {
          return { ok: false, reason: 'Selected card not in hand.' };
        }
      }
      const discardedNames = [];
      for (const uid of uids) {
        const idx = actor.hand.findIndex((c) => c.uid === uid);
        const [d] = actor.hand.splice(idx, 1);
        state.discard.push(d);
        discardedNames.push(d.name);
      }

      if (choice.mode === 'mode1') {
        pushLog(
          state,
          'effect',
          `${actor.name} discarded ${discardedNames.join(', ')} for Crystal Moths — all opponents must discard 2 cards!`,
          choice.sourceCard,
          actor.index
        );
        // Queue opponent discards clockwise (auto-discard if <= 2 cards)
        const pendingOppChoices = [];
        const n = state.players.length;
        for (let offset = 1; offset < n; offset++) {
          const oppIdx = (actor.index + offset) % n;
          const opp = state.players[oppIdx];
          if (opp.hand.length === 0) {
            pushLog(state, 'discard', `${opp.name} had no cards left to discard.`, null, oppIdx);
          } else if (opp.hand.length <= 2) {
            const dropped = opp.hand.splice(0);
            state.discard.push(...dropped);
            pushLog(
              state,
              'discard',
              `${opp.name} discarded ${dropped.length} card${dropped.length === 1 ? '' : 's'} (entire hand).`,
              null,
              oppIdx
            );
          } else {
            pendingOppChoices.push({
              type: 'OPPONENT_DISCARD',
              playerIndex: oppIdx,
              count: 2,
              triggeredBy: actor.index,
              sourceCard: choice.sourceCard,
              prompt: `${poss(actor)} Crystal Moths: Select 2 cards from your hand to discard.`,
            });
          }
        }
        // Insert in clockwise order at front of queue
        for (let i = pendingOppChoices.length - 1; i >= 0; i--) {
          enqueueChoice(state, pendingOppChoices[i], true);
        }
      } else {
        pushLog(
          state,
          'effect',
          `${actor.name} discarded 2 cards (${discardedNames.join(', ')}) for Crystal Moths — selecting an opponent Planet card to destroy!`,
          choice.sourceCard,
          actor.index
        );
        const oppCards = getOpponentPlanetCards(state, actor.index);
        if (oppCards.length > 0) {
          enqueueChoice(state, {
            type: 'CRYSTAL_DESTROY_TARGET',
            playerIndex: actor.index,
            sourceCard: choice.sourceCard,
            prompt: 'Crystal Moths: Select 1 card (Alien Species or Spaceship) on an opponent\'s Planet to destroy.',
          }, true);
        }
      }
      advanceChoiceQueue(state);
      return { ok: true };
    }

    case 'OPPONENT_DISCARD': {
      const uids = Array.isArray(answer.cardUids) ? [...new Set(answer.cardUids)] : [];
      const required = Math.min(choice.count, actor.hand.length);
      if (uids.length !== required) {
        return { ok: false, reason: `Select exactly ${required} card(s) to discard.` };
      }
      const names = [];
      for (const uid of uids) {
        const idx = actor.hand.findIndex((c) => c.uid === uid);
        if (idx === -1) return { ok: false, reason: 'Card not in hand.' };
        const [d] = actor.hand.splice(idx, 1);
        state.discard.push(d);
        names.push(d.name);
      }
      pushLog(
        state,
        'discard',
        `${actor.name} discarded ${names.length} card${names.length === 1 ? '' : 's'} (${names.join(', ')}).`,
        null,
        actor.index
      );
      advanceChoiceQueue(state);
      return { ok: true };
    }

    case 'CRYSTAL_DESTROY_TARGET': {
      const targetPlayer = state.players[answer.targetPlayerIndex];
      if (!targetPlayer || targetPlayer.index === actor.index) {
        return { ok: false, reason: 'Select an opponent\'s card.' };
      }
      if (answer.zone === 'spaceship') {
        const idx = targetPlayer.planetSpaceships.findIndex((s) => s.card.uid === answer.cardUid);
        if (idx === -1) return { ok: false, reason: 'Target Spaceship not found.' };
        const [removed] = targetPlayer.planetSpaceships.splice(idx, 1);
        state.discard.push(removed.card);
        pushLog(
          state,
          'hazard',
          `${poss(actor)} Crystal Moths destroyed ${possLower(targetPlayer)} Butterfly Shuttle!`,
          removed.card,
          actor.index
        );
      } else {
        const idx = targetPlayer.planetAliens.findIndex((c) => c.uid === answer.cardUid);
        if (idx === -1) return { ok: false, reason: 'Target Alien not found.' };
        const [removed] = targetPlayer.planetAliens.splice(idx, 1);
        state.discard.push(removed);
        pushLog(
          state,
          'hazard',
          `${poss(actor)} Crystal Moths destroyed ${possLower(targetPlayer)} ${removed.name}!`,
          removed,
          actor.index
        );
      }
      advanceChoiceQueue(state);
      return { ok: true };
    }

    case 'ASTEROID_TARGET': {
      const targetPlayer = state.players[answer.targetPlayerIndex];
      if (!targetPlayer || targetPlayer.index === actor.index) {
        return { ok: false, reason: 'Select an opponent Spaceship.' };
      }
      const idx = targetPlayer.planetSpaceships.findIndex((s) => s.card.uid === answer.cardUid);
      if (idx === -1) return { ok: false, reason: 'Target Spaceship not found.' };
      const [removed] = targetPlayer.planetSpaceships.splice(idx, 1);
      state.discard.push(removed.card);
      pushLog(
        state,
        'hazard',
        `${poss(actor)} Asteroid Field destroyed ${possLower(targetPlayer)} Butterfly Shuttle!`,
        choice.sourceCard,
        actor.index
      );
      advanceChoiceQueue(state);
      return { ok: true };
    }

    case 'ABDUCTION_TARGET': {
      const targetPlayer = state.players[answer.targetPlayerIndex];
      if (!targetPlayer || targetPlayer.index === actor.index) {
        return { ok: false, reason: 'Select an opponent Alien Species.' };
      }
      const idx = targetPlayer.planetAliens.findIndex((c) => c.uid === answer.cardUid);
      if (idx === -1) return { ok: false, reason: 'Target Alien not found.' };
      const [stolen] = targetPlayer.planetAliens.splice(idx, 1);
      actor.planetAliens.push(stolen);
      pushLog(
        state,
        'hazard',
        `${actor.name} abducted ${stolen.name} from ${possLower(targetPlayer)} Planet!`,
        stolen,
        actor.index
      );
      advanceChoiceQueue(state);
      return { ok: true };
    }

    case 'END_TURN_DISCARD': {
      const uids = Array.isArray(answer.cardUids) ? [...new Set(answer.cardUids)] : [];
      const required = Math.max(0, actor.hand.length - 5);
      if (uids.length !== required) {
        return { ok: false, reason: `Discard exactly ${required} card(s) to reach the 5-card hand limit.` };
      }
      const names = [];
      for (const uid of uids) {
        const idx = actor.hand.findIndex((c) => c.uid === uid);
        if (idx === -1) return { ok: false, reason: 'Card not in hand.' };
        const [d] = actor.hand.splice(idx, 1);
        state.discard.push(d);
        names.push(d.name);
      }
      pushLog(
        state,
        'discard',
        `${actor.name} discarded down to 5 cards (${names.join(', ')}).`,
        null,
        actor.index
      );
      state.pendingChoice = null;
      finalizeTurn(state);
      return { ok: true };
    }
  }

  return { ok: false, reason: `Unknown choice type: ${choice.type}` };
}
function requestEndTurn(state, playerIndex) {
  if (state.phase !== 'ACTION' || state.pendingChoice) {
    return { ok: false, reason: 'Cannot end turn right now.' };
  }
  if (state.currentPlayerIndex !== playerIndex) {
    return { ok: false, reason: 'Not your turn.' };
  }

  const player = state.players[playerIndex];
  if (player.hand.length > 5) {
    const excess = player.hand.length - 5;
    enqueueChoice(state, {
      type: 'END_TURN_DISCARD',
      playerIndex,
      count: excess,
      prompt: `Hand limit is 5 cards. Select ${excess} card${excess === 1 ? '' : 's'} to discard before ending your turn.`,
    }, true);
    advanceChoiceQueue(state);
    return { ok: true, needsDiscard: true };
  }

  finalizeTurn(state);
  return { ok: true, needsDiscard: false };
}

function finalizeTurn(state) {
  const player = state.players[state.currentPlayerIndex];

  // Official Win Condition (Page 3):
  // "The game ends when a player has 3 (or the agreed number) of the same Alien Species cards
  //  and a Spaceship card on their Planet at the end of their turn. That player wins!"
  const winningSpecies = checkPlayerWin(player, state.config.winTarget);
  if (winningSpecies) {
    state.phase = 'GAME_OVER';
    state.winnerIndex = player.index;
    state.winningSpecies = winningSpecies;
    const spName = SPECIES_INFO[winningSpecies]?.name || winningSpecies;
    pushLog(
      state,
      'win',
      `${player.name} rescued ${state.config.winTarget} ${spName} aboard a Butterfly Shuttle and WON the mission!`,
      null,
      player.index
    );
    return;
  }

  // Official Spaceship 3-Turn Rule:
  // Decrement turnsRemaining at the end of each of the owner's turns; destroy after 3 turns.
  const surviving = [];
  for (const shipEntry of player.planetSpaceships) {
    shipEntry.turnsRemaining -= 1;
    if (shipEntry.turnsRemaining <= 0) {
      state.discard.push(shipEntry.card);
      pushLog(
        state,
        'discard',
        `${poss(player)} Butterfly Shuttle finished its 3-turn orbit and returned to the Discard Pile.`,
        shipEntry.card,
        player.index
      );
    } else {
      surviving.push(shipEntry);
    }
  }
  player.planetSpaceships = surviving;

  // Advance clockwise
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  state.turnNumber += 1;
  state.turnState = {
    aliensPlayedThisTurn: 0,
    spaceshipsPlayedThisTurn: 0,
    spaceshipLockedThisTurn: false,
  };
  state.phase = 'DRAW';
}


// --- ai.js ---
// Butterfly Space Rescue — Automated Opponent AI
// Follows every game rule strictly via engine.js (zero cheating / zero hidden-hand peeking).

function scoreOpponentThreat(opp, winTarget) {
  const prog = getBestSpeciesProgress(opp);
  const hasShip = opp.planetSpaceships.length > 0;
  const maxShipTurns = opp.planetSpaceships.reduce((m, s) => Math.max(m, s.turnsRemaining), 0);
  let threat = prog.count * 24 + opp.planetAliens.length * 4;
  if (hasShip) threat += 22 + maxShipTurns * 3;
  if (prog.count >= winTarget - 1 && hasShip) threat += 70;
  if (prog.count >= winTarget) threat += 95;
  return threat;
}

function getCommittedSpecies(state, player) {
  const winTarget = state.config.winTarget;
  const planetCounts = getSpeciesCounts(player);
  const handCounts = {};
  for (const c of player.hand) {
    if (c.type === 'alien') {
      handCounts[c.speciesId] = (handCounts[c.speciesId] || 0) + 1;
    }
  }
  const deckCounts = {};
  for (const c of state.deck) {
    if (c.type === 'alien') {
      deckCounts[c.speciesId] = (deckCounts[c.speciesId] || 0) + 1;
    }
  }

  const allSpecies = [
    'chrysalis_shamans',
    'moon_explorers',
    'quantum_butterflies',
    'cocoon_guardians',
    'caterpillar_queens',
    'crystal_moths',
  ];

  let best = allSpecies[0];
  let bestScore = -1;
  for (const sp of allSpecies) {
    const onPlanet = planetCounts[sp] || 0;
    const inHand = handCounts[sp] || 0;
    const inDeck = deckCounts[sp] || 0;
    // Favor species already on Planet strongly, then copies in hand, plus viability
    let score = onPlanet * 35 + inHand * 14 + Math.min(inDeck, 3) * 3;
    if (onPlanet + inHand >= winTarget) score += 60;
    if (sp === 'caterpillar_queens' && player.planetSpaceships.length === 0) score += 8;
    if (sp === 'moon_explorers') score += 5;
    if (score > bestScore) {
      bestScore = score;
      best = sp;
    }
  }
  return best;
}

function scoreCardKeepValue(state, player, card, committedSpecies) {
  const winTarget = state.config.winTarget;
  const planetCounts = getSpeciesCounts(player);

  if (card.type === 'spaceship') {
    const ownedShips = player.planetSpaceships.length;
    const handShips = player.hand.filter((c) => c.type === 'spaceship').length;
    return ownedShips === 0 ? 92 : handShips > 1 ? 58 : 74;
  }

  if (card.type === 'hazard') {
    if (card.hazardId === 'alien_abduction') return 84;
    if (card.hazardId === 'alien_crisis') return 80;
    if (card.hazardId === 'meteor_shower') return 72;
    if (card.hazardId === 'asteroid_field') return 68;
  }

  if (card.type === 'alien') {
    const onPlanet = planetCounts[card.speciesId] || 0;
    let val = 30;
    if (card.speciesId === committedSpecies) val += 46;
    if (onPlanet >= winTarget - 1) val += 45;
    else if (onPlanet > 0) val += onPlanet * 16;

    if (card.speciesId === 'caterpillar_queens' && player.planetSpaceships.length === 0) val += 22;
    if (card.speciesId === 'moon_explorers') val += 14;
    if (card.speciesId === 'chrysalis_shamans') val += 12;
    if (card.speciesId === 'cocoon_guardians') val += 10;
    if (card.speciesId === 'crystal_moths') val += 9;
    return val;
  }

  return 20;
}

function pickWorstCardsToDiscard(state, player, count) {
  const committed = getCommittedSpecies(state, player);
  const scored = player.hand.map((c) => ({
    uid: c.uid,
    score: scoreCardKeepValue(state, player, c, committed),
  }));
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, count).map((x) => x.uid);
}

function pickBestOpponentAlienTarget(state, actorIndex, forSteal = false) {
  const actor = state.players[actorIndex];
  const winTarget = state.config.winTarget;
  const actorCounts = getSpeciesCounts(actor);
  const actorCommitted = getCommittedSpecies(state, actor);
  const candidates = getOpponentAliens(state, actorIndex);
  if (candidates.length === 0) return null;

  let best = candidates[0];
  let bestScore = -1e9;

  for (const cand of candidates) {
    const opp = state.players[cand.playerIndex];
    const oppCounts = getSpeciesCounts(opp);
    const oppSpCount = oppCounts[cand.card.speciesId] || 0;
    let score = scoreOpponentThreat(opp, winTarget) * 0.6 + oppSpCount * 28;
    if (oppSpCount >= winTarget - 1) score += 55;
    if (oppSpCount >= winTarget) score += 90;

    if (forSteal) {
      const myCount = actorCounts[cand.card.speciesId] || 0;
      score += myCount * 36;
      if (cand.card.speciesId === actorCommitted) score += 32;
      if (myCount + 1 >= winTarget) score += 160;
      if (myCount + 1 >= winTarget && actor.planetSpaceships.length > 0) score += 300;
    }

    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

function pickBestOpponentSpaceshipTarget(state, actorIndex) {
  const winTarget = state.config.winTarget;
  const candidates = getOpponentSpaceships(state, actorIndex);
  if (candidates.length === 0) return null;

  let best = candidates[0];
  let bestScore = -1e9;
  for (const cand of candidates) {
    const opp = state.players[cand.playerIndex];
    let score = scoreOpponentThreat(opp, winTarget) + cand.turnsRemaining * 8;
    if (opp.planetSpaceships.length === 1) score += 35; // Removing their only ship is huge
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

/**
 * Decide the next action for an AI player during the ACTION phase.
 * Returns { type: 'PLAY', cardUid } or { type: 'END_TURN' }.
 */
function chooseAiAction(state, playerIndex) {
  const player = state.players[playerIndex];
  const winTarget = state.config.winTarget;
  const casual = state.config.aiDifficulty === 'casual';
  const committed = getCommittedSpecies(state, player);
  const myCounts = getSpeciesCounts(player);
  const myHasShip = player.planetSpaceships.length > 0;

  // If we ALREADY meet the win condition on our Planet, end turn immediately to win!
  if (checkPlayerWin(player, winTarget)) {
    return { type: 'END_TURN' };
  }

  const playableCards = player.hand.filter((c) => canPlayCard(state, playerIndex, c.uid).playable);
  if (playableCards.length === 0) {
    return { type: 'END_TURN' };
  }

  // 1. Check for immediate winning moves!
  // 1a. Alien Abduction that immediately completes a winning set when we have a ship (or can play one)
  const abduction = playableCards.find((c) => c.type === 'hazard' && c.hazardId === 'alien_abduction');
  if (abduction) {
    const oppAliens = getOpponentAliens(state, playerIndex);
    const winningSteal = oppAliens.find((t) => (myCounts[t.card.speciesId] || 0) + 1 >= winTarget);
    if (winningSteal) {
      return { type: 'PLAY', cardUid: abduction.uid };
    }
  }

  // 1b. Play Alien from hand that completes our winning species
  const winningAlien = playableCards.find(
    (c) => c.type === 'alien' && (myCounts[c.speciesId] || 0) + 1 >= winTarget
  );
  if (winningAlien) {
    return { type: 'PLAY', cardUid: winningAlien.uid };
  }

  // 1c. Play Butterfly Shuttle (gives Spaceship + fetches ANY Alien from Deck!)
  const shuttle = playableCards.find((c) => c.type === 'spaceship');
  if (shuttle) {
    // Shuttle is super high value whenever we have no ship, or we're close to winning, or deck has our species
    const deckHasCommitted = state.deck.some((c) => c.type === 'alien' && c.speciesId === committed);
    if (!myHasShip || (myCounts[committed] || 0) >= winTarget - 2 || deckHasCommitted) {
      return { type: 'PLAY', cardUid: shuttle.uid };
    }
  }

  // 2. Evaluate playable Hazards (unlimited plays per turn!)
  const maxOppThreat = Math.max(
    0,
    ...state.players.filter((p) => p.index !== playerIndex).map((p) => scoreOpponentThreat(p, winTarget))
  );
  const totalOppAliens = getOpponentAliens(state, playerIndex).length;
  const totalOppShips = getOpponentSpaceships(state, playerIndex).length;

  for (const c of playableCards) {
    if (c.type !== 'hazard') continue;
    if (c.hazardId === 'alien_crisis') {
      if (maxOppThreat >= 62 || totalOppAliens >= (casual ? 4 : 3)) {
        return { type: 'PLAY', cardUid: c.uid };
      }
    }
    if (c.hazardId === 'meteor_shower') {
      if (totalOppShips >= 2 || maxOppThreat >= 58) {
        return { type: 'PLAY', cardUid: c.uid };
      }
    }
    if (c.hazardId === 'asteroid_field') {
      const target = pickBestOpponentSpaceshipTarget(state, playerIndex);
      if (target) {
        const opp = state.players[target.playerIndex];
        const oppProg = getBestSpeciesProgress(opp).count;
        if (oppProg >= winTarget - 1 || (!casual && oppProg >= 1) || player.hand.length > 5) {
          return { type: 'PLAY', cardUid: c.uid };
        }
      }
    }
    if (c.hazardId === 'alien_abduction') {
      const target = pickBestOpponentAlienTarget(state, playerIndex, true);
      if (target) {
        const helpsMe = (myCounts[target.card.speciesId] || 0) > 0 || target.card.speciesId === committed;
        const oppProg = getSpeciesCounts(state.players[target.playerIndex])[target.card.speciesId] || 0;
        if (helpsMe || oppProg >= winTarget - 1 || (!casual && totalOppAliens > 0)) {
          return { type: 'PLAY', cardUid: c.uid };
        }
      }
    }
  }

  // 3. Play the best Alien Species card from hand
  const playableAliens = playableCards.filter((c) => c.type === 'alien');
  if (playableAliens.length > 0) {
    let bestAlien = playableAliens[0];
    let bestScore = -1e9;
    for (const a of playableAliens) {
      let score = (myCounts[a.speciesId] || 0) * 35;
      if (a.speciesId === committed) score += 40;
      if (a.speciesId === 'caterpillar_queens' && !myHasShip && !state.turnState.spaceshipsPlayedThisTurn) {
        score += 34;
      }
      if (a.speciesId === 'moon_explorers') {
        score += player.hand.length <= 3 ? 28 : 14;
      }
      if (a.speciesId === 'chrysalis_shamans') {
        score += 18;
      }
      if (a.speciesId === 'cocoon_guardians') {
        score += maxOppThreat >= 45 ? 24 : 8;
      }
      if (a.speciesId === 'crystal_moths') {
        score += player.hand.length >= 3 ? 20 : 6;
      }
      if (a.speciesId === 'quantum_butterflies') {
        // Better when our hand is small or weak
        const avgOppHand =
          state.players.filter((p) => p.index !== playerIndex).reduce((s, p) => s + p.hand.length, 0) /
          (state.players.length - 1);
        score += player.hand.length <= 2 ? 26 : avgOppHand > player.hand.length ? 16 : -6;
      }
      if (casual) {
        score += (state._rng() - 0.5) * 32;
      }
      if (score > bestScore) {
        bestScore = score;
        bestAlien = a;
      }
    }
    return { type: 'PLAY', cardUid: bestAlien.uid };
  }

  // 4. Play Butterfly Shuttle if still available (even if we already have one, fetching an Alien is strong)
  if (shuttle) {
    return { type: 'PLAY', cardUid: shuttle.uid };
  }

  return { type: 'END_TURN' };
}

/**
 * Resolve any pending choice that belongs to an AI player.
 */
function chooseAiResolution(state) {
  const choice = state.pendingChoice;
  if (!choice) return null;

  const actor = state.players[choice.playerIndex];
  const winTarget = state.config.winTarget;
  const committed = getCommittedSpecies(state, actor);
  const myCounts = getSpeciesCounts(actor);

  switch (choice.type) {
    case 'SHUTTLE_PICK_ALIEN': {
      const aliensInDeck = state.deck.filter((c) => c.type === 'alien');
      if (aliensInDeck.length === 0) return null;

      // 1. Pick species that wins right now!
      const winning = aliensInDeck.find((c) => (myCounts[c.speciesId] || 0) + 1 >= winTarget);
      if (winning) return { cardUid: winning.uid };

      // 2. Pick our committed species if available
      const same = aliensInDeck.find((c) => c.speciesId === committed);
      if (same) return { cardUid: same.uid };

      // 3. Otherwise pick highest-utility species in Deck
      const priority = [
        'moon_explorers',
        'chrysalis_shamans',
        'cocoon_guardians',
        'crystal_moths',
        'caterpillar_queens',
        'quantum_butterflies',
      ];
      for (const sp of priority) {
        const match = aliensInDeck.find((c) => c.speciesId === sp);
        if (match) return { cardUid: match.uid };
      }
      return { cardUid: aliensInDeck[0].uid };
    }

    case 'CHRYSALIS_PICK': {
      if (state.deck.length === 0) return null;
      const needShip =
        actor.planetSpaceships.length === 0 && !actor.hand.some((c) => c.type === 'spaceship');
      // If we have enough or almost enough aliens and need a spaceship, pick a Butterfly Shuttle!
      if (needShip && (myCounts[committed] || 0) >= winTarget - 1) {
        const ship = state.deck.find((c) => c.type === 'spaceship');
        if (ship) return { cardUid: ship.uid };
      }
      // If an opponent is about to win, pick Alien Crisis or Alien Abduction or Asteroid Field
      const maxOppThreat = Math.max(
        0,
        ...state.players.filter((p) => p.index !== actor.index).map((p) => scoreOpponentThreat(p, winTarget))
      );
      if (maxOppThreat >= 85) {
        const counter =
          state.deck.find((c) => c.hazardId === 'alien_crisis') ||
          state.deck.find((c) => c.hazardId === 'alien_abduction') ||
          state.deck.find((c) => c.hazardId === 'asteroid_field');
        if (counter) return { cardUid: counter.uid };
      }
      // Pick our committed species or a Butterfly Shuttle
      const ship = state.deck.find((c) => c.type === 'spaceship');
      const sp = state.deck.find((c) => c.type === 'alien' && c.speciesId === committed);
      if (needShip && ship) return { cardUid: ship.uid };
      if (sp) return { cardUid: sp.uid };
      if (ship) return { cardUid: ship.uid };
      return { cardUid: state.deck[0].uid };
    }

    case 'GUARDIAN_RETURN': {
      const target = pickBestOpponentAlienTarget(state, actor.index, false);
      if (!target) return { skip: true };
      return { targetPlayerIndex: target.playerIndex, cardUid: target.card.uid };
    }

    case 'CRYSTAL_MODE': {
      const oppPlanet = getOpponentPlanetCards(state, actor.index);
      const maxOppThreat = Math.max(
        0,
        ...state.players.filter((p) => p.index !== actor.index).map((p) => scoreOpponentThreat(p, winTarget))
      );
      if (choice.canMode2 && oppPlanet.length > 0 && (maxOppThreat >= 60 || actor.hand.length >= 4)) {
        return { mode: 'mode2' };
      }
      if (choice.canMode1 && actor.hand.length >= 2) {
        const oppTotalHand = state.players
          .filter((p) => p.index !== actor.index)
          .reduce((s, p) => s + p.hand.length, 0);
        if (oppTotalHand >= 2) {
          return { mode: 'mode1' };
        }
      }
      return { mode: 'skip' };
    }

    case 'CRYSTAL_DISCARD_OWN':
    case 'OPPONENT_DISCARD': {
      const needed = Math.min(choice.count, actor.hand.length);
      return { cardUids: pickWorstCardsToDiscard(state, actor, needed) };
    }

    case 'END_TURN_DISCARD': {
      const excess = Math.max(0, actor.hand.length - 5);
      return { cardUids: pickWorstCardsToDiscard(state, actor, excess) };
    }

    case 'CRYSTAL_DESTROY_TARGET': {
      // Destroy the highest-impact card (Spaceship or Alien) on the most threatening opponent's Planet
      const oppShip = pickBestOpponentSpaceshipTarget(state, actor.index);
      const oppAlien = pickBestOpponentAlienTarget(state, actor.index, false);
      if (oppShip && oppAlien) {
        const shipOppThreat = scoreOpponentThreat(state.players[oppShip.playerIndex], winTarget);
        const alienOppThreat = scoreOpponentThreat(state.players[oppAlien.playerIndex], winTarget);
        if (shipOppThreat >= alienOppThreat) {
          return { targetPlayerIndex: oppShip.playerIndex, zone: 'spaceship', cardUid: oppShip.card.uid };
        }
        return { targetPlayerIndex: oppAlien.playerIndex, zone: 'alien', cardUid: oppAlien.card.uid };
      }
      if (oppShip) {
        return { targetPlayerIndex: oppShip.playerIndex, zone: 'spaceship', cardUid: oppShip.card.uid };
      }
      if (oppAlien) {
        return { targetPlayerIndex: oppAlien.playerIndex, zone: 'alien', cardUid: oppAlien.card.uid };
      }
      return null;
    }

    case 'ASTEROID_TARGET': {
      const target = pickBestOpponentSpaceshipTarget(state, actor.index);
      if (!target) return null;
      return { targetPlayerIndex: target.playerIndex, cardUid: target.card.uid };
    }

    case 'ABDUCTION_TARGET': {
      const target = pickBestOpponentAlienTarget(state, actor.index, true);
      if (!target) return null;
      return { targetPlayerIndex: target.playerIndex, cardUid: target.card.uid };
    }
  }

  return null;
}


// --- sound.js ---
// Butterfly Space Rescue — Procedural Cosmic Background Music & Rich Card SFX
// 100% Web Audio API (zero external audio files, works offline & in standalone HTML).

let ctx = null;
let sfxEnabled = true;
let musicEnabled = true;
let musicRunning = false;
let musicTimer = null;
let musicMasterGain = null;
let musicStep = 0;

// Restore audio preferences if available
try {
  const savedSfx = localStorage.getItem('bsr_sfx_enabled');
  const savedMusic = localStorage.getItem('bsr_music_enabled');
  if (savedSfx !== null) sfxEnabled = savedSfx === '1';
  if (savedMusic !== null) musicEnabled = savedMusic === '1';
} catch {
  // Ignore storage errors in sandboxed iframes
}

function getCtx() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) {
    ctx = new AudioCtx();
    musicMasterGain = ctx.createGain();
    musicMasterGain.gain.value = musicEnabled ? 0.16 : 0.0001;
    musicMasterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}
function isSoundEnabled() {
  return sfxEnabled;
}
function setSoundEnabled(val) {
  sfxEnabled = Boolean(val);
  try {
    localStorage.setItem('bsr_sfx_enabled', sfxEnabled ? '1' : '0');
  } catch {}
}
function isMusicEnabled() {
  return musicEnabled;
}
function setMusicEnabled(val) {
  musicEnabled = Boolean(val);
  try {
    localStorage.setItem('bsr_music_enabled', musicEnabled ? '1' : '0');
  } catch {}
  const c = getCtx();
  if (c && musicMasterGain) {
    const now = c.currentTime;
    musicMasterGain.gain.cancelScheduledValues(now);
    musicMasterGain.gain.setTargetAtTime(musicEnabled ? 0.16 : 0.0001, now, 0.15);
  }
  if (musicEnabled) {
    startBackgroundMusic();
  } else {
    stopBackgroundMusic();
  }
}

// =========================================================
// COSMIC AMBIENT SYNTH BACKGROUND MUSIC LOOP
// Uplifting celestial chord progression (Fmaj7 -> G6 -> Em7 -> Am9)
// =========================================================
const CHORDS = [
  // Pad freqs (Hz) + Arpeggio notes (Hz) + Bass root (Hz)
  { pad: [174.61, 220.0, 261.63, 329.63], arp: [349.23, 440.0, 523.25, 659.25, 523.25, 440.0, 659.25, 783.99], bass: 87.31 },
  { pad: [196.0, 246.94, 293.66, 329.63], arp: [392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 659.25, 783.99], bass: 98.0 },
  { pad: [164.81, 196.0, 246.94, 293.66], arp: [329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 659.25, 587.33], bass: 82.41 },
  { pad: [220.0, 261.63, 329.63, 392.0], arp: [440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 783.99, 987.77], bass: 110.0 },
];

function scheduleMusicTick() {
  if (!musicRunning || !musicEnabled) return;
  const c = getCtx();
  if (!c || c.state !== 'running' || !musicMasterGain) return;

  const now = c.currentTime;
  const chordIdx = Math.floor(musicStep / 8) % CHORDS.length;
  const beatInBar = musicStep % 8;
  const chord = CHORDS[chordIdx];

  // Warm breathing pad + deep cosmic bass on bar start (beat 0)
  if (beatInBar === 0) {
    const padFilter = c.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(920, now);
    padFilter.connect(musicMasterGain);

    for (const freq of chord.pad) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      osc.connect(g);
      g.connect(padFilter);
      osc.start(now);
      osc.stop(now + 3.5);
    }

    // Soft sub-bass pulse
    const bassOsc = c.createOscillator();
    const bassGain = c.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(chord.bass, now);
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.24, now + 0.12);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);
    bassOsc.connect(bassGain);
    bassGain.connect(musicMasterGain);
    bassOsc.start(now);
    bassOsc.stop(now + 3.2);
  }

  // Sparkling butterfly-wing bell arpeggio on every eighth-step
  const arpFreq = chord.arp[beatInBar % chord.arp.length];
  const bell = c.createOscillator();
  const bellGain = c.createGain();
  bell.type = 'sine';
  bell.frequency.setValueAtTime(arpFreq, now);
  const peak = beatInBar % 2 === 0 ? 0.13 : 0.085;
  bellGain.gain.setValueAtTime(0.0001, now);
  bellGain.gain.linearRampToValueAtTime(peak, now + 0.02);
  bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
  bell.connect(bellGain);
  bellGain.connect(musicMasterGain);
  bell.start(now);
  bell.stop(now + 0.62);

  // Subtle starlight shimmer octave ping on beat 4
  if (beatInBar === 4) {
    const shimmer = c.createOscillator();
    const shGain = c.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(arpFreq * 2, now);
    shGain.gain.setValueAtTime(0.0001, now);
    shGain.gain.linearRampToValueAtTime(0.045, now + 0.04);
    shGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    shimmer.connect(shGain);
    shGain.connect(musicMasterGain);
    shimmer.start(now);
    shimmer.stop(now + 0.74);
  }

  musicStep += 1;
}
function startBackgroundMusic() {
  if (!musicEnabled) return;
  const c = getCtx();
  if (!c) return;
  if (musicMasterGain) {
    musicMasterGain.gain.setTargetAtTime(0.16, c.currentTime, 0.2);
  }
  if (musicRunning) return;
  musicRunning = true;
  scheduleMusicTick();
  musicTimer = setInterval(scheduleMusicTick, 420);
}
function stopBackgroundMusic() {
  musicRunning = false;
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
function unlockAudioOnGesture() {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') {
    c.resume().then(() => {
      if (musicEnabled) startBackgroundMusic();
    }).catch(() => {});
  } else if (musicEnabled && !musicRunning) {
    startBackgroundMusic();
  }
}

// =========================================================
// RICH TACTILE SOUND EFFECTS
// =========================================================
function playTone(freq, duration, type = 'sine', gainVal = 0.075, delay = 0, freqEnd = null) {
  if (!sfxEnabled) return;
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playNoiseSwoosh(duration = 0.14, freqStart = 900, freqEnd = 2400, gainVal = 0.055) {
  if (!sfxEnabled) return;
  const c = getCtx();
  if (!c) return;
  const bufferSize = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  const now = c.currentTime;
  filter.frequency.setValueAtTime(freqStart, now);
  filter.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
  filter.Q.value = 1.8;

  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start(now);
}
const sfx = {
  draw() {
    playNoiseSwoosh(0.13, 850, 2600, 0.065);
    playTone(340, 0.09, 'triangle', 0.055, 0.02, 540);
  },
  cardFly() {
    playNoiseSwoosh(0.11, 1100, 2200, 0.045);
  },
  playAlien() {
    playNoiseSwoosh(0.1, 700, 1800, 0.04);
    playTone(440, 0.14, 'sine', 0.07, 0, 587.33);
    playTone(659.25, 0.16, 'triangle', 0.055, 0.06, 880);
    playTone(880, 0.2, 'sine', 0.04, 0.11, 1046.5);
  },
  playSpaceship() {
    playNoiseSwoosh(0.24, 320, 1900, 0.075);
    playTone(220, 0.22, 'sawtooth', 0.04, 0, 520);
    playTone(523.25, 0.22, 'triangle', 0.065, 0.08, 783.99);
    playTone(783.99, 0.26, 'sine', 0.055, 0.16, 1046.5);
  },
  playHazard() {
    playNoiseSwoosh(0.22, 1600, 240, 0.075);
    playTone(240, 0.22, 'sawtooth', 0.055, 0, 88);
    playTone(155, 0.28, 'triangle', 0.065, 0.06, 62);
  },
  abduct() {
    playTone(660, 0.18, 'sine', 0.06, 0, 990);
    playTone(880, 0.22, 'triangle', 0.055, 0.08, 440);
    playTone(587, 0.18, 'sine', 0.055, 0.16, 880);
  },
  select() {
    playTone(580, 0.065, 'sine', 0.045, 0, 700);
  },
  discard() {
    playNoiseSwoosh(0.11, 1200, 500, 0.045);
    playTone(300, 0.09, 'triangle', 0.045, 0, 175);
  },
  turnStart() {
    playTone(523.25, 0.11, 'sine', 0.05, 0);
    playTone(659.25, 0.15, 'triangle', 0.055, 0.08);
  },
  badgeUnlock() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => playTone(n, 0.24, 'triangle', 0.065, i * 0.08));
  },
  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => playTone(n, 0.36, 'triangle', 0.075, i * 0.1));
    playTone(523.25, 0.65, 'sine', 0.06, 0.42);
    playTone(783.99, 0.65, 'sine', 0.05, 0.42);
  },
  lose() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => playTone(n, 0.34, 'sine', 0.06, i * 0.13));
  },
};


// --- physics.js ---
// Butterfly Space Rescue — Spring-Physics Card Flight, Landing Glow & Victory Confetti

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function getFlightLayer() {
  let layer = document.getElementById('card-flight-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'card-flight-layer';
    layer.className = 'card-flight-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}

/**
 * Capture bounding boxes of key anchors & cards before a DOM re-render so we can animate
 * smooth spring-physics flights from exact old coordinates to exact new coordinates!
 */
function captureCardPositions() {
  const rects = new Map();
  const addRect = (key, el) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      rects.set(key, { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 });
    }
  };

  addRect('zone:deck', document.getElementById('draw-pile-btn'));
  addRect('zone:discard', document.getElementById('discard-pile-btn'));
  addRect('zone:my-hand', document.getElementById('hand-cards-strip'));
  addRect('zone:my-planet', document.getElementById('my-planet-zones') || document.getElementById('my-planet'));

  document.querySelectorAll('[data-opponent-idx]').forEach((el) => {
    addRect(`zone:opp-${el.dataset.opponentIdx}`, el);
  });

  document.querySelectorAll('[data-hand-uid]').forEach((el) => {
    addRect(`card:${el.dataset.handUid}`, el);
  });

  document.querySelectorAll('[data-board-card]').forEach((el) => {
    addRect(`card:${el.dataset.cardUid}`, el);
  });

  return rects;
}

/**
 * Animate a physical card flying along a parabolic arc with velocity-based banking,
 * dynamic elevation shadow, optional card-back -> face flip, and spring-bounce settle!
 */
function flyCard({
  imageKey,
  fromRect,
  toRect,
  faceDown = false,
  flipOnFlight = false,
  duration = 560,
  arcHeight = 68,
  glowColor = null,
}) {
  if (prefersReducedMotion() || !fromRect || !toRect) return;

  const layer = getFlightLayer();
  const el = document.createElement('div');
  el.className = 'flying-card';
  if (glowColor) {
    el.style.setProperty('--flight-glow', glowColor);
  }

  const startW = Math.max(54, Math.min(110, fromRect.w || 74));
  const startH = startW * (482 / 340);
  const endW = Math.max(54, Math.min(110, toRect.w || 74));
  const endH = endW * (482 / 340);

  const sx = fromRect.cx - startW / 2;
  const sy = fromRect.cy - startH / 2;
  const ex = toRect.cx - endW / 2;
  const ey = toRect.cy - endH / 2;

  const dx = ex - sx;
  const dy = ey - sy;
  const tiltDir = Math.max(-18, Math.min(18, dx * 0.045));

  const frontSrc = resolveCardImage(imageKey || 'card-back');
  const backSrc = resolveCardImage('card-back');

  el.style.width = `${startW}px`;
  el.style.height = `${startH}px`;
  el.innerHTML = `
    <div class="flying-card-inner">
      <img class="flying-card-face front" src="${faceDown ? backSrc : frontSrc}" alt="" />
      ${flipOnFlight ? `<img class="flying-card-face back" src="${backSrc}" alt="" />` : ''}
    </div>
  `;

  layer.appendChild(el);

  const inner = el.querySelector('.flying-card-inner');
  const startTime = performance.now();

  // Smooth spring-damped easeOutBack curve for tactile landing overshoot
  function easeOutQuint(t) {
    return 1 - Math.pow(1 - t, 4.2);
  }

  function frame(now) {
    const rawT = Math.min(1, (now - startTime) / duration);
    const t = easeOutQuint(rawT);

    // Parabolic vertical lift arc peaks at midpoint
    const lift = Math.sin(rawT * Math.PI) * arcHeight;
    const x = sx + dx * t;
    const y = sy + dy * t - lift;

    // Scale smoothly from source size to destination size, popping slightly in mid-air
    const baseScale = 1 + ((endW / startW) - 1) * t;
    const airPop = Math.sin(rawT * Math.PI) * 0.16;
    const scale = baseScale + airPop;

    // Bank/rotate dynamically with horizontal travel velocity, settling softly to 0
    const bank = Math.sin(rawT * Math.PI) * tiltDir;
    const pitch = Math.sin(rawT * Math.PI) * -10;

    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateZ(${bank.toFixed(1)}deg)`;
    if (flipOnFlight && inner) {
      const flipDeg = Math.min(180, rawT * 215);
      inner.style.transform = `perspective(700px) rotateX(${pitch.toFixed(1)}deg) rotateY(${(180 - flipDeg).toFixed(1)}deg)`;
    } else if (inner) {
      inner.style.transform = `perspective(700px) rotateX(${pitch.toFixed(1)}deg)`;
    }

    // Dynamic ground shadow depth proportional to lift
    const shadowBlur = 14 + Math.sin(rawT * Math.PI) * 24;
    const shadowY = 8 + Math.sin(rawT * Math.PI) * 26;
    el.style.filter = `drop-shadow(0 ${shadowY.toFixed(0)}px ${shadowBlur.toFixed(0)}px rgba(0,0,0,0.65))`;

    if (rawT < 1) {
      requestAnimationFrame(frame);
    } else {
      // Quick landing pulse fade
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 110);
    }
  }

  requestAnimationFrame(frame);
}

/**
 * Trigger a crisp visual arrival spring animation on newly arrived DOM cards.
 */
function pulseArrivedCard(cardUid, kind = 'normal') {
  if (prefersReducedMotion() || !cardUid) return;
  const safeUid = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(cardUid) : String(cardUid).replace(/"/g, '\\"');
  const el = document.querySelector(`[data-card-uid="${safeUid}"], [data-hand-uid="${safeUid}"]`);
  if (!el) return;
  el.classList.remove('card-just-landed', 'card-just-landed-hazard', 'card-just-landed-ship');
  void el.offsetWidth;
  const cls =
    kind === 'hazard'
      ? 'card-just-landed-hazard'
      : kind === 'spaceship'
      ? 'card-just-landed-ship'
      : 'card-just-landed';
  el.classList.add(cls);
}

/**
 * Attach smooth 3D pointer-tilt physics to desktop hand cards for premium tactile feel.
 */
function bindHandCardTilt(handStripEl) {
  if (!handStripEl || prefersReducedMotion()) return;
  handStripEl.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    const card = ev.target.closest('.hand-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const nx = ((ev.clientX - r.left) / r.width - 0.5) * 2; // -1..1
    const ny = ((ev.clientY - r.top) / r.height - 0.5) * 2;
    card.style.setProperty('--tilt-x', `${(-ny * 9).toFixed(1)}deg`);
    card.style.setProperty('--tilt-y', `${(nx * 11).toFixed(1)}deg`);
    card.style.setProperty('--glare-x', `${((nx + 1) * 50).toFixed(0)}%`);
    card.style.setProperty('--glare-y', `${((ny + 1) * 50).toFixed(0)}%`);
  });

  handStripEl.addEventListener('pointerout', (ev) => {
    const card = ev.target.closest('.hand-card');
    if (!card) return;
    card.style.removeProperty('--tilt-x');
    card.style.removeProperty('--tilt-y');
  });
}

/**
 * Celebratory cosmic butterfly confetti burst for Victory!
 */
function launchVictoryConfetti() {
  if (prefersReducedMotion()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const colors = ['#fbbf24', '#22d3ee', '#34d399', '#f472b6', '#60a5fa', '#fde047', '#fb7185'];
  const particles = Array.from({ length: 110 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const speed = 7 + Math.random() * 11;
    return {
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.55,
      vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 4,
      vy: Math.sin(angle) * speed - Math.random() * 4,
      size: 6 + Math.random() * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.24,
      life: 1,
    };
  });

  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = 0;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22; // gentle cosmic gravity
      p.vx *= 0.992;
      p.rot += p.vrot;
      p.life = Math.max(0, 1 - elapsed / 2900);
      if (p.life > 0.02 && p.y < canvas.height + 30) {
        alive++;
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        // Draw butterfly-wing diamond / ribbon
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.6);
        ctx.lineTo(p.size * 0.7, 0);
        ctx.lineTo(0, p.size * 0.6);
        ctx.lineTo(-p.size * 0.7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    if (alive > 0 && elapsed < 3000) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(tick);
}


// --- progression.js ---
// Butterfly Space Rescue — Career Progression, Explorer Ranks, Win Streaks & Mission Badges

const STORAGE_KEY = 'bsr_player_profile_v1';
const RANKS = [
  { minXp: 0, title: 'Star Cadet', icon: '🌱' },
  { minXp: 150, title: 'Nebula Scout', icon: '🧭' },
  { minXp: 400, title: 'Shuttle Pilot', icon: '🚀' },
  { minXp: 800, title: 'Cosmic Captain', icon: '⭐' },
  { minXp: 1400, title: 'Galactic Commander', icon: '👑' },
  { minXp: 2200, title: 'Butterfly Legend', icon: '🦋' },
];
const BADGES = {
  academy_grad: {
    id: 'academy_grad',
    icon: '🎓',
    name: 'Academy Graduate',
    desc: 'Complete the Guided Tutorial mission.',
  },
  first_rescue: {
    id: 'first_rescue',
    icon: '🦋',
    name: 'First Rescue',
    desc: 'Win your first Butterfly Space Rescue match.',
  },
  speed_runner: {
    id: 'speed_runner',
    icon: '⚡',
    name: 'Hyperdrive Launch',
    desc: 'Win a match in 9 turns or fewer.',
  },
  hot_streak: {
    id: 'hot_streak',
    icon: '🔥',
    name: 'Cosmic Streak',
    desc: 'Win 3 matches in a row.',
  },
  tactician: {
    id: 'tactician',
    icon: '🧠',
    name: 'Master Tactician',
    desc: 'Defeat Tactical AI opponents.',
  },
  epic_mission: {
    id: 'epic_mission',
    icon: '🌌',
    name: 'Epic Sanctuary',
    desc: 'Win a match with a 4 or 5 Alien Species goal.',
  },
  full_table: {
    id: 'full_table',
    icon: '🛸',
    name: 'Galactic Champion',
    desc: 'Win a 4-player or 5-player mission.',
  },
  hazard_survivor: {
    id: 'hazard_survivor',
    icon: '🛡️',
    name: 'Storm Navigator',
    desc: 'Win a match where 4+ Hazards were unleashed.',
  },
};

function defaultProfile() {
  return {
    gamesPlayed: 0,
    wins: 0,
    currentStreak: 0,
    bestStreak: 0,
    fastestWinTurns: null,
    xp: 0,
    tutorialCompleted: false,
    badges: [],
    speciesWins: {},
  };
}
function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProfile();
    const parsed = JSON.parse(raw);
    return { ...defaultProfile(), ...parsed, badges: Array.isArray(parsed.badges) ? parsed.badges : [] };
  } catch {
    return defaultProfile();
  }
}
function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage issues
  }
}
function getRankInfo(xp) {
  let current = RANKS[0];
  let next = RANKS[1] || null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  const progressPct = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return { current, next, progressPct };
}
function recordMatchResult({ won, state, isTutorial = false }) {
  const profile = loadProfile();
  const newlyUnlocked = [];

  const grant = (badgeId) => {
    if (!profile.badges.includes(badgeId) && BADGES[badgeId]) {
      profile.badges.push(badgeId);
      newlyUnlocked.push(BADGES[badgeId]);
    }
  };

  let xpGained = 0;

  if (isTutorial) {
    if (won) {
      profile.tutorialCompleted = true;
      xpGained = 120;
      grant('academy_grad');
    }
  } else {
    profile.gamesPlayed += 1;
    if (won) {
      profile.wins += 1;
      profile.currentStreak += 1;
      profile.bestStreak = Math.max(profile.bestStreak, profile.currentStreak);
      if (profile.fastestWinTurns === null || state.turnNumber < profile.fastestWinTurns) {
        profile.fastestWinTurns = state.turnNumber;
      }
      if (state.winningSpecies) {
        profile.speciesWins[state.winningSpecies] = (profile.speciesWins[state.winningSpecies] || 0) + 1;
      }

      xpGained = 100 + (state.config.aiDifficulty === 'tactical' ? 40 : 15) + (state.config.playerCount - 2) * 20;
      if (profile.currentStreak >= 2) xpGained += 25;

      grant('first_rescue');
      if (state.turnNumber <= 9) grant('speed_runner');
      if (profile.currentStreak >= 3) grant('hot_streak');
      if (state.config.aiDifficulty === 'tactical') grant('tactician');
      if (state.config.winTarget >= 4) grant('epic_mission');
      if (state.config.playerCount >= 4) grant('full_table');
      if (state.stats.hazardsPlayed >= 4) grant('hazard_survivor');
    } else {
      profile.currentStreak = 0;
      xpGained = 35; // Participation XP keeps players progressing even on losses!
    }
  }

  xpGained += newlyUnlocked.length * 50;
  profile.xp += xpGained;
  saveProfile(profile);

  return { profile, xpGained, newlyUnlocked };
}


// --- tutorial.js ---
// Butterfly Space Rescue — Interactive Guided Tutorial Mode (Mission Academy)
// Uses the exact official 50-card rules engine with a curated starter deal so new players
// learn every core rule hands-on in ~2 minutes without ever getting stuck.

/**
 * Create a rules-valid 50-card Tutorial match (You vs Trainer Nova, 3-Alien Goal)
 * with a carefully arranged opening hand & top deck so every mechanic shines cleanly.
 */
function createTutorialGame() {
  const state = createGame({
    playerCount: 2,
    winTarget: 3,
    aiDifficulty: 'casual',
    firstPlayer: 'human',
    seed: 20261226,
  });

  state.players[1].name = 'Trainer Nova';
  state.players[1].badge = 'TN';
  state.players[1].tagline = 'Academy Instructor';
  state.isTutorial = true;

  // Gather all 50 cards back into a pool to arrange a clean, guaranteed-fun tutorial deal
  const pool = [...state.deck, ...state.players[0].hand, ...state.players[1].hand];
  const takeByUid = (uid) => {
    const idx = pool.findIndex((c) => c.uid === uid);
    if (idx === -1) return pool.pop();
    return pool.splice(idx, 1)[0];
  };

  // Curated Human starting hand (5 cards):
  // Moon Explorers (draw 2), Butterfly Shuttle (deck deploy + 3t), Alien Abduction (hazard),
  // Chrysalis Shamans (stash), Asteroid Field (hazard)
  state.players[0].hand = [
    takeByUid('alien-06'),   // Moon Explorers
    takeByUid('shuttle-01'), // Butterfly Shuttle
    takeByUid('hazard-07'),  // Alien Abduction
    takeByUid('alien-01'),   // Chrysalis Shamans
    takeByUid('hazard-01'),  // Asteroid Field
  ];

  // Curated Trainer Nova starting hand (5 cards) — plays smoothly without wiping Turn 1
  state.players[1].hand = [
    takeByUid('alien-16'),   // Guardians of the Cocoon Kingdom
    takeByUid('alien-21'),   // Caterpillar Queens
    takeByUid('alien-07'),   // Moon Explorers
    takeByUid('alien-26'),   // Crystal Moths
    takeByUid('shuttle-02'), // Butterfly Shuttle
  ];

  // Put Moon Explorers (alien-08) near top of Deck for Turn 1 draw, and keep alien-09 & alien-10
  // inside Deck so Butterfly Shuttle can always find Moon Explorers!
  const topDraw1 = takeByUid('alien-08'); // Drawn on Turn 1 -> gives backup Moon Explorers for Turn 3 win!
  const drawAfterMoon1 = takeByUid('alien-22'); // Drawn from Moon Explorers effect
  const drawAfterMoon2 = takeByUid('hazard-08'); // Drawn from Moon Explorers effect (extra Alien Abduction)

  // Stack top of deck (pop() takes from end of array)
  state.deck = [...pool, drawAfterMoon2, drawAfterMoon1, topDraw1];

  // Sanity guard: exact 50-card conservation
  if (countTotalCards(state) !== 50) {
    throw new Error(`Tutorial deck integrity error: ${countTotalCards(state)}`);
  }

  state.log = [];
  state.lastEvent = {
    id: 1,
    turn: 1,
    kind: 'system',
    text: 'Welcome to Mission Academy! Follow the Commander Guide to learn Butterfly Space Rescue step by step.',
    cardUid: null,
    cardName: null,
    cardImageKey: null,
    actorIndex: null,
  };
  state.log.push(state.lastEvent);

  return state;
}

/**
 * Dynamically compute the active tutorial guidance step from live game state.
 * Guarantees the player can NEVER soft-lock regardless of card order.
 */
function getTutorialGuidance(state) {
  if (!state || !state.isTutorial || state.phase === 'GAME_OVER') return null;

  const me = state.players[0];
  const winTarget = state.config.winTarget;
  const choice = state.pendingChoice;

  // Opponent's turn
  if (state.currentPlayerIndex !== 0 && (!choice || choice.playerIndex !== 0)) {
    return {
      step: 5,
      totalSteps: 7,
      title: 'Step 5: Watch Trainer Nova’s Turn',
      body: 'Opponents follow the exact same rules: Draw 1 card, play up to 1 Alien + 1 Spaceship + any Hazards, then end turn. Watch the Move Callout to track their plays!',
      highlightSelector: '.opponent-tray.active-turn',
    };
  }

  // Interactive Choice moments
  if (state.phase === 'RESOLVING_CHOICE' && choice && choice.playerIndex === 0) {
    if (choice.type === 'SHUTTLE_PICK_ALIEN') {
      return {
        step: 3,
        totalSteps: 7,
        title: 'Step 3b: Butterfly Shuttle Combo!',
        body: 'Butterfly Shuttle pulls ANY Alien Species straight from the Deck onto your Planet—and triggers its effect! Pick Moon Explorers to reach 2/3 toward victory.',
        highlightSelector: '#choice-dialog',
      };
    }
    if (choice.type === 'END_TURN_DISCARD') {
      return {
        step: 4,
        totalSteps: 7,
        title: 'Step 4b: 5-Card Hand Limit',
        body: 'You can hold at most 5 cards at the end of your turn. Tap extra cards in your hand to mark them for discard (keep Moon Explorers & Hazards!), then tap Confirm Discard.',
        highlightSelector: '#hand-cards-strip',
      };
    }
    return {
      step: 6,
      totalSteps: 7,
      title: 'Resolve Your Card Effect',
      body: choice.prompt || 'Follow the glowing highlight to pick a target card.',
      highlightSelector: '#targeting-banner',
    };
  }

  // Step 1: Turn 1 Draw
  if (state.phase === 'DRAW' && state.turnNumber === 1) {
    return {
      step: 1,
      totalSteps: 7,
      title: 'Step 1: Draw a Card to Start Your Turn',
      body: `To win, assemble ${winTarget} matching Alien Species + 1 Spaceship on your Planet by the end of your turn. Tap the glowing Draw Pile or Draw Card button to begin!`,
      highlightSelector: '#footer-draw-btn',
      highlightCardUid: null,
    };
  }

  // Step 7: Win Ready!
  if (state.phase === 'ACTION' && checkPlayerWin(me, winTarget)) {
    return {
      step: 7,
      totalSteps: 7,
      title: 'Step 7: Mission Ready — Launch & Win!',
      body: 'You have 3 matching Alien Species AND an active Butterfly Shuttle on your Planet! Click “🚀 Launch & Win!” to end your turn and rescue your crew!',
      highlightSelector: '#footer-end-btn',
    };
  }

  // Turn 1 Action Steps
  if (state.phase === 'ACTION' && state.turnNumber === 1) {
    if (state.turnState.aliensPlayedThisTurn === 0) {
      const moon = me.hand.find((c) => c.speciesId === 'moon_explorers');
      return {
        step: 2,
        totalSteps: 7,
        title: 'Step 2: Play 1 Alien Species Card',
        body: 'You may play 1 Alien Species card from your hand per turn. Tap Moon Explorers below, then press Play Card—it lands on your Planet and draws 2 bonus cards!',
        highlightCardUid: moon ? moon.uid : me.hand.find((c) => c.type === 'alien')?.uid || null,
      };
    }

    if (state.turnState.spaceshipsPlayedThisTurn === 0 && !state.turnState.spaceshipLockedThisTurn) {
      const shuttle = me.hand.find((c) => c.type === 'spaceship');
      if (shuttle) {
        return {
          step: 3,
          totalSteps: 7,
          title: 'Step 3: Launch a Butterfly Shuttle',
          body: 'You need a Spaceship on your Planet to win (it lasts 3 turns!). Tap Butterfly Shuttle and Play Card—it also deploys a free Alien Species straight from the Deck!',
          highlightCardUid: shuttle.uid,
        };
      }
    }

    return {
      step: 4,
      totalSteps: 7,
      title: 'Step 4: End Your Turn',
      body: 'Great start! You already used your 1 Alien and 1 Spaceship play this turn. Click End Turn (discarding down to 5 cards if prompted) to see Trainer Nova’s move.',
      highlightSelector: '#footer-end-btn',
    };
  }

  // Later Turns: Draw Step
  if (state.phase === 'DRAW') {
    return {
      step: 6,
      totalSteps: 7,
      title: 'Step 6: Your Next Turn — Draw!',
      body: 'Notice your Butterfly Shuttle countdown ticked down by 1 turn! Tap Draw Card to start your turn and finish your winning set.',
      highlightSelector: '#footer-draw-btn',
    };
  }

  // Later Turns: Action Step — teach Hazards (unlimited!) & completing the 3-card set
  const playableHazard = me.hand.find((c) => c.type === 'hazard' && canPlayCard(state, 0, c.uid).playable);
  if (playableHazard && state.stats.hazardsPlayed === 0) {
    return {
      step: 6,
      totalSteps: 7,
      title: 'Step 6: Unleash a Hazard (Unlimited/Turn!)',
      body: `Unlike Aliens & Spaceships, you can play as many Hazards as you want per turn! Tap ${playableHazard.name} to disrupt Trainer Nova—or play your final Alien to win!`,
      highlightCardUid: playableHazard.uid,
    };
  }

  const myCounts = getSpeciesCounts(me);
  const finishingAlien = me.hand.find(
    (c) => c.type === 'alien' && canPlayCard(state, 0, c.uid).playable && (myCounts[c.speciesId] || 0) >= 1
  );
  const needShip = me.planetSpaceships.length === 0;
  const playableShip = needShip ? me.hand.find((c) => c.type === 'spaceship' && canPlayCard(state, 0, c.uid).playable) : null;

  return {
    step: 6,
    totalSteps: 7,
    title: 'Step 6: Complete Your Winning Set!',
    body: finishingAlien
      ? `Play ${finishingAlien.name} to advance your matching set toward ${winTarget}/${winTarget}, then End Turn with a Spaceship on your Planet to win!`
      : playableShip
      ? 'Launch a Butterfly Shuttle to secure your Spaceship and pull your final matching Alien from the Deck!'
      : `Build ${winTarget} matching Alien Species + 1 Spaceship on your Planet, then End Turn to win!`,
    highlightCardUid: finishingAlien?.uid || playableShip?.uid || null,
  };
}


// --- ui.js ---
// Butterfly Space Rescue — Interactive Phone & Desktop Tabletop Controller
// Includes procedural music & SFX, spring-physics card flights, slower readable AI pacing,
// live AI move callouts, interactive 7-step Tutorial mode, and career progression/badges.







const SPEED_MODES = [
  { id: 'relaxed', label: '1×', name: 'Relaxed', ms: 1650 },
  { id: 'standard', label: '2×', name: 'Standard', ms: 980 },
  { id: 'brisk', label: '3×', name: 'Brisk', ms: 460 },
];

const app = {
  state: null,
  setupConfig: {
    playerCount: 3,
    winTarget: 3,
    aiDifficulty: 'tactical',
    firstPlayer: 'human',
  },
  speedIdx: 0, // Default Relaxed (1650ms) so players can clearly follow every AI move
  selectedHandUid: null,
  discardSelectedUids: new Set(),
  aiTimer: null,
  calloutTimer: null,
  badgeToastTimer: null,
  runToken: 0,
  victoryShown: false,
  lastMatchReward: null,
  activeModalChoiceId: null,
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSpeed() {
  return SPEED_MODES[app.speedIdx];
}

function cancelAiLoop() {
  app.runToken += 1;
  if (app.aiTimer) {
    clearTimeout(app.aiTimer);
    app.aiTimer = null;
  }
}

function hideAiCallout() {
  const el = document.getElementById('ai-move-callout');
  if (el) {
    el.hidden = true;
    el.innerHTML = '';
  }
  if (app.calloutTimer) {
    clearTimeout(app.calloutTimer);
    app.calloutTimer = null;
  }
}

function showAiMoveCallout(actor, entry) {
  if (!actor || actor.isHuman || !entry) return;
  const el = document.getElementById('ai-move-callout');
  if (!el) return;

  el.className = `ai-move-callout kind-${entry.kind}`;
  const artHtml = entry.cardImageKey
    ? `<img class="ai-move-callout-art" src="${esc(resolveCardImage(entry.cardImageKey))}" alt="${esc(entry.cardName || '')}" />`
    : `<div class="avatar-badge" style="background:${actor.color};width:38px;height:38px;font-size:13px;">${esc(actor.badge)}</div>`;

  el.innerHTML = `
    ${artHtml}
    <div class="ai-move-callout-copy">
      <span class="ai-move-callout-actor">${esc(actor.name)} · Turn ${entry.turn}</span>
      <span class="ai-move-callout-text">${esc(entry.text)}</span>
    </div>
  `;
  el.hidden = false;

  if (app.calloutTimer) clearTimeout(app.calloutTimer);
  const holdMs = Math.max(1350, getSpeed().ms + 450);
  app.calloutTimer = setTimeout(() => {
    el.hidden = true;
  }, holdMs);
}

function showBadgeToast(badge) {
  const el = document.getElementById('badge-toast');
  if (!el || !badge) return;
  sfx.badgeUnlock();
  el.innerHTML = `
    <span class="badge-toast-icon">${esc(badge.icon)}</span>
    <div class="badge-toast-copy">
      <strong>Badge Unlocked: ${esc(badge.name)}</strong>
      <span>${esc(badge.desc)} (+50 XP)</span>
    </div>
  `;
  el.hidden = false;
  if (app.badgeToastTimer) clearTimeout(app.badgeToastTimer);
  app.badgeToastTimer = setTimeout(() => {
    el.hidden = true;
  }, 4200);
}

/* =========================================================
   CARD ZONE DIFFING & SPRING-PHYSICS FLIGHT ORCHESTRATION
   ========================================================= */
function snapshotCardZones(state) {
  const zones = new Map();
  if (!state) return zones;
  for (const c of state.deck) zones.set(c.uid, { zone: 'deck', card: c });
  for (const c of state.discard) zones.set(c.uid, { zone: 'discard', card: c });
  for (const p of state.players) {
    for (const c of p.hand) zones.set(c.uid, { zone: `hand:${p.index}`, card: c });
    for (const c of p.planetAliens) zones.set(c.uid, { zone: `planet:${p.index}`, card: c });
    for (const s of p.planetSpaceships) zones.set(s.card.uid, { zone: `planet:${p.index}`, card: s.card });
    for (const c of p.stashedCards) zones.set(c.uid, { zone: `stash:${p.index}`, card: c });
  }
  return zones;
}

function rectForZone(positions, zoneName, cardUid) {
  if (cardUid && positions.has(`card:${cardUid}`)) {
    return positions.get(`card:${cardUid}`);
  }
  if (zoneName === 'deck') return positions.get('zone:deck');
  if (zoneName === 'discard') return positions.get('zone:discard');
  if (zoneName === 'hand:0') return positions.get('zone:my-hand');
  if (zoneName === 'planet:0' || zoneName === 'stash:0') return positions.get('zone:my-planet');
  if (zoneName.startsWith('hand:') || zoneName.startsWith('planet:') || zoneName.startsWith('stash:')) {
    const idx = zoneName.split(':')[1];
    return positions.get(`zone:opp-${idx}`);
  }
  return null;
}

function animateCardMovements(beforeZones, beforePos, state) {
  const afterZones = snapshotCardZones(state);
  const afterPos = captureCardPositions();
  let flights = 0;

  for (const [uid, afterInfo] of afterZones.entries()) {
    const beforeInfo = beforeZones.get(uid);
    if (!beforeInfo || beforeInfo.zone === afterInfo.zone) continue;
    if (flights >= 6) break;

    const card = afterInfo.card;
    const fromRect = rectForZone(beforePos, beforeInfo.zone, uid);
    const toRect = rectForZone(afterPos, afterInfo.zone, uid);
    if (!fromRect || !toRect) continue;

    // Determine if card should stay face-down (opponent draw or Chrysalis stash)
    const isAiDraw = beforeInfo.zone === 'deck' && afterInfo.zone.startsWith('hand:') && afterInfo.zone !== 'hand:0';
    const isStash = afterInfo.zone.startsWith('stash:');
    const isHumanDraw = beforeInfo.zone === 'deck' && afterInfo.zone === 'hand:0';
    const isPlanetArrival = afterInfo.zone.startsWith('planet:');
    const isDiscard = afterInfo.zone === 'discard';

    const glowColor =
      card.type === 'spaceship'
        ? 'rgba(251, 191, 36, 0.85)'
        : card.type === 'hazard'
        ? 'rgba(251, 113, 133, 0.85)'
        : card.accent || 'rgba(34, 211, 238, 0.78)';

    flyCard({
      imageKey: card.imageKey,
      fromRect,
      toRect,
      faceDown: isAiDraw || isStash,
      flipOnFlight: isHumanDraw,
      duration: isDiscard ? 460 : 560,
      arcHeight: isPlanetArrival ? 82 : 58,
      glowColor,
    });

    if (isPlanetArrival || isHumanDraw) {
      pulseArrivedCard(uid, card.type);
    }

    flights += 1;
  }
}

function runWithPhysics(mutateFn) {
  const beforeZones = snapshotCardZones(app.state);
  const beforePos = captureCardPositions();
  const prevTurnOwner = app.state?.currentPlayerIndex;
  const prevLogLen = app.state?.log.length || 0;

  const result = mutateFn();

  render();
  animateCardMovements(beforeZones, beforePos, app.state);

  if (app.state && app.state.log.length > prevLogLen) {
    const latest = app.state.log[app.state.log.length - 1];
    playSoundForEvent(latest);

    // Show prominent AI Move Callout whenever an AI makes a meaningful move
    if (latest.actorIndex !== null && latest.actorIndex > 0) {
      showAiMoveCallout(app.state.players[latest.actorIndex], latest);
    }
  }

  // Gentle chime when turn returns to the Human player
  if (
    app.state &&
    app.state.phase === 'DRAW' &&
    app.state.currentPlayerIndex === 0 &&
    prevTurnOwner !== 0
  ) {
    setTimeout(() => sfx.turnStart(), 220);
  }

  return result;
}

function playSoundForEvent(entry) {
  if (!entry) return;
  if (entry.cardName === 'Alien Abduction') {
    sfx.abduct();
    return;
  }
  switch (entry.kind) {
    case 'draw':
      sfx.draw();
      break;
    case 'alien':
      sfx.playAlien();
      break;
    case 'spaceship':
      sfx.playSpaceship();
      break;
    case 'hazard':
      sfx.playHazard();
      break;
    case 'discard':
      sfx.discard();
      break;
    case 'win':
      if (entry.actorIndex === 0) sfx.win();
      else sfx.lose();
      break;
  }
}

function startNewGame(config = app.setupConfig, tutorial = false) {
  unlockAudioOnGesture();
  cancelAiLoop();
  hideAiCallout();
  if (!tutorial) {
    app.setupConfig = { ...app.setupConfig, ...config };
  }
  app.state = tutorial ? createTutorialGame() : createGame(app.setupConfig);
  app.selectedHandUid = null;
  app.discardSelectedUids.clear();
  app.victoryShown = false;
  app.lastMatchReward = null;
  app.activeModalChoiceId = null;

  closeDialog('setup-dialog');
  closeDialog('choice-dialog');
  closeDialog('victory-dialog');

  render();
  scheduleAiIfNeeded();
}

function openDialog(id) {
  const dlg = document.getElementById(id);
  if (!dlg || dlg.open) return;
  if (typeof dlg.showModal === 'function') {
    try {
      dlg.showModal();
      return;
    } catch {
      // Fallback for restricted/legacy webviews
    }
  }
  dlg.setAttribute('open', '');
  dlg.classList.add('dialog-open-fallback');
}

function closeDialog(id) {
  const dlg = document.getElementById(id);
  if (!dlg) return;
  dlg.classList.remove('dialog-open-fallback');
  if (dlg.open) {
    if (typeof dlg.close === 'function') {
      try {
        dlg.close();
        return;
      } catch {}
    }
    dlg.removeAttribute('open');
  }
}

function isBoardTargetingChoice(choice) {
  if (!choice) return false;
  return (
    choice.type === 'ASTEROID_TARGET' ||
    choice.type === 'ABDUCTION_TARGET' ||
    choice.type === 'GUARDIAN_RETURN' ||
    choice.type === 'CRYSTAL_DESTROY_TARGET'
  );
}

function isHandDiscardChoice(choice) {
  if (!choice) return false;
  return (
    choice.type === 'END_TURN_DISCARD' ||
    choice.type === 'CRYSTAL_DISCARD_OWN' ||
    choice.type === 'OPPONENT_DISCARD'
  );
}

function isModalChoice(choice) {
  if (!choice) return false;
  return (
    choice.type === 'SHUTTLE_PICK_ALIEN' ||
    choice.type === 'CHRYSALIS_PICK' ||
    choice.type === 'CRYSTAL_MODE'
  );
}

function isValidBoardTarget(choice, targetPlayerIndex, zone) {
  if (!choice || !app.state.players[choice.playerIndex]?.isHuman) return false;
  if (choice.type === 'ASTEROID_TARGET') {
    return targetPlayerIndex !== choice.playerIndex && zone === 'spaceship';
  }
  if (choice.type === 'ABDUCTION_TARGET') {
    return targetPlayerIndex !== choice.playerIndex && zone === 'alien';
  }
  if (choice.type === 'GUARDIAN_RETURN') {
    return zone === 'alien';
  }
  if (choice.type === 'CRYSTAL_DESTROY_TARGET') {
    return targetPlayerIndex !== choice.playerIndex && (zone === 'alien' || zone === 'spaceship');
  }
  return false;
}

function scheduleAiIfNeeded() {
  const s = app.state;
  if (!s || s.phase === 'GAME_OVER') return;

  const aiNeedsChoice = s.phase === 'RESOLVING_CHOICE' && s.pendingChoice && !s.players[s.pendingChoice.playerIndex].isHuman;
  const aiTurnActive = (s.phase === 'DRAW' || s.phase === 'ACTION') && !s.players[s.currentPlayerIndex].isHuman;

  if (!aiNeedsChoice && !aiTurnActive) return;

  const token = app.runToken;
  if (app.aiTimer) clearTimeout(app.aiTimer);

  // Give slightly extra breathing time when starting a new opponent's turn or after a big play
  const delayMs = s.phase === 'DRAW' ? Math.round(getSpeed().ms * 0.9) : getSpeed().ms;

  app.aiTimer = setTimeout(() => {
    if (token !== app.runToken) return;
    runSingleAiStep();
  }, delayMs);
}

function runSingleAiStep() {
  const s = app.state;
  if (!s || s.phase === 'GAME_OVER') return;

  runWithPhysics(() => {
    if (s.phase === 'RESOLVING_CHOICE' && s.pendingChoice && !s.players[s.pendingChoice.playerIndex].isHuman) {
      const ans = chooseAiResolution(s);
      if (ans) {
        resolvePendingChoice(s, ans);
      }
    } else if (s.phase === 'DRAW' && !s.players[s.currentPlayerIndex].isHuman) {
      performDrawStep(s);
    } else if (s.phase === 'ACTION' && !s.players[s.currentPlayerIndex].isHuman) {
      const act = chooseAiAction(s, s.currentPlayerIndex);
      if (act.type === 'PLAY') {
        playCard(s, s.currentPlayerIndex, act.cardUid);
      } else {
        requestEndTurn(s, s.currentPlayerIndex);
      }
    }
  });

  scheduleAiIfNeeded();
}

/* =========================================================
   HUMAN ACTIONS
   ========================================================= */
function handleHumanDraw() {
  unlockAudioOnGesture();
  const s = app.state;
  if (!s || s.phase !== 'DRAW' || !s.players[s.currentPlayerIndex].isHuman) return;
  hideAiCallout();
  app.selectedHandUid = null;
  runWithPhysics(() => performDrawStep(s));
}

function handleHumanPlayCard(cardUid) {
  unlockAudioOnGesture();
  const s = app.state;
  if (!s || s.phase !== 'ACTION' || !s.players[s.currentPlayerIndex].isHuman) return;
  app.selectedHandUid = null;
  app.discardSelectedUids.clear();
  runWithPhysics(() => playCard(s, 0, cardUid));
  scheduleAiIfNeeded();
}

function handleHumanEndTurn() {
  unlockAudioOnGesture();
  const s = app.state;
  if (!s || s.phase !== 'ACTION' || !s.players[s.currentPlayerIndex].isHuman) return;
  app.selectedHandUid = null;
  app.discardSelectedUids.clear();
  runWithPhysics(() => requestEndTurn(s, 0));
  scheduleAiIfNeeded();
}

function handleBoardTargetClick(targetPlayerIndex, zone, cardUid) {
  unlockAudioOnGesture();
  const s = app.state;
  const choice = s?.pendingChoice;
  if (!choice || !isValidBoardTarget(choice, targetPlayerIndex, zone)) return;
  runWithPhysics(() => resolvePendingChoice(s, { targetPlayerIndex, zone, cardUid }));
  scheduleAiIfNeeded();
}

function handleSkipOptionalChoice() {
  unlockAudioOnGesture();
  const s = app.state;
  const choice = s?.pendingChoice;
  if (!choice || !choice.optional) return;
  closeDialog('choice-dialog');
  app.activeModalChoiceId = null;
  runWithPhysics(() => {
    if (choice.type === 'GUARDIAN_RETURN') {
      resolvePendingChoice(s, { skip: true });
    } else if (choice.type === 'CRYSTAL_MODE') {
      resolvePendingChoice(s, { mode: 'skip' });
    }
  });
  scheduleAiIfNeeded();
}

function handleConfirmDiscard() {
  unlockAudioOnGesture();
  const s = app.state;
  const choice = s?.pendingChoice;
  if (!choice || !isHandDiscardChoice(choice) || !s.players[choice.playerIndex].isHuman) return;
  const required =
    choice.type === 'END_TURN_DISCARD'
      ? Math.max(0, s.players[0].hand.length - 5)
      : Math.min(choice.count, s.players[0].hand.length);
  if (app.discardSelectedUids.size !== required) return;

  const uids = [...app.discardSelectedUids];
  app.discardSelectedUids.clear();
  runWithPhysics(() => resolvePendingChoice(s, { cardUids: uids }));
  scheduleAiIfNeeded();
}

/* =========================================================
   MODALS: CARD ZOOM, DECK SEARCH, CRYSTAL MODE, DISCARD, RULES, LOG, VICTORY
   ========================================================= */
function openCardZoom(card, contextNote = '') {
  const dlgBody = document.getElementById('zoom-dialog-body');
  const typeLabel =
    card.type === 'alien'
      ? 'Alien Species'
      : card.type === 'spaceship'
      ? 'Spaceship (3-Turn Orbit)'
      : 'Hazard (Unlimited/Turn)';

  dlgBody.innerHTML = `
    <div class="zoom-layout">
      <img class="zoom-art" src="${esc(resolveCardImage(card.imageKey))}" alt="${esc(card.name)}" />
      <div class="zoom-details">
        <span class="zoom-type-pill">${esc(typeLabel)}</span>
        <h3>${esc(card.name)}</h3>
        <div class="zoom-rule-box">
          <strong>Official Card Effect:</strong><br />
          ${esc(card.effectText)}
        </div>
        ${contextNote ? `<p style="margin-top:12px;color:var(--gold-bright);font-size:13px;font-weight:700;">${esc(contextNote)}</p>` : ''}
      </div>
    </div>
  `;
  openDialog('zoom-dialog');
}

function openChoiceModalIfNeeded() {
  const s = app.state;
  const choice = s?.pendingChoice;
  if (!choice || !s.players[choice.playerIndex]?.isHuman || !isModalChoice(choice)) {
    closeDialog('choice-dialog');
    app.activeModalChoiceId = null;
    return;
  }

  const choiceKey = `${s.turnNumber}-${s.log.length}-${choice.type}`;
  if (app.activeModalChoiceId === choiceKey && document.getElementById('choice-dialog').open) {
    return;
  }
  app.activeModalChoiceId = choiceKey;

  const titleEl = document.getElementById('choice-dialog-title');
  const bodyEl = document.getElementById('choice-dialog-body');
  const footerEl = document.getElementById('choice-dialog-footer');

  if (choice.type === 'CRYSTAL_MODE') {
    titleEl.textContent = 'Crystal Moths — Choose Effect';
    bodyEl.innerHTML = `
      <p style="margin:0;color:var(--text-secondary);font-size:13px;">
        Choose one optional effect for <strong>Crystal Moths</strong>, or skip to keep your hand intact.
      </p>
      <div class="choice-options">
        <button type="button" class="choice-card-btn" data-crystal-mode="mode1" ${choice.canMode1 ? '' : 'disabled'}>
          <strong>Option 1: Hand Disruption</strong>
          <span>Discard 1 card from your hand, then ALL opponents discard 2 cards.</span>
          ${choice.canMode1 ? '' : '<span style="color:#fda4af;">Requires at least 1 card in your hand.</span>'}
        </button>
        <button type="button" class="choice-card-btn" data-crystal-mode="mode2" ${choice.canMode2 ? '' : 'disabled'}>
          <strong>Option 2: Precision Strike</strong>
          <span>Discard 2 cards from your hand, then Destroy 1 card (Alien or Spaceship) on an opponent's Planet.</span>
          ${choice.canMode2 ? '' : '<span style="color:#fda4af;">Requires 2 cards in hand & an opponent Planet card.</span>'}
        </button>
      </div>
    `;
    footerEl.innerHTML = `<button type="button" class="btn btn-secondary" data-crystal-mode="skip">Skip Effect</button>`;

    const handler = (ev) => {
      const btn = ev.target.closest('[data-crystal-mode]');
      if (!btn || btn.disabled) return;
      const mode = btn.dataset.crystalMode;
      sfx.select();
      closeDialog('choice-dialog');
      app.activeModalChoiceId = null;
      runWithPhysics(() => resolvePendingChoice(app.state, { mode }));
      scheduleAiIfNeeded();
    };
    bodyEl.onclick = handler;
    footerEl.onclick = handler;
    openDialog('choice-dialog');
    return;
  }

  if (choice.type === 'SHUTTLE_PICK_ALIEN' || choice.type === 'CHRYSALIS_PICK') {
    const isShuttle = choice.type === 'SHUTTLE_PICK_ALIEN';
    titleEl.textContent = isShuttle
      ? 'Butterfly Shuttle — Deploy 1 Alien Species from Deck'
      : 'Chrysalis Shamans — Stash 1 Secret Card from Deck';

    const myCounts = getSpeciesCounts(s.players[0]);
    const winTarget = s.config.winTarget;
    const eligible = isShuttle ? s.deck.filter((c) => c.type === 'alien') : [...s.deck];

    const groupMap = new Map();
    for (const c of eligible) {
      const key = c.type === 'alien' ? `alien:${c.speciesId}` : c.type === 'spaceship' ? 'spaceship' : `hazard:${c.hazardId}`;
      if (!groupMap.has(key)) {
        groupMap.set(key, { representative: c, count: 0, onPlanet: c.type === 'alien' ? myCounts[c.speciesId] || 0 : 0 });
      }
      groupMap.get(key).count += 1;
    }

    const groups = [...groupMap.values()].sort((a, b) => {
      if (b.onPlanet !== a.onPlanet) return b.onPlanet - a.onPlanet;
      const rank = (t) => (t === 'alien' ? 0 : t === 'spaceship' ? 1 : 2);
      if (rank(a.representative.type) !== rank(b.representative.type)) {
        return rank(a.representative.type) - rank(b.representative.type);
      }
      return a.representative.name.localeCompare(b.representative.name);
    });

    bodyEl.innerHTML = `
      <p style="margin:0;color:var(--text-secondary);font-size:13px;">
        ${
          isShuttle
            ? 'Select an Alien Species card from the Deck. It deploys directly to your Planet and its effect activates immediately! The Deck is shuffled afterward.'
            : 'Select any 1 card from the Deck to stash face-down. Next turn, you will add all stashed cards to your hand instead of drawing. The Deck is shuffled afterward.'
        }
      </p>
      <div class="picker-grid">
        ${groups
          .map(({ representative: c, count, onPlanet }) => {
            let hint = `${count} in Deck`;
            const isTutPick = s.isTutorial && isShuttle && c.speciesId === 'moon_explorers';
            if (c.type === 'alien' && onPlanet > 0) {
              hint = onPlanet + 1 >= winTarget ? `★ WINNING SET (${onPlanet}/${winTarget})` : `On Planet: ${onPlanet}/${winTarget} · ${count} left`;
            }
            return `
              <button type="button" class="picker-item ${isTutPick ? 'tutorial-highlight' : ''}" data-pick-uid="${esc(c.uid)}" title="${esc(c.effectText)}">
                <img src="${esc(resolveCardImage(c.imageKey))}" alt="${esc(c.name)}" />
                <div class="picker-meta">${esc(c.name)}</div>
                <div class="picker-hint">${esc(isTutPick ? '★ Tutorial Pick · ' + hint : hint)}</div>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
    footerEl.innerHTML = `<span style="font-size:12px;color:var(--text-muted);margin-right:auto;">Tap any card to select it</span>`;

    bodyEl.onclick = (ev) => {
      const btn = ev.target.closest('[data-pick-uid]');
      if (!btn) return;
      const uid = btn.dataset.pickUid;
      sfx.select();
      closeDialog('choice-dialog');
      app.activeModalChoiceId = null;
      runWithPhysics(() => resolvePendingChoice(app.state, { cardUid: uid }));
      scheduleAiIfNeeded();
    };
    footerEl.onclick = null;
    openDialog('choice-dialog');
  }
}

function openDiscardViewer() {
  const s = app.state;
  const body = document.getElementById('discard-dialog-body');
  if (!s || s.discard.length === 0) {
    body.innerHTML = `<p style="color:var(--text-muted);margin:8px 0;">The Discard Pile is currently empty.</p>`;
  } else {
    const newestFirst = [...s.discard].reverse();
    body.innerHTML = `
      <p style="margin:0;color:var(--text-secondary);font-size:13px;">${newestFirst.length} card${newestFirst.length === 1 ? '' : 's'} in Discard Pile (most recent first). Tap any card to inspect.</p>
      <div class="picker-grid">
        ${newestFirst
          .map(
            (c, i) => `
          <button type="button" class="picker-item" data-discard-zoom="${esc(c.uid)}">
            <img src="${esc(resolveCardImage(c.imageKey))}" alt="${esc(c.name)}" />
            <div class="picker-meta">${i === 0 ? '★ ' : ''}${esc(c.name)}</div>
          </button>
        `
          )
          .join('')}
      </div>
    `;
    body.onclick = (ev) => {
      const btn = ev.target.closest('[data-discard-zoom]');
      if (!btn) return;
      const card = s.discard.find((c) => c.uid === btn.dataset.discardZoom);
      if (card) openCardZoom(card, 'Currently in the Discard Pile.');
    };
  }
  openDialog('discard-dialog');
}

function openStashViewer() {
  const me = app.state?.players[0];
  if (!me || me.stashedCards.length === 0) return;
  const body = document.getElementById('discard-dialog-body');
  document.getElementById('discard-dialog-title').textContent = 'Your Stashed Chrysalis Vision Cards';
  body.innerHTML = `
    <p style="margin:0;color:var(--text-secondary);font-size:13px;">
      Only you can see these face-down cards. At the start of your next turn, all ${me.stashedCards.length} card${me.stashedCards.length === 1 ? '' : 's'} will be added to your hand instead of drawing from the Deck.
    </p>
    <div class="picker-grid">
      ${me.stashedCards
        .map(
          (c) => `
        <button type="button" class="picker-item" data-stash-zoom="${esc(c.uid)}">
          <img src="${esc(resolveCardImage(c.imageKey))}" alt="${esc(c.name)}" />
          <div class="picker-meta">${esc(c.name)}</div>
        </button>
      `
        )
        .join('')}
    </div>
  `;
  body.onclick = (ev) => {
    const btn = ev.target.closest('[data-stash-zoom]');
    if (!btn) return;
    const card = me.stashedCards.find((c) => c.uid === btn.dataset.stashZoom);
    if (card) openCardZoom(card, 'Stashed face-down via Chrysalis Shamans.');
  };
  openDialog('discard-dialog');
}

function openLogModal() {
  const s = app.state;
  const body = document.getElementById('log-dialog-body');
  const entries = [...(s?.log || [])].reverse();
  body.innerHTML = `
    <div class="log-list">
      ${entries
        .map(
          (e) => `
        <div class="log-item kind-${esc(e.kind)}">
          <span class="log-turn">T${e.turn}</span>
          <span>${esc(e.text)}</span>
        </div>
      `
        )
        .join('')}
    </div>
  `;
  openDialog('log-dialog');
}

function openRulesModal() {
  const body = document.getElementById('rules-dialog-body');
  const speciesCards = Object.values(SPECIES_INFO);
  const hazardCards = Object.values(HAZARD_INFO);

  body.innerHTML = `
    <div class="rules-section">
      <h4>Game Objective (Official Rules)</h4>
      <ul>
        <li>Be the first player to have <strong>3</strong> (or <strong>4–5</strong>, as chosen in setup) <strong>Alien Species cards of the same type</strong> AND at least <strong>1 Spaceship card</strong> on your Planet at the <strong>end of your turn</strong>.</li>
        <li><strong>Deck (50 Cards):</strong> 30 Alien Species (5 each of 6 species), 10 Butterfly Shuttle Spaceships, and 10 Hazards.</li>
      </ul>
    </div>
    <div class="rules-section">
      <h4>Turn Order</h4>
      <ul>
        <li><strong>1. Draw a Card:</strong> Take 1 card from the Draw Pile (or claim all face-down Chrysalis Shamans cards instead of drawing). If the Draw Pile runs out, the Discard Pile reshuffles automatically.</li>
        <li><strong>2. Take Actions (any order):</strong>
          Play up to <strong>1 Alien Species card</strong> to your Planet, up to <strong>1 Spaceship card</strong> to your Planet (lasts <strong>3 turns</strong> before being discarded), and <strong>as many Hazard cards as you like</strong>.</li>
        <li><strong>3. Discard &amp; Win Check:</strong> If you have more than 5 cards in hand, discard down to 5. If you meet the win condition on your Planet at the end of your turn, you win!</li>
      </ul>
    </div>
    <div class="rules-section">
      <h4>All 6 Alien Species Effects (5 copies each)</h4>
      <div class="card-ref-grid">
        ${speciesCards
          .map(
            (sp) => `
          <div class="card-ref-item">
            <strong style="color:${sp.accent};">${esc(sp.name)}</strong>
            <p>${esc(sp.effectText)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
    <div class="rules-section">
      <h4>Spaceship &amp; Hazards</h4>
      <div class="card-ref-grid">
        <div class="card-ref-item">
          <strong style="color:${SPACESHIP_INFO.accent};">Butterfly Shuttle (×10)</strong>
          <p>${esc(SPACESHIP_INFO.effectText)}</p>
        </div>
        ${hazardCards
          .map(
            (h) => `
          <div class="card-ref-item">
            <strong style="color:${h.accent};">${esc(h.name)} (${h.id === 'asteroid_field' || h.id === 'alien_abduction' ? '×4' : '×1'})</strong>
            <p>${esc(h.effectText)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
  openDialog('rules-dialog');
}

function openVictoryModalIfNeeded() {
  const s = app.state;
  if (!s || s.phase !== 'GAME_OVER' || app.victoryShown) return;
  app.victoryShown = true;
  hideAiCallout();

  const winner = s.players[s.winnerIndex];
  const spInfo = SPECIES_INFO[s.winningSpecies];
  const winningAliens = winner.planetAliens.filter((c) => c.speciesId === s.winningSpecies).slice(0, s.config.winTarget);
  const winningShip = winner.planetSpaceships[0]?.card;

  // Record career progression, rank XP, streak, and badges
  const reward = recordMatchResult({ won: winner.isHuman, state: s, isTutorial: Boolean(s.isTutorial) });
  app.lastMatchReward = reward;
  const rank = getRankInfo(reward.profile.xp);

  if (winner.isHuman) {
    launchVictoryConfetti();
  }
  if (reward.newlyUnlocked.length > 0) {
    setTimeout(() => showBadgeToast(reward.newlyUnlocked[0]), 650);
  }

  const body = document.getElementById('victory-dialog-body');
  document.getElementById('victory-dialog-title').textContent = s.isTutorial && winner.isHuman
    ? '🎓 Academy Training Complete!'
    : winner.isHuman
    ? '🦋 Mission Accomplished!'
    : `${winner.name} Completed the Rescue`;

  body.innerHTML = `
    <div class="victory-banner">
      <h3>${
        s.isTutorial && winner.isHuman
          ? 'You’re Ready to Rescue the Cosmos!'
          : winner.isHuman
          ? 'You Rescued the Cosmos!'
          : `${esc(winner.name)} Won the Mission!`
      }</h3>
      <p style="margin:0;color:var(--text-secondary);font-size:13px;">
        Assembled <strong>${s.config.winTarget} ${esc(spInfo?.name || '')}</strong> aboard a <strong>Butterfly Shuttle</strong> in ${s.turnNumber} turns.
      </p>
      <div class="victory-cards">
        ${winningAliens
          .map((c) => `<img src="${esc(resolveCardImage(c.imageKey))}" alt="${esc(c.name)}" />`)
          .join('')}
        ${winningShip ? `<img src="${esc(resolveCardImage(winningShip.imageKey))}" alt="${esc(winningShip.name)}" />` : ''}
      </div>
    </div>

    <div class="profile-banner">
      <div class="profile-rank-group">
        <span class="profile-rank-icon">${esc(rank.current.icon)}</span>
        <div>
          <div class="profile-rank-title">${esc(rank.current.title)} · +${reward.xpGained} XP</div>
          <div class="profile-xp-bar"><div class="profile-xp-fill" style="width:${rank.progressPct}%"></div></div>
        </div>
      </div>
      <div class="profile-stats-pills">
        <span class="stat-pill ship-pill">🔥 Streak: ${reward.profile.currentStreak}</span>
        <span class="stat-pill">🏆 Wins: ${reward.profile.wins}</span>
      </div>
    </div>

    ${
      reward.newlyUnlocked.length > 0
        ? `
      <div class="field-group">
        <span class="field-label">New Badges Unlocked!</span>
        <div class="badges-row">
          ${reward.newlyUnlocked
            .map((b) => `<span class="badge-chip">${esc(b.icon)} ${esc(b.name)}</span>`)
            .join('')}
        </div>
      </div>
    `
        : ''
    }

    <div class="stats-row">
      <div class="stat-box"><strong>${s.turnNumber}</strong><span>Total Turns</span></div>
      <div class="stat-box"><strong>${s.stats.aliensPlayed}</strong><span>Aliens Played</span></div>
      <div class="stat-box"><strong>${s.stats.spaceshipsPlayed}</strong><span>Shuttles Launched</span></div>
      <div class="stat-box"><strong>${s.stats.hazardsPlayed}</strong><span>Hazards Triggered</span></div>
    </div>
  `;

  const rematchBtn = document.getElementById('btn-victory-rematch');
  if (rematchBtn) {
    rematchBtn.textContent = s.isTutorial ? '🚀 Start Real Match' : '🚀 Play Again';
  }

  renderHeader(s);
  openDialog('victory-dialog');
}

function renderSetupDialog() {
  const coverEl = document.getElementById('setup-cover-img');
  if (coverEl) coverEl.src = resolveCardImage('cover');

  const profile = loadProfile();
  const rank = getRankInfo(profile.xp);
  const banner = document.getElementById('setup-profile-banner');
  if (banner) {
    banner.innerHTML = `
      <div class="profile-rank-group">
        <span class="profile-rank-icon">${esc(rank.current.icon)}</span>
        <div>
          <div class="profile-rank-title">${esc(rank.current.title)} (${profile.xp} XP)</div>
          <div class="profile-xp-bar"><div class="profile-xp-fill" style="width:${rank.progressPct}%"></div></div>
        </div>
      </div>
      <div class="profile-stats-pills">
        <span class="stat-pill ship-pill">🏆 ${profile.wins} Win${profile.wins === 1 ? '' : 's'}</span>
        <span class="stat-pill">🔥 ${profile.currentStreak} Streak</span>
        ${profile.fastestWinTurns ? `<span class="stat-pill stash-pill">⚡ Best: ${profile.fastestWinTurns}t</span>` : ''}
      </div>
    `;
  }

  const allBadges = Object.values(BADGES);
  const badgesLabel = document.getElementById('setup-badges-label');
  if (badgesLabel) {
    badgesLabel.textContent = `Mission Badges (${profile.badges.length}/${allBadges.length})`;
  }
  const badgesRow = document.getElementById('setup-badges-row');
  if (badgesRow) {
    badgesRow.innerHTML = allBadges
      .map((b) => {
        const earned = profile.badges.includes(b.id);
        return `<span class="badge-chip ${earned ? '' : 'locked'}" title="${esc(b.desc)}">${esc(b.icon)} ${esc(b.name)}</span>`;
      })
      .join('');
  }

  document.querySelectorAll('[data-setup-group]').forEach((group) => {
    const key = group.dataset.setupGroup;
    group.querySelectorAll('.seg-btn').forEach((btn) => {
      const val = btn.dataset.val;
      const current = String(app.setupConfig[key]);
      btn.classList.toggle('active', val === current);
      btn.setAttribute('aria-pressed', val === current ? 'true' : 'false');
    });
  });
}

/* =========================================================
   MAIN TABLETOP RENDER
   ========================================================= */
function renderCardElement({ card, sizeClass, extraClasses = '', badgesHtml = '', dataAttrs = '', styleAttr = '', showZoom = false }) {
  return `
    <div class="game-card ${sizeClass} ${extraClasses}" ${dataAttrs} ${styleAttr ? `style="${styleAttr}"` : ''} role="button" tabindex="0" aria-label="${esc(card.name)}">
      <img src="${esc(resolveCardImage(card.imageKey))}" alt="${esc(card.name)}" loading="eager" draggable="false" />
      ${badgesHtml}
      ${
        showZoom
          ? `<button type="button" class="card-zoom-btn" data-zoom-uid="${esc(card.uid)}" title="Inspect ${esc(card.name)}" aria-label="Inspect ${esc(card.name)}">🔍</button>`
          : ''
      }
    </div>
  `;
}

function renderSpeciesChips(player, winTarget) {
  const counts = getSpeciesCounts(player);
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return '';
  return `
    <div class="species-progress-row">
      ${entries
        .map(([spId, count]) => {
          const info = SPECIES_INFO[spId];
          const complete = count >= winTarget;
          return `
            <span class="species-chip" style="${complete ? `border-color:${info.accent};background:rgba(52,211,153,0.22);` : ''}">
              <span class="species-dot" style="background:${info.accent};color:${info.accent};"></span>
              ${esc(info.shortName)} ${count}/${winTarget}
            </span>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderTutorialCoach(s) {
  const coachEl = document.getElementById('tutorial-coach');
  const guidance = getTutorialGuidance(s);
  if (!guidance) {
    coachEl.hidden = true;
    coachEl.innerHTML = '';
    return null;
  }

  coachEl.hidden = false;
  const dotsHtml = Array.from({ length: guidance.totalSteps }, (_, idx) => {
    const n = idx + 1;
    const cls = n < guidance.step ? 'done' : n === guidance.step ? 'active' : '';
    return `<span class="tutorial-dot ${cls}"></span>`;
  }).join('');

  coachEl.innerHTML = `
    <div class="tutorial-coach-main">
      <div class="tutorial-step-row">
        <span class="tutorial-pill">🎓 Mission Academy · ${guidance.step}/${guidance.totalSteps}</span>
        <span class="tutorial-dots" aria-hidden="true">${dotsHtml}</span>
      </div>
      <div class="tutorial-title">${esc(guidance.title)}</div>
      <div class="tutorial-body">${esc(guidance.body)}</div>
    </div>
    <button type="button" class="btn btn-secondary" id="btn-exit-tutorial" style="min-height:34px;padding:0 12px;font-size:12px;">Exit Tutorial</button>
  `;

  document.getElementById('btn-exit-tutorial').onclick = () => {
    sfx.select();
    renderSetupDialog();
    openDialog('setup-dialog');
  };

  return guidance;
}

function renderOpponents(s) {
  const container = document.getElementById('opponents-grid');
  const choice = s.pendingChoice;
  const winTarget = s.config.winTarget;

  container.innerHTML = s.players
    .slice(1)
    .map((opp) => {
      const isTurn = s.currentPlayerIndex === opp.index && s.phase !== 'GAME_OVER';
      const prog = getBestSpeciesProgress(opp);
      const isThreat = prog.count >= winTarget - 1 && (opp.planetSpaceships.length > 0 || prog.count >= winTarget);

      let hasTargets = false;
      const alienHtml = opp.planetAliens
        .map((c) => {
          const targetable = isValidBoardTarget(choice, opp.index, 'alien');
          if (targetable) hasTargets = true;
          return renderCardElement({
            card: c,
            sizeClass: 'opp-card',
            extraClasses: targetable ? 'targetable' : '',
            dataAttrs: `data-board-card="1" data-player-idx="${opp.index}" data-zone="alien" data-card-uid="${esc(c.uid)}"`,
          });
        })
        .join('');

      const shipHtml = opp.planetSpaceships
        .map((entry) => {
          const targetable = isValidBoardTarget(choice, opp.index, 'spaceship');
          if (targetable) hasTargets = true;
          const badge = `<span class="card-badge ship-timer ${entry.turnsRemaining === 1 ? 'last-turn' : ''}">${entry.turnsRemaining}t</span>`;
          return renderCardElement({
            card: entry.card,
            sizeClass: 'opp-card',
            extraClasses: targetable ? 'targetable' : '',
            badgesHtml: badge,
            dataAttrs: `data-board-card="1" data-player-idx="${opp.index}" data-zone="spaceship" data-card-uid="${esc(entry.card.uid)}"`,
          });
        })
        .join('');

      const hasCardsOnPlanet = opp.planetAliens.length > 0 || opp.planetSpaceships.length > 0;

      return `
        <section class="opponent-tray ${isTurn ? 'active-turn' : ''} ${hasTargets ? 'has-targets' : ''}" data-opponent-idx="${opp.index}" aria-label="${esc(opp.name)} Planet">
          <div class="tray-header">
            <div class="player-identity">
              <div class="avatar-badge" style="background:${opp.color};">${esc(opp.badge)}</div>
              <span class="player-name">${esc(opp.name)}</span>
              ${isTurn ? '<span class="stat-pill turn-pill">Playing…</span>' : ''}
              ${isThreat && !isTurn ? '<span class="stat-pill threat-pill">Close!</span>' : ''}
            </div>
            <div class="tray-meta">
              <span class="stat-pill" title="Cards in hand">🂠 ${opp.hand.length}</span>
              ${
                opp.planetSpaceships.length > 0
                  ? `<span class="stat-pill ship-pill" title="Active Spaceships">🚀 ${opp.planetSpaceships.map((x) => `${x.turnsRemaining}t`).join(',')}</span>`
                  : ''
              }
              ${
                opp.stashedCards.length > 0
                  ? `<span class="stat-pill stash-pill" title="Stashed Chrysalis Shamans cards">✦ ${opp.stashedCards.length}</span>`
                  : ''
              }
            </div>
          </div>
          ${renderSpeciesChips(opp, winTarget)}
          <div class="planet-cards-row">
            ${hasCardsOnPlanet ? `${shipHtml}${alienHtml}` : '<span class="planet-empty">Planet is empty</span>'}
          </div>
        </section>
      `;
    })
    .join('');
}

function renderCenterTable(s, guidance) {
  const me = s.players[0];
  const activePlayer = s.players[s.currentPlayerIndex];
  const isMyTurn = activePlayer.isHuman && s.phase !== 'GAME_OVER';
  const canDrawNow = isMyTurn && s.phase === 'DRAW';
  const myWinReady = isMyTurn && s.phase === 'ACTION' && Boolean(checkPlayerWin(me, s.config.winTarget));

  const drawBtn = document.getElementById('draw-pile-btn');
  drawBtn.classList.toggle('can-draw', canDrawNow);
  drawBtn.classList.toggle('tutorial-highlight', Boolean(canDrawNow && guidance?.highlightSelector === '#footer-draw-btn'));
  drawBtn.classList.toggle('deck-stack', s.deck.length > 1);
  drawBtn.disabled = !canDrawNow;
  drawBtn.innerHTML =
    s.deck.length > 0
      ? `<img src="${esc(resolveCardImage('card-back'))}" alt="Draw Pile" /><span class="pile-count">${s.deck.length}</span>`
      : `<div class="pile-empty-slot">Empty<br/>(Reshuffles)</div><span class="pile-count">0</span>`;

  const drawLabel = document.getElementById('draw-pile-label');
  drawLabel.textContent = canDrawNow && me.stashedCards.length > 0 ? 'Claim Stash' : canDrawNow ? 'Tap to Draw' : 'Draw Pile';

  const discardBtn = document.getElementById('discard-pile-btn');
  const topDiscard = s.discard[s.discard.length - 1];
  discardBtn.innerHTML = topDiscard
    ? `<img src="${esc(resolveCardImage(topDiscard.imageKey))}" alt="Discard Pile top: ${esc(topDiscard.name)}" /><span class="pile-count">${s.discard.length}</span>`
    : `<div class="pile-empty-slot">Discard<br/>Pile</div><span class="pile-count">0</span>`;

  const phaseRow = document.getElementById('phase-badge-row');
  let phaseLabel = '';
  let phaseClass = '';
  if (s.phase === 'GAME_OVER') {
    phaseLabel = `Mission Complete · ${s.players[s.winnerIndex].name} Won`;
    phaseClass = 'win-ready';
  } else if (myWinReady) {
    phaseLabel = 'MISSION READY — End Turn to Launch & Win!';
    phaseClass = 'win-ready';
  } else if (isMyTurn) {
    phaseLabel =
      s.phase === 'DRAW'
        ? me.stashedCards.length > 0
          ? 'Your Turn · Claim Chrysalis Stash'
          : 'Your Turn · Step 1: Draw a Card'
        : s.phase === 'RESOLVING_CHOICE'
        ? 'Your Turn · Resolve Card Effect'
        : 'Your Turn · Step 2: Play Cards';
    phaseClass = 'your-turn';
  } else {
    phaseLabel = `${activePlayer.name}'s Turn`;
  }

  let limitsHtml = '';
  if (isMyTurn && s.phase === 'ACTION') {
    const alienUsed = s.turnState.aliensPlayedThisTurn >= 1;
    const shipUsed = s.turnState.spaceshipsPlayedThisTurn >= 1 || s.turnState.spaceshipLockedThisTurn;
    limitsHtml = `
      <span class="limit-chip ${alienUsed ? 'used' : ''}">Alien: ${alienUsed ? '0/1' : '1/1'}</span>
      <span class="limit-chip ${shipUsed ? 'used' : ''}">Ship: ${s.turnState.spaceshipLockedThisTurn ? 'Locked' : shipUsed ? '0/1' : '1/1'}</span>
      <span class="limit-chip">Hazards: ∞</span>
    `;
  }

  phaseRow.innerHTML = `<span class="phase-pill ${phaseClass}">${esc(phaseLabel)}</span>${limitsHtml}`;

  const feedEl = document.getElementById('spotlight-feed');
  const ev = s.lastEvent;
  if (ev) {
    const thumb = ev.cardImageKey
      ? `<img class="spotlight-thumb" src="${esc(resolveCardImage(ev.cardImageKey))}" alt="${esc(ev.cardName || '')}" />`
      : '';
    feedEl.innerHTML = `${thumb}<div class="spotlight-msg">${esc(ev.text)}</div>`;
  }

  const banner = document.getElementById('targeting-banner');
  const choice = s.pendingChoice;
  if (choice && s.players[choice.playerIndex]?.isHuman && (isBoardTargetingChoice(choice) || isHandDiscardChoice(choice))) {
    banner.hidden = false;
    const isDanger =
      choice.type === 'ASTEROID_TARGET' ||
      choice.type === 'ABDUCTION_TARGET' ||
      choice.type === 'CRYSTAL_DESTROY_TARGET' ||
      isHandDiscardChoice(choice);
    banner.classList.toggle('danger-mode', isDanger);

    let actionsHtml = '';
    if (choice.optional) {
      actionsHtml = `<button type="button" class="btn btn-secondary" id="skip-choice-btn">Skip Effect</button>`;
    } else if (isHandDiscardChoice(choice)) {
      const required =
        choice.type === 'END_TURN_DISCARD'
          ? Math.max(0, me.hand.length - 5)
          : Math.min(choice.count, me.hand.length);
      const ready = app.discardSelectedUids.size === required;
      actionsHtml = `
        <button type="button" class="btn btn-danger" id="confirm-discard-btn" ${ready ? '' : 'disabled'}>
          Confirm Discard (${app.discardSelectedUids.size}/${required})
        </button>
      `;
    }

    banner.innerHTML = `
      <div class="targeting-text">
        <span>${isDanger ? '⚠️' : '🎯'}</span>
        <span>${esc(choice.prompt)}</span>
      </div>
      <div class="targeting-actions">${actionsHtml}</div>
    `;

    const skipBtn = document.getElementById('skip-choice-btn');
    if (skipBtn) skipBtn.onclick = handleSkipOptionalChoice;
    const discardConfirmBtn = document.getElementById('confirm-discard-btn');
    if (discardConfirmBtn) discardConfirmBtn.onclick = handleConfirmDiscard;
  } else {
    banner.hidden = true;
    banner.innerHTML = '';
  }
}

function renderMyPlanet(s) {
  const me = s.players[0];
  const winTarget = s.config.winTarget;
  const choice = s.pendingChoice;
  const isMyTurn = s.currentPlayerIndex === 0 && s.phase !== 'GAME_OVER';
  const winReady = Boolean(checkPlayerWin(me, winTarget));

  const section = document.getElementById('my-planet');
  section.classList.toggle('active-turn', isMyTurn);
  section.classList.toggle('win-ready', winReady);

  const metaEl = document.getElementById('my-planet-meta');
  metaEl.innerHTML = `
    ${
      me.planetSpaceships.length > 0
        ? `<span class="stat-pill ship-pill">🚀 ${me.planetSpaceships.length} Ship (${me.planetSpaceships.map((x) => `${x.turnsRemaining}t`).join(', ')})</span>`
        : `<span class="stat-pill">No Spaceship</span>`
    }
    ${
      me.stashedCards.length > 0
        ? `<button type="button" class="stat-pill stash-pill" id="peek-stash-btn" title="Peek at your secret stashed cards">✦ Stashed: ${me.stashedCards.length} (Peek)</button>`
        : ''
    }
  `;

  const peekBtn = document.getElementById('peek-stash-btn');
  if (peekBtn) peekBtn.onclick = openStashViewer;

  document.getElementById('my-species-progress').innerHTML = renderSpeciesChips(me, winTarget);

  const zonesEl = document.getElementById('my-planet-zones');
  if (me.planetAliens.length === 0 && me.planetSpaceships.length === 0) {
    zonesEl.innerHTML = `<div class="planet-empty">Your Planet is empty — play Alien Species and a Butterfly Shuttle here to rescue a crew of ${winTarget}!</div>`;
    return;
  }

  const sortedAliens = [...me.planetAliens].sort((a, b) => a.speciesId.localeCompare(b.speciesId));

  const shipsHtml = me.planetSpaceships
    .map((entry) => {
      const targetable = isValidBoardTarget(choice, 0, 'spaceship');
      const badge = `<span class="card-badge ship-timer ${entry.turnsRemaining === 1 ? 'last-turn' : ''}">${entry.turnsRemaining}t left</span>`;
      return renderCardElement({
        card: entry.card,
        sizeClass: 'planet-card',
        extraClasses: targetable ? 'targetable' : '',
        badgesHtml: badge,
        dataAttrs: `data-board-card="1" data-player-idx="0" data-zone="spaceship" data-card-uid="${esc(entry.card.uid)}"`,
      });
    })
    .join('');

  const aliensHtml = sortedAliens
    .map((c) => {
      const targetable = isValidBoardTarget(choice, 0, 'alien');
      return renderCardElement({
        card: c,
        sizeClass: 'planet-card',
        extraClasses: targetable ? 'targetable' : '',
        dataAttrs: `data-board-card="1" data-player-idx="0" data-zone="alien" data-card-uid="${esc(c.uid)}"`,
      });
    })
    .join('');

  zonesEl.innerHTML = `
    ${
      me.planetSpaceships.length > 0
        ? `<div class="planet-subzone"><div class="subzone-label">Spaceships</div><div class="subzone-cards">${shipsHtml}</div></div>`
        : ''
    }
    ${
      sortedAliens.length > 0
        ? `<div class="planet-subzone"><div class="subzone-label">Alien Species (${sortedAliens.length})</div><div class="subzone-cards">${aliensHtml}</div></div>`
        : ''
    }
  `;
}

function renderHandDock(s, guidance) {
  const me = s.players[0];
  const isMyTurn = s.currentPlayerIndex === 0 && s.phase !== 'GAME_OVER';
  const choice = s.pendingChoice;
  const discardingMode = Boolean(choice && s.players[choice.playerIndex]?.isHuman && isHandDiscardChoice(choice));

  if (app.selectedHandUid && !me.hand.some((c) => c.uid === app.selectedHandUid)) {
    app.selectedHandUid = null;
  }

  const countEl = document.getElementById('hand-count-label');
  countEl.innerHTML = `Your Hand (${me.hand.length}/5)${
    me.hand.length > 5 ? ` <span class="hand-limit-warn">Discard ${me.hand.length - 5} at End Turn</span>` : ''
  }`;

  const actionBar = document.getElementById('primary-action-bar');
  const winReady = isMyTurn && s.phase === 'ACTION' && Boolean(checkPlayerWin(me, s.config.winTarget));

  if (s.phase === 'GAME_OVER') {
    actionBar.innerHTML = `<button type="button" class="btn btn-primary" id="footer-play-again-btn">🚀 Play Again</button>`;
    document.getElementById('footer-play-again-btn').onclick = () => startNewGame(app.setupConfig, false);
  } else if (discardingMode) {
    const required =
      choice.type === 'END_TURN_DISCARD'
        ? Math.max(0, me.hand.length - 5)
        : Math.min(choice.count, me.hand.length);
    const ready = app.discardSelectedUids.size === required;
    actionBar.innerHTML = `
      <button type="button" class="btn btn-danger" id="footer-discard-btn" ${ready ? '' : 'disabled'}>
        Confirm Discard (${app.discardSelectedUids.size}/${required})
      </button>
    `;
    document.getElementById('footer-discard-btn').onclick = handleConfirmDiscard;
  } else if (isMyTurn && s.phase === 'DRAW') {
    const label = me.stashedCards.length > 0 ? `Claim ${me.stashedCards.length} Stashed Card${me.stashedCards.length > 1 ? 's' : ''}` : 'Draw Card';
    const tutCls = guidance?.highlightSelector === '#footer-draw-btn' ? 'tutorial-highlight' : '';
    actionBar.innerHTML = `<button type="button" class="btn btn-primary ${tutCls}" id="footer-draw-btn">${esc(label)}</button>`;
    document.getElementById('footer-draw-btn').onclick = handleHumanDraw;
  } else if (isMyTurn && s.phase === 'ACTION') {
    const endLabel = winReady
      ? '🚀 Launch & Win!'
      : me.hand.length > 5
      ? `End Turn (Discard ${me.hand.length - 5})`
      : 'End Turn';
    const tutCls = guidance?.highlightSelector === '#footer-end-btn' ? 'tutorial-highlight' : '';
    actionBar.innerHTML = `
      <button type="button" class="btn ${winReady ? 'btn-success' : 'btn-primary'} ${tutCls}" id="footer-end-btn">${esc(endLabel)}</button>
    `;
    document.getElementById('footer-end-btn').onclick = handleHumanEndTurn;
  } else if (isMyTurn && s.phase === 'RESOLVING_CHOICE') {
    actionBar.innerHTML = `<span class="stat-pill turn-pill">Resolve active card effect</span>`;
  } else {
    actionBar.innerHTML = `<span class="stat-pill">Watching ${esc(s.players[s.currentPlayerIndex].name)}…</span>`;
  }

  const selectedBar = document.getElementById('selected-card-bar');
  const selectedCard = !discardingMode && app.selectedHandUid ? me.hand.find((c) => c.uid === app.selectedHandUid) : null;
  if (selectedCard) {
    const check = canPlayCard(s, 0, selectedCard.uid);
    const tutPlay = guidance?.highlightCardUid === selectedCard.uid && check.playable;
    selectedBar.hidden = false;
    selectedBar.innerHTML = `
      <div class="selected-card-info">
        <div class="selected-card-name">${esc(selectedCard.name)}</div>
        <div class="selected-card-effect">${esc(selectedCard.shortEffect)}</div>
        ${!check.playable ? `<div class="selected-card-reason">${esc(check.reason)}</div>` : ''}
      </div>
      <div class="action-bar">
        <button type="button" class="btn btn-secondary" id="inspect-selected-btn">Inspect</button>
        <button type="button" class="btn btn-success ${tutPlay ? 'tutorial-highlight' : ''}" id="play-selected-btn" ${check.playable ? '' : 'disabled'}>Play Card</button>
      </div>
    `;
    document.getElementById('inspect-selected-btn').onclick = () => openCardZoom(selectedCard);
    document.getElementById('play-selected-btn').onclick = () => handleHumanPlayCard(selectedCard.uid);
  } else {
    selectedBar.hidden = true;
    selectedBar.innerHTML = '';
  }

  const strip = document.getElementById('hand-cards-strip');
  if (me.hand.length === 0) {
    strip.innerHTML = `<span class="planet-empty">Your hand is empty.</span>`;
    return;
  }

  const total = me.hand.length;
  const mid = (total - 1) / 2;

  strip.innerHTML = me.hand
    .map((c, idx) => {
      const check = canPlayCard(s, 0, c.uid);
      const isSelected = !discardingMode && app.selectedHandUid === c.uid;
      const isDiscardPicked = discardingMode && app.discardSelectedUids.has(c.uid);
      const isTutTarget = !discardingMode && guidance?.highlightCardUid === c.uid && !isSelected;

      // Subtle tactile fan curvature on desktop
      const offset = idx - mid;
      const fanAngle = total <= 1 ? 0 : Math.max(-6, Math.min(6, offset * 1.9));
      const fanDrop = Math.min(10, Math.abs(offset) * 2.2);

      let extra = '';
      if (discardingMode) {
        extra = isDiscardPicked ? 'discard-selected' : 'playable';
      } else {
        extra = `${check.playable ? 'playable' : 'unplayable'} ${isSelected ? 'selected' : ''} ${isTutTarget ? 'tutorial-highlight' : ''}`;
      }

      let badges = '';
      if (isDiscardPicked) {
        badges = `<span class="card-badge discard-tag">DISCARD</span>`;
      } else if (!discardingMode && check.playable) {
        badges = `<span class="card-badge playable-dot" title="Playable"></span>`;
      }

      return renderCardElement({
        card: c,
        sizeClass: 'hand-card',
        extraClasses: extra,
        badgesHtml: badges,
        dataAttrs: `data-hand-uid="${esc(c.uid)}"`,
        styleAttr: `--fan-angle:${fanAngle.toFixed(1)}deg;--fan-drop:${fanDrop.toFixed(1)}px;`,
        showZoom: true,
      });
    })
    .join('');
}

function renderHeader(s) {
  document.getElementById('header-turn-label').textContent = s.isTutorial ? `Academy · Turn ${s.turnNumber}` : `Turn ${s.turnNumber}`;
  document.getElementById('header-goal-label').textContent = `Goal: ${s.config.winTarget}× Species + Ship`;

  const profile = loadProfile();
  const rank = getRankInfo(profile.xp);
  const rankPill = document.getElementById('header-rank-pill');
  if (rankPill) {
    rankPill.textContent = `${rank.current.icon} ${rank.current.title}${profile.currentStreak >= 2 ? ` · 🔥${profile.currentStreak}` : ''}`;
  }

  const speedBtn = document.getElementById('btn-speed');
  document.getElementById('speed-btn-label').textContent = getSpeed().label;
  if (speedBtn) speedBtn.title = `AI Speed: ${getSpeed().name} (${getSpeed().label}) — Click to cycle`;

  const musicBtn = document.getElementById('btn-music');
  const musicEl = document.getElementById('music-btn-icon');
  const musicOn = isMusicEnabled();
  musicBtn.classList.toggle('muted', !musicOn);
  musicEl.innerHTML = musicOn
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#67e8f9" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';

  const soundBtn = document.getElementById('btn-sound');
  const soundEl = document.getElementById('sound-btn-icon');
  const sfxOn = isSoundEnabled();
  soundBtn.classList.toggle('muted', !sfxOn);
  soundEl.innerHTML = sfxOn
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fef08a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
}

function render() {
  const s = app.state;
  if (!s) return;
  renderHeader(s);
  const guidance = renderTutorialCoach(s);
  renderOpponents(s);
  renderCenterTable(s, guidance);
  renderMyPlanet(s);
  renderHandDock(s, guidance);
  openChoiceModalIfNeeded();
  openVictoryModalIfNeeded();
}

/* =========================================================
   EVENT WIRING & INITIALIZATION
   ========================================================= */
function wireEvents() {
  // Unlock Web Audio + cosmic background music gracefully on first user gesture
  const firstGestureUnlock = () => {
    unlockAudioOnGesture();
    window.removeEventListener('pointerdown', firstGestureUnlock);
    window.removeEventListener('keydown', firstGestureUnlock);
  };
  window.addEventListener('pointerdown', firstGestureUnlock, { passive: true });
  window.addEventListener('keydown', firstGestureUnlock, { passive: true });

  // Light-dismiss backdrop clicks on non-mandatory dialogs
  for (const id of ['zoom-dialog', 'discard-dialog', 'rules-dialog', 'log-dialog', 'victory-dialog', 'setup-dialog']) {
    const dlg = document.getElementById(id);
    if (!dlg) continue;
    dlg.addEventListener('click', (ev) => {
      if (ev.target === dlg) {
        if (id === 'setup-dialog' && !app.state) return;
        closeDialog(id);
      }
    });
  }

  // Prevent Escape key from dismissing mandatory card-choice dialog and soft-locking the turn
  const choiceDlg = document.getElementById('choice-dialog');
  if (choiceDlg) {
    choiceDlg.addEventListener('cancel', (ev) => {
      const choice = app.state?.pendingChoice;
      if (choice && !choice.optional) {
        ev.preventDefault();
      } else if (choice && choice.optional) {
        ev.preventDefault();
        handleSkipOptionalChoice();
      }
    });
  }

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.closeDialog;
      if (id === 'setup-dialog' && !app.state) return;
      closeDialog(id);
    });
  });

  // Header buttons
  document.getElementById('draw-pile-btn').addEventListener('click', handleHumanDraw);
  document.getElementById('discard-pile-btn').addEventListener('click', () => {
    document.getElementById('discard-dialog-title').textContent = 'Discard Pile';
    openDiscardViewer();
  });
  document.getElementById('btn-rules').addEventListener('click', openRulesModal);
  document.getElementById('btn-log').addEventListener('click', openLogModal);
  document.getElementById('btn-tutorial').addEventListener('click', () => {
    sfx.playSpaceship();
    startNewGame(app.setupConfig, true);
  });
  document.getElementById('btn-new-game').addEventListener('click', () => {
    renderSetupDialog();
    openDialog('setup-dialog');
  });
  document.getElementById('btn-speed').addEventListener('click', () => {
    app.speedIdx = (app.speedIdx + 1) % SPEED_MODES.length;
    sfx.select();
    if (app.state) renderHeader(app.state);
  });
  document.getElementById('btn-music').addEventListener('click', () => {
    setMusicEnabled(!isMusicEnabled());
    sfx.select();
    if (app.state) renderHeader(app.state);
  });
  document.getElementById('btn-sound').addEventListener('click', () => {
    setSoundEnabled(!isSoundEnabled());
    if (isSoundEnabled()) sfx.select();
    if (app.state) renderHeader(app.state);
  });

  // Setup controls
  document.querySelectorAll('[data-setup-group]').forEach((group) => {
    group.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.seg-btn');
      if (!btn) return;
      const key = group.dataset.setupGroup;
      const val = btn.dataset.val;
      app.setupConfig[key] = key === 'playerCount' || key === 'winTarget' ? Number(val) : val;
      sfx.select();
      renderSetupDialog();
    });
  });

  document.getElementById('btn-launch-game').addEventListener('click', () => {
    sfx.playSpaceship();
    startNewGame(app.setupConfig, false);
  });
  document.getElementById('btn-start-tutorial').addEventListener('click', () => {
    sfx.playSpaceship();
    startNewGame(app.setupConfig, true);
  });
  document.getElementById('btn-setup-rules').addEventListener('click', openRulesModal);

  // Victory buttons
  document.getElementById('btn-victory-rematch').addEventListener('click', () => startNewGame(app.setupConfig, false));
  document.getElementById('btn-victory-setup').addEventListener('click', () => {
    closeDialog('victory-dialog');
    renderSetupDialog();
    openDialog('setup-dialog');
  });

  // Hand interactions + 3D tilt physics
  const handStrip = document.getElementById('hand-cards-strip');
  bindHandCardTilt(handStrip);

  handStrip.addEventListener('click', (ev) => {
    unlockAudioOnGesture();
    const zoomBtn = ev.target.closest('[data-zoom-uid]');
    if (zoomBtn) {
      ev.stopPropagation();
      const card = app.state.players[0].hand.find((c) => c.uid === zoomBtn.dataset.zoomUid);
      if (card) openCardZoom(card);
      return;
    }

    const cardEl = ev.target.closest('[data-hand-uid]');
    if (!cardEl || !app.state) return;
    const uid = cardEl.dataset.handUid;
    const choice = app.state.pendingChoice;

    if (choice && app.state.players[choice.playerIndex]?.isHuman && isHandDiscardChoice(choice)) {
      const required =
        choice.type === 'END_TURN_DISCARD'
          ? Math.max(0, app.state.players[0].hand.length - 5)
          : Math.min(choice.count, app.state.players[0].hand.length);
      if (app.discardSelectedUids.has(uid)) {
        app.discardSelectedUids.delete(uid);
      } else if (app.discardSelectedUids.size < required) {
        app.discardSelectedUids.add(uid);
      } else if (required === 1) {
        app.discardSelectedUids.clear();
        app.discardSelectedUids.add(uid);
      }
      sfx.select();
      render();
      return;
    }

    app.selectedHandUid = app.selectedHandUid === uid ? null : uid;
    sfx.select();
    render();
  });

  handStrip.addEventListener('dblclick', (ev) => {
    const cardEl = ev.target.closest('[data-hand-uid]');
    if (!cardEl || !app.state) return;
    const uid = cardEl.dataset.handUid;
    if (canPlayCard(app.state, 0, uid).playable) {
      handleHumanPlayCard(uid);
    }
  });

  // Tabletop Planet cards (Targeting OR Card Zoom)
  const arena = document.getElementById('table-arena');
  arena.addEventListener('click', (ev) => {
    unlockAudioOnGesture();
    const cardEl = ev.target.closest('[data-board-card]');
    if (!cardEl || !app.state) return;
    const pIdx = Number(cardEl.dataset.playerIdx);
    const zone = cardEl.dataset.zone;
    const uid = cardEl.dataset.cardUid;

    const choice = app.state.pendingChoice;
    if (choice && isValidBoardTarget(choice, pIdx, zone)) {
      sfx.select();
      handleBoardTargetClick(pIdx, zone, uid);
      return;
    }

    const player = app.state.players[pIdx];
    let card = null;
    let note = '';
    if (zone === 'spaceship') {
      const entry = player.planetSpaceships.find((x) => x.card.uid === uid);
      if (entry) {
        card = entry.card;
        note = `On ${player.isHuman ? 'your' : `${player.name}'s`} Planet — ${entry.turnsRemaining} turn${entry.turnsRemaining === 1 ? '' : 's'} remaining before discard.`;
      }
    } else {
      card = player.planetAliens.find((x) => x.uid === uid);
      if (card) {
        const count = getSpeciesCounts(player)[card.speciesId] || 1;
        note = `On ${player.isHuman ? 'your' : `${player.name}'s`} Planet (${count}/${app.state.config.winTarget} ${card.name}).`;
      }
    }
    if (card) openCardZoom(card, note);
  });

  document.addEventListener('keydown', (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList?.contains('game-card')) {
      ev.preventDefault();
      ev.target.click();
    }
  });
}

function boot() {
  try {
    wireEvents();
    app.state = createGame(app.setupConfig);
    render();
    renderSetupDialog();
    openDialog('setup-dialog');
    if (typeof window !== 'undefined') window.__BSR_BOOTED__ = true;
  } catch (err) {
    console.error('Butterfly Space Rescue boot error:', err);
    const feed = document.getElementById('spotlight-feed');
    if (feed) {
      feed.innerHTML = `<div style="color:#fecdd3;font-weight:700;">Boot error: ${esc(err?.message || String(err))} — please reload the page.</div>`;
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}


})();
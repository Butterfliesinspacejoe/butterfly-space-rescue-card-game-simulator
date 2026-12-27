// Butterfly Space Rescue — Official Rules Engine
// Pure state machine (zero DOM dependencies, fully deterministic & unit-testable).

import { createOfficialDeck, SPECIES_INFO } from './cards.js';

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

export function shuffleArray(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createGame(options = {}) {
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

export function countTotalCards(state) {
  let total = state.deck.length + state.discard.length;
  for (const p of state.players) {
    total += p.hand.length + p.planetAliens.length + p.planetSpaceships.length + p.stashedCards.length;
  }
  return total;
}

export function getSpeciesCounts(player) {
  const counts = {};
  for (const c of player.planetAliens) {
    counts[c.speciesId] = (counts[c.speciesId] || 0) + 1;
  }
  return counts;
}

export function getBestSpeciesProgress(player) {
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

export function checkPlayerWin(player, winTarget) {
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

export function pushLog(state, kind, text, card = null, actorIndex = null) {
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

export function performDrawStep(state) {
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

export function getOpponentSpaceships(state, playerIndex) {
  const targets = [];
  for (const p of state.players) {
    if (p.index === playerIndex) continue;
    for (const s of p.planetSpaceships) {
      targets.push({ playerIndex: p.index, card: s.card, turnsRemaining: s.turnsRemaining });
    }
  }
  return targets;
}

export function getOpponentAliens(state, playerIndex) {
  const targets = [];
  for (const p of state.players) {
    if (p.index === playerIndex) continue;
    for (const c of p.planetAliens) {
      targets.push({ playerIndex: p.index, card: c });
    }
  }
  return targets;
}

export function getAllPlanetAliens(state) {
  const targets = [];
  for (const p of state.players) {
    for (const c of p.planetAliens) {
      targets.push({ playerIndex: p.index, card: c });
    }
  }
  return targets;
}

export function getOpponentPlanetCards(state, playerIndex) {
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

export function canPlayCard(state, playerIndex, cardUid) {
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

export function playCard(state, playerIndex, cardUid) {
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

export function resolvePendingChoice(state, answer) {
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

export function requestEndTurn(state, playerIndex) {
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

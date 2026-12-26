// Butterfly Space Rescue — Automated Opponent AI
// Follows every game rule strictly via engine.js (zero cheating / zero hidden-hand peeking).

import {
  canPlayCard,
  checkPlayerWin,
  getAllPlanetAliens,
  getBestSpeciesProgress,
  getOpponentAliens,
  getOpponentPlanetCards,
  getOpponentSpaceships,
  getSpeciesCounts,
} from './engine.js';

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
export function chooseAiAction(state, playerIndex) {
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
export function chooseAiResolution(state) {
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

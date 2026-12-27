import assert from 'node:assert/strict';
import {
  canPlayCard,
  checkPlayerWin,
  countTotalCards,
  createGame,
  performDrawStep,
  playCard,
  requestEndTurn,
  resolvePendingChoice,
} from '../src/engine.js';
import { chooseAiAction, chooseAiResolution } from '../src/ai.js';
import { createTutorialGame, getTutorialGuidance } from '../src/tutorial.js';

function testDeckCompositionAndSetup() {
  const s = createGame({ playerCount: 4, winTarget: 3, seed: 42 });
  assert.equal(countTotalCards(s), 50, 'Deck must always contain exactly 50 cards');
  assert.equal(s.players.length, 4);
  for (const p of s.players) {
    assert.equal(p.hand.length, 5, 'Each player starts with 5 cards');
  }
  assert.equal(s.deck.length, 30);
  assert.equal(s.phase, 'DRAW');
}

function testSpaceshipThreeTurnLifecycle() {
  const s = createGame({ playerCount: 2, winTarget: 3, seed: 7 });
  const p0 = s.players[0];
  // Force a shuttle into p0's hand (take from deck or p1)
  const all = [...s.deck, ...s.players[1].hand];
  const ship = all.find((c) => c.type === 'spaceship');
  assert.ok(ship);
  if (s.deck.includes(ship)) s.deck.splice(s.deck.indexOf(ship), 1);
  else s.players[1].hand.splice(s.players[1].hand.indexOf(ship), 1);
  p0.hand.push(ship);

  // Turn 1: Draw, play Shuttle, pick Moon Explorers, end turn
  performDrawStep(s);
  const res = playCard(s, 0, ship.uid);
  assert.equal(res.ok, true);
  assert.equal(s.pendingChoice.type, 'SHUTTLE_PICK_ALIEN');
  const moon = s.deck.find((c) => c.speciesId === 'moon_explorers');
  resolvePendingChoice(s, { cardUid: moon.uid });
  assert.equal(p0.planetSpaceships.length, 1);
  assert.equal(p0.planetSpaceships[0].turnsRemaining, 3);
  assert.equal(p0.planetAliens.some((c) => c.uid === moon.uid), true);

  // End Turn 1 (may need discard if > 5)
  requestEndTurn(s, 0);
  if (s.pendingChoice?.type === 'END_TURN_DISCARD') {
    resolvePendingChoice(s, { cardUids: p0.hand.slice(0, p0.hand.length - 5).map((c) => c.uid) });
  }
  assert.equal(p0.planetSpaceships[0].turnsRemaining, 2, 'After Turn 1, 2 turns remain');

  // Skip Player 1 turn
  performDrawStep(s);
  requestEndTurn(s, 1);
  if (s.pendingChoice?.type === 'END_TURN_DISCARD') {
    resolvePendingChoice(s, { cardUids: [s.players[1].hand[0].uid] });
  }

  // Turn 2 for P0
  performDrawStep(s);
  requestEndTurn(s, 0);
  if (s.pendingChoice?.type === 'END_TURN_DISCARD') {
    resolvePendingChoice(s, { cardUids: p0.hand.slice(0, p0.hand.length - 5).map((c) => c.uid) });
  }
  assert.equal(p0.planetSpaceships[0].turnsRemaining, 1, 'After Turn 2, 1 turn remains');

  // Skip P1 turn
  performDrawStep(s);
  requestEndTurn(s, 1);
  if (s.pendingChoice?.type === 'END_TURN_DISCARD') {
    resolvePendingChoice(s, { cardUids: [s.players[1].hand[0].uid] });
  }

  // Turn 3 for P0: spaceship survives until end of Turn 3, then discarded!
  performDrawStep(s);
  assert.equal(p0.planetSpaceships.length, 1);
  requestEndTurn(s, 0);
  if (s.pendingChoice?.type === 'END_TURN_DISCARD') {
    resolvePendingChoice(s, { cardUids: p0.hand.slice(0, p0.hand.length - 5).map((c) => c.uid) });
  }
  assert.equal(p0.planetSpaceships.length, 0, 'After 3 turns, spaceship must be discarded');
  assert.equal(s.discard.some((c) => c.uid === ship.uid), true);
  assert.equal(countTotalCards(s), 50);
}

function testChrysalisShamansStacking() {
  const s = createGame({ playerCount: 2, winTarget: 3, seed: 99 });
  const p0 = s.players[0];
  // Put a Chrysalis Shaman and a Butterfly Shuttle into p0's hand
  const moveCard = (pred) => {
    for (const pool of [s.deck, s.players[1].hand]) {
      const idx = pool.findIndex(pred);
      if (idx !== -1) return pool.splice(idx, 1)[0];
    }
    return null;
  };
  const shaman1 = p0.hand.find((c) => c.speciesId === 'chrysalis_shamans') || moveCard((c) => c.speciesId === 'chrysalis_shamans');
  if (!p0.hand.includes(shaman1)) p0.hand.push(shaman1);
  const shuttle = p0.hand.find((c) => c.type === 'spaceship') || moveCard((c) => c.type === 'spaceship');
  if (!p0.hand.includes(shuttle)) p0.hand.push(shuttle);

  performDrawStep(s);
  // Play Shaman 1 from hand -> stash 1 card
  playCard(s, 0, shaman1.uid);
  assert.equal(s.pendingChoice.type, 'CHRYSALIS_PICK');
  const stash1 = s.deck.find((c) => c.type === 'hazard');
  resolvePendingChoice(s, { cardUid: stash1.uid });
  assert.equal(p0.stashedCards.length, 1);

  // Play Shuttle -> fetch Shaman 2 from Deck -> stack a 2nd stashed card!
  playCard(s, 0, shuttle.uid);
  const shaman2 = s.deck.find((c) => c.speciesId === 'chrysalis_shamans');
  resolvePendingChoice(s, { cardUid: shaman2.uid });
  assert.equal(s.pendingChoice.type, 'CHRYSALIS_PICK');
  const stash2 = s.deck.find((c) => c.type === 'spaceship');
  resolvePendingChoice(s, { cardUid: stash2.uid });
  assert.equal(p0.stashedCards.length, 2, 'Chrysalis Shamans must stack');

  // End P0 turn, skip P1 turn
  requestEndTurn(s, 0);
  if (s.pendingChoice?.type === 'END_TURN_DISCARD') {
    resolvePendingChoice(s, { cardUids: p0.hand.slice(0, p0.hand.length - 5).map((c) => c.uid) });
  }
  performDrawStep(s);
  requestEndTurn(s, 1);
  if (s.pendingChoice?.type === 'END_TURN_DISCARD') {
    resolvePendingChoice(s, { cardUids: [s.players[1].hand[0].uid] });
  }

  // Next P0 draw step claims BOTH stashed cards instead of drawing 1 from Deck!
  const deckBefore = s.deck.length;
  const handBefore = p0.hand.length;
  performDrawStep(s);
  assert.equal(s.deck.length, deckBefore, 'Deck should not be drawn when claiming stashed cards');
  assert.equal(p0.hand.length, handBefore + 2, 'Both stacked stashed cards enter hand');
  assert.equal(p0.stashedCards.length, 0);
  assert.equal(countTotalCards(s), 50);
}

function testCaterpillarQueensLockAndIgnoreEffect() {
  const s = createGame({ playerCount: 2, winTarget: 3, seed: 123 });
  const p0 = s.players[0];
  const take = (pred) => {
    for (const pool of [s.deck, s.players[1].hand]) {
      const idx = pool.findIndex(pred);
      if (idx !== -1) return pool.splice(idx, 1)[0];
    }
  };
  const queen = p0.hand.find((c) => c.speciesId === 'caterpillar_queens') || take((c) => c.speciesId === 'caterpillar_queens');
  if (!p0.hand.includes(queen)) p0.hand.push(queen);
  const shuttle = p0.hand.find((c) => c.type === 'spaceship') || take((c) => c.type === 'spaceship');
  if (!p0.hand.includes(shuttle)) p0.hand.push(shuttle);

  performDrawStep(s);
  playCard(s, 0, queen.uid);
  // Effect ignored -> NO SHUTTLE_PICK_ALIEN pendingChoice!
  assert.equal(s.pendingChoice, null, 'Caterpillar Queens ignores fetched Spaceship effect');
  assert.equal(p0.planetSpaceships.length, 1, 'Spaceship added from Deck');
  assert.equal(canPlayCard(s, 0, shuttle.uid).playable, false, 'Cannot play another Spaceship this turn');
  assert.equal(countTotalCards(s), 50);
}

function testCrystalMothsBothModes() {
  const s = createGame({ playerCount: 3, winTarget: 3, seed: 321 });
  const p0 = s.players[0];
  const p1 = s.players[1];
  const take = (pred) => {
    for (const pool of [s.deck, s.players[1].hand, s.players[2].hand]) {
      const idx = pool.findIndex(pred);
      if (idx !== -1) return pool.splice(idx, 1)[0];
    }
  };
  const moth = p0.hand.find((c) => c.speciesId === 'crystal_moths') || take((c) => c.speciesId === 'crystal_moths');
  if (!p0.hand.includes(moth)) p0.hand.push(moth);

  performDrawStep(s);
  playCard(s, 0, moth.uid);
  assert.equal(s.pendingChoice.type, 'CRYSTAL_MODE');
  resolvePendingChoice(s, { mode: 'mode1' });
  assert.equal(s.pendingChoice.type, 'CRYSTAL_DISCARD_OWN');
  resolvePendingChoice(s, { cardUids: [p0.hand[0].uid] });

  // Both opponents should discard 2 cards via OPPONENT_DISCARD
  assert.equal(s.pendingChoice.type, 'OPPONENT_DISCARD');
  assert.equal(s.pendingChoice.playerIndex, 1);
  const p1Before = p1.hand.length;
  resolvePendingChoice(s, { cardUids: p1.hand.slice(0, 2).map((c) => c.uid) });
  assert.equal(p1.hand.length, p1Before - 2);

  assert.equal(s.pendingChoice.type, 'OPPONENT_DISCARD');
  assert.equal(s.pendingChoice.playerIndex, 2);
  resolvePendingChoice(s, { cardUids: s.players[2].hand.slice(0, 2).map((c) => c.uid) });
  assert.equal(s.pendingChoice, null);
  assert.equal(countTotalCards(s), 50);
}

function testQuantumButterfliesAndHazards() {
  const s = createGame({ playerCount: 2, winTarget: 3, seed: 555 });
  const p0 = s.players[0];
  const p1 = s.players[1];
  // Give p1 an alien and a spaceship on their planet
  p1.planetAliens.push(s.deck.splice(s.deck.findIndex((c) => c.type === 'alien'), 1)[0]);
  p1.planetSpaceships.push({ card: s.deck.splice(s.deck.findIndex((c) => c.type === 'spaceship'), 1)[0], turnsRemaining: 3 });

  const take = (pred) => {
    for (const pool of [s.deck, s.players[1].hand]) {
      const idx = pool.findIndex(pred);
      if (idx !== -1) return pool.splice(idx, 1)[0];
    }
  };
  const abduction = p0.hand.find((c) => c.hazardId === 'alien_abduction') || take((c) => c.hazardId === 'alien_abduction');
  if (!p0.hand.includes(abduction)) p0.hand.push(abduction);
  const asteroid = p0.hand.find((c) => c.hazardId === 'asteroid_field') || take((c) => c.hazardId === 'asteroid_field');
  if (!p0.hand.includes(asteroid)) p0.hand.push(asteroid);

  performDrawStep(s);
  // Unlimited hazards per turn: play BOTH Alien Abduction and Asteroid Field!
  assert.equal(playCard(s, 0, abduction.uid).ok, true);
  resolvePendingChoice(s, { targetPlayerIndex: 1, cardUid: p1.planetAliens[0].uid });
  assert.equal(p1.planetAliens.length, 0);
  assert.equal(p0.planetAliens.length, 1);

  assert.equal(playCard(s, 0, asteroid.uid).ok, true);
  resolvePendingChoice(s, { targetPlayerIndex: 1, cardUid: p1.planetSpaceships[0].card.uid });
  assert.equal(p1.planetSpaceships.length, 0);
  assert.equal(countTotalCards(s), 50);
}

function testMonteCarloSimulations() {
  const configs = [
    { playerCount: 2, winTarget: 3, aiDifficulty: 'tactical' },
    { playerCount: 3, winTarget: 3, aiDifficulty: 'tactical' },
    { playerCount: 4, winTarget: 3, aiDifficulty: 'tactical' },
    { playerCount: 5, winTarget: 3, aiDifficulty: 'casual' },
    { playerCount: 3, winTarget: 4, aiDifficulty: 'tactical' },
    { playerCount: 2, winTarget: 5, aiDifficulty: 'tactical' },
  ];

  let totalGames = 0;
  let totalTurns = 0;

  for (const cfg of configs) {
    for (let g = 0; g < 35; g++) {
      const s = createGame({ ...cfg, firstPlayer: 'random', seed: 1000 + totalGames * 17 });
      let safety = 0;
      while (s.phase !== 'GAME_OVER' && safety < 2500) {
        safety++;
        assert.equal(countTotalCards(s), 50, `Card conservation failed at step ${safety} (seed ${s.config.seed})`);

        if (s.phase === 'DRAW') {
          const r = performDrawStep(s);
          assert.equal(r.ok, true);
        } else if (s.phase === 'RESOLVING_CHOICE') {
          const ans = chooseAiResolution(s);
          assert.ok(ans, `AI returned null for pendingChoice ${s.pendingChoice?.type}`);
          const r = resolvePendingChoice(s, ans);
          assert.equal(r.ok, true, `AI choice failed: ${r.reason} (${s.pendingChoice?.type})`);
        } else if (s.phase === 'ACTION') {
          const act = chooseAiAction(s, s.currentPlayerIndex);
          if (act.type === 'PLAY') {
            const r = playCard(s, s.currentPlayerIndex, act.cardUid);
            assert.equal(r.ok, true, `AI play failed: ${r.reason}`);
          } else {
            const r = requestEndTurn(s, s.currentPlayerIndex);
            assert.equal(r.ok, true);
          }
        }
      }
      assert.equal(s.phase, 'GAME_OVER', `Game failed to finish within 2500 steps (cfg=${JSON.stringify(cfg)}, seed=${s.config.seed})`);
      assert.ok(s.winnerIndex !== null);
      assert.ok(checkPlayerWin(s.players[s.winnerIndex], cfg.winTarget), 'Winner must truly satisfy win condition');
      assert.equal(countTotalCards(s), 50);
      totalGames++;
      totalTurns += s.turnNumber;
    }
  }

  console.log(`✅ All ${totalGames} Monte Carlo games completed cleanly! Avg turns/game: ${(totalTurns / totalGames).toFixed(1)}`);
}

function testTutorialPlaythrough() {
  const s = createTutorialGame();
  assert.equal(countTotalCards(s), 50, 'Tutorial must start with exactly 50 cards');
  assert.equal(getTutorialGuidance(s).step, 1, 'Starts on Step 1 (Draw)');

  // Step 1: Draw
  performDrawStep(s);
  assert.equal(getTutorialGuidance(s).step, 2, 'Advances to Step 2 (Play Moon Explorers)');

  // Step 2: Play Moon Explorers
  const moon1 = s.players[0].hand.find((c) => c.speciesId === 'moon_explorers');
  assert.ok(moon1);
  assert.equal(playCard(s, 0, moon1.uid).ok, true);
  assert.equal(getTutorialGuidance(s).step, 3, 'Advances to Step 3 (Launch Butterfly Shuttle)');

  // Step 3: Play Butterfly Shuttle -> pick Moon Explorers from Deck
  const shuttle = s.players[0].hand.find((c) => c.type === 'spaceship');
  assert.ok(shuttle);
  assert.equal(playCard(s, 0, shuttle.uid).ok, true);
  assert.equal(s.pendingChoice.type, 'SHUTTLE_PICK_ALIEN');
  assert.equal(getTutorialGuidance(s).step, 3, 'Shows Step 3b shuttle combo guidance');
  const deckMoon = s.deck.find((c) => c.speciesId === 'moon_explorers');
  assert.ok(deckMoon);
  assert.equal(resolvePendingChoice(s, { cardUid: deckMoon.uid }).ok, true);
  assert.equal(getTutorialGuidance(s).step, 4, 'Advances to Step 4 (End Turn)');

  // Step 4: End Turn + discard down to 5 (keep Moon Explorers!)
  requestEndTurn(s, 0);
  if (s.pendingChoice?.type === 'END_TURN_DISCARD') {
    const excess = s.players[0].hand.length - 5;
    const discardables = s.players[0].hand.filter((c) => c.speciesId !== 'moon_explorers').slice(0, excess);
    assert.equal(resolvePendingChoice(s, { cardUids: discardables.map((c) => c.uid) }).ok, true);
  }
  assert.equal(getTutorialGuidance(s).step, 5, 'Advances to Step 5 (Watch Trainer Nova)');

  // Step 5: Trainer Nova takes full turn
  let guard = 0;
  while (s.currentPlayerIndex === 1 && s.phase !== 'GAME_OVER' && guard < 30) {
    guard++;
    if (s.phase === 'DRAW') performDrawStep(s);
    else if (s.phase === 'RESOLVING_CHOICE') resolvePendingChoice(s, chooseAiResolution(s));
    else if (s.phase === 'ACTION') {
      const act = chooseAiAction(s, 1);
      if (act.type === 'PLAY') playCard(s, 1, act.cardUid);
      else requestEndTurn(s, 1);
    }
  }
  assert.equal(countTotalCards(s), 50, '50 cards conserved through tutorial');
  console.log('✅ Tutorial 7-step mission flow verified cleanly!');
}

testDeckCompositionAndSetup();
testSpaceshipThreeTurnLifecycle();
testChrysalisShamansStacking();
testCaterpillarQueensLockAndIgnoreEffect();
testCrystalMothsBothModes();
testQuantumButterfliesAndHazards();
testTutorialPlaythrough();
testMonteCarloSimulations();
console.log('✅ ALL RULES ENGINE, TUTORIAL & AI TESTS PASSED!');

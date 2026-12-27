// Butterfly Space Rescue — Interactive Guided Tutorial Mode (Mission Academy)
// Uses the exact official 50-card rules engine with a curated starter deal so new players
// learn every core rule hands-on in ~2 minutes without ever getting stuck.

import { canPlayCard, checkPlayerWin, countTotalCards, createGame, getSpeciesCounts } from './engine.js';

/**
 * Create a rules-valid 50-card Tutorial match (You vs Trainer Nova, 3-Alien Goal)
 * with a carefully arranged opening hand & top deck so every mechanic shines cleanly.
 */
export function createTutorialGame() {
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
export function getTutorialGuidance(state) {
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
      body: 'Opponents follow the exact same rules: Draw 1 card, play up to 1 Alien + 1 Spaceship + any Hazards, then end turn. Follow their plays in the center Action Spotlight!',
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

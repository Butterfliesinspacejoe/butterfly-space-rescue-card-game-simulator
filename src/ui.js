// Butterfly Space Rescue — Interactive Phone & Desktop Tabletop Controller

import { HAZARD_INFO, resolveCardImage, SPACESHIP_INFO, SPECIES_INFO } from './cards.js';
import {
  canPlayCard,
  checkPlayerWin,
  createGame,
  getBestSpeciesProgress,
  getSpeciesCounts,
  performDrawStep,
  playCard,
  requestEndTurn,
  resolvePendingChoice,
} from './engine.js';
import { chooseAiAction, chooseAiResolution } from './ai.js';
import { isSoundEnabled, setSoundEnabled, sfx } from './sound.js';

const SPEED_MODES = [
  { id: 'normal', label: '1×', ms: 820 },
  { id: 'fast', label: '2×', ms: 360 },
  { id: 'turbo', label: '3×', ms: 120 },
];

const app = {
  state: null,
  setupConfig: {
    playerCount: 3,
    winTarget: 3,
    aiDifficulty: 'tactical',
    firstPlayer: 'human',
  },
  speedIdx: 0,
  selectedHandUid: null,
  discardSelectedUids: new Set(),
  aiTimer: null,
  runToken: 0,
  victoryShown: false,
  activeModalChoiceId: null,
};

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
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

function playSoundForEvent(entry) {
  if (!entry) return;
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

function startNewGame(config = app.setupConfig) {
  cancelAiLoop();
  app.setupConfig = { ...app.setupConfig, ...config };
  app.state = createGame(app.setupConfig);
  app.selectedHandUid = null;
  app.discardSelectedUids.clear();
  app.victoryShown = false;
  app.activeModalChoiceId = null;

  closeDialog('setup-dialog');
  closeDialog('choice-dialog');
  closeDialog('victory-dialog');

  render();
  scheduleAiIfNeeded();
}

function openDialog(id) {
  const dlg = document.getElementById(id);
  if (dlg && !dlg.open) {
    dlg.showModal();
  }
}

function closeDialog(id) {
  const dlg = document.getElementById(id);
  if (dlg && dlg.open) {
    dlg.close();
  }
}

function isHumanControllingChoice(state) {
  return Boolean(state && state.pendingChoice && state.players[state.pendingChoice.playerIndex]?.isHuman);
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

function isValidBoardTarget(choice, targetPlayerIndex, zone, cardUid) {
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

  // Check whether an AI needs to resolve a pending choice OR take its turn
  const aiNeedsChoice = s.phase === 'RESOLVING_CHOICE' && s.pendingChoice && !s.players[s.pendingChoice.playerIndex].isHuman;
  const aiTurnActive = (s.phase === 'DRAW' || s.phase === 'ACTION') && !s.players[s.currentPlayerIndex].isHuman;

  if (!aiNeedsChoice && !aiTurnActive) return;

  const token = app.runToken;
  if (app.aiTimer) clearTimeout(app.aiTimer);

  app.aiTimer = setTimeout(() => {
    if (token !== app.runToken) return;
    runSingleAiStep();
  }, getSpeed().ms);
}

function runSingleAiStep() {
  const s = app.state;
  if (!s || s.phase === 'GAME_OVER') return;

  const prevLogLen = s.log.length;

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

  if (s.log.length > prevLogLen) {
    playSoundForEvent(s.log[s.log.length - 1]);
  }

  render();
  scheduleAiIfNeeded();
}

/* =========================================================
   HUMAN ACTIONS
   ========================================================= */
function handleHumanDraw() {
  const s = app.state;
  if (!s || s.phase !== 'DRAW' || !s.players[s.currentPlayerIndex].isHuman) return;
  const res = performDrawStep(s);
  if (res.ok) {
    sfx.draw();
    app.selectedHandUid = null;
    render();
  }
}

function handleHumanPlayCard(cardUid) {
  const s = app.state;
  if (!s || s.phase !== 'ACTION' || !s.players[s.currentPlayerIndex].isHuman) return;
  const prevLen = s.log.length;
  const res = playCard(s, 0, cardUid);
  if (!res.ok) return;
  app.selectedHandUid = null;
  app.discardSelectedUids.clear();
  if (s.log.length > prevLen) {
    playSoundForEvent(s.log[s.log.length - 1]);
  }
  render();
  scheduleAiIfNeeded();
}

function handleHumanEndTurn() {
  const s = app.state;
  if (!s || s.phase !== 'ACTION' || !s.players[s.currentPlayerIndex].isHuman) return;
  app.selectedHandUid = null;
  app.discardSelectedUids.clear();
  const prevLen = s.log.length;
  requestEndTurn(s, 0);
  if (s.log.length > prevLen) {
    playSoundForEvent(s.log[s.log.length - 1]);
  }
  render();
  scheduleAiIfNeeded();
}

function handleBoardTargetClick(targetPlayerIndex, zone, cardUid) {
  const s = app.state;
  const choice = s?.pendingChoice;
  if (!choice || !isValidBoardTarget(choice, targetPlayerIndex, zone, cardUid)) return;
  const prevLen = s.log.length;
  const res = resolvePendingChoice(s, { targetPlayerIndex, zone, cardUid });
  if (res.ok) {
    if (s.log.length > prevLen) playSoundForEvent(s.log[s.log.length - 1]);
    render();
    scheduleAiIfNeeded();
  }
}

function handleSkipOptionalChoice() {
  const s = app.state;
  const choice = s?.pendingChoice;
  if (!choice || !choice.optional) return;
  if (choice.type === 'GUARDIAN_RETURN') {
    resolvePendingChoice(s, { skip: true });
  } else if (choice.type === 'CRYSTAL_MODE') {
    resolvePendingChoice(s, { mode: 'skip' });
  }
  closeDialog('choice-dialog');
  app.activeModalChoiceId = null;
  render();
  scheduleAiIfNeeded();
}

function handleConfirmDiscard() {
  const s = app.state;
  const choice = s?.pendingChoice;
  if (!choice || !isHandDiscardChoice(choice) || !s.players[choice.playerIndex].isHuman) return;
  const required =
    choice.type === 'END_TURN_DISCARD'
      ? Math.max(0, s.players[0].hand.length - 5)
      : Math.min(choice.count, s.players[0].hand.length);
  if (app.discardSelectedUids.size !== required) return;

  const prevLen = s.log.length;
  const res = resolvePendingChoice(s, { cardUids: [...app.discardSelectedUids] });
  if (res.ok) {
    app.discardSelectedUids.clear();
    if (s.log.length > prevLen) playSoundForEvent(s.log[s.log.length - 1]);
    render();
    scheduleAiIfNeeded();
  }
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
        ${contextNote ? `<p style="margin-top:12px;color:var(--gold-bright);font-size:13px;font-weight:600;">${esc(contextNote)}</p>` : ''}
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
          ${choice.canMode1 ? '' : '<span style="color:var(--rose);">Requires at least 1 card in your hand.</span>'}
        </button>
        <button type="button" class="choice-card-btn" data-crystal-mode="mode2" ${choice.canMode2 ? '' : 'disabled'}>
          <strong>Option 2: Precision Strike</strong>
          <span>Discard 2 cards from your hand, then Destroy 1 card (Alien or Spaceship) on an opponent's Planet.</span>
          ${choice.canMode2 ? '' : '<span style="color:var(--rose);">Requires 2 cards in hand & an opponent Planet card.</span>'}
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
      resolvePendingChoice(app.state, { mode });
      render();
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

    // Group identical-function cards cleanly so player sees each unique card type/species + count in deck
    const eligible = isShuttle ? s.deck.filter((c) => c.type === 'alien') : [...s.deck];

    // Sort: matching species on player's planet first, then other aliens, then spaceships, then hazards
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
            if (c.type === 'alien' && onPlanet > 0) {
              hint = onPlanet + 1 >= winTarget ? `WINNING SET (${onPlanet}/${winTarget}) · ${count} left` : `On Planet: ${onPlanet}/${winTarget} · ${count} left`;
            }
            return `
              <button type="button" class="picker-item" data-pick-uid="${esc(c.uid)}" title="${esc(c.effectText)}">
                <img src="${esc(resolveCardImage(c.imageKey))}" alt="${esc(c.name)}" />
                <div class="picker-meta">${esc(c.name)}</div>
                <div class="picker-hint">${esc(hint)}</div>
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
      const prevLen = app.state.log.length;
      resolvePendingChoice(app.state, { cardUid: uid });
      if (app.state.log.length > prevLen) playSoundForEvent(app.state.log[app.state.log.length - 1]);
      render();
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

  const winner = s.players[s.winnerIndex];
  const spInfo = SPECIES_INFO[s.winningSpecies];
  const winningAliens = winner.planetAliens.filter((c) => c.speciesId === s.winningSpecies).slice(0, s.config.winTarget);
  const winningShip = winner.planetSpaceships[0]?.card;

  const body = document.getElementById('victory-dialog-body');
  document.getElementById('victory-dialog-title').textContent = winner.isHuman
    ? 'Mission Accomplished!'
    : `${winner.name} Completed the Rescue`;

  body.innerHTML = `
    <div class="victory-banner">
      <h3>${winner.isHuman ? 'You Rescued the Cosmos!' : `${esc(winner.name)} Won the Mission!`}</h3>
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
    <div class="stats-row">
      <div class="stat-box"><strong>${s.turnNumber}</strong><span>Total Turns</span></div>
      <div class="stat-box"><strong>${s.stats.aliensPlayed}</strong><span>Aliens Played</span></div>
      <div class="stat-box"><strong>${s.stats.spaceshipsPlayed}</strong><span>Shuttles Launched</span></div>
      <div class="stat-box"><strong>${s.stats.hazardsPlayed}</strong><span>Hazards Triggered</span></div>
    </div>
  `;

  openDialog('victory-dialog');
}

function renderSetupDialog() {
  const coverEl = document.getElementById('setup-cover-img');
  if (coverEl) coverEl.src = resolveCardImage('cover');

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
function renderCardElement({ card, sizeClass, extraClasses = '', badgesHtml = '', dataAttrs = '', showZoom = false }) {
  return `
    <div class="game-card ${sizeClass} ${extraClasses}" ${dataAttrs} role="button" tabindex="0" aria-label="${esc(card.name)}">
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
            <span class="species-chip" style="${complete ? `border-color:${info.accent};background:rgba(52,211,153,0.16);` : ''}">
              <span class="species-dot" style="background:${info.accent};"></span>
              ${esc(info.shortName)} ${count}/${winTarget}
            </span>
          `;
        })
        .join('')}
    </div>
  `;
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

      // Check if this opponent has any valid board targets right now
      let hasTargets = false;
      const alienHtml = opp.planetAliens
        .map((c) => {
          const targetable = isValidBoardTarget(choice, opp.index, 'alien', c.uid);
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
          const targetable = isValidBoardTarget(choice, opp.index, 'spaceship', entry.card.uid);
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
        <section class="opponent-tray ${isTurn ? 'active-turn' : ''} ${hasTargets ? 'has-targets' : ''}" aria-label="${esc(opp.name)} Planet">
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

function renderCenterTable(s) {
  const me = s.players[0];
  const activePlayer = s.players[s.currentPlayerIndex];
  const isMyTurn = activePlayer.isHuman && s.phase !== 'GAME_OVER';
  const canDrawNow = isMyTurn && s.phase === 'DRAW';
  const myWinReady = isMyTurn && s.phase === 'ACTION' && Boolean(checkPlayerWin(me, s.config.winTarget));

  // Draw Pile
  const drawBtn = document.getElementById('draw-pile-btn');
  drawBtn.classList.toggle('can-draw', canDrawNow);
  drawBtn.classList.toggle('deck-stack', s.deck.length > 1);
  drawBtn.disabled = !canDrawNow;
  drawBtn.innerHTML =
    s.deck.length > 0
      ? `<img src="${esc(resolveCardImage('card-back'))}" alt="Draw Pile" /><span class="pile-count">${s.deck.length}</span>`
      : `<div class="pile-empty-slot">Empty<br/>(Reshuffles)</div><span class="pile-count">0</span>`;

  const drawLabel = document.getElementById('draw-pile-label');
  drawLabel.textContent = canDrawNow && me.stashedCards.length > 0 ? 'Claim Stash' : canDrawNow ? 'Tap to Draw' : 'Draw Pile';

  // Discard Pile
  const discardBtn = document.getElementById('discard-pile-btn');
  const topDiscard = s.discard[s.discard.length - 1];
  discardBtn.innerHTML = topDiscard
    ? `<img src="${esc(resolveCardImage(topDiscard.imageKey))}" alt="Discard Pile top: ${esc(topDiscard.name)}" /><span class="pile-count">${s.discard.length}</span>`
    : `<div class="pile-empty-slot">Discard<br/>Pile</div><span class="pile-count">0</span>`;

  // Phase & turn-limit badges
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

  // Spotlight feed
  const feedEl = document.getElementById('spotlight-feed');
  const ev = s.lastEvent;
  if (ev) {
    const thumb = ev.cardImageKey
      ? `<img class="spotlight-thumb" src="${esc(resolveCardImage(ev.cardImageKey))}" alt="${esc(ev.cardName || '')}" />`
      : '';
    feedEl.innerHTML = `${thumb}<div class="spotlight-msg">${esc(ev.text)}</div>`;
  }

  // Targeting Banner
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

  // Group aliens by species for crystal-clear reading
  const sortedAliens = [...me.planetAliens].sort((a, b) => a.speciesId.localeCompare(b.speciesId));

  const shipsHtml = me.planetSpaceships
    .map((entry) => {
      const targetable = isValidBoardTarget(choice, 0, 'spaceship', entry.card.uid);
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
      const targetable = isValidBoardTarget(choice, 0, 'alien', c.uid);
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

function renderHandDock(s) {
  const me = s.players[0];
  const isMyTurn = s.currentPlayerIndex === 0 && s.phase !== 'GAME_OVER';
  const choice = s.pendingChoice;
  const discardingMode = Boolean(choice && s.players[choice.playerIndex]?.isHuman && isHandDiscardChoice(choice));

  // Clear stale selection if card left hand
  if (app.selectedHandUid && !me.hand.some((c) => c.uid === app.selectedHandUid)) {
    app.selectedHandUid = null;
  }

  // Hand count header
  const countEl = document.getElementById('hand-count-label');
  countEl.innerHTML = `Your Hand (${me.hand.length}/5)${
    me.hand.length > 5 ? ` <span class="hand-limit-warn">Discard ${me.hand.length - 5} at End Turn</span>` : ''
  }`;

  // Action bar buttons
  const actionBar = document.getElementById('primary-action-bar');
  const winReady = isMyTurn && s.phase === 'ACTION' && Boolean(checkPlayerWin(me, s.config.winTarget));

  if (s.phase === 'GAME_OVER') {
    actionBar.innerHTML = `
      <button type="button" class="btn btn-primary" id="footer-play-again-btn">Play Again</button>
    `;
    document.getElementById('footer-play-again-btn').onclick = () => startNewGame();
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
    actionBar.innerHTML = `<button type="button" class="btn btn-primary" id="footer-draw-btn">${esc(label)}</button>`;
    document.getElementById('footer-draw-btn').onclick = handleHumanDraw;
  } else if (isMyTurn && s.phase === 'ACTION') {
    const endLabel = winReady
      ? '🚀 Launch & Win!'
      : me.hand.length > 5
      ? `End Turn (Discard ${me.hand.length - 5})`
      : 'End Turn';
    actionBar.innerHTML = `
      <button type="button" class="btn ${winReady ? 'btn-success' : 'btn-primary'}" id="footer-end-btn">${esc(endLabel)}</button>
    `;
    document.getElementById('footer-end-btn').onclick = handleHumanEndTurn;
  } else if (isMyTurn && s.phase === 'RESOLVING_CHOICE') {
    actionBar.innerHTML = `<span class="stat-pill turn-pill">Resolve active card effect above</span>`;
  } else {
    actionBar.innerHTML = `<span class="stat-pill">Waiting for ${esc(s.players[s.currentPlayerIndex].name)}…</span>`;
  }

  // Selected card action strip (tactile, zero-misplay mobile & desktop card play bar)
  const selectedBar = document.getElementById('selected-card-bar');
  const selectedCard = !discardingMode && app.selectedHandUid ? me.hand.find((c) => c.uid === app.selectedHandUid) : null;
  if (selectedCard) {
    const check = canPlayCard(s, 0, selectedCard.uid);
    selectedBar.hidden = false;
    selectedBar.innerHTML = `
      <div class="selected-card-info">
        <div class="selected-card-name">${esc(selectedCard.name)}</div>
        <div class="selected-card-effect">${esc(selectedCard.shortEffect)}</div>
        ${!check.playable ? `<div class="selected-card-reason">${esc(check.reason)}</div>` : ''}
      </div>
      <div class="action-bar">
        <button type="button" class="btn btn-secondary" id="inspect-selected-btn">Inspect</button>
        <button type="button" class="btn btn-success" id="play-selected-btn" ${check.playable ? '' : 'disabled'}>Play Card</button>
      </div>
    `;
    document.getElementById('inspect-selected-btn').onclick = () => openCardZoom(selectedCard);
    document.getElementById('play-selected-btn').onclick = () => handleHumanPlayCard(selectedCard.uid);
  } else {
    selectedBar.hidden = true;
    selectedBar.innerHTML = '';
  }

  // Hand cards strip
  const strip = document.getElementById('hand-cards-strip');
  if (me.hand.length === 0) {
    strip.innerHTML = `<span class="planet-empty">Your hand is empty.</span>`;
    return;
  }

  strip.innerHTML = me.hand
    .map((c) => {
      const check = canPlayCard(s, 0, c.uid);
      const isSelected = !discardingMode && app.selectedHandUid === c.uid;
      const isDiscardPicked = discardingMode && app.discardSelectedUids.has(c.uid);

      let extra = '';
      if (discardingMode) {
        extra = isDiscardPicked ? 'discard-selected' : 'playable';
      } else {
        extra = `${check.playable ? 'playable' : 'unplayable'} ${isSelected ? 'selected' : ''}`;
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
        showZoom: true,
      });
    })
    .join('');
}

function renderHeader(s) {
  document.getElementById('header-turn-label').textContent = `Turn ${s.turnNumber}`;
  document.getElementById('header-goal-label').textContent = `Goal: ${s.config.winTarget}× Species + Ship`;
  document.getElementById('speed-btn-label').textContent = getSpeed().label;
  const soundEl = document.getElementById('sound-btn-icon');
  soundEl.innerHTML = isSoundEnabled()
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
}

function render() {
  const s = app.state;
  if (!s) return;
  renderHeader(s);
  renderOpponents(s);
  renderCenterTable(s);
  renderMyPlanet(s);
  renderHandDock(s);
  openChoiceModalIfNeeded();
  openVictoryModalIfNeeded();
}

/* =========================================================
   EVENT WIRING & INITIALIZATION
   ========================================================= */
function wireEvents() {
  // Light-dismiss backdrop clicks on non-mandatory dialogs
  for (const id of ['zoom-dialog', 'discard-dialog', 'rules-dialog', 'log-dialog', 'victory-dialog', 'setup-dialog']) {
    const dlg = document.getElementById(id);
    if (!dlg) continue;
    dlg.addEventListener('click', (ev) => {
      if (ev.target === dlg) {
        // Don't dismiss setup if no game started yet
        if (id === 'setup-dialog' && !app.state) return;
        dlg.close();
      }
    });
  }

  // Close buttons inside dialogs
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
  document.getElementById('btn-new-game').addEventListener('click', () => {
    renderSetupDialog();
    openDialog('setup-dialog');
  });
  document.getElementById('btn-speed').addEventListener('click', () => {
    app.speedIdx = (app.speedIdx + 1) % SPEED_MODES.length;
    sfx.select();
    if (app.state) renderHeader(app.state);
  });
  document.getElementById('btn-sound').addEventListener('click', () => {
    setSoundEnabled(!isSoundEnabled());
    if (isSoundEnabled()) sfx.select();
    if (app.state) renderHeader(app.state);
  });

  // Setup segmented controls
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
    startNewGame(app.setupConfig);
  });
  document.getElementById('btn-setup-rules').addEventListener('click', openRulesModal);

  // Victory buttons
  document.getElementById('btn-victory-rematch').addEventListener('click', () => startNewGame(app.setupConfig));
  document.getElementById('btn-victory-setup').addEventListener('click', () => {
    closeDialog('victory-dialog');
    renderSetupDialog();
    openDialog('setup-dialog');
  });

  // Delegated clicks on Hand cards
  const handStrip = document.getElementById('hand-cards-strip');
  handStrip.addEventListener('click', (ev) => {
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

    // Discard selection mode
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

    // Normal hand selection toggle
    app.selectedHandUid = app.selectedHandUid === uid ? null : uid;
    sfx.select();
    render();
  });

  // Double-click quick play on desktop
  handStrip.addEventListener('dblclick', (ev) => {
    const cardEl = ev.target.closest('[data-hand-uid]');
    if (!cardEl || !app.state) return;
    const uid = cardEl.dataset.handUid;
    if (canPlayCard(app.state, 0, uid).playable) {
      handleHumanPlayCard(uid);
    }
  });

  // Delegated clicks on Tabletop Planet cards (Targeting OR Card Zoom)
  const arena = document.getElementById('table-arena');
  arena.addEventListener('click', (ev) => {
    const cardEl = ev.target.closest('[data-board-card]');
    if (!cardEl || !app.state) return;
    const pIdx = Number(cardEl.dataset.playerIdx);
    const zone = cardEl.dataset.zone;
    const uid = cardEl.dataset.cardUid;

    const choice = app.state.pendingChoice;
    if (choice && isValidBoardTarget(choice, pIdx, zone, uid)) {
      sfx.select();
      handleBoardTargetClick(pIdx, zone, uid);
      return;
    }

    // Otherwise open Card Zoom inspector
    const player = app.state.players[pIdx];
    let card = null;
    let note = '';
    if (zone === 'spaceship') {
      const entry = player.planetSpaceships.find((x) => x.card.uid === uid);
      if (entry) {
        card = entry.card;
        note = `On ${player.name}'s Planet — ${entry.turnsRemaining} turn${entry.turnsRemaining === 1 ? '' : 's'} remaining before discard.`;
      }
    } else {
      card = player.planetAliens.find((x) => x.uid === uid);
      if (card) {
        const count = getSpeciesCounts(player)[card.speciesId] || 1;
        note = `On ${player.name}'s Planet (${count}/${app.state.config.winTarget} ${card.name}).`;
      }
    }
    if (card) openCardZoom(card, note);
  });

  // Keyboard support for Space/Enter on focused cards
  document.addEventListener('keydown', (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList?.contains('game-card')) {
      ev.preventDefault();
      ev.target.click();
    }
  });
}

function boot() {
  wireEvents();
  // Initialize a background game so the tabletop looks rich immediately, and show Setup modal
  app.state = createGame(app.setupConfig);
  render();
  renderSetupDialog();
  openDialog('setup-dialog');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

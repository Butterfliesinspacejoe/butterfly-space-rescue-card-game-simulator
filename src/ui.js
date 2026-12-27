// Butterfly Space Rescue — Interactive Phone & Desktop Tabletop Controller
// Includes procedural music & SFX, spring-physics card flights, slower readable AI pacing,
// live AI move callouts, interactive 7-step Tutorial mode, and career progression/badges.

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
import {
  isMusicEnabled,
  isSoundEnabled,
  setMusicEnabled,
  setSoundEnabled,
  sfx,
  unlockAudioOnGesture,
} from './sound.js';
import {
  bindHandCardTilt,
  captureCardPositions,
  flyCard,
  launchVictoryConfetti,
  pulseArrivedCard,
} from './physics.js';
import { BADGES, getRankInfo, loadProfile, recordMatchResult } from './progression.js';
import { createTutorialGame, getTutorialGuidance } from './tutorial.js';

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

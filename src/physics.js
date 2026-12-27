// Butterfly Space Rescue — Spring-Physics Card Flight, Landing Glow & Victory Confetti

import { resolveCardImage } from './cards.js';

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
export function captureCardPositions() {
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
export function flyCard({
  imageKey,
  fromRect,
  toRect,
  faceDown = false,
  flipOnFlight = false,
  duration = 460,
  arcHeight = 56,
  glowColor = null,
}) {
  if (prefersReducedMotion() || !fromRect || !toRect) return;

  const layer = getFlightLayer();
  const el = document.createElement('div');
  el.className = 'flying-card';
  if (glowColor) {
    el.style.setProperty('--flight-glow', glowColor);
  }

  const startW = Math.max(54, Math.min(104, fromRect.w || 72));
  const startH = startW * (482 / 340);
  const endW = Math.max(54, Math.min(104, toRect.w || 72));
  const endH = endW * (482 / 340);

  const sx = fromRect.cx - startW / 2;
  const sy = fromRect.cy - startH / 2;
  const ex = toRect.cx - endW / 2;
  const ey = toRect.cy - endH / 2;

  const dx = ex - sx;
  const dy = ey - sy;
  const tiltDir = Math.max(-14, Math.min(14, dx * 0.04));

  const frontSrc = resolveCardImage(imageKey || 'card-back');
  const backSrc = resolveCardImage('card-back');

  el.style.width = `${startW}px`;
  el.style.height = `${startH}px`;

  const img = document.createElement('img');
  img.className = 'flying-card-face';
  img.alt = '';
  img.src = faceDown || flipOnFlight ? backSrc : frontSrc;
  el.appendChild(img);
  layer.appendChild(el);

  const startTime = performance.now();
  let flippedToFront = !flipOnFlight || faceDown;

  function easeOutQuint(t) {
    return 1 - Math.pow(1 - t, 3.8);
  }

  function frame(now) {
    const rawT = Math.min(1, (now - startTime) / duration);
    const t = easeOutQuint(rawT);

    // Parabolic vertical lift arc peaks at midpoint
    const lift = Math.sin(rawT * Math.PI) * arcHeight;
    const x = sx + dx * t;
    const y = sy + dy * t - lift;

    const baseScale = 1 + ((endW / startW) - 1) * t;
    const airPop = Math.sin(rawT * Math.PI) * 0.14;
    const scale = baseScale + airPop;
    const bank = Math.sin(rawT * Math.PI) * tiltDir;

    // Smooth 2D horizontal card-flip without buggy preserve-3d GPU artifacts
    let flipScaleX = 1;
    if (flipOnFlight && !faceDown) {
      if (rawT < 0.45) {
        flipScaleX = Math.max(0.06, 1 - rawT / 0.45);
      } else {
        if (!flippedToFront) {
          img.src = frontSrc;
          flippedToFront = true;
        }
        flipScaleX = Math.min(1, 0.06 + ((rawT - 0.45) / 0.45) * 0.94);
      }
    }

    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(scale * flipScaleX).toFixed(3)}, ${scale.toFixed(3)}) rotate(${bank.toFixed(1)}deg)`;

    if (rawT < 1) {
      requestAnimationFrame(frame);
    } else {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 90);
    }
  }

  requestAnimationFrame(frame);
}

/**
 * Trigger a crisp visual arrival spring animation on newly arrived DOM cards.
 */
export function pulseArrivedCard(cardUid, kind = 'normal') {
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
export function bindHandCardTilt(handStripEl) {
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
export function launchVictoryConfetti() {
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

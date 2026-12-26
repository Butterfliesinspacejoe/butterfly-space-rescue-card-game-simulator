// Butterfly Space Rescue — Official 50-Card Deck Catalog
// Generated from the master files in Google Drive.

export const SPECIES_INFO = {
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

export const HAZARD_INFO = {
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

export const SPACESHIP_INFO = {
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

export function createOfficialDeck() {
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

export function resolveCardImage(imageKeyOrPath) {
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

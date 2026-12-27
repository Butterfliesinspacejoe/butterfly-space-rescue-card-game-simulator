// Butterfly Space Rescue — Career Progression, Explorer Ranks, Win Streaks & Mission Badges

const STORAGE_KEY = 'bsr_player_profile_v1';

export const RANKS = [
  { minXp: 0, title: 'Star Cadet', icon: '🌱' },
  { minXp: 150, title: 'Nebula Scout', icon: '🧭' },
  { minXp: 400, title: 'Shuttle Pilot', icon: '🚀' },
  { minXp: 800, title: 'Cosmic Captain', icon: '⭐' },
  { minXp: 1400, title: 'Galactic Commander', icon: '👑' },
  { minXp: 2200, title: 'Butterfly Legend', icon: '🦋' },
];

export const BADGES = {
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

export function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProfile();
    const parsed = JSON.parse(raw);
    return { ...defaultProfile(), ...parsed, badges: Array.isArray(parsed.badges) ? parsed.badges : [] };
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage issues
  }
}

export function getRankInfo(xp) {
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

export function recordMatchResult({ won, state, isTutorial = false }) {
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

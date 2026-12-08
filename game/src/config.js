// Crimson Derby — tuning, teams and palette in one place.
// The pitch is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

export const PITCH = {
  x: 88,
  y: 96,
  width: 1104,
  height: 528,
  goalDepth: 26,
  goalMouth: 150,
};

export const MATCH_SECONDS = 120;

export const BALL = {
  radius: 9,
  friction: 1.6,
  maxSpeed: 1150,
  passSpeed: 620,
  shotSpeed: 980,
  dribbleSpeed: 265,
};

export const PLAYER = {
  radius: 15,
  walkSpeed: 250,
  sprintSpeed: 330,
  accel: 2400,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 15,
  tackleRange: 34,
  tackleCooldown: 0.9,
};

// Five-a-side formations, as fractions of the pitch. Home attacks right,
// away attacks left; the away anchors are mirrored at build time.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.28 },
  { role: 'DF', x: 0.24, y: 0.72 },
  { role: 'MF', x: 0.48, y: 0.5 },
  { role: 'FW', x: 0.68, y: 0.5 },
];

export const TEAMS = {
  home: {
    name: 'Crimson Foxes',
    short: 'FOX',
    kit: '#e5484d',
    kitDark: '#8f1d22',
    trim: '#ffd166',
    keeperKit: '#f2b705',
  },
  away: {
    name: 'Azure Sharks',
    short: 'SHK',
    kit: '#2f7fe0',
    kitDark: '#144a8a',
    trim: '#7dd3fc',
    keeperKit: '#22c55e',
  },
};

export const PALETTE = {
  stands: '#101827',
  standTop: '#1b2740',
  grassA: '#3da35a',
  grassB: '#379452',
  line: 'rgba(255,255,255,0.92)',
  goalNet: 'rgba(255,255,255,0.85)',
  hud: 'rgba(8,14,24,0.88)',
  hudText: '#f4f7fb',
  muted: '#9fb0c3',
  gold: '#ffd166',
  confetti: ['#ffd166', '#e5484d', '#2f7fe0', '#ffffff', '#22c55e'],
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Tiny deterministic RNG so crowd and screenshot scenes look the same every run. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Crimson Derby — the match: its state machine, the clock, kickoffs, goals
// and the final whistle. A match lasts two minutes and always ends.

import { MATCH_SECONDS, PITCH } from './config.js';
import { createBall, resetBall } from './ball.js';
import { clearOwnership, createTeam } from './players.js';

export function createMatch() {
  const home = createTeam('home', true);
  const away = createTeam('away', false);
  return {
    phase: 'title',
    home,
    away,
    ball: createBall(),
    clock: MATCH_SECONDS,
    controlled: home.players[4],
    goalBanner: 0,
    goalScorer: null,
    celebrate: 0,
    confetti: [],
    crowdExcite: 0,
    message: '',
    kickoffSide: 'home',
  };
}

function lineUp(state, kickingOff) {
  const place = (team) => {
    for (const p of team.players) {
      p.x = p.anchor.x;
      p.y = p.anchor.y;
      p.vx = 0;
      p.vy = 0;
      p.hasBall = false;
    }
  };
  place(state.home);
  place(state.away);
  clearOwnership(state);
  const kickers = kickingOff === 'home' ? state.home : state.away;
  const fw = kickers.players.find((p) => p.role === 'FW');
  fw.x = 640 - (kickingOff === 'home' ? 24 : -24);
  fw.y = 360;
  resetBall(state.ball, 640, 360);
  state.ball.owner = fw;
  fw.hasBall = true;
  if (kickingOff === 'home') state.controlled = fw;
  else state.controlled = state.home.players[4];
}

export function startMatch(state) {
  state.home.score = 0;
  state.away.score = 0;
  state.clock = MATCH_SECONDS;
  state.goalBanner = 0;
  state.celebrate = 0;
  state.confetti = [];
  state.crowdExcite = 0;
  state.kickoffSide = 'home';
  state.phase = 'play';
  lineUp(state, 'home');
  state.sounds.whistle(1);
}

export function onGoal(state, which) {
  const scorer = which === 'home-goal' ? state.home : state.away;
  const conceder = which === 'home-goal' ? state.away : state.home;
  scorer.score += 1;
  state.goalScorer = scorer;
  state.goalBanner = 2.6;
  state.celebrate = 2.6;
  state.crowdExcite = 1;
  state.phase = 'goal';
  state.kickoffSide = conceder.side;
  state.confetti = [];
  for (let i = 0; i < 160; i++) {
    state.confetti.push({
      x: 300 + Math.random() * 680,
      y: 120 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 160,
      vy: 60 + Math.random() * 160,
      color: ['#ffd166', '#e5484d', '#2f7fe0', '#ffffff', '#22c55e'][i % 5],
      size: 4 + Math.random() * 6,
      spin: Math.random() * 6,
    });
  }
  state.sounds.cheer();
  state.sounds.whistle(2);
}

export function updateMatch(state, dt) {
  if (state.phase === 'play') {
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'end';
      state.sounds.whistle(3);
      return;
    }
  }
  if (state.phase === 'goal') {
    state.celebrate -= dt;
    state.goalBanner = Math.max(0, state.goalBanner - dt);
    state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.4);
    for (const c of state.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 40 * dt;
      c.spin += dt * 4;
    }
    if (state.celebrate <= 0) {
      state.phase = 'play';
      lineUp(state, state.kickoffSide);
      state.sounds.whistle(1);
    }
  }
  if (state.phase === 'end') {
    state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.2);
  }
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function resultText(state) {
  if (state.home.score > state.away.score) return 'FOXES WIN THE DERBY!';
  if (state.away.score > state.home.score) return 'SHARKS TAKE THE DERBY!';
  return 'A DERBY DRAW — HONOURS EVEN';
}

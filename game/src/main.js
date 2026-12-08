// Crimson Derby — the entry point: wires input, sound, match and rendering
// into one loop, and stages the four screenshot scenes the maker shoots
// with ?shot=start|play|goal|end so each picture is a real render of this code.

import { VIEW } from './config.js';
import { createSoundKit } from './audio.js';
import { createInput } from './input.js';
import { updateBall } from './ball.js';
import {
  nextControlled,
  tryPickup,
  tryTackles,
  updateCarrierAI,
  updateControlled,
  updateOffBallAI,
} from './players.js';
import { createMatch, onGoal, startMatch, updateMatch } from './match.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const sounds = createSoundKit();
const input = createInput(canvas);
input.attach();

const state = createMatch();
state.sounds = sounds;
state.input = input;
state.paused = false;

function step(dt) {
  if (state.phase === 'title') {
    if (input.wasPressed('enter')) startMatch(state);
    return;
  }
  if (state.phase === 'end') {
    if (input.wasPressed('enter')) startMatch(state);
    return;
  }
  if (input.wasPressed('p')) {
    state.paused = !state.paused;
    return;
  }
  if (state.paused) return;
  if (state.phase === 'goal') {
    updateMatch(state, dt);
    return;
  }
  if (state.phase !== 'play') return;

  // The controlled Fox, the AI Sharks' carrier, everyone else's shape.
  updateControlled(state, state.controlled, dt);
  for (const p of state.away.players) {
    if (state.ball.owner === p) updateCarrierAI(state, p, dt);
    else updateOffBallAI(state, p, dt);
  }
  for (const p of state.home.players) {
    if (p === state.controlled) continue;
    if (state.ball.owner === p) {
      // A home teammate who wins the ball dribbles it upfield briefly.
      updateCarrierAI(state, p, dt);
    } else {
      updateOffBallAI(state, p, dt);
    }
  }

  const goal = updateBall(state.ball, dt);
  if (goal) {
    onGoal(state, goal);
    return;
  }
  tryPickup(state);
  tryTackles(state);

  // Keep control on a Fox near the ball after a turnover.
  if (state.ball.owner && state.ball.owner.side === 'home') {
    state.controlled = state.ball.owner;
  } else if (state.ball.owner && state.ball.owner.side === 'away') {
    state.controlled = nextControlled(state);
  }
  updateMatch(state, dt);
}

/** Stage a screenshot scene: real game state, set up deterministically. */
function stageShot(shot) {
  if (shot === 'start') {
    state.phase = 'title';
    return;
  }
  startMatch(state);
  if (shot === 'play') {
    state.clock = 73;
    state.home.score = 1;
    state.away.score = 0;
    state.controlled.x = 760;
    state.controlled.y = 320;
    state.controlled.stamina = 62;
    state.ball.owner = state.controlled;
    state.controlled.hasBall = true;
    state.ball.x = 780;
    state.ball.y = 326;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.away.players[4].x = 880;
    state.away.players[4].y = 280;
    state.away.players[3].x = 700;
    state.away.players[3].y = 430;
    state.home.players[3].x = 620;
    state.home.players[3].y = 250;
  } else if (shot === 'goal') {
    state.clock = 41;
    state.home.score = 2;
    state.away.score = 1;
    onGoal(state, 'home-goal');
    state.home.score = 2;
    state.away.score = 1;
    state.ball.x = 1170;
    state.ball.y = 360;
  } else if (shot === 'end') {
    state.clock = 0;
    state.home.score = 3;
    state.away.score = 2;
    state.phase = 'end';
    state.ball.x = 640;
    state.ball.y = 360;
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'm') {
    sounds.muted = !sounds.muted;
  }
  if (key === 'r') {
    startMatch(state);
  }
});

let last = performance.now();
let t = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  t += dt;
  if (!shot) step(dt);
  else if (state.phase === 'play') step(dt);
  render(ctx, state, t);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Crimson Derby — the ball: rolling, friction, bouncing off the pitch walls,
// rising on a shot, and knowing when it has crossed a goal line.
// The ball never leaves the pitch except through a goal mouth.

import { BALL, PITCH } from './config.js';

export function createBall() {
  return {
    x: 640,
    y: 360,
    vx: 0,
    vy: 0,
    /** Height above the grass, in pixels: shots rise, then drop back down. */
    z: 0,
    vz: 0,
    owner: null,
    lastTouch: null,
    spin: 0,
  };
}

export function resetBall(ball, x = 640, y = 360) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.spin = 0;
}

/** Kick the ball toward (tx, ty) at the given speed; a shot also lifts it. */
export function kickBall(ball, tx, ty, speed, lift = 0) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = lift;
  ball.owner = null;
  ball.spin = speed * 0.02;
}

/**
 * Step the ball one frame. Returns 'home-goal' | 'away-goal' | null.
 * The goal mouths are the only gaps in the walls: crossing the line inside
 * the mouth scores, crossing it anywhere else bounces back.
 */
export function updateBall(ball, dt) {
  const damp = Math.exp(-BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 620 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const { x, y, width, height, goalMouth } = PITCH;
  const left = x;
  const right = x + width;
  const top = y;
  const bottom = y + height;
  const mouthTop = 360 - goalMouth / 2;
  const mouthBottom = 360 + goalMouth / 2;
  const r = BALL.radius;

  if (ball.x < left - r) {
    if (ball.y > mouthTop && ball.y < mouthBottom) return 'away-goal';
    ball.x = left + r;
    ball.vx = Math.abs(ball.vx) * 0.62;
  }
  if (ball.x > right + r) {
    if (ball.y > mouthTop && ball.y < mouthBottom) return 'home-goal';
    ball.x = right - r;
    ball.vx = -Math.abs(ball.vx) * 0.62;
  }
  if (ball.y < top + r) {
    ball.y = top + r;
    ball.vy = Math.abs(ball.vy) * 0.62;
  }
  if (ball.y > bottom - r) {
    ball.y = bottom - r;
    ball.vy = -Math.abs(ball.vy) * 0.62;
  }
  return null;
}

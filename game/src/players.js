// Crimson Derby — the players: building the two teams, moving the one you
// control, and the AI that runs everyone else: pressing, marking, supporting
// runs, dribbling, passing and shooting. Stamina gates sprinting.

import { BALL, FORMATION, PITCH, PLAYER, TEAMS } from './config.js';
import { kickBall } from './ball.js';

const NUMBERS = { GK: 1, DF: 2, MF: 8, FW: 9 };

export function createTeam(side, attackRight) {
  const team = TEAMS[side];
  const players = FORMATION.map((slot, i) => {
    const ax = attackRight ? slot.x : 1 - slot.x;
    return {
      id: `${side}-${i}`,
      side,
      role: slot.role,
      number: slot.role === 'DF' ? 2 + i : NUMBERS[slot.role],
      anchor: {
        x: PITCH.x + ax * PITCH.width,
        y: PITCH.y + slot.y * PITCH.height,
      },
      x: PITCH.x + ax * PITCH.width,
      y: PITCH.y + slot.y * PITCH.height,
      vx: 0,
      vy: 0,
      stamina: PLAYER.staminaMax,
      tackleTimer: 0,
      hasBall: false,
      facing: attackRight ? 1 : -1,
      kit: slot.role === 'GK' ? team.keeperKit : team.kit,
    };
  });
  return { side, team, attackRight, players, score: 0 };
}

export function teamGoalX(team) {
  return team.attackRight ? PITCH.x + PITCH.width : PITCH.x;
}

export function ownGoalX(team) {
  return team.attackRight ? PITCH.x : PITCH.x + PITCH.width;
}

function clampToPitch(p, margin = 6) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.width - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.height - margin, p.y));
}

function steer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const want = Math.min(speed, len * 6);
  p.vx += ((dx / len) * want - p.vx) * Math.min(1, PLAYER.accel * dt / want);
  p.vy += ((dy / len) * want - p.vy) * Math.min(1, PLAYER.accel * dt / want);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.abs(p.vx) > 4) p.facing = p.vx > 0 ? 1 : -1;
  clampToPitch(p);
}

/** The teammate best placed to receive a pass aimed at (tx, ty). */
export function bestPassTarget(team, from, tx, ty) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === from || mate.role === 'GK') continue;
    const dx = mate.x - from.x;
    const dy = mate.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) continue;
    const aimX = tx - from.x;
    const aimY = ty - from.y;
    const aimLen = Math.hypot(aimX, aimY) || 1;
    const align = (dx * aimX + dy * aimY) / (dist * aimLen);
    const forward = team.attackRight ? dx : -dx;
    const score = align * 2 + forward / 400 - dist / 900;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export function passBall(state, from, tx, ty) {
  const target = bestPassTarget(fromTeam(state, from), from, tx, ty);
  if (!target) return false;
  const lead = 0.22;
  kickBall(
    state.ball,
    target.x + target.vx * lead,
    target.y + target.vy * lead,
    BALL.passSpeed,
  );
  state.ball.lastTouch = from.side;
  state.sounds.pass();
  return true;
}

export function shootBall(state, from) {
  const goalX = teamGoalX(fromTeam(state, from));
  const aimY = 360 + (state.input.mouse.inside ? (state.input.mouse.y - 360) * 0.35 : 0);
  kickBall(state.ball, goalX, aimY, BALL.shotSpeed, 190);
  state.ball.lastTouch = from.side;
  state.sounds.kick(1);
}

function fromTeam(state, player) {
  return player.side === 'home' ? state.home : state.away;
}

function otherTeam(state, player) {
  return player.side === 'home' ? state.away : state.home;
}

function nearestOpponent(state, player, maxDist = Infinity) {
  let best = null;
  let bestD = maxDist;
  for (const opp of otherTeam(state, player).players) {
    const d = Math.hypot(opp.x - player.x, opp.y - player.y);
    if (d < bestD) {
      bestD = d;
      best = opp;
    }
  }
  return { player: best, dist: bestD };
}

/** One AI frame for a player who does not have the ball. */
export function updateOffBallAI(state, p, dt) {
  const ball = state.ball;
  const myTeam = fromTeam(state, p);
  const hasIt = ball.owner && ball.owner.side === p.side;
  const goalX = teamGoalX(myTeam);
  const defendX = ownGoalX(myTeam);

  if (p.role === 'GK') {
    // The keeper shuffles along the goal line, tracking the ball.
    const tx = defendX + (myTeam.attackRight ? 26 : -26);
    const ty = 360 + (ball.y - 360) * 0.42;
    steer(p, tx, ty, PLAYER.walkSpeed * 0.85, dt);
    return;
  }

  if (hasIt) {
    // Make a run: push toward goal, spread wide of the carrier.
    const carrier = ball.owner;
    const lane = p.anchor.y < 360 ? -1 : 1;
    const tx = Math.min(Math.max(carrier.x + (myTeam.attackRight ? 130 : -130), PITCH.x + 60), PITCH.x + PITCH.width - 60);
    const ty = Math.min(Math.max(carrier.y + lane * 110, PITCH.y + 40), PITCH.y + PITCH.height - 40);
    steer(p, tx, ty, PLAYER.walkSpeed, dt);
    return;
  }

  const ballCarrier = ball.owner;
  if (ballCarrier && ballCarrier.side !== p.side) {
    // Defending: the closest outfield player presses, the rest drop goal-side.
    const mates = myTeam.players.filter((m) => m.role !== 'GK');
    const presser = mates.reduce((a, b) =>
      (Math.hypot(a.x - ball.x, a.y - ball.y) < Math.hypot(b.x - ball.x, b.y - ball.y) ? a : b));
    if (p === presser) {
      steer(p, ball.x, ball.y, PLAYER.sprintSpeed * 0.92, dt);
    } else {
      // Drop goal-side of the ball, between the ball and our own goal.
      const tx = (p.anchor.x + ball.x) / 2 + (p.anchor.x - defendX) * 0.25;
      const ty = (p.anchor.y + ball.y) / 2;
      steer(p, tx, ty, PLAYER.walkSpeed, dt);
    }
    return;
  }

  // Loose ball: the nearest player chases it, the rest hold shape.
  const mates = myTeam.players.filter((m) => m.role !== 'GK');
  const chaser = mates.reduce((a, b) =>
    (Math.hypot(a.x - ball.x, a.y - ball.y) < Math.hypot(b.x - ball.x, b.y - ball.y) ? a : b));
  if (p === chaser) {
    steer(p, ball.x, ball.y, PLAYER.walkSpeed * 1.05, dt);
  } else {
    const shift = (ball.x - 640) * 0.18;
    steer(p, p.anchor.x + shift, p.anchor.y + (ball.y - 360) * 0.12, PLAYER.walkSpeed, dt);
  }
}

/** One AI frame for the ball carrier (only the away team is AI-driven here). */
export function updateCarrierAI(state, p, dt) {
  const ball = state.ball;
  const myTeam = fromTeam(state, p);
  const goalX = teamGoalX(myTeam);
  const distGoal = Math.hypot(goalX - p.x, 360 - p.y);
  const press = nearestOpponent(state, p);
  const pressured = press.player && press.dist < 52;

  if (distGoal < 250 && Math.abs(p.y - 360) < 190) {
    shootBall(state, p);
    return;
  }
  if (pressured && Math.random() < 0.5) {
    const tx = p.x + (myTeam.attackRight ? 160 : -160);
    if (passBall(state, p, tx, p.y + (Math.random() < 0.5 ? -140 : 140))) return;
  }
  // Dribble at the goal, bending away from the nearest defender.
  let ty = 360 + (p.y - 360) * 0.55;
  if (press.player) ty += press.player.y < p.y ? 60 : -60;
  steer(p, goalX, ty, BALL.dribbleSpeed, dt);
  ball.x = p.x + p.facing * 20;
  ball.y = p.y + 6;
  ball.vx = p.vx;
  ball.vy = p.vy;
}

/** The controlled player: WASD/arrows to move, Shift to sprint, Space to pass
 *  or tackle, S/K to shoot, click to pass toward the pointer. */
export function updateControlled(state, p, dt) {
  const input = state.input;
  const move = input.moveVector();
  const sprinting = input.sprinting() && p.stamina > 1 && (move.x !== 0 || move.y !== 0);
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
  if (p.stamina <= 0) p.stamina = 0;

  p.vx += (move.x * speed - p.vx) * Math.min(1, 12 * dt);
  p.vy += (move.y * speed - p.vy) * Math.min(1, 12 * dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.abs(p.vx) > 4) p.facing = p.vx > 0 ? 1 : -1;
  clampToPitch(p);
  p.tackleTimer = Math.max(0, p.tackleTimer - dt);

  const ball = state.ball;
  if (ball.owner === p) {
    ball.x = p.x + p.facing * 20;
    ball.y = p.y + 6;
    ball.vx = p.vx;
    ball.vy = p.vy;
  }

  if (input.wasPressed(' ') || input.wasPressed('j')) {
    if (ball.owner === p) {
      const tx = input.mouse.inside ? input.mouse.x : p.x + p.facing * 200;
      const ty = input.mouse.inside ? input.mouse.y : p.y;
      passBall(state, p, tx, ty);
    } else if (p.tackleTimer <= 0) {
      p.tackleTimer = PLAYER.tackleCooldown;
      p.vx += p.facing * 260;
      state.sounds.click();
    }
  }
  if (input.wasPressed('k') || input.wasPressed('s')) {
    if (ball.owner === p) shootBall(state, p);
  }
  for (const click of input.clicks) {
    if (ball.owner === p) {
      const distGoal = Math.hypot(teamGoalX(fromTeam(state, p)) - p.x, 360 - p.y);
      if (click.button === 2 || distGoal < 300) shootBall(state, p);
      else passBall(state, p, click.x, click.y);
    }
  }
  if (input.wasPressed('tab') || input.wasPressed('q')) {
    state.controlled = nextControlled(state);
    state.sounds.click();
  }
}

/** Switch control to the outfield teammate closest to the ball. */
export function nextControlled(state) {
  const mates = state.home.players.filter((m) => m.role !== 'GK');
  return mates.reduce((a, b) =>
    (Math.hypot(a.x - state.ball.x, a.y - state.ball.y) <
     Math.hypot(b.x - state.ball.x, b.y - state.ball.y) ? a : b));
}

/** A defender lunging into the carrier wins the ball back. */
export function tryTackles(state) {
  const ball = state.ball;
  if (!ball.owner) return;
  const carrier = ball.owner;
  const foes = otherTeam(state, carrier).players;
  for (const foe of foes) {
    const d = Math.hypot(foe.x - ball.x, foe.y - ball.y);
    const lunging = foe.tackleTimer > PLAYER.tackleCooldown - 0.25;
    if (d < PLAYER.tackleRange && (lunging || Math.hypot(foe.vx, foe.vy) > 280)) {
      ball.owner = foe;
      foe.hasBall = true;
      carrier.hasBall = false;
      ball.lastTouch = foe.side;
      state.sounds.kick(0.5);
      if (foe.side === 'home') state.controlled = foe;
      return;
    }
  }
}

/** Pick up a loose ball: the first player close enough, moving slowly, owns it. */
export function tryPickup(state) {
  const ball = state.ball;
  if (ball.owner || Math.hypot(ball.vx, ball.vy) > 420) return;
  for (const p of [...state.home.players, ...state.away.players]) {
    if (Math.hypot(p.x - ball.x, p.y - ball.y) < PLAYER.radius + BALL.radius + 4) {
      ball.owner = p;
      p.hasBall = true;
      ball.vx = 0;
      ball.vy = 0;
      if (p.side === 'home') state.controlled = p;
      return;
    }
  }
}

export function clearOwnership(state) {
  for (const p of [...state.home.players, ...state.away.players]) p.hasBall = false;
}

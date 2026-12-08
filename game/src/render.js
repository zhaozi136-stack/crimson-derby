// Crimson Derby — everything the eye sees: the stadium and crowd, the marked
// pitch, the players and the ball, the scoreboard and clock, and the title,
// goal and full-time overlays. Screenshots are taken of this drawing alone.

import { BALL, FONT, PALETTE, PITCH, PLAYER, TEAMS, VIEW, mulberry32 } from './config.js';
import { formatClock, resultText } from './match.js';

const CROWD = (() => {
  const rng = mulberry32(20261208);
  const dots = [];
  const rows = [
    { y: 18, n: 220 },
    { y: 44, n: 200 },
    { y: 686, n: 220 },
  ];
  const colors = ['#ffd166', '#e5484d', '#2f7fe0', '#f4f7fb', '#22c55e', '#f97316'];
  for (const row of rows) {
    for (let i = 0; i < row.n; i++) {
      dots.push({
        x: 24 + rng() * 1232,
        y: row.y + rng() * 16,
        color: colors[Math.floor(rng() * colors.length)],
        phase: rng() * Math.PI * 2,
        size: 2.5 + rng() * 2.5,
      });
    }
  }
  return dots;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, state, t) {
  ctx.fillStyle = PALETTE.stands;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.standTop;
  ctx.fillRect(0, 0, VIEW.width, 76);
  ctx.fillRect(0, 668, VIEW.width, 52);
  const bounce = 1 + state.crowdExcite * 7;
  for (const dot of CROWD) {
    const bob = Math.sin(t * 3 + dot.phase) * (0.6 + state.crowdExcite * 2.4) * bounce * 0.4;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y + bob, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 76, VIEW.width, 4);
  ctx.fillRect(0, 664, VIEW.width, 4);
}

function drawPitch(ctx) {
  const { x, y, width, height, goalDepth, goalMouth } = PITCH;
  const stripeW = width / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(x + i * stripeW, y, stripeW + 1, height);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), y + 108, 150, height - 216);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), y + 168, 62, height - 336);
    ctx.beginPath();
    ctx.arc(bx + dir * 110, y + height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, y + height / 2, 62, side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 0 ? Math.PI / 3 : Math.PI * 4 / 3);
    ctx.stroke();
  }
  // Goals: white posts and a net grid behind each mouth.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x - goalDepth : x + width;
    const gy = 360 - goalMouth / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(Math.min(gx, x + (side === 0 ? 0 : width)), gy, goalDepth, goalMouth);
    ctx.strokeStyle = PALETTE.goalNet;
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 5; i++) {
      const yy = gy + (goalMouth / 5) * i;
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, x + (side === 0 ? 0 : width)), yy);
      ctx.lineTo(Math.max(gx, x + (side === 0 ? 0 : width)), yy);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side === 0 ? x : x + width, gy);
    ctx.lineTo(gx, gy);
    ctx.lineTo(gx, gy + goalMouth);
    ctx.lineTo(side === 0 ? x : x + width, gy + goalMouth);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p, controlled, t) {
  const isKeeper = p.role === 'GK';
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 13, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.kit;
  ctx.strokeStyle = controlled ? '#ffffff' : 'rgba(0,0,0,0.35)';
  ctx.lineWidth = controlled ? 3.5 : 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Kit trim: a chest stripe and the shirt number.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x - 10, p.y - 2);
  ctx.lineTo(p.x + 10, p.y - 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 7);
  if (isKeeper) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 9px ${FONT}`;
    ctx.fillText('GK', p.x, p.y - 22);
  }
  if (controlled) {
    const pulse = 3 + Math.sin(t * 5) * 1.2;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 6 + pulse * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER.radius - 14);
    ctx.lineTo(p.x - 6, p.y - PLAYER.radius - 24);
    ctx.lineTo(p.x + 6, p.y - PLAYER.radius - 24);
    ctx.closePath();
    ctx.fill();
    // Stamina bar under the controlled player.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, p.x - 20, p.y + 22, 40, 6, 3);
    ctx.fill();
    ctx.fillStyle = p.stamina > 30 ? '#22c55e' : '#f97316';
    roundRect(ctx, p.x - 19, p.y + 23, 38 * (p.stamina / 100), 4, 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBall(ctx, ball) {
  const lift = ball.z;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 7, BALL.radius + lift * 0.02, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - lift * 0.55;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bx, by, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 6.5, by + Math.sin(a) * 6.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawScoreboard(ctx, state) {
  const { home, away } = state;
  ctx.save();
  ctx.fillStyle = PALETTE.hud;
  roundRect(ctx, 390, 8, 500, 56, 12);
  ctx.fill();
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillText('FOX', 452, 30);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillText('SHK', 828, 30);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`${home.score}  –  ${away.score}`, 640, 26);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(formatClock(state.clock), 640, 50);
  ctx.restore();
}

function drawHints(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,24,0.72)';
  roundRect(ctx, 240, 682, 800, 28, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hint = state.phase === 'title'
    ? 'ENTER kick off  ·  WASD move  ·  SHIFT sprint  ·  SPACE pass / tackle  ·  K shoot  ·  click pass'
    : 'WASD move  ·  SHIFT sprint (stamina)  ·  SPACE pass / tackle  ·  K shoot  ·  click: pass, near goal: shoot  ·  TAB switch player';
  ctx.fillText(hint, 640, 696);
  ctx.restore();
}

function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,18,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('CRIMSON DERBY', 640, 250);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('Crimson Foxes  vs  Azure Sharks', 640, 300);
  ctx.font = `19px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Five-a-side arcade soccer — pass, press, sprint and shoot.', 640, 338);
  ctx.fillText('First to the final whistle wins the derby. Two minutes, no draws in spirit.', 640, 366);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('Press ENTER to kick off', 640, 440);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('M mute  ·  P pause  ·  R restart', 640, 478);
  ctx.restore();
}

function drawGoalBanner(ctx, state) {
  if (state.goalBanner <= 0 || !state.goalScorer) return;
  const alpha = Math.min(1, state.goalBanner);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = state.goalScorer.team.kit;
  ctx.font = `bold 92px ${FONT}`;
  ctx.fillText('GOAL!', 640, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`${state.goalScorer.team.name} score — ${state.home.score} : ${state.away.score}`, 640, 380);
  ctx.restore();
}

function drawEnd(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,18,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('FULL TIME', 640, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText(`${state.home.score}  –  ${state.away.score}`, 640, 320);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(resultText(state), 640, 372);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press ENTER to play the derby again', 640, 430);
  ctx.restore();
}

export function render(ctx, state, t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawStands(ctx, state, t);
  drawPitch(ctx);
  for (const p of [...state.home.players, ...state.away.players]) {
    drawPlayer(ctx, p, state.phase !== 'title' && p === state.controlled, t);
  }
  drawBall(ctx, state.ball);
  drawConfetti(ctx, state);
  drawScoreboard(ctx, state);
  drawHints(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'goal') drawGoalBanner(ctx, state);
  if (state.phase === 'end') drawEnd(ctx, state);
  if (state.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(6,10,18,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 48px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 360);
    ctx.restore();
  }
}

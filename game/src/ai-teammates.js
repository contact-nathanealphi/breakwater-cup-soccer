// ai-teammates.js — computer control for the human's team-mates and for autopilot
// scenes: formation anchors that slide with the ball, support runs into space,
// and simple passing choices that build the flow chain.
import { PITCH, GOAL_H } from './config.js';
import { movePlayer, tryTackle } from './players.js';
import { passTo, shootAt } from './ball-physics.js';
import { clamp, dist } from './rng.js';

export function anchorFor(m, p) {
  const dir = p.team === 0 ? 1 : -1;
  const shift = (m.ball.x - PITCH.cx) * 0.28;
  return { x: clamp(p.hx + shift, PITCH.x + 30, PITCH.right - 30), y: clamp(p.hy + (m.ball.y - PITCH.cy) * 0.12, PITCH.y + 30, PITCH.bottom - 30), dir };
}

export function aiWithBall(m, p, dt) {
  const goalX = p.team === 0 ? PITCH.right : PITCH.x;
  const dGoal = Math.hypot(goalX - p.x, PITCH.cy - p.y);
  const pressured = m.players.some((o) => o.team !== p.team && dist(o, p) < 90);
  if (dGoal < 340 && (p.shotCd || 0) <= 0 && (p.role === 'FW' || m.rng() < 0.4)) {
    const corner = (m.rng() < 0.5 ? -1 : 1) * (GOAL_H / 2 - 16);
    shootAt(m, p, goalX, PITCH.cy + corner + (m.rng() - 0.5) * 18, 0.55 + m.rng() * 0.35);
    return;
  }
  if (pressured || m.rng() < dt * 1.4) {
    const mates = m.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
    mates.sort((a, b) => (Math.abs(b.x - goalX) + dist(a, p) * 0.4) - (Math.abs(a.x - goalX) + dist(b, p) * 0.4));
    const target = mates[0];
    if (target) { passTo(m, p, target, m.rng() < 0.25); return; }
  }
  const laneY = clamp(p.y + (PITCH.cy - p.y) * 0.3, PITCH.y + 60, PITCH.bottom - 60);
  movePlayer(p, goalX, laneY, 215, dt, pressured);
}

export function aiTeammate(m, p, dt, humanTeam) {
  if (p.role === 'GK') return;
  const a = anchorFor(m, p);
  const weHave = m.ball.owner && m.ball.owner.team === p.team;
  let tx = a.x, ty = a.y;
  if (weHave && p.role !== 'DF') { tx += a.dir * 90; ty += (m.ball.y - ty) * 0.35; }
  if (!weHave && m.ball.owner) {
    // Nearest presses the carrier, second cuts the passing lane, rest hold shape.
    const mates = m.players.filter((q) => q.team === p.team && q.role !== 'GK').sort((x, y) => dist(x, m.ball) - dist(y, m.ball));
    const rank = mates.indexOf(p);
    if (rank === 0) { tx = m.ball.x; ty = m.ball.y; if (dist(p, m.ball) < 48) tryTackle(m, p); }
    else if (rank === 1) {
      tx = (m.ball.x + m.ball.owner.x) / 2 + (m.ball.owner.team === 0 ? 60 : -60);
      ty = (m.ball.y + m.ball.owner.y) / 2;
      if (dist(p, m.ball) < 48) tryTackle(m, p);
    }
  }
  movePlayer(p, tx, ty, 205, dt, false, !weHave && Math.hypot(tx - m.ball.x, ty - m.ball.y) < 5);
}

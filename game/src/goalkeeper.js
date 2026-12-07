// goalkeeper.js — keeper positioning on the ball-to-goal line, rushing loose
// balls, probabilistic saves at the printed read rate (QF 30% / SF 38% / FINAL
// 48%), dives, and distribution within one second so play never deadlocks.
import { PITCH, GOAL_H } from './config.js';
import { movePlayer } from './players.js';
import { kickBall } from './ball-physics.js';
import { clamp, dist } from './rng.js';

export function stepKeeper(m, p, dt, cfg) {
  const b = m.ball;
  const lineX = p.team === 0 ? PITCH.x + 30 : PITCH.right - 30;
  if (b.owner === p) {
    p.holdT = (p.holdT || 0) + dt;
    if (p.holdT > 0.8) {
      p.holdT = 0;
      const mate = m.players.filter((q) => q.team === p.team && q.role === 'MF')[0];
      if (mate) { b.passTarget = mate; b.passFrom = p; }
      kickBall(m, p, Math.atan2((mate ? mate.y : PITCH.cy) - b.y, (mate ? mate.x : PITCH.cx) - b.x), 620, 120);
    }
    return;
  }
  p.holdT = 0;
  // Shot incoming: dive when the ball crosses the reach zone.
  const towardMe = p.team === 0 ? b.vx < -260 : b.vx > 260;
  const nearLine = Math.abs(b.x - lineX) < 120;
  if (!b.owner && towardMe && nearLine && Math.abs(b.y - PITCH.cy) < GOAL_H) {
    p.pose = 'keeper';
    const reach = 56;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < reach + 14 && b.z < 80 && !b.saveRolled) {
      b.saveRolled = true;
      const read = p.team === 1 ? cfg.gkRead : 0.34;
      if (m.rng() < read) {
        b.vx = -b.vx * 0.35; b.vy = (b.y - PITCH.cy) * 2.2; b.vz = 60; b.lastTouch = p.team;
        m.stats.onTarget[1 - p.team]++;
        p.diveT = 0.5; return;
      }
    }
    movePlayer(p, b.x, b.y, 330, dt, true);
    return;
  }
  if (p.diveT > 0) p.diveT -= dt; else p.pose = 'run';
  const t = clamp((b.y - PITCH.cy) / (PITCH.h / 2), -1, 1);
  const ty = PITCH.cy + t * (GOAL_H / 2 - 8);
  const rush = !b.owner && dist(p, b) < 170;
  movePlayer(p, rush ? b.x : lineX, rush ? b.y : ty, rush ? 300 : 240, dt, rush);
}

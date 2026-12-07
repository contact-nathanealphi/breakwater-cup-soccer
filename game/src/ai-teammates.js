// ai-teammates.js — computer control for the human's team-mates and for autopilot
// scenes: formation anchors that slide with the ball, support runs into space,
// a two-man press at sprint parity with the rivals (nearest sprints at the
// carrier, second cuts the passing lane), and passing choices that build the
// flow chain.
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
  // Forwards shoot from 370px, others from 330px; a hot flow chain (6+ passes)
  // stretches the range by 40px because the bonus makes the shot stronger.
  const range = (p.role === 'FW' ? 370 : 330) + (m.chain[p.team] >= 6 ? 40 : 0);
  if (dGoal < range && (p.shotCd || 0) <= 0 && (p.role === 'FW' || m.rng() < 0.4)) {
    const corner = (m.rng() < 0.5 ? -1 : 1) * (GOAL_H / 2 - 16);
    shootAt(m, p, goalX, PITCH.cy + corner + (m.rng() - 0.5) * 18, 0.55 + m.rng() * 0.35);
    return;
  }
  if (pressured || m.rng() < dt * 1.4) {
    // Pick the mate with the most open lane: forward position counts for the
    // pass, a nearby opponent or a cutter on the passing segment counts
    // against it, so chains survive the two-man press instead of feeding it.
    const mates = m.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
    const score = (q) => {
      let s = -Math.abs(q.x - goalX) - dist(q, p) * 0.55;
      for (const o of m.players) {
        if (o.team === p.team || o.role === 'GK') continue;
        if (dist(o, q) < 75) s -= 140;
        const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
        if (Math.hypot(o.x - mx, o.y - my) < 48) s -= 90;
      }
      return s;
    };
    mates.sort((a, b) => score(b) - score(a));
    const target = mates[0];
    if (target) { passTo(m, p, target, m.rng() < 0.25); return; }
  }
  // Dribble toward goal, veering away from the nearest presser so the
  // carrier does not run straight into the lane cutter.
  let laneY = clamp(p.y + (PITCH.cy - p.y) * 0.3, PITCH.y + 60, PITCH.bottom - 60);
  const nearest = m.players.filter((o) => o.team !== p.team && o.role !== 'GK').sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (nearest && dist(nearest, p) < 140) laneY = clamp(p.y + Math.sign(p.y - nearest.y || 1) * 130, PITCH.y + 50, PITCH.bottom - 50);
  movePlayer(p, goalX, laneY, 215, dt, pressured);
}

export function aiTeammate(m, p, dt, humanTeam) {
  if (p.role === 'GK') return;
  // Named receiver meets the pass instead of waiting at the anchor.
  if (!m.ball.owner && m.ball.passTarget === p) { movePlayer(p, m.ball.x, m.ball.y, 230, dt, true); return; }
  const a = anchorFor(m, p);
  const weHave = m.ball.owner && m.ball.owner.team === p.team;
  let tx = a.x, ty = a.y, base = 205, sprint = false, pressing = false;
  if (weHave) { tx += a.dir * (p.role === 'DF' ? 110 : 210); ty += (m.ball.y - ty) * 0.4; }
  if (!weHave && m.ball.owner) {
    // Nearest presses the carrier at sprint parity with the rival press
    // (190 base x 1.45 sprint = 275px/s, above QF's 261 but below the
    // FINAL's 333, so the printed difficulty ladder still bites), second
    // cuts the passing lane, rest hold shape.
    const mates = m.players.filter((q) => q.team === p.team && q.role !== 'GK').sort((x, y) => dist(x, m.ball) - dist(y, m.ball));
    const rank = mates.indexOf(p);
    if (rank === 0) { tx = m.ball.x; ty = m.ball.y; base = 190; sprint = true; pressing = true; if (dist(p, m.ball) < 48) tryTackle(m, p); }
    else if (rank === 1) {
      tx = (m.ball.x + m.ball.owner.x) / 2 + (m.ball.owner.team === 0 ? 60 : -60);
      ty = (m.ball.y + m.ball.owner.y) / 2;
      base = 185; sprint = true;
      if (dist(p, m.ball) < 48) tryTackle(m, p);
    } else if (rank === 2) {
      // Third man shadows goal-side of the ball so counters run into a body.
      const ownGoalX = p.team === 0 ? PITCH.x : PITCH.right;
      tx = (m.ball.x + ownGoalX) / 2; ty = (m.ball.y + PITCH.cy) / 2; base = 200;
    }
  }
  movePlayer(p, tx, ty, base, dt, sprint, pressing);
}

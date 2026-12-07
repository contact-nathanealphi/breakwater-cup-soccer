// ai-opponents.js — the rival team: two-man pressing with lane cutting, formation
// anchors, counter-attacks after winning the ball, and cup-round speed scaling
// (QF 190 / SF 215 / FINAL 245 px/s, printed on the HUD ladder).
import { PITCH } from './config.js';
import { movePlayer, tryTackle } from './players.js';
import { aiWithBall, anchorFor } from './ai-teammates.js';
import { dist } from './rng.js';

export function aiOpponent(m, p, dt, cfg) {
  if (p.role === 'GK') return;
  const b = m.ball;
  if (b.owner === p) { aiWithBall(m, p, dt); return; }
  // Named receiver meets the pass instead of waiting at the anchor.
  if (!b.owner && b.passTarget === p) { movePlayer(p, b.x, b.y, 230, dt, true); return; }
  const mates = m.players.filter((q) => q.team === p.team && q.role !== 'GK').sort((x, y) => dist(x, b) - dist(y, b));
  const rank = mates.indexOf(p);
  const weHave = b.owner && b.owner.team === p.team;
  if (weHave) {
    // The lone BREAKWATER defender holds the back line; midfield and the
    // forward push up to support the carrier.
    const a = anchorFor(m, p);
    const push = p.role === 'DF' ? 0 : (p.team === 0 ? 110 : -110);
    movePlayer(p, a.x + push, a.y, cfg.oppSpeed * 0.92, dt, p.role === 'FW');
    return;
  }
  if (rank === 0) {
    movePlayer(p, b.x, b.y, cfg.pressSpeed, dt, true, true);
    if (dist(p, b) < 48) tryTackle(m, p);
  } else if (rank === 1) {
    // Cut the passing lane toward the carrier's nearest mate.
    const carrier = b.owner;
    let tx = b.x, ty = b.y;
    if (carrier) { tx = (b.x + carrier.x) / 2 + (carrier.team === 0 ? 60 : -60); ty = (b.y + carrier.y) / 2; }
    movePlayer(p, tx, ty, cfg.pressSpeed * 0.94, dt, false, true);
    if (dist(p, b) < 48) tryTackle(m, p);
  } else {
    const a = anchorFor(m, p);
    movePlayer(p, a.x, a.y, cfg.oppSpeed * 0.9, dt);
  }
  void PITCH;
}

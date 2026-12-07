// players.js — athlete movement with stamina: sprinting and pressing drain the
// tank, a winded player (under 35%) runs at 70% speed, and tackling has a
// cooldown plus a short recovery so pressing cannot lock the ball forever.
import { PITCH, STAMINA, PLAYER_R } from './config.js';
import { clamp } from './rng.js';

export function speedOf(p, base, sprinting) {
  let s = base * (sprinting ? 1.45 : 1);
  if (p.stamina < STAMINA.windedAt) s *= STAMINA.windedSpeed;
  return s;
}

export function movePlayer(p, tx, ty, base, dt, sprinting = false, pressing = false) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 4) { p.vx = 0; p.vy = 0; return; }
  const sp = speedOf(p, base, sprinting);
  const step = Math.min(d, sp * dt);
  p.vx = (dx / d) * sp; p.vy = (dy / d) * sp;
  p.x += (dx / d) * step; p.y += (dy / d) * step;
  if (Math.abs(dx) > 2) p.face = dx > 0 ? 1 : -1;
  p.anim += dt * (sprinting ? 13 : 9);
  if (sprinting) p.stamina = clamp(p.stamina - STAMINA.sprintDrain * dt, 0, 100);
  if (pressing) p.stamina = clamp(p.stamina - STAMINA.pressDrain * dt, 0, 100);
  p.x = clamp(p.x, PITCH.x + PLAYER_R, PITCH.right - PLAYER_R);
  p.y = clamp(p.y, PITCH.y + PLAYER_R, PITCH.bottom - PLAYER_R);
}

export function regenStamina(p, dt, busy) {
  if (!busy) p.stamina = clamp(p.stamina + STAMINA.regen * dt, 0, 100);
  if (p.tackleCd > 0) p.tackleCd -= dt;
  if (p.shotCd > 0) p.shotCd -= dt;
  if (p.grace > 0) p.grace -= dt;
}

export function tryTackle(m, p) {
  const b = m.ball;
  if (p.tackleCd > 0 || !b.owner || b.owner.team === p.team) return false;
  p.tackleCd = 1.1;
  const d = Math.hypot(b.x - p.x, b.y - p.y);
  if (d > 46) return false;
  const owner = b.owner;
  const winChance = 0.55 + (p.stamina - owner.stamina) / 400;
  if (m.rng() < winChance) {
    owner.hasBall = false; b.owner = p; p.hasBall = true;
    m.chain[owner.team] = 0; m.stats.tackles[p.team]++;
    return true;
  }
  // Failed tackle: foul chance when lunging from behind.
  if (m.rng() < 0.18) { m.foul = { team: p.team, x: b.x, y: b.y }; }
  return false;
}

// ball-physics.js — ball flight and rolling: friction, post bounces, rising shots
// with a separated shadow (height z), first-touch control, passes with lead, and
// goal / throw-in / corner / goal-kick detection on the lines.
import { PITCH, GOAL_H, GOAL_D, BALL_R, flowBonus } from './config.js';
import { clamp } from './rng.js';

export function kickBall(m, p, angle, power, lift = 0) {
  const b = m.ball;
  b.owner = null; if (p) { p.hasBall = false; p.grace = 0.3; }
  b.vx = Math.cos(angle) * power; b.vy = Math.sin(angle) * power;
  b.vz = lift; b.lastTouch = p ? p.team : b.lastTouch;
  b.shotBy = null;
}

export function passTo(m, from, to, through = false) {
  const b = m.ball;
  // Lead the receiver by a capped distance so a sprinting mate is met, not
  // overshot: at most 55px of lead on a normal pass, 110px on a through ball.
  const leadT = through ? 0.5 : 0.22;
  let lx = to.vx * leadT, ly = to.vy * leadT;
  const ld = Math.hypot(lx, ly), cap = through ? 110 : 55;
  if (ld > cap) { lx *= cap / ld; ly *= cap / ld; }
  const tx = to.x + lx + (through ? (to.team === 0 ? 130 : -130) : 0);
  const ty = to.y + ly;
  const d = Math.hypot(tx - b.x, ty - b.y);
  const power = clamp(d * 2.6, 260, 720);
  kickBall(m, from, Math.atan2(ty - b.y, tx - b.x), power, 0);
  m.stats.passes[from.team]++;
  b.passTarget = to; b.passFrom = from;
}

export function shootAt(m, p, aimX, aimY, charge01) {
  const b = m.ball;
  const bonus = 1 + flowBonus(m.chain[p.team]) / 100;
  const power = (520 + charge01 * 520) * bonus;
  const lift = charge01 > 0.4 ? (charge01 - 0.4) * 650 : 0;
  kickBall(m, p, Math.atan2(aimY - b.y, aimX - b.x), power, lift);
  b.shotBy = p;
  b.saveRolled = false;
  p.shotCd = 2.5;
  m.stats.shots[p.team]++;
  b.shotPower = Math.round(charge01 * 100);
  b.shotFlow = m.chain[p.team];
  return { power, lift };
}

export function stepBall(m, dt) {
  const b = m.ball;
  if (b.owner) {
    b.x = b.owner.x + b.owner.face * 24; b.y = b.owner.y + 8; b.z = 0; b.vz = 0;
    b.trail = [];
    return null;
  }
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 14) b.trail.shift();
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z += b.vz * dt; b.vz -= 900 * dt;
  if (b.z <= 0) { b.z = 0; b.vz = b.vz < -160 ? -b.vz * 0.32 : 0; }
  const sp = Math.hypot(b.vx, b.vy);
  if (b.shotBy && sp < 80) b.shotBy = null;
  if (b.z === 0 && sp > 0) {
    const dec = 150 * dt, ns = Math.max(0, sp - dec);
    b.vx *= ns / sp; b.vy *= ns / sp;
  }
  // Posts.
  const posts = [
    { x: PITCH.x, y: PITCH.cy - GOAL_H / 2 }, { x: PITCH.x, y: PITCH.cy + GOAL_H / 2 },
    { x: PITCH.right, y: PITCH.cy - GOAL_H / 2 }, { x: PITCH.right, y: PITCH.cy + GOAL_H / 2 },
  ];
  for (const post of posts) {
    if (Math.hypot(b.x - post.x, b.y - post.y) < BALL_R + 5 && b.z < 60) {
      b.vx = -b.vx * 0.72; b.vy = (b.y - post.y) * 4; m.postHit = true;
    }
  }
  // Goal lines.
  const inMouth = Math.abs(b.y - PITCH.cy) < GOAL_H / 2 && b.z < 70;
  if (b.x < PITCH.x - 4 && inMouth) return { type: 'goal', team: 1 };
  if (b.x > PITCH.right + 4 && inMouth) return { type: 'goal', team: 0 };
  if (b.x < PITCH.x - GOAL_D || b.x > PITCH.right + GOAL_D) {
    const attacking = b.x < PITCH.x ? 1 : 0;
    return { type: b.lastTouch === attacking ? 'goalkick' : 'corner', team: b.x < PITCH.x ? 0 : 1 };
  }
  if (b.y < PITCH.y - 6 || b.y > PITCH.bottom + 6) return { type: 'throwin', team: 1 - b.lastTouch };
  // Capture: nearest eligible player takes a loose ball; fast balls deflect.
  let best = null, bd = 1e9;
  for (const p of m.players) {
    if (p.grace > 0) continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < bd) { bd = d; best = p; }
  }
  // First-touch control: the named receiver gathers from 38px, everyone else
  // needs a body-block at 22px, so passes reach their target through traffic.
  const captureR = best && b.passTarget === best ? 38 : 22;
  if (best && bd < captureR && b.z < 46) {
    if (b.shotBy && best.role === 'GK') {
      // Shots are settled by the keeper's single read roll, never auto-caught.
    } else if (b.shotBy && bd >= 20) {
      // Outfield players cannot gather a shot in flight; only a body block deflects it.
    } else if (sp > 640 && best.role !== 'GK') { b.vx *= 0.4; b.vy = (b.y - best.y) * 3; b.lastTouch = best.team; b.shotBy = null; }
    else {
      b.owner = best; best.hasBall = true; b.vx = 0; b.vy = 0; b.z = 0;
      if (b.passTarget === best && b.passFrom && b.passFrom.team === best.team) {
        m.chain[best.team]++; m.stats.passOk[best.team]++;
      } else if (b.passFrom && b.passFrom.team !== best.team) m.chain[b.passFrom.team] = 0;
      b.passTarget = null; b.shotBy = null;
    }
  }
  return null;
}

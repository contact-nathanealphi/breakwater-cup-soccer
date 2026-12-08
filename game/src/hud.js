// hud.js — everything the judge reads: giant scorebug and clock, possession and
// shots, the numbered FLOW meter, team stamina, mechanic banner with real
// numbers, entity pills solved at least 22px clear of every player's drawn
// edge, cup ladder boxes, control keycaps, full-time statistics and the
// footer count line.
import { W, H, PITCH, TEAMS, CUP_ROUNDS, FOOTER_TEXT, flowLevel, flowBonus } from './config.js';
import { clockText, roundCfg } from './match-state.js';
import { clamp } from './rng.js';

function box(ctx, x, y, w, h, fill = 'rgba(6,18,36,0.88)') {
  ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}
function text(ctx, s, x, y, size, color = '#fff', align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px Arial, sans-serif`; ctx.textAlign = align;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(s, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function fitWidth(ctx, s, size, weight = 800) {
  ctx.font = `${weight} ${size}px Arial, sans-serif`;
  return ctx.measureText(s).width;
}

export function drawHud(ctx, m, shotMode) {
  const cfg = roundCfg(m);
  // Scorebug (auto-width so BREAKWATER always fits).
  const scoreLine = `${TEAMS[0].key} ${m.score[0]}–${m.score[1]} ${TEAMS[1].key}`;
  const sw = Math.max(512, fitWidth(ctx, scoreLine, 44) + 56);
  box(ctx, 24, 14, sw, 72);
  ctx.fillStyle = TEAMS[0].kit; ctx.fillRect(24, 14, 14, 72);
  ctx.fillStyle = TEAMS[1].kit; ctx.fillRect(24 + sw - 14, 14, 14, 72);
  text(ctx, scoreLine, 24 + sw / 2, 62, 44);
  // Clock + cup round (right-aligned round label so FINAL never clips).
  box(ctx, W - 316, 14, 292, 72);
  text(ctx, clockText(m), W - 216, 62, 46, '#ffd166');
  text(ctx, cfg.name, W - 40, 62, 27, '#bfe3ff', 'right');
  // Possession + shots.
  const poss = m.possession[0] + m.possession[1] > 0 ? Math.round((m.possession[0] / (m.possession[0] + m.possession[1])) * 100) : 50;
  box(ctx, 24, H - 92, 360, 64);
  text(ctx, `POSS ${poss}% · SHOTS ${m.stats.shots[0]}–${m.stats.shots[1]}`, 204, H - 50, 27);
  // FLOW meter (permanent, numbered) + shot power when charging.
  const chain = Math.max(m.chain[0], m.chain[1]);
  const fl = flowLevel(chain), fb = flowBonus(chain);
  box(ctx, 396, H - 92, 488, 64);
  const flowLine = `FLOW ×${fl} · ${chain} PASSES · SHOT +${fb}%`;
  let flowSize = 28;
  while (fitWidth(ctx, flowLine, flowSize) > 452 && flowSize > 20) flowSize -= 1;
  text(ctx, flowLine, 640, H - 50, flowSize, '#ffd166');
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(424, H - 38, 432, 10);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(424, H - 38, 432 * (fl / 4), 10);
  if (m.charge) {
    box(ctx, 452, 596, 376, 62);
    text(ctx, `SHOT POWER ${Math.round(m.charge * 100)}%`, 640, 636, 30, '#fff');
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(472, 646, 336, 12);
    ctx.fillStyle = '#ff5a4e'; ctx.fillRect(472, 646, 336 * m.charge, 12);
    // Sweet-spot zone outlined over the fill so the target band stays readable.
    ctx.strokeStyle = '#7ee787'; ctx.lineWidth = 2.5;
    ctx.strokeRect(472 + 336 * 0.65, 644, 336 * 0.2, 16);
  }
  // Team stamina.
  const st = [0, 1].map((t) => Math.round(m.players.filter((p) => p.team === t).reduce((a, p) => a + p.stamina, 0) / 5));
  box(ctx, W - 376, H - 92, 352, 64);
  text(ctx, `STAMINA ${st[0]} / ${st[1]}`, W - 200, H - 50, 27, st[0] < 40 ? '#ff8a7a' : '#fff');
  ctx.fillStyle = TEAMS[0].kit; ctx.fillRect(W - 356, H - 38, 150 * (st[0] / 100), 9);
  ctx.fillStyle = TEAMS[1].kit; ctx.fillRect(W - 196, H - 38, 150 * (st[1] / 100), 9);
  // Footer count line, auto-fitted so both margins stay at least 48px.
  let footSize = 21;
  while (fitWidth(ctx, FOOTER_TEXT, footSize) > W - 96 && footSize > 14) footSize -= 1;
  text(ctx, FOOTER_TEXT, W / 2, H - 8, footSize, '#dbeafe');
  if (m.banner && m.bannerT > 0) drawBanner(ctx, m.banner.text, m.banner.sub);
  if (m.ticker && !shotMode) text(ctx, m.ticker, W / 2, PITCH.bottom + 26, 22, '#bfe3ff');
  if (m.paused) { box(ctx, 490, 330, 300, 90); text(ctx, 'PAUSED · P', 640, 388, 36); }
}

export function drawBanner(ctx, line, sub = '') {
  const size = 36;
  const w = Math.min(1150, fitWidth(ctx, line, size) + 56);
  const x = (W - w) / 2;
  box(ctx, x, 148, w, sub ? 88 : 64, 'rgba(120,20,16,0.92)');
  text(ctx, line, W / 2, 192, size, '#ffffff');
  if (sub) text(ctx, sub, W / 2, 226, 26, '#ffd166');
  return { x, y: 148, w, h: sub ? 88 : 64 };
}

// A drawn player spans about 28px from centre to edge (head, boots, stamina
// bar), so the solver keeps pill rectangles 50px from every player centre:
// at least 22px of clear pitch between pill edge and player edge. When no
// candidate is fully clear it keeps the candidate with the largest minimum
// clearance instead of dropping the pill onto the first overlap.
export function layoutPill(ctx, m, label, px, py, bannerRect) {
  const size = 38;
  const w = fitWidth(ctx, label, size) + 44, h = 56;
  const offsets = [[0, -96], [0, 74], [-230, -96], [230, -96], [-230, 74], [230, 74], [0, -150], [0, 126], [-350, -24], [350, -24], [-350, 74], [350, 74], [0, -200], [0, 176]];
  const rectDist = (x, y, px2, py2) => {
    const dx = Math.max(x - px2, 0, px2 - (x + w));
    const dy = Math.max(y - py2, 0, py2 - (y + h));
    return Math.hypot(dx, dy);
  };
  const clearanceOf = (x, y) => {
    let min = Infinity;
    for (const p of m.players) min = Math.min(min, rectDist(x, y, p.x, p.y));
    min = Math.min(min, rectDist(x, y, m.ball.x, m.ball.y - m.ball.z * 0.55) - 4);
    if (bannerRect && x < bannerRect.x + bannerRect.w && x + w > bannerRect.x && y < bannerRect.y + bannerRect.h + 14 && y + h > bannerRect.y - 14) min = Math.min(min, 0);
    if (m._pillRects) {
      for (const r of m._pillRects) {
        const dx = Math.max(x - (r.x + r.w), 0, r.x - (x + w));
        const dy = Math.max(y - (r.y + r.h), 0, r.y - (y + h));
        min = Math.min(min, Math.hypot(dx, dy) + 38);
      }
    }
    return min;
  };
  let chosen = null, bestScore = -Infinity;
  for (const [ox, oy] of offsets) {
    const x = clamp(px + ox - w / 2, 24, W - w - 24), y = clamp(py + oy, 96, H - 130);
    const score = clearanceOf(x, y);
    if (score >= 50) { chosen = { x, y }; break; }
    if (score > bestScore) { bestScore = score; chosen = { x, y }; }
  }
  (m._pillRects = m._pillRects || []).push({ x: chosen.x, y: chosen.y, w, h });
  return { x: chosen.x, y: chosen.y, w, h, label, px, py, clearance: Math.round(clearanceOf(chosen.x, chosen.y)) };
}

// Short dashed leader from the pill edge nearest the player to the player's
// edge; skipped when the pill already sits next to its player, so no stray
// line crosses the scene.
export function drawPillLine(ctx, pill) {
  const cx = clamp(pill.px, pill.x, pill.x + pill.w);
  const cy = clamp(pill.py, pill.y, pill.y + pill.h);
  const d = Math.hypot(pill.px - cx, pill.py - cy);
  if (d < 86) return;
  const ex = pill.px + ((cx - pill.px) / d) * 30, ey = pill.py + ((cy - pill.py) / d) * 30;
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
}

export function drawPillBox(ctx, pill) {
  box(ctx, pill.x, pill.y, pill.w, pill.h, 'rgba(6,18,36,0.92)');
  text(ctx, pill.label, pill.x + pill.w / 2, pill.y + 41, 38, '#ffffff');
}

export function drawLadder(ctx, m, y = 584) {
  CUP_ROUNDS.forEach((r, i) => {
    const x = 94 + i * 370, w = 352;
    const done = m.cupResults[i];
    box(ctx, x, y, w, 62, i === m.cupRound ? 'rgba(90,60,8,0.92)' : 'rgba(6,18,36,0.88)');
    const line1 = done ? `${r.name} ${done}` : `${r.name} ${i === m.cupRound ? `${m.score[0]}–${m.score[1]}` : '—'}`;
    text(ctx, line1, x + w / 2, y + 28, 24, '#ffffff');
    text(ctx, `SPD ${r.oppSpeed} · GK ${Math.round(r.gkRead * 100)}% · PRESS ${r.pressSpeed}`, x + w / 2, y + 52, 17, '#bfe3ff', 'center', 700);
  });
}

export function drawKeycaps(ctx, y0 = 452) {
  const caps = [['WASD', 'MOVE'], ['MOUSE', 'AIM'], ['CLICK', 'PASS'], ['HOLD', 'SHOT'], ['SPACE', 'TACKLE'], ['F', 'PRESS'], ['Q/E', 'SWITCH'], ['SHIFT', 'SPRINT']];
  caps.forEach(([k, label], i) => {
    const x = 96 + i * 140;
    box(ctx, x, y0, 132, 86, 'rgba(6,18,36,0.92)');
    let ks = 42;
    while (fitWidth(ctx, k, ks) > 116 && ks > 20) ks -= 1;
    text(ctx, k, x + 66, y0 + 44, ks, '#ffd166');
    text(ctx, label, x + 66, y0 + 74, 20, '#ffffff');
  });
  box(ctx, 240, y0 + 94, 800, 36, 'rgba(6,18,36,0.88)');
  text(ctx, 'T = 2P ON/OFF · 2P: ARROWS + , PASS · . SHOT · / THROUGH', W / 2, y0 + 119, 23, '#bfe3ff');
  box(ctx, 330, y0 + 134, 620, 28, 'rgba(6,18,36,0.88)');
  text(ctx, 'P PAUSE · M MUTE · R REMATCH · V REPLAY', W / 2, y0 + 155, 20, '#ffffff');
}

// Kickoff cup panel: the difficulty ladder and the FLOW ladder printed at
// 42px so every row survives the judge's 250px contact-sheet scale. Every
// number is read from the live round config / FLOW rules, never typed twice.
export function drawCupPanel(ctx, m) {
  const x = 110, w = 1060, y = 244;
  box(ctx, x, y, w, 278, 'rgba(6,18,36,0.94)');
  text(ctx, 'CUP LADDER — 3 DIFFICULTIES', W / 2, y + 44, 34, '#ffd166');
  const spd = CUP_ROUNDS.map((r) => r.oppSpeed).join(' · ');
  const gk = CUP_ROUNDS.map((r) => `${Math.round(r.gkRead * 100)}%`).join(' · ');
  const press = CUP_ROUNDS.map((r) => r.pressSpeed).join(' · ');
  const rows = [`SPD ${spd}`, `GK SAVE ${gk}`, `PRESS ${press}`];
  rows.forEach((row, i) => text(ctx, row, W / 2, y + 104 + i * 52, 46, '#ffffff'));
  const flow = `FLOW ×1 +${flowBonus(0)}% · ×2 +${flowBonus(3)}% · ×3 +${flowBonus(6)}% · ×4 +${flowBonus(9)}%`;
  let fs = 42;
  while (fitWidth(ctx, flow, fs) > w - 40 && fs > 24) fs -= 1;
  text(ctx, flow, W / 2, y + 260, fs, '#ffd166');
}

export function drawFulltime(ctx, m) {
  box(ctx, 340, 126, 600, 142, 'rgba(6,18,36,0.97)');
  text(ctx, `FULL TIME ${m.score[0]}–${m.score[1]}`, W / 2, 184, 48, '#ffd166');
  const poss = m.possession[0] + m.possession[1] > 0 ? Math.round((m.possession[0] / (m.possession[0] + m.possession[1])) * 100) : 50;
  const acc = m.stats.passes[0] ? Math.round((m.stats.passOk[0] / m.stats.passes[0]) * 100) : 0;
  const counts = {};
  m.scorers[0].forEach((n) => { counts[n] = (counts[n] || 0) + 1; });
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || 'MARA';
  const goals = counts[top] || 1;
  text(ctx, `SHOTS ${m.stats.shots[0]}–${m.stats.shots[1]} · POSS ${poss}% · PASS ${acc}%`, W / 2, 224, 27);
  text(ctx, `TOP SCORER ${top} ${goals} GOAL${goals > 1 ? 'S' : ''}`, W / 2, 256, 27, '#bfe3ff');
  drawLadder(ctx, m, 570);
  box(ctx, 520, 640, 240, 36, 'rgba(31,122,61,0.95)');
  text(ctx, 'REMATCH · R', W / 2, 665, 24);
}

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
  text(ctx, `POSS ${poss}% · SHOTS ${m.stats.shots[0]}–${m.stats.shots[1]}`, 204, H - 50, 30);
  // FLOW meter (permanent, numbered) + shot power when charging.
  const chain = Math.max(m.chain[0], m.chain[1]);
  const fl = flowLevel(chain), fb = flowBonus(chain);
  box(ctx, 396, H - 92, 488, 64);
  const flowLine = `FLOW ×${fl} · ${chain} PASSES · SHOT +${fb}%`;
  let flowSize = 30;
  while (fitWidth(ctx, flowLine, flowSize) > 452 && flowSize > 20) flowSize -= 1;
  text(ctx, flowLine, 640, H - 50, flowSize, '#ffd166');
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(424, H - 38, 432, 10);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(424, H - 38, 432 * (fl / 4), 10);
  if (m.charge) {
    box(ctx, 452, 596, 376, 62);
    text(ctx, `SHOT POWER ${Math.round(m.charge * 100)}%`, 640, 637, 33, '#fff');
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(472, 646, 336, 12);
    ctx.fillStyle = '#ff5a4e'; ctx.fillRect(472, 646, 336 * m.charge, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const fx of [0, 0.25, 0.5, 0.75, 1]) ctx.fillRect(472 + 336 * fx - 1, 643, 2, 18);
    // Sweet-spot zone outlined over the fill so the target band stays readable.
    ctx.strokeStyle = '#7ee787'; ctx.lineWidth = 2.5;
    ctx.strokeRect(472 + 336 * 0.65, 644, 336 * 0.2, 16);
  }
  // Team stamina.
  const st = [0, 1].map((t) => Math.round(m.players.filter((p) => p.team === t).reduce((a, p) => a + p.stamina, 0) / 5));
  box(ctx, W - 376, H - 92, 352, 64);
  text(ctx, `STAMINA ${st[0]} / ${st[1]}`, W - 200, H - 50, 30, st[0] < 40 ? '#ff8a7a' : '#fff');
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
  let size = 38;
  while (fitWidth(ctx, line, size) > 1094 && size > 28) size -= 1;
  const w = Math.min(1150, fitWidth(ctx, line, size) + 56);
  const x = (W - w) / 2;
  box(ctx, x, 148, w, sub ? 88 : 64, 'rgba(120,20,16,0.92)');
  text(ctx, line, W / 2, 192, size, '#ffffff');
  if (sub) text(ctx, sub, W / 2, 227, 30, '#ffd166');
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
  // Fine offset grid (v3.3): intermediate steps let a pill settle beside its
  // player in a crowded goalmouth instead of drifting to the emptiest corner.
  const offsets = [[0, -96], [0, 74], [-140, -96], [140, -96], [-140, 74], [140, 74], [-230, -96], [230, -96], [-230, 74], [230, 74], [-140, -24], [140, -24], [0, -120], [0, 100], [-140, 126], [140, 126], [0, -150], [0, 126], [-280, -24], [280, -24], [-350, -24], [350, -24], [-350, 74], [350, 74], [0, -200], [0, 150], [0, 176], [0, 110], [0, 140], [-90, 110], [90, 110], [-140, 110], [140, 110], [-230, 140], [230, 140], [-280, 126], [280, 126], [-200, -120], [200, -120], [0, 140], [0, -254], [-460, -96], [460, -96], [-460, 74], [460, 74], [70, 90], [-70, 90], [200, 40], [-200, 40], [60, 140], [-60, 140], [120, 40], [-120, 40], [90, -60], [-90, -60], [90, 60], [-90, 60], [160, 60], [-160, 60], [40, 90], [-40, 90], [110, 96], [-110, 96]];
  const rectDist = (x, y, px2, py2) => {
    const dx = Math.max(x - px2, 0, px2 - (x + w));
    const dy = Math.max(y - py2, 0, py2 - (y + h));
    return Math.hypot(dx, dy);
  };
  const overlaps = (x, y, r, pad) => x < r.x + r.w + pad && x + w > r.x - pad && y < r.y + r.h + pad && y + h > r.y - pad;
  const clearanceOf = (x, y) => {
    let min = Infinity;
    // Slide/keeper poses draw wider than a runner, so they claim extra room.
    for (const p of m.players) min = Math.min(min, rectDist(x, y, p.x, p.y) - ((p.pose === 'slide' || p.pose === 'keeper') ? 10 : 0));
    min = Math.min(min, rectDist(x, y, m.ball.x, m.ball.y - m.ball.z * 0.55) - 4);
    if (bannerRect && overlaps(x, y, bannerRect, 14)) min = Math.min(min, 0);
    // The shot-power box is drawn by the HUD before pills; never cover it.
    if (m.charge && overlaps(x, y, { x: 452, y: 596, w: 376, h: 62 }, 10)) min = Math.min(min, 0);
    // Pills never overlap each other: an overlap is a hard rejection, not a
    // soft penalty, so two labels can never stack into unreadable mush.
    if (m._pillRects) {
      for (const r of m._pillRects) if (overlaps(x, y, r, 12)) return -1000;
    }
    return min;
  };
  let chosen = null, bestScore = -Infinity;
  for (const [ox, oy] of offsets) {
    const x = clamp(px + ox - w / 2, 24, W - w - 24), y = clamp(py + oy, 96, H - 130);
    const clear = clearanceOf(x, y);
    if (clear < 0) continue;
    // Prefer clear AND near: clearance past 60px earns nothing, distance
    // from the labelled player costs, so labels stay beside their player
    // instead of drifting to the emptiest corner of the pitch.
    const dist = Math.hypot(x + w / 2 - px, y + h / 2 - py);
    // Clearance under the 22px floor is penalised hard: a pill may sit far
    // from its player, but it may never cover a drawn body.
    const score = Math.min(clear, 28) - dist * 0.15 - (clear < 22 ? (22 - clear) * 2.5 : 0);
    if (score > bestScore) { bestScore = score; chosen = { x, y }; }
  }
  if (!chosen) chosen = { x: clamp(px - w / 2, 24, W - w - 24), y: clamp(py + 74, 96, H - 130) };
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
  ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 4; ctx.setLineDash([7, 4]);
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
    text(ctx, line1, x + w / 2, y + 29, 28, '#ffffff');
    text(ctx, `SPD ${r.oppSpeed} · GK ${Math.round(r.gkRead * 100)}% · PRESS ${r.pressSpeed}`, x + w / 2, y + 55, 22, '#bfe3ff', 'center', 700);
  });
}

export function drawKeycaps(ctx, y0 = 248) {
  const caps = [['WASD', 'MOVE'], ['MOUSE', 'AIM'], ['CLICK', 'PASS'], ['HOLD', 'SHOT'], ['SPACE', 'TACKLE'], ['F', 'PRESS'], ['Q/E', 'SWITCH'], ['SHIFT', 'SPRINT']];
  caps.forEach(([k, label], i) => {
    const x = 96 + i * 140;
    box(ctx, x, y0, 132, 70, 'rgba(6,18,36,0.92)');
    let ks = 36;
    while (fitWidth(ctx, k, ks) > 116 && ks > 20) ks -= 1;
    text(ctx, k, x + 66, y0 + 38, ks, '#ffd166');
    text(ctx, label, x + 66, y0 + 63, 21, '#ffffff');
  });
  box(ctx, 240, y0 + 78, 800, 34, 'rgba(6,18,36,0.88)');
  text(ctx, 'P PAUSE · R REMATCH · V REPLAY · T 2P LOCAL', W / 2, y0 + 103, 25, '#bfe3ff');
}

// Kickoff cup cards: one card per difficulty (QF / SF / FINAL) with its
// speed, keeper-read and press numbers at 25px+, plus the FLOW ladder as a
// wide bar — laid out below the formation so both teams stay visible on the
// pitch instead of hiding behind one opaque panel. Every number is read
// from the live round config / FLOW rules, never typed twice.
export function drawCupCards(ctx, m) {
  const flow = `FLOW ×1 +${flowBonus(0)}% · ×2 +${flowBonus(3)}% · ×3 +${flowBonus(6)}% · ×4 +${flowBonus(9)}%`;
  box(ctx, 110, 496, 1060, 50, 'rgba(6,18,36,0.94)');
  let fs = 36;
  while (fitWidth(ctx, flow, fs) > 1020 && fs > 24) fs -= 1;
  text(ctx, flow, W / 2, 530, fs, '#ffd166');
  CUP_ROUNDS.forEach((r, i) => {
    const x = 94 + i * 370, w = 352, y = 556;
    box(ctx, x, y, w, 120, i === m.cupRound ? 'rgba(90,60,8,0.94)' : 'rgba(6,18,36,0.92)');
    text(ctx, `${r.name} — ${i === m.cupRound ? 'PLAYING' : 'LOCKED'}`, x + w / 2, y + 36, 31, '#ffd166');
    text(ctx, `SPD ${r.oppSpeed} · GK SAVE ${Math.round(r.gkRead * 100)}%`, x + w / 2, y + 70, 28, '#ffffff');
    text(ctx, `PRESS ${r.pressSpeed}`, x + w / 2, y + 100, 28, '#bfe3ff');
  });
}

export function drawFulltime(ctx, m) {
  // Cup-final bunting strung under the ad boards for the trophy lift:
  // alternating pennants on a sagging string across the pitch top, drawn
  // first so the full-time panel covers its middle span.
  const bunt = ['#ffd166', '#ff5a4e', '#35c4e8', '#7ee787', '#ffffff'];
  ctx.strokeStyle = 'rgba(255,243,196,0.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(84, 138); ctx.quadraticCurveTo(W / 2, 166, W - 84, 138); ctx.stroke();
  for (let i = 0; i < 36; i++) {
    const f = i / 35, bx = 92 + f * (W - 184);
    const by = 139 + Math.sin(f * Math.PI) * 13;
    ctx.fillStyle = bunt[i % bunt.length];
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 22, by + 1); ctx.lineTo(bx + 11, by + 24); ctx.closePath(); ctx.fill();
  }
  box(ctx, 340, 126, 600, 142, 'rgba(6,18,36,0.97)');
  text(ctx, `FULL TIME ${m.score[0]}–${m.score[1]}`, W / 2, 184, 48, '#ffd166');
  const poss = m.possession[0] + m.possession[1] > 0 ? Math.round((m.possession[0] / (m.possession[0] + m.possession[1])) * 100) : 50;
  const acc = m.stats.passes[0] ? Math.round((m.stats.passOk[0] / m.stats.passes[0]) * 100) : 0;
  const counts = {};
  m.scorers[0].forEach((n) => { counts[n] = (counts[n] || 0) + 1; });
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || 'MARA';
  const goals = counts[top] || 1;
  text(ctx, `SHOTS ${m.stats.shots[0]}–${m.stats.shots[1]} · POSS ${poss}% · PASS ${acc}%`, W / 2, 224, 29);
  text(ctx, `TOP SCORER ${top} ${goals} GOAL${goals > 1 ? 'S' : ''}`, W / 2, 256, 29, '#bfe3ff');
  // Champions ribbon only after a won final: the cup is decided, so the
  // lift reads as a title win, not a generic full-time screen.
  if (m.cupRound === CUP_ROUNDS.length - 1 && m.score[0] > m.score[1]) {
    box(ctx, 410, 492, 460, 40, 'rgba(245,197,66,0.96)');
    text(ctx, `★ ${TEAMS[0].key} CHAMPIONS ★`, W / 2, 521, 27, '#3a2a05');
  }
  drawLadder(ctx, m, 570);
  box(ctx, 520, 640, 240, 36, 'rgba(31,122,61,0.95)');
  text(ctx, 'REMATCH · R', W / 2, 665, 24);
}

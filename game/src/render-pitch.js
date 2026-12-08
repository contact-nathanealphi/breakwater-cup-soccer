// render-pitch.js — the harbour-night stadium, v3 texture pass: band-quantized
// mow gradient with strong V3both micro-stripes and seams, 900-grain speckle,
// grid-jitter crowd packed into three stands rows plus side terraces, corner
// flags, lighthouse glow, goals with a readable 5x4 net and the ball with a
// dotted power trail (7px dots, 4px white core).
import { W, H, PITCH, GOAL_H, GOAL_D, BALL_R } from './config.js';
import { makeRng } from './rng.js';

const CROWD = ['#274b73', '#3d6ea5', '#7fb2e5', '#e8eef7', '#f5c542', '#ff8a7a'];

// Grid-jitter crowd: 7px cells, at most one supporter per cell, fixed seed so
// every screenshot run packs the terraces identically. Counts per zone follow
// the V5strong recipe (top 390, bottom 275, sides 240, corners 65).
function packCrowd() {
  const rng = makeRng(20261211);
  const dots = [];
  const zones = [
    { x0: 10, x1: W - 10, y0: 88, y1: 121, n: 390 },
    { x0: 10, x1: W - 10, y0: 686, y1: 707, n: 275 },
    { x0: 10, x1: 72, y0: 130, y1: 674, n: 120 },
    { x0: W - 72, x1: W - 10, y0: 130, y1: 674, n: 120 },
    { x0: 10, x1: 96, y0: 88, y1: 150, n: 33 },
    { x0: W - 96, x1: W - 10, y0: 88, y1: 150, n: 32 },
  ];
  for (const z of zones) {
    const cells = [];
    for (let y = z.y0; y < z.y1; y += 7) for (let x = z.x0; x < z.x1; x += 7) cells.push([x, y]);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    for (const [cx, cy] of cells.slice(0, z.n)) {
      dots.push({
        x: cx + 1 + rng() * 5, y: cy + 1 + rng() * 5,
        c: CROWD[Math.floor(rng() * 6)], ph: rng() * 6,
      });
    }
  }
  return dots;
}
const crowdDots = packCrowd();

export function drawStadium(ctx, m, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1e3f'); sky.addColorStop(0.5, '#0d2b52'); sky.addColorStop(1, '#081830');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Floodlight glows + lighthouse beam.
  for (const fx of [90, 1190]) {
    const g = ctx.createRadialGradient(fx, 60, 6, fx, 60, 260);
    g.addColorStop(0, 'rgba(255,236,180,0.5)'); g.addColorStop(1, 'rgba(255,236,180,0)');
    ctx.fillStyle = g; ctx.fillRect(fx - 260, 0, 520, 340);
  }
  ctx.fillStyle = '#f5c542'; ctx.beginPath(); ctx.arc(1246, 52, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#dfe9f7'; ctx.fillRect(1240, 52, 12, 30);
  ctx.fillStyle = '#c73e33'; ctx.fillRect(1240, 60, 12, 7);
  drawStands(ctx, m, t);
  drawPitchTexture(ctx);
  drawMarkings(ctx, m);
  drawBoards(ctx);
}

function drawStands(ctx, m, t) {
  // Three stand rows above the pitch: dark step lines so the top terrace
  // reads as rows at contact-sheet scale, not as noise.
  ctx.fillStyle = 'rgba(4,12,26,0.55)';
  for (const y of [97, 107, 117]) ctx.fillRect(8, y, W - 16, 2);
  ctx.fillStyle = 'rgba(4,12,26,0.4)';
  ctx.fillRect(8, 692, W - 16, 2);
  // Crowd (jumps after goals; raised arms on the cover celebration).
  const jump = m.crowdJump > 0 ? Math.abs(Math.sin(t * 9)) * 5 : 0;
  for (const d of crowdDots) {
    const up = m.crowdJump > 0.4 && d.ph > 4 ? jump : 0;
    ctx.fillStyle = d.c;
    ctx.beginPath(); ctx.arc(d.x, d.y - up, 3.2, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(d.x - 1, d.y - up - 4, 2, 1);
    if (m.crowdJump > 0.4 && d.ph > 5.2) {
      ctx.fillStyle = d.c;
      ctx.fillRect(d.x - 3, d.y - up - 6, 2, 4);
      ctx.fillRect(d.x + 1, d.y - up - 6, 2, 4);
    }
  }
}

function drawPitchTexture(ctx) {
  // Ten mow bands, each a vertical gradient from +10% at the top edge to
  // -10% at the bottom edge, so no band is one flat tone.
  const bands = 10, bw = PITCH.w / bands;
  const bases = [[31, 122, 61], [39, 138, 70]];
  for (let i = 0; i < bands; i++) {
    const [r, g, b] = bases[i % 2];
    const grad = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.bottom);
    grad.addColorStop(0, `rgb(${Math.round(r * 1.1)},${Math.round(g * 1.1)},${Math.round(b * 1.1)})`);
    grad.addColorStop(1, `rgb(${Math.round(r * 0.9)},${Math.round(g * 0.9)},${Math.round(b * 0.9)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(PITCH.x + i * bw, PITCH.y, bw + 1, PITCH.h);
  }
  // V5strong micro-stripes: integer band width round(pitch/36), phase 0,
  // alternating bright x1.68 / dark x0.40 with a +26% seam on every boundary.
  // Overlay alphas below reproduce those multipliers on the mow bases.
  const micro = Math.round(PITCH.w / 36);
  for (let x = PITCH.x, k = 0; x < PITCH.right; x += micro, k++) {
    ctx.fillStyle = k % 2 ? 'rgba(0,0,0,0.74)' : 'rgba(255,255,255,0.64)';
    ctx.fillRect(x, PITCH.y, Math.min(micro, PITCH.right - x), PITCH.h);
    ctx.fillStyle = 'rgba(255,255,255,0.36)';
    ctx.fillRect(x, PITCH.y, 2, PITCH.h);
  }
  // Centre wear, then 900 grains of speckle (alpha 0.04-0.07, fixed seed).
  const wear = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 40, PITCH.cx, PITCH.cy, 420);
  wear.addColorStop(0, 'rgba(214,196,130,0.13)'); wear.addColorStop(1, 'rgba(214,196,130,0)');
  ctx.fillStyle = wear; ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  const sr = makeRng(99);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.04 + sr() * 0.03})`;
    ctx.fillRect(PITCH.x + sr() * PITCH.w, PITCH.y + sr() * PITCH.h, 2, 1);
  }
  // Corner vignette keeps the floodlit centre the brightest ground.
  for (const [vx, vy] of [[PITCH.x, PITCH.y], [PITCH.right, PITCH.y], [PITCH.x, PITCH.bottom], [PITCH.right, PITCH.bottom]]) {
    const v = ctx.createRadialGradient(vx, vy, 10, vx, vy, 300);
    v.addColorStop(0, 'rgba(0,0,0,0.18)'); v.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = v; ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  }
}

function drawMarkings(ctx, m) {
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 4;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath(); ctx.moveTo(PITCH.cx, PITCH.y); ctx.lineTo(PITCH.cx, PITCH.bottom); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 86, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 5, 0, 7); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.right, dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? gx : gx - 150, PITCH.cy - 150, 150, 300);
    ctx.strokeRect(side === 0 ? gx : gx - 64, PITCH.cy - 78, 64, 156);
    ctx.beginPath(); ctx.arc(gx + dir * 108, PITCH.cy, 5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + dir * 150, PITCH.cy, 62, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9); ctx.stroke();
    // Goal frame + readable 5x4 net (bulges right after a goal).
    const bulge = m.netBulge > 0 ? 12 : 0;
    const nx0 = side === 0 ? gx - GOAL_D - bulge : gx;
    const nx1 = side === 0 ? gx : gx + GOAL_D + bulge;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) {
      const y = PITCH.cy - GOAL_H / 2 + (GOAL_H / 6) * i;
      ctx.beginPath(); ctx.moveTo(nx0, y); ctx.lineTo(nx1, y); ctx.stroke();
    }
    for (let i = 1; i < 5; i++) {
      const x = nx0 + ((nx1 - nx0) / 5) * i;
      ctx.beginPath(); ctx.moveTo(x, PITCH.cy - GOAL_H / 2); ctx.lineTo(x, PITCH.cy + GOAL_H / 2); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.strokeRect(nx0, PITCH.cy - GOAL_H / 2, GOAL_D + bulge, GOAL_H);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 4;
  }
  for (const [cx, cy] of [[PITCH.x, PITCH.y], [PITCH.right, PITCH.y], [PITCH.x, PITCH.bottom], [PITCH.right, PITCH.bottom]]) {
    ctx.fillStyle = '#f5c542'; ctx.fillRect(cx - 2, cy - 16, 4, 16);
    ctx.beginPath(); ctx.moveTo(cx + 2, cy - 16); ctx.lineTo(cx + 16, cy - 11); ctx.lineTo(cx + 2, cy - 6); ctx.fill();
  }
}

function drawBoards(ctx) {
  const words = ['BREAKWATER CUP', 'HARBOUR LIGHTS', 'FLOW METER', 'PIER 9 SPORTS', 'NIGHT FERRY'];
  ctx.textAlign = 'center';
  words.forEach((word, i) => {
    const x = 190 + i * 225;
    ctx.fillStyle = i % 2 ? '#123a6e' : '#0d2b52';
    ctx.fillRect(x - 108, PITCH.y - 30, 216, 26);
    let size = 21;
    ctx.font = `700 ${size}px Arial, sans-serif`;
    while (ctx.measureText(word).width > 200 && size > 12) { size -= 1; ctx.font = `700 ${size}px Arial, sans-serif`; }
    ctx.fillStyle = i % 2 ? '#ffd166' : '#bfe3ff';
    ctx.fillText(word, x, PITCH.y - 10);
  });
}

export function drawBall(ctx, m) {
  const b = m.ball;
  // Power trail: 7px dots at alpha 0.75 with a 4px white core, interpolated
  // along the recorded flight so the arc reads as one rising line.
  const pts = b.trail.map((pt) => [pt.x, pt.y - pt.z * 0.5]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9));
    for (let s = 0; s < steps; s++) {
      const x = x0 + ((x1 - x0) * s) / steps, y = y0 + ((y1 - y0) * s) / steps;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(b.x + b.z * 0.35, b.y + 14 + b.z * 0.2, BALL_R * (1 - Math.min(0.4, b.z / 300)), 7, 0, 0, 7); ctx.fill();
  const by = b.y - b.z * 0.55;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#14202e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(b.x, by, BALL_R, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(b.x, by, 5.5, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + b.x * 0.02;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 10, by + Math.sin(a) * 10, 3.4, 0, 7); ctx.fill();
  }
}

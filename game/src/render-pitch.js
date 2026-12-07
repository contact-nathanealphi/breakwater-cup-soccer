// render-pitch.js — the harbour-night stadium: striped floodlit pitch with full
// markings, goals with nets, ad boards, a six-tone dotted crowd on a 16px grid
// (keeps JPEG small), corner flags, lighthouse glow and the ball with its shadow.
import { W, H, PITCH, GOAL_H, GOAL_D, BALL_R } from './config.js';
import { makeRng } from './rng.js';

const CROWD = ['#274b73', '#3d6ea5', '#7fb2e5', '#e8eef7', '#f5c542', '#ff8a7a'];
const crowdRng = makeRng(77);
const crowdDots = [];
for (let y = 96; y < 122; y += 16) for (let x = 16; x < W - 8; x += 16) if (crowdRng() > 0.22) crowdDots.push({ x: x + (crowdRng() - 0.5) * 10, y: y + (crowdRng() - 0.5) * 6, c: CROWD[Math.floor(crowdRng() * 6)], ph: crowdRng() * 6 });
for (let y = 684; y < 706; y += 16) for (let x = 16; x < W - 8; x += 16) if (crowdRng() > 0.22) crowdDots.push({ x: x + (crowdRng() - 0.5) * 10, y: y + (crowdRng() - 0.5) * 6, c: CROWD[Math.floor(crowdRng() * 6)], ph: crowdRng() * 6 });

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
  // Crowd (jumps after goals).
  const jump = m.crowdJump > 0 ? Math.abs(Math.sin(t * 9)) * 5 : 0;
  for (const d of crowdDots) {
    ctx.fillStyle = d.c;
    ctx.beginPath(); ctx.arc(d.x, d.y - (m.crowdJump > 0.4 && d.ph > 4 ? jump : 0), 4.4, 0, 7); ctx.fill();
  }
  // Pitch with mow stripes, wear and speckle so no flat empty green remains.
  const stripes = 10, sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#1f7a3d' : '#278a46';
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.h);
  }
  const wear = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 40, PITCH.cx, PITCH.cy, 420);
  wear.addColorStop(0, 'rgba(214,196,130,0.13)'); wear.addColorStop(1, 'rgba(214,196,130,0)');
  ctx.fillStyle = wear; ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  const sr = makeRng(9);
  for (let i = 0; i < 260; i++) ctx.fillRect(PITCH.x + sr() * PITCH.w, PITCH.y + sr() * PITCH.h, 3, 2);
  drawMarkings(ctx, m);
  drawBoards(ctx);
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
    // Goal frame + net (bulges right after a goal).
    const bulge = m.netBulge > 0 ? 12 : 0;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.strokeRect(side === 0 ? gx - GOAL_D - bulge : gx, PITCH.cy - GOAL_H / 2, GOAL_D + bulge, GOAL_H);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(side === 0 ? gx - GOAL_D - bulge : gx, PITCH.cy - GOAL_H / 2 + (GOAL_H / 4) * i);
      ctx.lineTo(side === 0 ? gx : gx + GOAL_D + bulge, PITCH.cy - GOAL_H / 2 + (GOAL_H / 4) * i); ctx.stroke();
    }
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
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
  ctx.beginPath();
  b.trail.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y - pt.z * 0.5); else ctx.lineTo(pt.x, pt.y - pt.z * 0.5); });
  ctx.stroke(); ctx.setLineDash([]);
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

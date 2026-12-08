// render-players.js — 48-52px top-down athletes in five poses (run, celebrate,
// slide, dejected, keeper dive) with kit numbers at 16px+, stamina bars, active
// ring and the golden trophy for the full-time lift.
import { TEAMS } from './config.js';

const SKIN = ['#f2c79b', '#c98d5f', '#8a5a3b', '#f7d7b0', '#a96f47'];

export function drawPlayer(ctx, p, active) {
  const kit = TEAMS[p.team];
  const x = p.x, y = p.y;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(x, y + 20, 17, 6, 0, 0, 7); ctx.fill();
  if (active) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(x, y + 18, 24, 9, 0, 0, 7); ctx.stroke();
  }
  const run = Math.sin(p.anim) * 7;
  // Floodlight shadow falls +3px to the right, matching the pitch vignette.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 21, 15, 5, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y);
  if (p.pose === 'slide') { ctx.rotate(p.face * 0.9); ctx.scale(1.22, 1.22); }
  if (p.pose === 'keeper') { ctx.rotate(p.face * 1.25); ctx.scale(1.25, 1); }
  // Legs.
  ctx.strokeStyle = '#20242c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  if (p.pose === 'slide' || p.pose === 'keeper') {
    ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(-16, 16); ctx.moveTo(4, 8); ctx.lineTo(14, 18); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-6 + run, 20); ctx.moveTo(5, 8); ctx.lineTo(6 - run, 20); ctx.stroke();
  }
  // Shorts + torso with two-tone shading: a light strip on the floodlit
  // left third and a shadow strip on the right, so kits stay separable at
  // contact-sheet scale.
  ctx.fillStyle = kit.shorts; ctx.fillRect(-10, 2, 20, 9);
  ctx.fillStyle = p.role === 'GK' ? '#f5c542' : kit.kit;
  ctx.strokeStyle = 'rgba(10,20,35,0.7)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-13, -16, 26, 22, 7); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-13, -16, 26, 22, 7); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-13, -16, 8, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(5, -16, 8, 22);
  ctx.restore();
  // Arms by pose.
  ctx.strokeStyle = p.role === 'GK' ? '#f5c542' : kit.kitDark; ctx.lineWidth = 5.5;
  ctx.beginPath();
  if (p.pose === 'celebrate') { ctx.moveTo(-11, -10); ctx.lineTo(-20, -26); ctx.moveTo(11, -10); ctx.lineTo(20, -26); }
  else if (p.pose === 'dejected') { ctx.moveTo(-11, -8); ctx.lineTo(-6, -24); ctx.moveTo(11, -8); ctx.lineTo(6, -24); }
  else if (p.pose === 'keeper') { ctx.moveTo(-11, -10); ctx.lineTo(-24, -18); ctx.moveTo(11, -10); ctx.lineTo(24, -18); }
  else { ctx.moveTo(-12, -8); ctx.lineTo(-17, 2 + run * 0.4); ctx.moveTo(12, -8); ctx.lineTo(17, 2 - run * 0.4); }
  ctx.stroke();
  // Head + number.
  ctx.fillStyle = SKIN[p.idx % SKIN.length]; ctx.strokeStyle = 'rgba(10,20,35,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -23, 8.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#20242c'; ctx.beginPath(); ctx.arc(0, -26, 8.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-6, -30, 4, 2);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 18px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(p.num), 0, 1);
  ctx.restore();
  // Stamina bar under the feet so it reads as a ground meter, not a hat.
  ctx.fillStyle = 'rgba(8,20,38,0.75)'; ctx.fillRect(x - 16, y + 25, 32, 6);
  ctx.fillStyle = p.stamina < 35 ? '#ff5a4e' : '#7ee787';
  ctx.fillRect(x - 15, y + 26, 30 * (p.stamina / 100), 4);
}

export function drawTrophy(ctx, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const g = ctx.createRadialGradient(0, -30, 6, 0, -30, 110);
  g.addColorStop(0, 'rgba(255,209,102,0.45)'); g.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = g; ctx.fillRect(-110, -140, 220, 220);
  ctx.fillStyle = '#f5c542'; ctx.strokeStyle = '#9a6b12'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-30, -92); ctx.lineTo(30, -92); ctx.lineTo(24, -44); ctx.quadraticCurveTo(0, -30, -24, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-36, -76, 13, Math.PI * 0.4, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(36, -76, 13, -Math.PI * 0.5, Math.PI * 0.6); ctx.stroke();
  ctx.fillRect(-6, -38, 12, 22); ctx.fillRect(-22, -16, 44, 10); ctx.strokeRect(-22, -16, 44, 10);
  ctx.fillStyle = '#fff3c4'; ctx.font = '800 24px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('★', 0, -58);
  // Floodlight sparkles around the cup so the lift catches the light.
  ctx.strokeStyle = 'rgba(255,243,196,0.95)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const [sx, sy, sr] of [[-58, -104, 8], [62, -96, 7], [-70, -58, 6], [72, -52, 8], [-46, -128, 6], [48, -126, 6], [0, -140, 7], [-86, -86, 5], [86, -82, 5], [-112, -42, 7], [112, -38, 7], [-102, -122, 6], [104, -120, 6], [-126, -84, 6], [128, -80, 6]]) {
    ctx.beginPath();
    ctx.moveTo(sx - sr, sy); ctx.lineTo(sx + sr, sy);
    ctx.moveTo(sx, sy - sr); ctx.lineTo(sx, sy + sr);
    ctx.stroke();
  }
  ctx.restore();
}

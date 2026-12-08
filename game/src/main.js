// main.js — Breakwater Cup game loop: fixed-step simulation of a 5v5 harbour
// soccer match (3 real minutes = 90:00), human and two-player control, goals,
// set pieces, golden goal, NERVE shootout, cup progression and rendering.
import { W, H, PITCH, MATCH_SECONDS, flowLevel, flowBonus } from './config.js';
import { newMatch, resetKickoff, setBanner, roundCfg } from './match-state.js';
import { movePlayer, regenStamina, tryTackle } from './players.js';
import { stepBall, passTo, shootAt, kickBall } from './ball-physics.js';
import { aiTeammate, aiWithBall } from './ai-teammates.js';
import { aiOpponent } from './ai-opponents.js';
import { stepKeeper } from './goalkeeper.js';
import { drawStadium, drawBall } from './render-pitch.js';
import { drawPlayer, drawTrophy } from './render-players.js';
import { drawHud, layoutPill, drawPillLine, drawPillBox, drawLadder, drawKeycaps, drawCupCards, drawFulltime } from './hud.js';
import { makeInput, wasPressed } from './input.js';
import { sfx } from './audio.js';
import { tickerFor, scorerLine } from './commentary.js';
import { recordFrame, saveGoalReplay, stepReplay, replayFrame } from './replay.js';
import { stageShot } from './shots.js';
import { makeRng, clamp, dist } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);
let frame = 0;
let m = shotName ? stageShot(shotName, seed) : newMatch(20261207, 0);
const input = makeInput(canvas);
let last = performance.now(), acc = 0;

function nearestToBall(m, team) {
  return m.players.filter((p) => p.team === team && p.role !== 'GK').sort((a, b) => dist(a, m.ball) - dist(b, m.ball))[0];
}

function handleGoal(m, team) {
  m.score[team]++;
  const scorer = m.ball.shotBy && m.ball.shotBy.team === team ? m.ball.shotBy : nearestToBall(m, team);
  m.scorers[team].push(scorer.name);
  m.phase = 'goal'; m.phaseT = 0; m.netBulge = 1; m.crowdJump = 1;
  const chain = m.chain[team];
  setBanner(m, `GOAL! FLOW ×${flowLevel(chain)} — ${chain}-PASS CHAIN · SHOT POWER +${flowBonus(chain)}%`, scorerLine(m, team), 3.5);
  m.ticker = tickerFor(m, 'goal');
  scorer.pose = 'slide';
  m.players.filter((p) => p.team === team && p !== scorer).slice(0, 2).forEach((p) => { p.pose = 'celebrate'; });
  m.players.filter((p) => p.team !== team).slice(0, 2).forEach((p) => { p.pose = 'dejected'; });
  saveGoalReplay(m);
  sfx.goal(m.muted);
}

function setPiece(m, ev) {
  const team = ev.team;
  if (ev.type === 'throwin') {
    const taker = nearestToBall(m, team);
    m.ball.x = clamp(m.ball.x, PITCH.x + 20, PITCH.right - 20);
    m.ball.y = m.ball.y < PITCH.cy ? PITCH.y + 16 : PITCH.bottom - 16;
    taker.x = m.ball.x; taker.y = m.ball.y;
    m.ball.owner = taker; taker.hasBall = true; m.ball.vx = 0; m.ball.vy = 0;
    setBanner(m, 'THROW-IN', '', 1.2);
  } else if (ev.type === 'corner') {
    const taker = nearestToBall(m, team);
    m.ball.x = team === 0 ? PITCH.right - 14 : PITCH.x + 14;
    m.ball.y = m.ball.y < PITCH.cy ? PITCH.y + 14 : PITCH.bottom - 14;
    taker.x = m.ball.x; taker.y = m.ball.y;
    m.ball.owner = taker; taker.hasBall = true; m.ball.vx = 0; m.ball.vy = 0;
    setBanner(m, 'CORNER KICK', '', 1.2);
  } else {
    const gk = m.players.find((p) => p.team === team && p.role === 'GK');
    gk.x = team === 0 ? PITCH.x + 60 : PITCH.right - 60; gk.y = PITCH.cy;
    m.ball.owner = gk; gk.hasBall = true; m.ball.vx = 0; m.ball.vy = 0;
    setBanner(m, 'GOAL KICK', '', 1.2);
  }
  m.chain = [0, 0];
}

function startShootout(m) {
  m.shootout = { round: 1, kicks: [0, 0], taken: [0, 0], nerve: 0.3 };
  m.phase = 'shootout';
  setBanner(m, 'SHOOTOUT — NERVE DECIDES', `SWEET SPOT NARROWS EACH ROUND · GK READ ${Math.round(roundCfg(m).gkRead * 100)}%`, 4);
}

export function stepMatch(m, dt, autopilot = false) {
  frame++;
  if (m.bannerT > 0) m.bannerT -= dt;
  if (m.netBulge > 0) m.netBulge -= dt * 0.5;
  if (m.crowdJump > 0) m.crowdJump -= dt * 0.25;
  if (m.postHit) { sfx.clang(m.muted); m.postHit = false; }
  if (!autopilot) {
    // Meta keys run in every phase so pause can always release and rematch always fires.
    if (wasPressed(input, 'p')) m.paused = !m.paused;
    if (wasPressed(input, 'm')) m.muted = !m.muted;
    if (wasPressed(input, 't')) m.twoPlayer = !m.twoPlayer;
    if (wasPressed(input, 'v') && m.lastGoal) { m.lastGoal.playing = true; m.lastGoal.at = 0; }
    if (wasPressed(input, 'r') && m.phase === 'fulltime') {
      const won = m.score[0] > m.score[1];
      return newMatch(20261207 + frame, won ? Math.min(2, m.cupRound + 1) : m.cupRound, m.twoPlayer);
    }
    if (wasPressed(input, 'enter') && m.phase === 'kickoff') m.phase = 'play';
  }
  if (m.paused) return m;
  if (m.phase === 'kickoff') {
    m.phaseT += dt;
    if (autopilot || m.phaseT > 1.2) { m.phase = 'play'; sfx.whistle(m.muted); }
    return m;
  }
  if (m.phase === 'goal') {
    m.phaseT += dt;
    if (m.phaseT > 2.4) {
      if (m.golden) { endMatch(m); return m; }
      resetKickoff(m, 1 - (m.score[0] > m.score[1] ? 0 : 1));
    }
    return m;
  }
  if (m.phase === 'fulltime' || m.phase === 'shootout') {
    if (m.phase === 'shootout') stepShootout(m, dt);
    return m;
  }
  m.time += dt;
  if (m.ball.owner) m.possession[m.ball.owner.team] += dt * 10;
  if (m.golden) {
    m.goldenT = (m.goldenT || 0) + dt;
    if (m.goldenT > 12) { startShootout(m); return m; }
  } else if (m.time >= MATCH_SECONDS) {
    if (m.score[0] === m.score[1]) {
      m.golden = true; m.goldenT = 0;
      setBanner(m, 'GOLDEN GOAL', 'NEXT GOAL WINS · DRAW MEANS SHOOTOUT', 3.5);
    } else { endMatch(m); return m; }
  }
  if (m.foul) {
    const f = m.foul; m.foul = null;
    const inBox = (f.x < PITCH.x + 150 || f.x > PITCH.right - 150) && Math.abs(f.y - PITCH.cy) < 150;
    setBanner(m, inBox ? 'PENALTY!' : 'FREE KICK', '', 1.6);
    const taker = nearestToBall(m, 1 - f.team);
    m.ball.x = inBox ? (f.team === 0 ? PITCH.x + 108 : PITCH.right - 108) : f.x;
    m.ball.y = inBox ? PITCH.cy : f.y;
    taker.x = m.ball.x - 24; taker.y = m.ball.y;
    m.ball.owner = taker; taker.hasBall = true; m.ball.vx = 0; m.ball.vy = 0;
    sfx.whistle(m.muted);
  }
  const cfg = roundCfg(m);
  // Human control (skipped in autopilot scenes).
  if (!autopilot) humanControl(m, dt);
  for (const p of m.players) {
    regenStamina(p, dt, m.ball.owner === p);
    if (p.role === 'GK') { stepKeeper(m, p, dt, cfg); continue; }
    if (!autopilot && p.team === 0 && p === activePlayer(m)) continue;
    if (!autopilot && m.twoPlayer && p.team === 1 && p === m.p2) continue;
    if (m.ball.owner === p) { aiWithBall(m, p, dt); continue; }
    if (p.team === 1) aiOpponent(m, p, dt, cfg);
    else aiTeammate(m, p, dt, 0);
  }
  const ev = stepBall(m, dt);
  recordFrame(m);
  if (ev && ev.type === 'goal') handleGoal(m, ev.team);
  else if (ev) setPiece(m, ev);
  if (frame % 240 === 0) m.ticker = tickerFor(m, m.time > 150 ? 'late' : 'idle');
  return m;
}

function endMatch(m) {
  m.phase = 'fulltime';
  const winner = m.score[0] > m.score[1] ? 0 : 1;
  m.cupResults[m.cupRound] = `${m.score[0]}–${m.score[1]}`;
  if (winner === 0) {
    m.trophy = { x: PITCH.cx, y: PITCH.cy + 18 };
    const cap = nearestToBall(m, 0); cap.x = PITCH.cx; cap.y = PITCH.cy + 38; cap.pose = 'celebrate';
    m.crowdJump = 1;
  }
  sfx.whistle(m.muted);
}

function stepShootout(m, dt) {
  const s = m.shootout;
  s.t = (s.t || 0) + dt;
  if (s.t < 1.4) return;
  s.t = 0;
  const team = (s.taken[0] + s.taken[1]) % 2;
  s.taken[team]++;
  s.nerve = Math.min(0.85, s.nerve + 0.09);
  const scored = m.rng() > 0.42 + s.nerve * 0.25;
  if (scored) s.kicks[team]++;
  setBanner(m, scored ? 'SCORED!' : 'SAVED!', `SHOOTOUT ${s.kicks[0]}–${s.kicks[1]} · NERVE ${Math.round(s.nerve * 100)}%`, 1.3);
  if ((s.taken[0] >= 5 && s.taken[1] >= 5 && s.kicks[0] !== s.kicks[1]) || s.taken[0] > 7) {
    m.score[s.kicks[0] > s.kicks[1] ? 0 : 1]++;
    endMatch(m);
  }
}

function activePlayer(m) {
  const pool = m.players.filter((p) => p.team === 0 && p.role !== 'GK');
  return pool[m.active % pool.length];
}

function humanControl(m, dt) {
  const k = input.keys, mouse = input.mouse;
  if (wasPressed(input, 'q') || wasPressed(input, 'e')) m.active = (m.active + 1) % 4;
  if (wasPressed(input, '1')) m.cupRound = 0;
  if (wasPressed(input, '2')) m.cupRound = 1;
  if (wasPressed(input, '3')) m.cupRound = 2;
  const p = activePlayer(m);
  let dx = 0, dy = 0;
  if (k['w']) dy -= 1; if (k['s']) dy += 1; if (k['a']) dx -= 1; if (k['d']) dx += 1;
  const sprint = !!k['shift'];
  if (dx || dy) movePlayer(p, p.x + dx * 60, p.y + dy * 60, 225, dt, sprint);
  const aim = Math.atan2(mouse.y - p.y, mouse.x - p.x);
  if (m.ball.owner === p) {
    if (mouse.down) {
      m.charge = clamp((performance.now() - mouse.downAt) / 900, 0, 1);
    } else if (m.charge !== null && m.charge !== undefined) {
      if (m.charge < 0.18) {
        const mates = m.players.filter((q) => q.team === 0 && q !== p && q.role !== 'GK')
          .sort((a, b) => Math.abs(Math.atan2(a.y - p.y, a.x - p.x) - aim) - Math.abs(Math.atan2(b.y - p.y, b.x - p.x) - aim));
        if (mates[0]) passTo(m, p, mates[0], false);
      } else {
        shootAt(m, p, mouse.x, mouse.y, m.charge);
      }
      sfx.thump(m.muted); m.charge = null;
    }
    if (mouse.right || wasPressed(input, ' ')) {
      const mates = m.players.filter((q) => q.team === 0 && q !== p && q.role !== 'GK').sort((a, b) => dist(a, { x: mouse.x, y: mouse.y }) - dist(b, { x: mouse.x, y: mouse.y }));
      if (mates[0]) passTo(m, p, mates[0], true);
      mouse.right = false;
    }
  } else {
    m.charge = null;
    if (wasPressed(input, ' ')) tryTackle(m, p);
    if (wasPressed(input, 'f')) {
      const mates = m.players.filter((q) => q.team === 0 && q.role !== 'GK').sort((a, b) => dist(a, m.ball) - dist(b, m.ball)).slice(0, 2);
      mates.forEach((q) => movePlayer(q, m.ball.x, m.ball.y, 260, dt, true, true));
      m.ticker = tickerFor(m, 'press');
    }
  }
  if (m.twoPlayer) {
    m.p2 = nearestToBall(m, 1);
    const q = m.p2;
    let dx2 = 0, dy2 = 0;
    if (k['arrowup']) dy2 -= 1; if (k['arrowdown']) dy2 += 1; if (k['arrowleft']) dx2 -= 1; if (k['arrowright']) dx2 += 1;
    if (dx2 || dy2) movePlayer(q, q.x + dx2 * 60, q.y + dy2 * 60, 225, dt, false);
    if (m.ball.owner === q) {
      if (wasPressed(input, ',')) { const t = nearestToBall(m, 1); if (t !== q) passTo(m, q, t, false); }
      if (wasPressed(input, '.')) shootAt(m, q, PITCH.x, PITCH.cy, 0.7);
      if (wasPressed(input, '/')) { const t = nearestToBall(m, 1); if (t !== q) passTo(m, q, t, true); }
    } else if (wasPressed(input, '.')) tryTackle(m, q);
  }
}

function drawConfetti(ctx, m, t) {
  if (!m.confettiSeed && m.phase !== 'goal' && m.phase !== 'fulltime') return;
  const rng = makeRng(m.confettiSeed || 5);
  const colors = ['#ffd166', '#ff5a4e', '#35c4e8', '#7ee787', '#ffffff'];
  // The full-time shower is denser and its pieces larger than the goal
  // burst: the cup lift is the biggest celebration of the match.
  const n = m.phase === 'fulltime' ? 300 : 165;
  const pw = m.phase === 'fulltime' ? 15 : 12, ph = m.phase === 'fulltime' ? 8.5 : 7;
  for (let i = 0; i < n; i++) {
    const x = rng() * W, y = (rng() * H + t * 40 * (0.5 + rng())) % H;
    if (y > 86 && y < 132) continue; // keep the ad-board band clear of confetti
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.save(); ctx.translate(x, y); ctx.rotate(rng() * 3 + t);
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph); ctx.restore();
  }
}

function render() {
  const t = frame / 60;
  drawStadium(ctx, m, t);
  const sorted = [...m.players].sort((a, b) => a.y - b.y);
  const replaying = stepReplay(m, 1 / 60);
  if (replaying) {
    const f = replayFrame(m);
    if (f) {
      ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
      ctx.beginPath();
      m.lastGoal.frames.forEach((fr, i) => { if (i === 0) ctx.moveTo(fr.bx, fr.by); else ctx.lineTo(fr.bx, fr.by); });
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  if (m.pressLane) {
    // Dashed press lanes from each presser to the ball's ground shadow, so
    // the PRESS x2 pill points at two visible closing lines.
    ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    for (const pl of m.pressLane) {
      ctx.beginPath(); ctx.moveTo(pl.x, pl.y - 6);
      ctx.lineTo(m.ball.x, m.ball.y + 14 + m.ball.z * 0.2); ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  if (m.phase === 'kickoff') {
    // Formation lanes at kickoff: dashed team-colour lines link each side's
    // shape (2-1-1 vs 1-2-1) so the kickoff screen shows the formations the
    // banner names, with a ring at every node and pennant bunting strung
    // into the two top corners of the pitch.
    const bunt = ['#ffd166', '#ff5a4e', '#35c4e8', '#7ee787', '#ffffff'];
    for (const dir of [1, -1]) {
      const x0 = dir > 0 ? 84 : W - 84;
      ctx.strokeStyle = 'rgba(255,243,196,0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x0, 138);
      ctx.quadraticCurveTo(x0 + dir * 130, 156, x0 + dir * 260, 142); ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const f = i / 8, bx = x0 + dir * (6 + f * 238);
        const by = 139 + Math.sin(f * Math.PI) * 9;
        ctx.fillStyle = bunt[i % bunt.length];
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + dir * 22, by + 1); ctx.lineTo(bx + dir * 11, by + 24); ctx.closePath(); ctx.fill();
      }
    }
    for (const team of [0, 1]) {
      const ps = m.players.filter((p) => p.team === team).sort((a, b) => a.idx - b.idx);
      ctx.strokeStyle = team === 0 ? 'rgba(255,122,107,0.85)' : 'rgba(93,210,245,0.85)';
      ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ps.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y + 8); else ctx.lineTo(p.x, p.y + 8); });
      ctx.stroke(); ctx.setLineDash([]);
      ctx.lineWidth = 2.5;
      for (const p of ps) {
        ctx.beginPath(); ctx.arc(p.x, p.y + 8, 25, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  for (const p of sorted) drawPlayer(ctx, p, !shotName && p === activePlayer(m));
  drawBall(ctx, m);
  if (m.trophy) drawTrophy(ctx, m.trophy.x, m.trophy.y, 1.5);
  drawConfetti(ctx, m, t);
  drawHud(ctx, m, !!shotName);
  let bannerRect = null;
  if (m.banner && m.bannerT > 0) bannerRect = { x: 140, y: 148, w: 1000, h: 88 };
  if (m.showKeycaps) drawKeycaps(ctx, m.showLadder ? 244 : 452);
  if (m.showLadder) drawCupCards(ctx, m);
  if (m.phase === 'fulltime') drawFulltime(ctx, m);
  if (m.pills) {
    m._pillRects = [];
    const laid = m.pills.map((pill) => layoutPill(ctx, m, pill.label, pill.x, pill.y, bannerRect));
    laid.forEach((pill) => drawPillLine(ctx, pill));
    laid.forEach((pill) => drawPillBox(ctx, pill));
  }
  if (!shotName && m.phase === 'kickoff') {
    ctx.font = '800 30px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText('ENTER KICK OFF · WASD MOVE · MOUSE AIM · CLICK PASS · HOLD SHOT', W / 2, 470);
  }
}

function loop(now) {
  const dtReal = Math.min(0.1, (now - last) / 1000); last = now;
  if (!shotName) {
    acc += dtReal;
    while (acc > 1 / 60) { m = stepMatch(m, 1 / 60, false); acc -= 1 / 60; }
  }
  render();
  if (shotName) { window.__shotReady = true; return; }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
if (params.get('autotest')) {
  const tm = newMatch(seed, 0);
  resetKickoff(tm, 0);
  let goals = 0, lastScore = 0;
  for (let i = 0; i < 60 * 500 && tm.phase !== 'fulltime'; i++) {
    stepMatch(tm, 1 / 60, true);
    const s = tm.score[0] + tm.score[1];
    if (s > lastScore) { goals++; lastScore = s; }
  }
  window.__test = { phase: tm.phase, score: tm.score, goals, shots: tm.stats.shots, time: Math.round(tm.time), shootout: !!tm.shootout };
  document.title = 'AUTOTEST ' + JSON.stringify(window.__test);
}

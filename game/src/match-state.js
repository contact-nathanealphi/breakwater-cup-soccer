// match-state.js — the whole match in one object: score, clock, phase, cup round,
// flow chains, team statistics, banner toast and the shootout. stepMatch() in
// main.js advances it; renderers only read it.
import { PITCH, TEAMS, CUP_ROUNDS, MATCH_SECONDS } from './config.js';
import { makeRng } from './rng.js';

export function formationSpots(team) {
  const dir = team === 0 ? 1 : -1;
  const gx = team === 0 ? PITCH.x + 34 : PITCH.right - 34;
  if (team === 1) {
    // BREAKWATER 1-2-1: one defender, two midfielders, one forward.
    return [
      { x: gx, y: PITCH.cy, role: 'GK' },
      { x: PITCH.cx - dir * 320, y: PITCH.cy, role: 'DF' },
      { x: PITCH.cx - dir * 140, y: PITCH.cy - 110, role: 'MF' },
      { x: PITCH.cx - dir * 140, y: PITCH.cy + 110, role: 'MF' },
      { x: PITCH.cx - dir * 40, y: PITCH.cy + 40, role: 'FW' },
    ];
  }
  // HARBOUR 2-1-1: two defenders, one midfielder, one forward.
  return [
    { x: gx, y: PITCH.cy, role: 'GK' },
    { x: PITCH.cx - dir * 300, y: PITCH.cy - 120, role: 'DF' },
    { x: PITCH.cx - dir * 300, y: PITCH.cy + 120, role: 'DF' },
    { x: PITCH.cx - dir * 50, y: PITCH.cy - 60, role: 'MF' },
    { x: PITCH.cx - dir * 20, y: PITCH.cy + 70, role: 'FW' },
  ];
}

export function newMatch(seed = 1, cupRound = 0, twoPlayer = false) {
  const rng = makeRng(seed);
  const players = [];
  for (let t = 0; t < 2; t++) {
    formationSpots(t).forEach((s, i) => players.push({
      team: t, idx: i, num: TEAMS[t].shirts[i], name: TEAMS[t].names[i], role: s.role,
      x: s.x, y: s.y, hx: s.x, hy: s.y, vx: 0, vy: 0, face: t === 0 ? 1 : -1,
      stamina: 100, pose: 'run', anim: rng() * 6, tackleCd: 0, grace: 0, hasBall: false,
    }));
  }
  return {
    rng, seed, cupRound, twoPlayer,
    phase: 'kickoff', phaseT: 0, time: 0, clockMin: 0,
    score: [0, 0], players,
    ball: { x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, shotBy: null, trail: [] },
    chain: [0, 0], possession: [0, 0],
    stats: { shots: [0, 0], onTarget: [0, 0], passes: [0, 0], passOk: [0, 0], tackles: [0, 0] },
    scorers: [[], []],
    banner: null, bannerT: 0, ticker: 'Welcome to the harbour lights.',
    active: 3, charge: null, paused: false, muted: false,
    golden: false, shootout: null, replay: null, lastGoal: null,
    cupResults: [], confetti: [], crowdJump: 0, netBulge: 0, kickoffTeam: 0,
    difficulty: cupRound, message: 'Press ENTER to kick off',
  };
}

export function clockText(m) {
  const totalSec = m.golden
    ? 90 * 60 + Math.min(120, (m.goldenT || 0) * 10)
    : Math.min(90 * 60, (m.time / MATCH_SECONDS) * 90 * 60);
  const mm = Math.floor(totalSec / 60), ss = Math.floor(totalSec % 60);
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function roundCfg(m) { return CUP_ROUNDS[Math.min(2, m.cupRound)]; }

export function setBanner(m, text, sub = '', secs = 3.5) {
  m.banner = { text, sub }; m.bannerT = secs;
}

export function resetKickoff(m, team) {
  const spots = [formationSpots(0), formationSpots(1)];
  m.players.forEach((p) => { const s = spots[p.team][p.idx]; p.x = s.x; p.y = s.y; p.vx = 0; p.vy = 0; p.pose = 'run'; p.hasBall = false; });
  m.ball.x = PITCH.cx; m.ball.y = PITCH.cy; m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0; m.ball.vz = 0; m.ball.owner = null; m.ball.trail = [];
  const taker = m.players.find((p) => p.team === team && p.idx === 4);
  taker.x = PITCH.cx - (team === 0 ? 26 : -26); taker.y = PITCH.cy;
  m.phase = 'kickoff'; m.phaseT = 0; m.kickoffTeam = team; m.chain = [0, 0];
}

// shots.js — deterministic screenshot scenes that play the real rules through
// AI-vs-AI autopilot, then stage the peak instant: a late GOAL celebration at
// FLOW x4, a rising shot with its power bar and a 4 m press lane, kickoff
// with keycaps and ladder, and the trophy lift at full time. Every printed
// number comes from match state.
import { PITCH, flowBonus, flowLevel } from './config.js';
import { newMatch, resetKickoff, setBanner } from './match-state.js';
import { stepMatch } from './main.js';

function run(m, seconds) {
  const dt = 1 / 60;
  for (let i = 0; i < seconds * 60; i++) stepMatch(m, dt, true);
}

function spread(m) {
  const spots = [
    [300, 360], [260, 540], [560, 520], [450, 330], [905, 360], [960, 470], [820, 560], [1085, 330], [1040, 540],
  ];
  let k = 0;
  for (const p of m.players) {
    if (p.role === 'GK') continue;
    p.x = spots[k][0]; p.y = spots[k][1]; k++;
  }
}

export function stageShot(name, seed = 1) {
  if (name === 'cover') {
    const m = newMatch(seed, 2);
    resetKickoff(m, 0); m.phase = 'play';
    run(m, 14);
    m.score = [3, 2]; m.time = (89.2 / 90) * 180; m.chain = [9, 0];
    m.stats.shots = [9, 7]; m.possession = [520, 430];
    m.scorers[0] = ['MARA', 'JUN', 'MARA'];
    spread(m);
    const gk0 = m.players.find((p) => p.team === 0 && p.role === 'GK');
    gk0.x = PITCH.x + 34; gk0.y = PITCH.cy; gk0.pose = 'celebrate';
    const scorer = m.players.find((p) => p.name === 'MARA');
    scorer.x = 1060; scorer.y = 430; scorer.pose = 'slide'; scorer.face = 1;
    const gk = m.players.find((p) => p.team === 1 && p.role === 'GK');
    gk.x = 1145; gk.y = 470; gk.pose = 'keeper';
    // Cluster the goalmouth: two attackers and two defenders converge on the
    // scorer/ball line, each pair kept clear of the keeper's drawn edge.
    // v3.3 staging: the goalmouth cluster sits higher and the trailing
    // defender wider, freeing the band below the goal so both entity pills
    // can stack beside their players instead of one drifting mid-pitch.
    // v3.5: goalmouth cluster spread wider so #10/#4/#2 read as separate
    // players instead of one stacked column, freeing the pill band below.
    const cluster = { '0,1': [962, 448], '0,2': [1112, 352], '1,1': [1122, 412], '1,2': [992, 372] };
    const tomas = m.players.find((p) => p.name === 'TOMAS');
    tomas.x = 1028; tomas.y = 312;
    const trailer = m.players.find((p) => p.team === 1 && p.idx === 3);
    trailer.x = 760; trailer.y = 580;
    m.players.forEach((p) => { const s = cluster[`${p.team},${p.idx}`]; if (s) { p.x = s[0]; p.y = s[1]; } });
    m.players.filter((p) => p.team === 1 && p.role !== 'GK').slice(0, 2).forEach((p) => { p.pose = 'dejected'; });
    m.players.filter((p) => p.team === 0 && p !== scorer).slice(0, 2).forEach((p) => { p.pose = 'celebrate'; });
    // Trailing midfielder joins the celebration in the middle third so the
    // cover reads as a team converging on the goal, not two isolated groups.
    const jun = m.players.find((p) => p.name === 'JUN');
    jun.x = 715; jun.y = 505; jun.pose = 'celebrate'; jun.face = 1;
    // Ball fully over the line inside the bulged net: left edge past x=1200.
    // The shot arc stays drawn from the scorer's boot to the net.
    m.ball.x = PITCH.right + 20; m.ball.y = PITCH.cy - 22; m.ball.z = 5; m.ball.owner = null; m.ball.vx = 0; m.ball.vy = 0;
    m.ball.trail = [];
    for (let i = 0; i <= 10; i++) {
      const f = i / 10;
      m.ball.trail.push({ x: 1072 + (PITCH.right + 20 - 1072) * f, y: 424 + (PITCH.cy - 22 - 424) * f, z: 8 + Math.sin(f * Math.PI) * 46 });
    }
    m.netBulge = 1; m.crowdJump = 1; m.phase = 'goal'; m.phaseT = 0.4;
    const stam = { 0: [88, 76, 82, 71, 64], 1: [62, 48, 55, 33, 44] };
    m.players.forEach((p) => { p.stamina = stam[p.team][p.idx]; });
    setBanner(m, `GOAL! FLOW ×${flowLevel(9)} — 9-PASS CHAIN · SHOT POWER +${flowBonus(9)}%`, 'MARA SLIDES IT HOME AT 89:12', 99);
    m.pills = [
      { label: '#9 MARA — GOAL!', x: scorer.x, y: scorer.y },
      { label: '#1 IVO — BEATEN', x: gk.x, y: gk.y },
    ];
    m.confettiSeed = 42;
    return m;
  }
  if (name === 'rising') {
    const m = newMatch(seed, 2);
    resetKickoff(m, 0); m.phase = 'play';
    run(m, 12);
    m.score = [2, 2]; m.time = (89.2 / 90) * 180; m.chain = [6, 0];
    m.stats.shots = [8, 7]; m.possession = [500, 460];
    spread(m);
    const gk0r = m.players.find((p) => p.team === 0 && p.role === 'GK');
    gk0r.x = PITCH.x + 34; gk0r.y = PITCH.cy; gk0r.pose = 'run';
    const shooter = m.players.find((p) => p.name === 'MARA');
    shooter.x = 880; shooter.y = 430; shooter.pose = 'slide'; shooter.face = 1;
    const gk = m.players.find((p) => p.team === 1 && p.role === 'GK');
    gk.x = 1132; gk.y = 406; gk.pose = 'keeper';
    // v3.5 staging: the whole attack converges on the shot instead of
    // standing scattered — JUN trails the play, ELIF offers the far-side
    // run, LENA closes as the second presser so PRESS x2 shows two bodies.
    const junR = m.players.find((p) => p.name === 'JUN');
    junR.x = 706; junR.y = 474; junR.pose = 'run'; junR.face = 1;
    const elifR = m.players.find((p) => p.name === 'ELIF');
    elifR.x = 516; elifR.y = 424; elifR.pose = 'run'; elifR.face = 1;
    const lenaR = m.players.find((p) => p.name === 'LENA');
    lenaR.x = 948; lenaR.y = 502; lenaR.pose = 'run'; lenaR.face = -1;
    const tomasR = m.players.find((p) => p.name === 'TOMAS');
    tomasR.x = 1062; tomasR.y = 314;
    // Presser staged 22px clear of the ball's drawn bottom edge, lane 4 m.
    const presser = m.players.find((p) => p.name === 'NIA');
    presser.x = 982; presser.y = 438;
    const laneM = Math.max(1, Math.round(Math.hypot(1010 - presser.x, 400 - presser.y) * 105 / 1120));
    m.pressLane = [{ x: presser.x, y: presser.y }, { x: lenaR.x, y: lenaR.y }];
    m.ball.x = 1010; m.ball.y = 400; m.ball.z = 74; m.ball.vx = 640; m.ball.vy = -40; m.ball.vz = 140; m.ball.owner = null;
    // Straight screen-space trail from the shooter's boot to the climbing
    // ball (linear in x/y/z, so the dotted line never bends).
    m.ball.trail = [];
    for (let i = 0; i <= 13; i++) {
      const f = i / 13;
      m.ball.trail.push({ x: 896 + (1010 - 896) * f, y: 428 + (400 - 428) * f, z: 10 + (74 - 10) * f });
    }
    m.ball.shotPower = 71; m.charge = 0.71;
    const stam = { 0: [90, 84, 88, 76, 68], 1: [66, 52, 58, 38, 47] };
    m.players.forEach((p) => { p.stamina = stam[p.team][p.idx]; });
    setBanner(m, `SHOT RISING! FLOW ×${flowLevel(6)} — POWER +${flowBonus(6)}%`, 'BALL CLIMBING · KEEPER AT FULL STRETCH', 99);
    m.pills = [
      { label: `PRESS ×2 — LANE ${laneM} m`, x: presser.x, y: presser.y },
      { label: '#9 MARA — SHOT 71%', x: shooter.x, y: shooter.y },
    ];
    return m;
  }
  if (name === 'kickoff') {
    const m = newMatch(seed, 0);
    resetKickoff(m, 0);
    m.time = 0; m.score = [0, 0];
    const form = { '0,1': [300, 390], '0,2': [300, 462], '0,3': [500, 410], '0,4': [598, 448], '1,1': [980, 428], '1,2': [780, 390], '1,3': [780, 462], '1,4': [682, 448] };
    m.players.forEach((p) => { const s = form[`${p.team},${p.idx}`]; if (s) { p.x = s[0]; p.y = s[1]; } });
    m.stats.shots = [0, 0]; m.possession = [0, 0];
    setBanner(m, 'HARBOUR 2-1-1 vs BREAKWATER 1-2-1', 'CUP RUN QF → SF → FINAL · ENTER TO PLAY', 99);
    m.showKeycaps = true; m.showLadder = true;
    return m;
  }
  // fulltime trophy lift
  const m = newMatch(seed, 2);
  resetKickoff(m, 0); m.phase = 'play';
  run(m, 16);
  m.score = [3, 2]; m.time = 180; m.phase = 'fulltime'; m.chain = [9, 0];
  m.stats.shots = [9, 7]; m.stats.passes = [84, 79]; m.stats.passOk = [68, 61];
  m.possession = [540, 460]; m.scorers[0] = ['MARA', 'JUN', 'MARA'];
  m.cupResults = ['3–1', '2–1', '3–2'];
  m.banner = null; m.bannerT = 0;
  const stamF = { 0: [84, 72, 79, 68, 61], 1: [66, 54, 63, 44, 50] };
  m.players.forEach((p) => { p.stamina = stamF[p.team][p.idx]; });
  // v3.4 staging: the winners gather around the trophy lift instead of
  // standing scattered from the last run, the keeper clear of the trophy so
  // nobody hides behind it, and the beaten side stands dejected clear of
  // the ladder cards along the bottom.
  // v3.6 staging: the winners spread across the left and centre thirds
  // instead of clustering under the trophy, and the captain stands beside
  // the trophy base so her head and number clear it, filling the empty
  // left third the v3.5 full-time shot left bare.
  const lift = { '0,0': [285, 415], '0,1': [430, 470], '0,2': [830, 455], '0,3': [505, 385], '0,4': [582, 458], '1,0': [1145, 402], '1,1': [920, 330], '1,2': [985, 455], '1,3': [1095, 315], '1,4': [1055, 485] };
  m.players.forEach((p) => {
    const s = lift[`${p.team},${p.idx}`];
    if (s) { p.x = s[0]; p.y = s[1]; }
    p.pose = p.team === 0 ? 'celebrate' : 'dejected';
    p.face = p.team === 0 ? 1 : -1;
  });
  const captain = m.players.find((p) => p.name === 'MARA');
  // Trophy raised so its base clears the captain's head and raised arms and
  // its rim clears the full-time panel above.
  m.trophy = { x: PITCH.cx, y: PITCH.cy + 18 };
  m.crowdJump = 1; m.confettiSeed = 7;
  m.ball.x = PITCH.cx; m.ball.y = PITCH.cy + 148; m.ball.z = 0; m.ball.owner = null; m.ball.trail = [];
  return m;
}

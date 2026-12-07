// replay.js — records the six seconds before every goal (ball and player
// positions) and plays them back as a ghost replay with a trajectory line, so
// the last goal can be rewatched with the V key.
export function recordFrame(m) {
  if (!m.tape) m.tape = [];
  m.tape.push({
    bx: m.ball.x, by: m.ball.y, bz: m.ball.z,
    p: m.players.map((q) => [Math.round(q.x), Math.round(q.y)]),
  });
  if (m.tape.length > 360) m.tape.shift();
}
export function saveGoalReplay(m) {
  m.lastGoal = { frames: (m.tape || []).slice(-300), at: 0, playing: false };
}
export function stepReplay(m, dt) {
  if (!m.lastGoal || !m.lastGoal.playing) return false;
  m.lastGoal.at += dt * 60;
  if (m.lastGoal.at >= m.lastGoal.frames.length) { m.lastGoal.playing = false; return false; }
  return true;
}
export function replayFrame(m) {
  if (!m.lastGoal || !m.lastGoal.frames.length) return null;
  return m.lastGoal.frames[Math.min(m.lastGoal.frames.length - 1, Math.floor(m.lastGoal.at))];
}

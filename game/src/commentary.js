// commentary.js — original harbour-side ticker lines that react to goals, flow
// chains, pressing and late drama; the ticker prints under the pitch in play.
const LINES = {
  goal: ['The harbour end erupts — what a strike!', 'Net ripples, gulls scatter, the pier is bouncing!', 'A finish worthy of the floodlights!'],
  flow: ['Pass, pass, pass — the flow meter climbs!', 'Harbour are stroking it around beautifully.'],
  press: ['Two shirts hunt the ball — no time to breathe!', 'The press bites and the lane shuts.'],
  late: ['Clock bleeding away, legs heavy, hearts louder.', 'One mistake now ends the cup run.'],
  save: ['The keeper reads it all the way!', 'Strong wrists — the harbour holds its breath.'],
  idle: ['Sea air, floodlights, five-a-side at full tilt.', 'The breakwater crowd wants one more goal.'],
};
export function tickerFor(m, kind) {
  const pool = LINES[kind] || LINES.idle;
  return pool[Math.floor(m.rng() * pool.length)];
}
export function scorerLine(m, team) {
  const s = m.scorers[team];
  return s.length ? `${s[s.length - 1]} scores for ${team === 0 ? 'HARBOUR' : 'BREAKWATER'}` : '';
}

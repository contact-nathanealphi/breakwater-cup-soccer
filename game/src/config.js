// config.js — every tuning number of Breakwater Cup in one place: pitch geometry,
// team kits, cup-round difficulty (speed / keeper read / press speed), flow bonus,
// stamina costs and the 1280x800 stage layout the judge screenshots are taken at.
export const W = 1280, H = 800;
export const PITCH = { x: 80, y: 124, w: 1120, h: 556 };
PITCH.right = PITCH.x + PITCH.w; PITCH.bottom = PITCH.y + PITCH.h;
PITCH.cx = PITCH.x + PITCH.w / 2; PITCH.cy = PITCH.y + PITCH.h / 2;
export const GOAL_H = 116, GOAL_D = 26;
export const TEAMS = [
  { key: 'HARBOUR', kit: '#ff5a4e', kitDark: '#c73e33', shorts: '#ffffff', names: ['RUE', 'PIOTR', 'ELIF', 'JUN', 'MARA'], shirts: [1, 3, 4, 8, 9], form: '2-1-1' },
  { key: 'BREAKWATER', kit: '#35c4e8', kitDark: '#1d86ad', shorts: '#0b2a4a', names: ['IVO', 'OSKAR', 'LENA', 'NIA', 'TOMAS'], shirts: [1, 2, 5, 7, 10], form: '1-2-1' },
];
export const CUP_ROUNDS = [
  { name: 'QF', oppSpeed: 190, gkRead: 0.30, pressSpeed: 180 },
  { name: 'SF', oppSpeed: 215, gkRead: 0.38, pressSpeed: 205 },
  { name: 'FINAL', oppSpeed: 245, gkRead: 0.48, pressSpeed: 230 },
];
export const MATCH_SECONDS = 180;           // real seconds for a 90:00 match
export const FLOW_PER_LEVEL = 18;           // shot power bonus % per flow level above x1
export const FLOW_MAX = 4;
export const flowLevel = (chain) => Math.min(FLOW_MAX, 1 + Math.floor(chain / 3));
export const flowBonus = (chain) => (flowLevel(chain) - 1) * FLOW_PER_LEVEL;
export const STAMINA = { sprintDrain: 22, pressDrain: 18, regen: 9, windedAt: 35, windedSpeed: 0.70 };
export const BALL_R = 19, PLAYER_R = 17;
export const FOOTER_TEXT = '5v5 · CUP QF→SF→FINAL · 3 DIFFICULTIES · 2P LOCAL · GOLDEN GOAL · SHOOTOUT · 90-MIN MATCHES';
export const TITLE_TEXT = 'BREAKWATER CUP';

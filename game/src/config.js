// Sheet geometry and tuning for Button & Broom. All units are canvas pixels.
export const VIEW = { w: 1280, h: 480 };
export const SHEET = { x: 22, y: 66, w: 930, h: 392 };
export const HOUSE = { x: 812, y: 262, r12: 118, r8: 79, r4: 41, button: 15 };
export const HACK = { x: 118, y: 262 };
export const LINES = { hog: 548, tee: HOUSE.x, back: 932, centreY: HOUSE.y };
export const STONE_R = 13;
export const TEAMS = [
  { id: 0, name: 'CRIMSON', club: 'Aurora Curling Club', main: '#c6283d', dark: '#7d1224', light: '#ff7a8a' },
  { id: 1, name: 'AZURE', club: 'Granite Curling Club', main: '#1769c2', dark: '#0a3d78', light: '#6fc3ff' },
];
export const WEIGHTS = [
  { id: 'guard', label: 'GUARD', power: 38 },
  { id: 'draw', label: 'DRAW', power: 47 },
  { id: 'hit', label: 'TAKEOUT', power: 74 },
  { id: 'peel', label: 'PEEL', power: 92 },
];
export const DIFFICULTIES = [
  { id: 'club', label: 'CLUB', aimError: 0.016, powerError: 3.4 },
  { id: 'pro', label: 'PRO', aimError: 0.008, powerError: 1.8 },
  { id: 'elite', label: 'ELITE', aimError: 0.0035, powerError: 0.9 },
];
export const MODES = [
  { id: 'match', label: 'MATCH vs CPU' },
  { id: 'duo', label: '2 PLAYERS' },
  { id: 'practice', label: 'PRACTICE' },
];
export const PHYSICS = {
  friction: 58,          // px/s^2 on unswept ice
  sweptFriction: 34,     // px/s^2 while the brooms are working
  curl: 15.5,            // lateral px/s^2 at full handle, fading as the stone slows
  sweptCurl: 6.5,        // sweeping straightens the line
  restitution: 0.92,     // granite on granite
  stopSpeed: 4,
  minPower: 12,
  maxPower: 100,
};
export function powerToSpeed(power) { return 90 + power * 4.2; }
export function speedToPower(speed) { return (speed - 90) / 4.2; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
// Deterministic pebble field so the ice looks the same on every load.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

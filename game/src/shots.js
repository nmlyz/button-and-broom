// Deterministic showcase positions, reached with ?shot=1..4. Each is a real
// game state rendered by the same code that plays a match.
import { HOUSE } from './config.js';
import { makeStone } from './physics.js';

function stone(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y); s.angle = angle; return s;
}
function trailTo(x, y, bend) {
  const pts = [];
  for (let i = 0; i <= 42; i++) {
    const t = i / 42;
    pts.push({ x: 150 + (x - 150) * t, y: 262 + (y - 262) * t + Math.sin(t * Math.PI) * bend });
  }
  return pts;
}

export function applyShot(state, name) {
  state.frozen = true;
  if (name === '1') {
    state.end = 6; state.scores = [4, 3]; state.hammer = 1; state.thrown = [5, 5]; state.turnTeam = 0;
    state.endScores = [[0, 1], [2, 0], [0, 1], [1, 0], [1, 1]];
    state.stones = [
      stone(1, HOUSE.x + 8, HOUSE.y - 14, 0.8),       // azure shot stone
      stone(0, HOUSE.x - 38, HOUSE.y + 30, 2.1),      // crimson second
      stone(1, HOUSE.x + 58, HOUSE.y + 44, 1.2),
      stone(0, HOUSE.x - 92, HOUSE.y - 62, 0.2),
      stone(1, 668, 196, 2.8),                        // corner guard
      stone(0, 640, 330, 1.7),                        // guard
      stone(1, HOUSE.x - 20, HOUSE.y + 86, 0.5),
      stone(0, HOUSE.x + 88, HOUSE.y - 38, 2.4),
    ];
    const delivered = stone(0, 598, 302, 1.1);
    delivered.vx = 255; delivered.vy = -26; delivered.spin = -1; delivered.moving = true;
    state.stones.push(delivered); state.delivered = delivered;
    state.phase = 'sliding'; state.sweeping = true; state.trail = trailTo(632, 292, 26);
    state.aim = { angle: -0.05, power: 47, spin: -1, call: 'DRAW' };
    state.message = 'SWEEP! HOLD IT STRAIGHT';
    state.submessage = 'Crimson draw · sweeping bends the line less';
    state.sparks = [];
  } else if (name === '2') {
    state.end = 3; state.scores = [2, 1]; state.hammer = 0; state.thrown = [3, 3]; state.turnTeam = 0;
    state.endScores = [[2, 0], [0, 1]];
    state.stones = [
      stone(1, HOUSE.x + 16, HOUSE.y + 10, 0.7),
      stone(0, HOUSE.x - 54, HOUSE.y - 38, 2.0),
      stone(1, 662, 214, 1.4),
      stone(0, 618, 356, 0.3),
      stone(1, HOUSE.x + 74, HOUSE.y - 52, 2.6),
      stone(0, HOUSE.x - 8, HOUSE.y + 92, 1.9),
    ];
    state.phase = 'aim'; state.sweeping = false; state.trail = [];
    state.aim = { angle: Math.atan2(HOUSE.y - 80 - 262, HOUSE.x - 118), power: 47, spin: 1, call: 'DRAW' };
    state.message = 'CRIMSON TO THROW — DRAW IT';
    state.submessage = 'Dotted line curls in · ring marks the resting stone';
  } else if (name === '3') {
    state.end = 7; state.scores = [5, 5]; state.hammer = 0; state.thrown = [7, 7]; state.turnTeam = 0;
    state.endScores = [[0, 2], [2, 0], [1, 0], [0, 1], [2, 0], [0, 2]];
    state.stones = [
      stone(1, HOUSE.x + 4, HOUSE.y - 8, 0.9),
      stone(0, HOUSE.x - 66, HOUSE.y + 48, 2.2),
      stone(1, HOUSE.x + 62, HOUSE.y + 58, 1.1),
      stone(0, 656, 200, 0.4),
      stone(1, HOUSE.x - 96, HOUSE.y - 70, 2.7),
      stone(0, HOUSE.x + 92, HOUSE.y - 30, 1.6),
    ];
    const delivered = stone(0, HOUSE.x - 24, HOUSE.y - 4, 0.2);
    delivered.vx = 430; delivered.vy = 18; delivered.spin = 1; delivered.moving = true;
    state.stones.push(delivered); state.delivered = delivered;
    state.phase = 'sliding'; state.sweeping = false; state.trail = trailTo(HOUSE.x - 58, HOUSE.y, -18);
    state.aim = { angle: 0, power: 74, spin: 1, call: 'TAKEOUT' };
    state.message = 'TAKEOUT! GRANITE ON GRANITE';
    state.submessage = 'Hit and roll · shooter stays for shot';
    state.sparks = Array.from({ length: 16 }, (_, i) => ({
      x: HOUSE.x - 10, y: HOUSE.y - 6,
      vx: Math.cos(i * 2.4) * (90 + i * 13), vy: Math.sin(i * 2.4) * (70 + i * 9), life: 1,
    }));
  } else if (name === '4') {
    state.end = 8; state.scores = [7, 5]; state.hammer = 0; state.thrown = [8, 8]; state.turnTeam = 0;
    state.endScores = [[0, 2], [2, 0], [1, 0], [0, 1], [2, 0], [0, 2], [0, 0], [2, 0]];
    state.stones = [
      stone(0, HOUSE.x + 6, HOUSE.y - 10, 0.6),
      stone(0, HOUSE.x - 34, HOUSE.y + 26, 2.3),
      stone(1, HOUSE.x + 52, HOUSE.y + 34, 1.3),
      stone(1, HOUSE.x - 78, HOUSE.y - 54, 0.1),
      stone(0, 664, 208, 1.8),
      stone(1, 648, 330, 2.9),
      stone(0, HOUSE.x + 86, HOUSE.y - 64, 0.9),
      stone(1, HOUSE.x - 14, HOUSE.y + 96, 2.0),
    ];
    state.phase = 'endScore'; state.sweeping = false; state.trail = trailTo(HOUSE.x - 30, HOUSE.y + 18, 14);
    state.aim = { angle: 0, power: 47, spin: 1, call: 'DRAW' };
    state.banner = 'CRIMSON SCORES 2';
    state.bannerSub = 'End 8 · hammer converted · final 7–5';
    state.message = 'MEASUREMENT CONFIRMS SHOT STONE';
    state.submessage = 'Two crimson stones beat the best azure';
  }
  return state;
}

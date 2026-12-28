// The CPU skip: it reads the house, tries candidate calls in simulation
// (draws, guards, takeouts, freezes), and plays the one that scores best.
import { HACK, HOUSE, STONE_R, clamp, dist, powerToSpeed } from './config.js';
import { counting, predictPath } from './physics.js';

function evaluate(finalStones, team, shooterLive) {
  const count = counting(finalStones.map((s) => ({ ...s, team: s.team === -1 ? team : s.team })));
  let score = 0;
  if (count.team === team) score += 34 + count.points * 22;
  else if (count.team >= 0) score -= 30 + count.points * 20;
  for (const s of finalStones) {
    if (!s.live) continue;
    const d = dist(s.x, s.y, HOUSE.x, HOUSE.y);
    const mine = s.team === team || s.team === -1;
    if (d < HOUSE.r12) score += mine ? (HOUSE.r12 - d) / 7 : -(HOUSE.r12 - d) / 6;
    else if (s.x > 548 && s.x < HOUSE.x && Math.abs(s.y - HOUSE.y) < 70) score += mine ? 5 : -4; // a guard
  }
  if (!shooterLive) score -= 7; // rolling through is wasteful
  return score;
}

// Returns {angle, power, spin, call} for the CPU's next delivery.
export function chooseShot(stones, team, difficulty, stonesLeft, hammerTeam) {
  const live = stones.filter((s) => s.live);
  const count = counting(live);
  const targets = [];
  const add = (x, y, call, powerBias = 0) => targets.push({ x, y, call, powerBias });
  add(HOUSE.x, HOUSE.y, 'DRAW TO THE BUTTON');
  add(HOUSE.x - 34, HOUSE.y - 30, 'DRAW, TOP FOUR-FOOT');
  add(HOUSE.x + 30, HOUSE.y + 36, 'DRAW, BACK OF THE HOUSE');
  add(HOUSE.x - 150, HOUSE.y, 'CENTRE GUARD', -6);
  add(HOUSE.x - 128, HOUSE.y - 58, 'CORNER GUARD', -6);
  add(HOUSE.x - 128, HOUSE.y + 58, 'CORNER GUARD', -6);
  for (const s of live) {
    if (s.team !== team && dist(s.x, s.y, HOUSE.x, HOUSE.y) < HOUSE.r12 + 30) {
      add(s.x, s.y, 'TAKEOUT', 16);
      add(s.x - STONE_R * 2 - 4, s.y, 'FREEZE', 2);
    }
    if (s.team !== team && s.x > 548 && s.x < HOUSE.x - 60) add(s.x, s.y, 'PEEL THE GUARD', 22);
  }
  if (count.team === team && count.points >= 2) add(HOUSE.x - 150, HOUSE.y, 'GUARD THE COUNT', -6);

  let best = null;
  for (const target of targets) {
    for (const spin of [1, -1]) {
      for (let aimOff = -72; aimOff <= 72; aimOff += 24) {
        const angle = Math.atan2(target.y + aimOff - spin * 30 - HACK.y, target.x - HACK.x);
        for (let power = 34; power <= 98; power += 5) {
          const p = power + target.powerBias;
          if (p < 20 || p > 100) continue;
          const sim = predictPath(live, HACK, angle, powerToSpeed(p), spin);
          const final = sim.final.map((s) => ({ ...s, team: s.team === -1 ? team : s.team }));
          let value = evaluate(final, team, sim.rest.live);
          // Prefer the named call when simulations are close, for variety.
          if (target.call.includes('TAKEOUT') && count.team !== team && count.team >= 0) value += 4;
          if (target.call.includes('GUARD') && count.team === team) value += 4;
          if (target.call.includes('TAKEOUT') && stonesLeft > 4 && count.points < 2) value -= 7;
          if (target.call.includes('DRAW') && stonesLeft > 5) value += 3;
          if (stonesLeft <= 1 && hammerTeam === team && count.team === team && count.points === 1) value -= 10; // chase two with hammer
          if (!best || value > best.value) best = { angle, power: p, spin, call: target.call, value };
        }
      }
    }
  }
  const err = () => (Math.random() * 2 - 1);
  best.angle += err() * difficulty.aimError;
  best.power = clamp(best.power + err() * difficulty.powerError, 16, 100);
  return best;
}

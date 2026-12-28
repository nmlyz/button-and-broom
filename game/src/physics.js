// Stone motion: ice friction, handle curl, granite collisions, sheet bounds.
import { HOUSE, LINES, PHYSICS, SHEET, STONE_R, clamp, dist } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 1, angle: 0, live: true, moving: false, guard: false, id: Math.random() };
}
export function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }
export function inHouse(s) { return dist(s.x, s.y, HOUSE.x, HOUSE.y) <= HOUSE.r12 + STONE_R; }
export function isGuard(s) { return s.live && s.x > LINES.hog && s.x < LINES.tee - STONE_R && !inHouse(s); }

// Advance every live stone by dt seconds. `sweeping` applies to the delivered
// stone only. Returns collision events [{a,b,strength}] for sound and sparks.
export function stepStones(stones, dt, delivered, sweeping) {
  const events = [];
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let n = 0; n < steps; n++) {
    for (const s of stones) {
      if (!s.live) continue;
      const sp = stoneSpeed(s);
      if (sp <= 0) { s.moving = false; continue; }
      s.moving = true;
      const ux = s.vx / sp, uy = s.vy / sp;
      const swept = sweeping && s === delivered;
      const friction = swept ? PHYSICS.sweptFriction : PHYSICS.friction;
      // Curl grows as the stone slows, the way a real handle bites late.
      const bite = clamp(240 / (sp + 90), 0.45, 1.7);
      const curl = (swept ? PHYSICS.sweptCurl : PHYSICS.curl) * bite * s.spin;
      s.vx += (-uy * curl - ux * friction) * h;
      s.vy += (ux * curl - uy * friction) * h;
      if (stoneSpeed(s) < PHYSICS.stopSpeed && sp < 26) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * (0.6 + sp / 300);
      if (s.x > LINES.back + STONE_R || s.y < SHEET.y + 4 || s.y > SHEET.y + SHEET.h - 4 || s.x < SHEET.x + 4) {
        s.live = false; s.vx = 0; s.vy = 0; s.moving = false; s.out = true;
      }
    }
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (!a.live || !b.live) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy), min = STONE_R * 2;
        if (d === 0 || d >= min) continue;
        const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const impulse = -(1 + PHYSICS.restitution) * rel / 2;
          a.vx -= impulse * nx; a.vy -= impulse * ny;
          b.vx += impulse * nx; b.vy += impulse * ny;
          a.moving = b.moving = true;
          events.push({ a, b, strength: Math.abs(rel), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        }
      }
    }
  }
  return events;
}

export function allResting(stones) { return stones.every((s) => !s.live || stoneSpeed(s) === 0); }

// Simulate a delivery without touching the real stones: the dotted line the
// skip sees, including the first collision and where the shooter ends up.
export function predictPath(stones, start, angle, speed, spin) {
  const ghost = stones.filter((s) => s.live).map((s) => ({ ...s, vx: 0, vy: 0, moving: false }));
  const shooter = makeStone(-1, start.x, start.y);
  shooter.vx = Math.cos(angle) * speed; shooter.vy = Math.sin(angle) * speed; shooter.spin = spin;
  const all = [...ghost, shooter];
  const points = [{ x: shooter.x, y: shooter.y }];
  let hit = null;
  for (let t = 0; t < 14 && shooter.live && stoneSpeed(shooter) > 0; t += 1 / 30) {
    const before = ghost.map((g) => stoneSpeed(g));
    stepStones(all, 1 / 30, shooter, false);
    if (!hit) {
      const idx = ghost.findIndex((g, i) => before[i] === 0 && stoneSpeed(g) > 0);
      if (idx >= 0) hit = { x: shooter.x, y: shooter.y, target: ghost[idx] };
    }
    if (points.length === 0 || dist(shooter.x, shooter.y, points[points.length - 1].x, points[points.length - 1].y) > 16) {
      points.push({ x: shooter.x, y: shooter.y });
    }
  }
  return { points, rest: { x: shooter.x, y: shooter.y, live: shooter.live }, hit, final: all };
}

// Who is counting right now, and by how much. Only stones touching the house.
export function counting(stones) {
  const inPlay = stones.filter((s) => s.live && inHouse(s))
    .map((s) => ({ s, d: dist(s.x, s.y, HOUSE.x, HOUSE.y) }))
    .sort((a, b) => a.d - b.d);
  if (!inPlay.length) return { team: -1, points: 0, shot: null, ranked: inPlay };
  const team = inPlay[0].s.team;
  let points = 0;
  for (const row of inPlay) { if (row.s.team === team) points++; else break; }
  return { team, points, shot: inPlay[0].s, ranked: inPlay };
}

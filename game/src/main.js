// Match flow: ends, hammer, turns, CPU deliveries, input and the game loop.
import { DIFFICULTIES, HACK, HOUSE, LINES, MODES, TEAMS, VIEW, WEIGHTS, clamp, powerToSpeed, seededRandom } from './config.js';
import { allResting, counting, isGuard, makeStone, predictPath, stepStones, stoneSpeed } from './physics.js';
import { chooseShot } from './ai.js';
import { RinkAudio } from './audio.js';
import { drawGame, panelButtons } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').remove();
const audio = new RinkAudio();
const pebbleRand = seededRandom(1962);
const pebbles = Array.from({ length: 900 }, () => ({
  x: 30 + pebbleRand() * 914, y: 74 + pebbleRand() * 376, r: 0.7 + pebbleRand() * 1.5,
}));

const state = {
  time: 0, phase: 'aim', stones: [], delivered: null, trail: [], sparks: [],
  scores: [0, 0], endScores: [], end: 1, endsTotal: 8, hammer: 0, turnTeam: 1,
  thrown: [0, 0], aim: { angle: 0, power: 47, spin: 1, call: 'DRAW' }, prediction: null,
  message: '', submessage: '', banner: '', bannerSub: '', sweeping: false,
  help: false, paused: false, soundOn: true, frozen: false,
  modeIdx: 0, diffIdx: 1, modeLabel: MODES[0].label, difficultyLabel: DIFFICULTIES[1].label,
  aiTimer: 0, settleTimer: 0, deliveryTime: 0, hogChecked: false, protectedSnapshot: [],
  practiceThrows: 0,
};

function isCpuTurn() { return MODES[state.modeIdx].id === 'match' && state.turnTeam === 1; }
function callForPower(power) {
  let best = WEIGHTS[0];
  for (const w of WEIGHTS) if (Math.abs(w.power - power) < Math.abs(best.power - power)) best = w;
  return power < 42 ? 'GUARD' : power < 58 ? 'DRAW' : power < 84 ? 'TAKEOUT' : 'PEEL';
}
function refreshPrediction() {
  state.aim.call = callForPower(state.aim.power);
  state.prediction = state.phase === 'aim'
    ? predictPath(state.stones, HACK, state.aim.angle, powerToSpeed(state.aim.power), state.aim.spin)
    : null;
}
function setTurnMessage() {
  const team = TEAMS[state.turnTeam];
  if (MODES[state.modeIdx].id === 'practice') {
    state.message = 'PRACTICE ICE — THROW FREELY';
    state.submessage = `${state.practiceThrows} stones thrown · R clears the sheet`;
  } else if (isCpuTurn()) {
    state.message = 'AZURE SKIP IS READING THE HOUSE';
    state.submessage = 'The CPU weighs draws, guards and takeouts';
  } else {
    state.message = `${team.name} TO THROW · STONE ${state.thrown[state.turnTeam] + 1}/8`;
    state.submessage = state.thrown[0] + state.thrown[1] === 15
      ? 'Last stone of the end — the hammer decides it'
      : 'Aim with the mouse, then throw and sweep';
  }
}
function startEnd() {
  state.stones = []; state.delivered = null; state.trail = []; state.sparks = [];
  state.thrown = [0, 0]; state.banner = ''; state.phase = 'aim';
  state.turnTeam = 1 - state.hammer;
  state.aim = { angle: Math.atan2(HOUSE.y - 80 - HACK.y, HOUSE.x - HACK.x), power: 47, spin: 1, call: 'DRAW' };
  setTurnMessage(); refreshPrediction();
  if (isCpuTurn()) state.aiTimer = 1.1;
}
function newMatch() {
  state.scores = [0, 0]; state.endScores = []; state.end = 1; state.hammer = Math.random() < 0.5 ? 0 : 1;
  state.practiceThrows = 0; state.help = false; state.paused = false;
  startEnd();
  state.submessage = `${TEAMS[state.hammer].name} won the coin toss and holds the hammer`;
}
function deliver(angle, power, spin, call) {
  if (state.phase !== 'aim') return;
  audio.ensure(); audio.release();
  const stone = makeStone(state.turnTeam, HACK.x, HACK.y);
  const speed = powerToSpeed(power);
  stone.vx = Math.cos(angle) * speed; stone.vy = Math.sin(angle) * speed; stone.spin = spin; stone.moving = true;
  state.protectedSnapshot = state.stones.filter((s) => isGuard(s) && s.team !== state.turnTeam)
    .map((s) => ({ stone: s, x: s.x, y: s.y }));
  state.stones.push(stone); state.delivered = stone; state.phase = 'sliding';
  state.trail = [{ x: HACK.x + 26, y: HACK.y }]; state.deliveryTime = 0; state.hogChecked = false;
  state.message = `${TEAMS[state.turnTeam].name} PLAYS ${call}`;
  state.submessage = 'Hold SPACE or the mouse to sweep — farther and straighter';
  state.prediction = null;
}
function finishDelivery() {
  const delivered = state.delivered;
  // Hog-line rule: a stone that never reaches the far hog line is removed,
  // unless it struck another stone on the way.
  if (delivered && delivered.live && delivered.x < LINES.hog && !delivered.touched) {
    delivered.live = false;
    state.message = 'SHORT OF THE HOG LINE — REMOVED';
  }
  // Free guard zone: among the first five stones, an opponent guard in the
  // zone cannot be removed; it is restored and the shooter comes off.
  const totalThrown = state.thrown[0] + state.thrown[1] + 1;
  if (totalThrown <= 5) {
    for (const snap of state.protectedSnapshot) {
      if (!snap.stone.live || Math.hypot(snap.stone.x - snap.x, snap.stone.y - snap.y) > 2) {
        if (!snap.stone.live) { snap.stone.live = true; snap.stone.x = snap.x; snap.stone.y = snap.y; snap.stone.vx = snap.stone.vy = 0; }
        if (delivered) delivered.live = false;
        state.message = 'FREE GUARD ZONE — GUARD RESTORED';
        state.submessage = 'Early guards cannot be removed; shooter comes off';
      }
    }
  }
  state.thrown[state.turnTeam]++;
  state.practiceThrows++;
  state.sweeping = false; audio.setSlide(0, false);
  if (MODES[state.modeIdx].id === 'practice') {
    state.phase = 'aim'; state.turnTeam = 1 - state.turnTeam; setTurnMessage(); refreshPrediction(); return;
  }
  if (state.thrown[0] + state.thrown[1] >= 16) { scoreEnd(); return; }
  state.turnTeam = 1 - state.turnTeam; state.phase = 'aim';
  setTurnMessage(); refreshPrediction();
  if (isCpuTurn()) state.aiTimer = 0.9;
}
function scoreEnd() {
  const count = counting(state.stones);
  const row = [0, 0];
  if (count.team >= 0) { row[count.team] = count.points; state.scores[count.team] += count.points; }
  state.endScores[state.end - 1] = row;
  state.phase = 'endScore'; state.settleTimer = 3.4;
  if (count.team < 0) {
    state.banner = 'BLANK END';
    state.bannerSub = `${TEAMS[state.hammer].name} keeps the hammer`;
  } else {
    state.banner = `${TEAMS[count.team].name} SCORES ${count.points}`;
    state.bannerSub = count.team === state.hammer ? 'Hammer converted — hammer passes over' : 'A steal against the hammer!';
    state.hammer = 1 - count.team;
    audio.score(count.points);
  }
  state.message = state.banner; state.submessage = state.bannerSub;
}
function advanceAfterEnd() {
  state.banner = '';
  const tied = state.scores[0] === state.scores[1];
  if (state.end >= state.endsTotal && !tied) {
    state.phase = 'matchOver';
    const winner = state.scores[0] > state.scores[1] ? 0 : 1;
    state.banner = `${TEAMS[winner].name} WINS ${state.scores[winner]}–${state.scores[1 - winner]}`;
    state.bannerSub = 'Club championship decided · NEW MATCH to play again';
    state.message = 'MATCH COMPLETE'; state.submessage = 'Press R or NEW MATCH for another game';
    audio.horn(); return;
  }
  state.end++;
  if (state.end > state.endsTotal) state.endsTotal = state.end; // extra end
  startEnd();
  if (state.end > 8) state.submessage = 'Extra end — next score wins the match';
}
function cpuThrow() {
  const left = 8 - state.thrown[1];
  const shot = chooseShot(state.stones, 1, DIFFICULTIES[state.diffIdx], left, state.hammer);
  state.aim = { angle: shot.angle, power: shot.power, spin: shot.spin, call: shot.call };
  deliver(shot.angle, shot.power, shot.spin, shot.call);
}

// ---- input ---------------------------------------------------------------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * VIEW.w / rect.width, y: (event.clientY - rect.top) * VIEW.h / rect.height };
}
let dragStart = null;
canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  if (state.phase === 'aim' && !isCpuTurn() && p.x < 952) {
    state.aim.angle = clamp(Math.atan2(p.y - HACK.y, Math.max(80, p.x - HACK.x)), -0.42, 0.42);
    refreshPrediction();
  }
  if (dragStart && state.phase === 'aim') {
    const pull = Math.hypot(p.x - dragStart.x, p.y - dragStart.y);
    state.aim.power = clamp(24 + pull / 3.2, 16, 100); refreshPrediction();
  }
});
canvas.addEventListener('pointerdown', (event) => {
  audio.ensure();
  const p = canvasPoint(event);
  for (const b of panelButtons(state)) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { pressButton(b.id); return; }
  }
  if (state.help) { state.help = false; return; }
  if (state.phase === 'sliding') state.sweeping = true;
  else if (state.phase === 'aim' && !isCpuTurn()) dragStart = p;
});
window.addEventListener('pointerup', () => {
  if (dragStart && state.phase === 'aim' && !isCpuTurn() && state.aim.power > 26) {
    deliver(state.aim.angle, state.aim.power, state.aim.spin, callForPower(state.aim.power));
  }
  dragStart = null; if (!keys.has(' ')) state.sweeping = false;
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (state.phase === 'aim') { state.aim.power = clamp(state.aim.power - Math.sign(event.deltaY) * 1.6, 16, 100); refreshPrediction(); }
}, { passive: false });

const keys = new Set();
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys.add(key); audio.ensure();
  if ([' ', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
  if (key === 'h') state.help = !state.help;
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'm') state.soundOn = audio.toggle();
  else if (key === 'r') newMatch();
  else if (state.phase === 'aim' && !isCpuTurn()) {
    if (key === 'a' || key === 'arrowleft') { state.aim.spin = -1; refreshPrediction(); }
    if (key === 'd' || key === 'arrowright') { state.aim.spin = 1; refreshPrediction(); }
    if (key === 'w' || key === 'arrowup') { state.aim.power = clamp(state.aim.power + 1.4, 16, 100); refreshPrediction(); }
    if (key === 's' || key === 'arrowdown') { state.aim.power = clamp(state.aim.power - 1.4, 16, 100); refreshPrediction(); }
    if (key === ' ' || key === 'enter') deliver(state.aim.angle, state.aim.power, state.aim.spin, callForPower(state.aim.power));
  } else if (state.phase === 'sliding' && key === ' ') state.sweeping = true;
});
window.addEventListener('keyup', (event) => {
  keys.delete(event.key.toLowerCase());
  if (event.key === ' ') state.sweeping = false;
});
function pressButton(id) {
  if (id.startsWith('weight:')) {
    const w = WEIGHTS.find((x) => 'weight:' + x.id === id);
    if (w && state.phase === 'aim') { state.aim.power = w.power; refreshPrediction(); }
  } else if (id === 'throw') {
    if (state.phase === 'aim' && !isCpuTurn()) deliver(state.aim.angle, state.aim.power, state.aim.spin, callForPower(state.aim.power));
    else if (state.phase === 'sliding') state.sweeping = !state.sweeping;
  } else if (id === 'mode') {
    state.modeIdx = (state.modeIdx + 1) % MODES.length; state.modeLabel = MODES[state.modeIdx].label; newMatch();
  } else if (id === 'difficulty') {
    state.diffIdx = (state.diffIdx + 1) % DIFFICULTIES.length; state.difficultyLabel = DIFFICULTIES[state.diffIdx].label;
  } else if (id === 'sound') state.soundOn = audio.toggle();
  else if (id === 'help') state.help = !state.help;
  else if (id === 'restart') newMatch();
}

// ---- loop ----------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!state.paused && !state.frozen) {
    state.time += dt;
    if (state.phase === 'aim' && isCpuTurn()) {
      state.aiTimer -= dt;
      if (state.aiTimer <= 0) cpuThrow();
    }
    if (state.phase === 'sliding') {
      state.deliveryTime += dt;
      const events = stepStones(state.stones, dt, state.delivered, state.sweeping);
      for (const e of events) {
        if (e.a === state.delivered || e.b === state.delivered) state.delivered.touched = true;
        audio.clack(e.strength);
        for (let i = 0; i < 7; i++) state.sparks.push({
          x: e.x, y: e.y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, life: 0.7,
        });
        if (e.strength > 240) state.message = 'TAKEOUT! GRANITE ON GRANITE';
      }
      const d = state.delivered;
      if (d && d.live && state.sweeping) {
        const sp = stoneSpeed(d) || 1;
        state.trail.push({ x: d.x + d.vx / sp * 34, y: d.y + d.vy / sp * 34 });
        if (state.trail.length > 130) state.trail.shift();
      }
      // CPU sweeps its own stone when it is running light or curling away.
      if (state.delivered && state.delivered.team === 1 && MODES[state.modeIdx].id === 'match') {
        state.sweeping = stoneSpeed(d) > 60 && d.x < 600;
      }
      audio.setSlide(d ? stoneSpeed(d) : 0, state.sweeping);
      if (allResting(state.stones) && state.deliveryTime > 0.4) finishDelivery();
    }
    if (state.phase === 'endScore') {
      state.settleTimer -= dt;
      if (state.settleTimer <= 0) advanceAfterEnd();
    }
    for (const p of state.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.6; }
    state.sparks = state.sparks.filter((p) => p.life > 0);
  }
  drawGame(ctx, state, pebbles);
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) document.body.classList.add('shot');
newMatch();
if (shot) { applyShot(state, shot); refreshPrediction(); }
window.__buttonAndBroom = state; // handy for play-testing in devtools
requestAnimationFrame(frame);

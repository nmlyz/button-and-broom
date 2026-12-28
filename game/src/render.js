// All drawing: the sheet from above, stones, brooms, scoreboard and panels.
import { HACK, HOUSE, LINES, SHEET, STONE_R, TEAMS, VIEW, WEIGHTS, clamp } from './config.js';
import { counting } from './physics.js';

export function panelButtons(state) {
  const x = 978, w = 268;
  const list = WEIGHTS.map((weight, i) => ({
    id: 'weight:' + weight.id, label: weight.label,
    x: x + (i % 2) * 136, y: 302 + Math.floor(i / 2) * 29, w: 132, h: 26,
    active: Math.abs(state.aim.power - weight.power) < 2,
  }));
  list.push({ id: 'throw', label: state.phase === 'aim' ? '▶  THROW  (SPACE)' : 'HOLD SPACE TO SWEEP', x, y: 362, w, h: 32, primary: true, active: state.sweeping });
  list.push({ id: 'mode', label: state.modeLabel, x, y: 400, w: 132, h: 22 });
  list.push({ id: 'difficulty', label: state.difficultyLabel, x: x + 136, y: 400, w: 132, h: 22 });
  list.push({ id: 'sound', label: state.soundOn ? 'SOUND ON' : 'SOUND OFF', x, y: 428, w: 84, h: 22 });
  list.push({ id: 'help', label: 'HOW TO PLAY', x: x + 92, y: 428, w: 92, h: 22 });
  list.push({ id: 'restart', label: 'NEW MATCH', x: x + 192, y: 428, w: 76, h: 22 });
  return list;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, value, x, y, size, color, align = 'left', weight = '700', font = 'system-ui,sans-serif') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function drawGame(ctx, state, pebbles) {
  drawBackdrop(ctx);
  drawTopBar(ctx, state);
  drawSheet(ctx, state, pebbles);
  drawTrail(ctx, state);
  if (state.phase === 'aim') drawAim(ctx, state);
  for (const stone of state.stones) if (stone.live) drawStone(ctx, stone, state);
  if (state.delivered && state.delivered.live && state.phase === 'sliding' && (state.sweeping || state.delivered.x < 700)) drawSweepers(ctx, state);
  drawSparks(ctx, state);
  drawEndStrip(ctx, state);
  drawPanel(ctx, state);
  if (state.banner) drawBanner(ctx, state);
  if (state.help) drawHelp(ctx);
  if (state.paused) drawBannerText(ctx, 'PAUSED', 'Press P to resume');
}

function drawBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#123a56'); g.addColorStop(1, '#071a2a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let i = 0; i < 26; i++) ctx.fillRect((i * 173) % VIEW.w, 0, 2, VIEW.h);
}

function drawTopBar(ctx, state) {
  text(ctx, 'BUTTON & BROOM', 26, 28, 27, '#ffffff', 'left', '800', "Georgia,serif");
  text(ctx, 'AURORA  vs  GRANITE  ·  CLUB CHAMPIONSHIP', 292, 29, 12, '#9fc7de', 'left', '700');
  const hammer = TEAMS[state.hammer];
  rr(ctx, 650, 10, 302, 38, 10); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill();
  text(ctx, `END ${state.end} OF ${state.endsTotal}`, 668, 29, 16, '#fff');
  ctx.fillStyle = hammer.main; ctx.beginPath(); ctx.arc(782, 29, 10, 0, 7); ctx.fill();
  text(ctx, `HAMMER: ${hammer.name}`, 798, 29, 14, '#ffe9a8');
  text(ctx, `${state.scores[0]} — ${state.scores[1]}`, 1248, 28, 26, '#fff', 'right', '800');
}

function drawSheet(ctx, state, pebbles) {
  // Arena boards with original rink-side boards.
  rr(ctx, SHEET.x - 8, SHEET.y - 8, SHEET.w + 16, SHEET.h + 16, 22);
  ctx.fillStyle = '#0d2c44'; ctx.fill(); ctx.strokeStyle = '#7fb6d9'; ctx.lineWidth = 2; ctx.stroke();
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#eef8fd'); ice.addColorStop(0.55, '#dceef8'); ice.addColorStop(1, '#cfe6f4');
  rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 16); ctx.fillStyle = ice; ctx.fill();
  ctx.save(); rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 16); ctx.clip();
  ctx.fillStyle = 'rgba(90,140,175,.16)';
  for (const p of pebbles) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  // Skate and broom sheen bands.
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + i * 0.012})`;
    ctx.beginPath(); ctx.ellipse(180 + i * 125, SHEET.y + 52 + (i % 3) * 135, 150, 24, -0.12, 0, 7); ctx.fill();
  }
  // House rings: 12, 8, 4 foot and the button.
  const rings = [[HOUSE.r12, '#2f7fc4'], [HOUSE.r8, '#f7fbfd'], [HOUSE.r4, '#d63a4b'], [HOUSE.button, '#f7fbfd']];
  for (const [r, color] of rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,90,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 3.5, 0, 7); ctx.fillStyle = '#173a55'; ctx.fill();
  // Lines.
  ctx.strokeStyle = 'rgba(23,70,105,.55)'; ctx.lineWidth = 2;
  line(ctx, SHEET.x + 12, LINES.centreY, SHEET.x + SHEET.w - 12, LINES.centreY);
  ctx.strokeStyle = '#d63a4b'; ctx.lineWidth = 5; line(ctx, LINES.hog, SHEET.y + 8, LINES.hog, SHEET.y + SHEET.h - 8);
  ctx.strokeStyle = 'rgba(23,70,105,.65)'; ctx.lineWidth = 2.5;
  line(ctx, LINES.tee, SHEET.y + 8, LINES.tee, SHEET.y + SHEET.h - 8);
  line(ctx, LINES.back, SHEET.y + 8, LINES.back, SHEET.y + SHEET.h - 8);
  text(ctx, 'HOG LINE', LINES.hog - 8, SHEET.y + 22, 11, '#b02a3a', 'right', '800');
  text(ctx, 'TEE LINE', LINES.tee + 8, SHEET.y + 22, 11, '#245b82', 'left', '800');
  text(ctx, 'BACK LINE', LINES.back - 8, SHEET.y + SHEET.h - 18, 11, '#245b82', 'right', '800');
  text(ctx, 'FREE GUARD ZONE', (LINES.hog + LINES.tee) / 2, SHEET.y + 22, 11, 'rgba(36,91,130,.75)', 'center', '800');
  // Hack.
  ctx.fillStyle = '#263746'; rr(ctx, HACK.x - 30, HACK.y - 22, 14, 44, 4); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(HACK.x - 30, HACK.y - 22, 14, 6); ctx.fillRect(HACK.x - 30, HACK.y + 16, 14, 6);
  text(ctx, 'HACK', HACK.x - 23, HACK.y + 38, 10, '#486b84', 'center', '800');
  // Rink boards lettering.
  text(ctx, 'NORTHLIGHT ICE  ·  PEBBLED SHEET No. 4  ·  EST. 1962', 300, SHEET.y + 20, 12, 'rgba(36,91,130,.62)', 'center', '800');
  text(ctx, 'SWEEP HARD · DRAW SOFT · HIT THE BUTTON', 505, SHEET.y + SHEET.h - 18, 12, 'rgba(36,91,130,.5)', 'center', '800');
  ctx.restore();
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

function drawTrail(ctx, state) {
  if (state.trail.length < 2) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    state.trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = pass ? 'rgba(255,255,255,.75)' : 'rgba(110,180,225,.4)';
    ctx.lineWidth = pass ? 9 : 20; ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(70,130,175,.28)'; ctx.lineWidth = 1.4;
  state.trail.forEach((p, i) => {
    if (i % 6) return;
    line(ctx, p.x - 9, p.y - 7, p.x + 9, p.y + 7);
    line(ctx, p.x - 9, p.y + 7, p.x + 9, p.y - 7);
  });
  ctx.restore();
}

function drawAim(ctx, state) {
  const pred = state.prediction;
  if (!pred) return;
  ctx.save();
  ctx.fillStyle = TEAMS[state.turnTeam].main;
  pred.points.forEach((p, i) => {
    if (i % 2) return;
    ctx.globalAlpha = 0.28 + 0.6 * (i / Math.max(1, pred.points.length));
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
  // Skip's broom at the called line and a ring where the stone should rest.
  const aimX = HACK.x + Math.cos(state.aim.angle) * 430, aimY = HACK.y + Math.sin(state.aim.angle) * 430;
  ctx.strokeStyle = '#173a55'; ctx.lineWidth = 4; line(ctx, aimX - 14, aimY + 22, aimX + 8, aimY - 12);
  ctx.fillStyle = '#f2c14e'; rr(ctx, aimX - 17, aimY + 18, 34, 9, 3); ctx.fill();
  ctx.strokeStyle = TEAMS[state.turnTeam].main; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(pred.rest.x, pred.rest.y, STONE_R + 5, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, 'CALLED LINE', aimX, aimY + 42, 10, '#245b82', 'center', '800');
  ctx.restore();
}

export function drawStone(ctx, s, state) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 5, STONE_R, STONE_R * 0.82, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,50,75,.28)'; ctx.fill();
  const g = ctx.createRadialGradient(s.x - 5, s.y - 6, 2, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#fdfefe'); g.addColorStop(0.45, '#c9d4da'); g.addColorStop(1, '#778894');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#53646f'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 3.4, 0, 7); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Granite speckle, fixed per stone.
  ctx.fillStyle = 'rgba(60,80,95,.5)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.399 + s.team * 1.7, r = 4 + (i % 4) * 2.1;
    ctx.fillRect(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, 1.5, 1.5);
  }
  const team = TEAMS[s.team];
  ctx.translate(s.x, s.y); ctx.rotate(s.angle || 0);
  ctx.fillStyle = team.dark; rr(ctx, -8, -4.5, 16, 9, 4); ctx.fill();
  ctx.fillStyle = team.main; rr(ctx, -8, -4.5, 16, 5.5, 3); ctx.fill();
  ctx.fillStyle = team.light; rr(ctx, -6, -3.6, 9, 2, 1); ctx.fill();
  ctx.restore();
  const count = counting(state.stones);
  if (count.shot === s) {
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 5 + Math.sin(state.time * 4) * 1.2, 0, 7); ctx.stroke();
    text(ctx, 'SHOT', s.x, s.y - STONE_R - 13, 10, '#8a5b00', 'center', '900');
  }
}

function drawSweepers(ctx, state) {
  const s = state.delivered;
  const speed = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / speed, uy = s.vy / speed;
  const brushX = s.x + ux * 34, brushY = s.y + uy * 34;
  const wiggle = state.sweeping ? Math.sin(state.time * 34) * 9 : 0;
  for (const side of [-1, 1]) {
    const px = brushX - uy * side * 38, py = brushY + ux * side * 38;
    const bx = brushX - uy * wiggle * side, by = brushY + ux * wiggle * side;
    ctx.strokeStyle = '#173a55'; ctx.lineWidth = 4; line(ctx, px, py, bx, by);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = '#f2c14e'; rr(ctx, -5, -17, 10, 34, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,0,.7)'; ctx.lineWidth = 1;
    for (let i = -14; i <= 14; i += 4) line(ctx, 5, i, 11, i);
    ctx.restore();
    // Sweeper from above: shoulders, head, team jacket.
    ctx.beginPath(); ctx.ellipse(px, py, 13, 9, Math.atan2(uy, ux), 0, 7);
    ctx.fillStyle = TEAMS[s.team].main; ctx.fill(); ctx.strokeStyle = TEAMS[s.team].dark; ctx.stroke();
    ctx.beginPath(); ctx.arc(px - ux * 4, py - uy * 4, 6.5, 0, 7); ctx.fillStyle = '#f0c8a0'; ctx.fill();
    ctx.beginPath(); ctx.arc(px - ux * 5, py - uy * 5, 6.5, Math.PI * 0.8, Math.PI * 1.9); ctx.fillStyle = '#263746'; ctx.fill();
  }
  if (state.sweeping) {
    text(ctx, 'SWEEP!', brushX, brushY - 46, 22, '#c6283d', 'center', '900');
    ctx.strokeStyle = 'rgba(198,40,61,.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(brushX, brushY, 24 + i * 9 + (state.time * 30 + i * 7) % 8, -0.7, 0.7); ctx.stroke(); }
  }
}

function drawSparks(ctx, state) {
  for (const p of state.sparks) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
    line(ctx, p.x, p.y, p.x + p.vx * 0.05, p.y + p.vy * 0.05);
  }
  ctx.globalAlpha = 1;
}

function drawEndStrip(ctx, state) {
  const x = 34, y = 424, cell = 34;
  rr(ctx, x - 6, y - 13, cell * state.endsTotal + 92, 30, 8);
  ctx.fillStyle = 'rgba(10,38,60,.82)'; ctx.fill();
  text(ctx, 'END', x + 8, y + 2, 10, '#9fc7de', 'left', '800');
  for (let i = 0; i < state.endsTotal; i++) {
    const cx = x + 48 + i * cell;
    text(ctx, String(i + 1), cx, y - 5, 9, '#9fc7de', 'center', '700');
    const row = state.endScores[i];
    text(ctx, row ? `${row[0]}–${row[1]}` : '·', cx, y + 8, 11, i + 1 === state.end ? '#ffe9a8' : '#fff', 'center', '800');
  }
}

function drawPanel(ctx, state) {
  const x = 966, y = 66, w = 292, h = 392;
  rr(ctx, x, y, w, h, 18); ctx.fillStyle = 'rgba(8,30,48,.96)'; ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,245,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'SCOREBOARD', x + 18, y + 24, 13, '#9fc7de', 'left', '900');
  text(ctx, `END ${state.end}/${state.endsTotal}`, x + w - 18, y + 24, 13, '#ffe9a8', 'right', '900');
  TEAMS.forEach((team, i) => {
    const by = y + 40 + i * 46;
    rr(ctx, x + 14, by, w - 28, 42, 11);
    ctx.fillStyle = state.turnTeam === i && state.phase !== 'matchOver' ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)'; ctx.fill();
    ctx.fillStyle = team.main; ctx.beginPath(); ctx.arc(x + 38, by + 23, 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; rr(ctx, x + 30, by + 19, 16, 7, 3); ctx.fill();
    text(ctx, team.name, x + 60, by + 16, 16, '#fff', 'left', '900');
    text(ctx, team.club, x + 60, by + 33, 10, '#9fc7de', 'left', '600');
    if (state.hammer === i) text(ctx, '⚒ HAMMER', x + 168, by + 16, 11, '#ffe9a8', 'left', '900');
    text(ctx, String(state.scores[i]), x + w - 24, by + 24, 30, '#fff', 'right', '900');
    // Stones still to throw.
    for (let n = 0; n < 8; n++) {
      ctx.beginPath(); ctx.arc(x + 168 + n * 12, by + 34, 4.2, 0, 7);
      ctx.fillStyle = n < 8 - state.thrown[i] ? team.light : 'rgba(255,255,255,.16)'; ctx.fill();
    }
  });
  const count = counting(state.stones);
  const countText = count.team < 0 ? 'HOUSE IS EMPTY — DRAW FOR SHOT' :
    `${TEAMS[count.team].name} COUNTING ${count.points} · SHOT IN GOLD`;
  text(ctx, countText, x + w / 2, y + 138, 11.5, '#ffe9a8', 'center', '900');
  text(ctx, state.message, x + w / 2, y + 158, 14, '#ffffff', 'center', '800');
  text(ctx, state.submessage, x + w / 2, y + 176, 11, '#b9d6e8', 'center', '600');
  // Weight meter with named zones.
  const mx = x + 18, mw = w - 36, my = y + 202;
  text(ctx, `WEIGHT ${Math.round(state.aim.power)}`, mx, my - 12, 11, '#9fc7de', 'left', '900');
  text(ctx, state.aim.call, mx + mw, my - 12, 11, '#ffe9a8', 'right', '900');
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#3d9be9'); grad.addColorStop(0.5, '#57c785'); grad.addColorStop(0.78, '#f2c14e'); grad.addColorStop(1, '#d63a4b');
  rr(ctx, mx, my, mw, 13, 6); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
  rr(ctx, mx, my, mw * clamp(state.aim.power, 0, 100) / 100, 13, 6); ctx.fillStyle = grad; ctx.fill();
  WEIGHTS.forEach((weight) => {
    const tx = mx + mw * weight.power / 100;
    ctx.fillStyle = '#fff'; ctx.fillRect(tx - 1, my - 3, 2, 19);
  });
  // Curl selector.
  const cy = y + 230;
  text(ctx, 'HANDLE', mx, cy, 11, '#9fc7de', 'left', '900');
  text(ctx, state.aim.spin > 0 ? 'IN-TURN  ↷  curls right' : 'OUT-TURN  ↶  curls left', mx + mw, cy, 12, '#fff', 'right', '800');
  for (const b of panelButtons(state)) {
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fillStyle = b.primary ? (state.sweeping ? '#d63a4b' : '#1d7a4f') : b.active ? '#f2c14e' : 'rgba(255,255,255,.1)';
    ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5, b.primary ? 14 : 11, b.active && !b.primary ? '#173a55' : '#fff', 'center', '900');
  }
  text(ctx, 'Mouse aim · W/S weight · A/D handle · H help', x + w / 2, y + h - 8, 9.5, '#7fa8c2', 'center', '600');
}

function drawBanner(ctx, state) { drawBannerText(ctx, state.banner, state.bannerSub || ''); }
function drawBannerText(ctx, title, sub) {
  rr(ctx, 250, 196, 470, 104, 18); ctx.fillStyle = 'rgba(7,28,45,.9)'; ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, title, 485, 232, 34, '#ffffff', 'center', '900', "Georgia,serif");
  text(ctx, sub, 485, 272, 15, '#ffe9a8', 'center', '700');
}

function drawHelp(ctx) {
  rr(ctx, 92, 92, 790, 340, 20); ctx.fillStyle = 'rgba(6,26,42,.96)'; ctx.fill();
  ctx.strokeStyle = '#7fb6d9'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'HOW TO PLAY BUTTON & BROOM', 487, 126, 26, '#fff', 'center', '900', "Georgia,serif");
  const rows = [
    ['AIM', 'Move the mouse to set the skip’s broom. Dots show the curling line.'],
    ['WEIGHT', 'W/S or the mouse wheel. GUARD stops short, DRAW reaches the house, TAKEOUT hits.'],
    ['HANDLE', 'A/D chooses in-turn or out-turn. The stone curls late as it slows.'],
    ['THROW', 'Space, Enter, the THROW button, or drag back from the hack and release.'],
    ['SWEEP', 'Hold Space or the mouse while it slides. Brooms make it run farther and straighter.'],
    ['SCORE', 'Only the team closest to the button scores — one per stone beating the best rival.'],
    ['HAMMER', 'Last stone of the end. Score and the hammer passes; blank the end and you keep it.'],
    ['RULES', 'Stones short of the hog line or past the back line are removed. Early guards are protected.'],
  ];
  rows.forEach((row, i) => {
    const y = 164 + i * 31;
    text(ctx, row[0], 132, y, 13, '#ffe9a8', 'left', '900');
    text(ctx, row[1], 228, y, 13.5, '#eaf6ff', 'left', '600');
  });
  text(ctx, 'Press H or click HOW TO PLAY to close · P pause · M sound · R new match', 487, 414, 12, '#9fc7de', 'center', '700');
}

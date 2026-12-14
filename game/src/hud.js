// Everything the player reads: the clock and the goal, the tension gauge
// that keeps lines alive, the catch card, the shop, and the day's log.
// Panels stay at the edges; the water keeps the middle.

import { VIEW, GEAR, DAY, clockLabel, creelCap, creelValue, spotOf, rodOf, lineOf } from './world.js';
import { SPECIES } from './species.js';
import { drawFish, fishLengthPx } from './fishart.js';
import { sellCreel } from './angler.js';
import { sfx } from './audio.js';

const W = VIEW.w;
const H = VIEW.h;
const INK = '#f4ecd8';
const PANEL = 'rgba(18,24,42,0.88)';
const GOLD = '#ffd98a';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(255,217,138,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 16, color = INK, align = 'left', weight = 600, font = 'Georgia, serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

function coin(ctx, x, y, r = 9) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8a5c14';
  ctx.font = `900 ${r + 3}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('c', x, y + r * 0.42);
  ctx.textAlign = 'left';
}

const buttons = []; // rebuilt every frame: {x,y,w,h,action}
function button(ctx, x, y, w, h, label, action, { fill = 'rgba(255,217,138,0.14)', color = INK, size = 15 } = {}) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + size * 0.36, { size, color, align: 'center', weight: 700 });
  buttons.push({ x, y, w, h, action });
}

export function hudClick(g, x, y) {
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      runAction(g, b.action);
      return true;
    }
  }
  return false;
}

function runAction(g, action) {
  if (action === 'shop') { g.panel = g.panel === 'shop' ? null : 'shop'; sfx.step(); }
  else if (action === 'log') { g.panel = g.panel === 'log' ? null : 'log'; sfx.step(); }
  else if (action === 'close') { g.panel = null; }
  else if (action === 'sell') {
    const got = sellCreel(g);
    if (got > 0) g.message = `Sold the creel for ${got} coins.`, g.messageUntil = g.time + 2.6;
  } else if (action.startsWith('buy:')) {
    const track = action.slice(4);
    const next = GEAR[track].tiers[g.gear[track] + 1];
    if (!next) return;
    if (g.coins >= next.price) {
      g.coins -= next.price;
      g.gear[track]++;
      sfx.buy();
      g.message = `${next.name} — yours. ${next.note}`;
      g.messageUntil = g.time + 3;
    } else {
      sfx.denied();
      g.message = `That is ${next.price} coins. The bay is hiring, though.`;
      g.messageUntil = g.time + 2.6;
    }
  }
}

function drawTopBar(ctx, g) {
  panel(ctx, 16, 14, 430, 64, 12);
  text(ctx, 'DUSKLINE', 34, 42, { size: 24, color: GOLD, weight: 900 });
  text(ctx, `${clockLabel(g.hour)}  ·  ${spotOf(g).name}`, 34, 66, { size: 15, color: '#cfd8e8' });
  // Goal progress: what the day must be worth before the ferry horn.
  const worth = g.earnedToday + creelValue(g);
  const frac = Math.min(1, worth / DAY.goalCoins);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(252, 30, 176, 12, 6); ctx.fill();
  ctx.fillStyle = frac >= 1 ? '#8fe388' : GOLD;
  ctx.beginPath(); ctx.roundRect(252, 30, 176 * frac, 12, 6); ctx.fill();
  text(ctx, `day's worth ${worth} / ${DAY.goalCoins}`, 252, 62, { size: 13.5, color: '#cfd8e8' });

  panel(ctx, W - 446, 14, 430, 64, 12);
  coin(ctx, W - 416, 38, 10);
  text(ctx, `${g.coins}`, W - 398, 46, { size: 21, weight: 800 });
  text(ctx, `creel ${g.creel.length}/${creelCap(g)}  ·  ${creelValue(g)}c unsold`, W - 398, 68, { size: 13.5, color: '#cfd8e8' });
  button(ctx, W - 248, 26, 104, 40, 'Shop  [B]', 'shop');
  button(ctx, W - 132, 26, 104, 40, 'Log  [L]', 'log');
}

function hintFor(g) {
  if (g.panel === 'shop') return 'Click to buy or sell · B or Esc to close';
  if (g.panel === 'log') return 'The day so far · L or Esc to close';
  switch (g.phase) {
    case 'title': return 'SPACE or click — start the evening';
    case 'idle': return 'Hold SPACE / mouse to charge a cast · A/D change spot · B shop · L log';
    case 'charging': return 'Release in the gold to land on the seam — mind the wind';
    case 'flying': return '…';
    case 'waiting': return 'Tap to jig the lure up · let it sink for the deep ones · strike only on the plunge';
    case 'bite': return 'NOW — strike!';
    case 'fight': return 'Hold to reel · release when it surges · lean A/D with its run';
    case 'landed': return 'SPACE / click — back to the water';
    case 'dayend': return 'SPACE — keep fishing into the night · R — a new evening';
    default: return '';
  }
}

function drawHint(ctx, g) {
  const hint = hintFor(g);
  if (!hint) return;
  ctx.font = '600 16px Georgia, serif';
  const w = ctx.measureText(hint).width + 36;
  panel(ctx, (W - w) / 2, H - 48, w, 34, 17);
  text(ctx, hint, W / 2, H - 26, { size: 16, align: 'center' });
  if (g.message && g.time < g.messageUntil) {
    ctx.font = 'italic 600 19px Georgia, serif';
    const mw = ctx.measureText(g.message).width + 40;
    panel(ctx, (W - mw) / 2, 92, mw, 38, 19);
    text(ctx, g.message, W / 2, 117, { size: 19, align: 'center', color: GOLD });
  }
}

function drawWind(ctx, g) {
  if ((g.phase !== 'idle' && g.phase !== 'charging') || g.panel) return;
  const x = g.anglerX + 210;
  const y = 150;
  const dir = g.wind >= 0 ? 1 : -1;
  const strength = Math.abs(g.wind);
  ctx.strokeStyle = 'rgba(244,236,216,0.85)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const yy = y + i * 13;
    const len = 26 + strength * 54 - i * 8;
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.quadraticCurveTo(x + dir * len * 0.6, yy - 4, x + dir * len, yy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dir * len, yy);
    ctx.lineTo(x + dir * (len - 8), yy - 5);
    ctx.moveTo(x + dir * len, yy);
    ctx.lineTo(x + dir * (len - 8), yy + 5);
    ctx.stroke();
  }
  text(ctx, strength < 0.18 ? 'calm' : strength < 0.55 ? 'breeze' : 'gusting', x + 6, y - 12, { size: 13.5, color: 'rgba(244,236,216,0.9)' });
}

function drawPower(ctx, g) {
  if (g.phase !== 'charging' || !g.cast) return;
  const x = g.anglerX - 30;
  const y = 196;
  const w = 300;
  const h = 20;
  panel(ctx, x - 14, y - 36, w + 28, 74, 12);
  text(ctx, 'CAST', x, y - 14, { size: 14, color: GOLD, weight: 800 });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  // The gold seam: release here for the sweet cast.
  ctx.fillStyle = 'rgba(255,210,62,0.55)';
  ctx.fillRect(x + w * 0.72, y, w * 0.18, h);
  const p = g.cast.power;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7ec8a8');
  grad.addColorStop(0.72, '#ffd23e');
  grad.addColorStop(1, '#ff7a5c');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * p), h, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * p - 2, y - 4, 4, h + 8);
}

function drawFightGauges(ctx, g) {
  if (g.phase !== 'fight' || !g.cast) return;
  const c = g.cast;
  const cap = rodOf(g).tensionCap * lineOf(g).strength;
  const w = 520;
  const x = (W - w) / 2;
  const y = H - 118;
  panel(ctx, x - 18, y - 44, w + 36, 104, 14);
  text(ctx, `${c.fish.sp.name}  ·  ${c.dist.toFixed(1)} m of line out`, x, y - 18, { size: 17, weight: 800, color: GOLD });
  const surgeLabel = c.surge === 2 ? 'SURGING — give line!' : c.surge === 1 ? 'it winds up…' : c.stamina <= 0.02 ? 'spent — reel it home' : 'resting — reel!';
  text(ctx, surgeLabel, x + w, y - 18, {
    size: 16, align: 'right', weight: 800,
    color: c.surge === 2 ? '#ff9a7a' : c.surge === 1 ? '#ffd23e' : '#8fe388',
  });
  // Tension bar, scaled so the snap cap sits at the red edge.
  const scale = 1.9;
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 18, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5ec86e');
  grad.addColorStop(0.45, '#ffd23e');
  grad.addColorStop(0.75, '#ff9a3e');
  grad.addColorStop(1, '#ff4a3e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(12, w * Math.min(1, c.tension / scale)), 18, 9); ctx.fill();
  const capX = x + w * Math.min(1, cap / scale);
  ctx.fillStyle = '#fff';
  ctx.fillRect(capX - 2, y - 5, 4, 28);
  text(ctx, 'snap', capX, y - 10, { size: 12.5, align: 'center', color: '#ffb0a0', weight: 800 });
  text(ctx, 'LINE TENSION', x, y + 36, { size: 12.5, color: '#cfd8e8', weight: 800 });
  // Fish stamina: what is left of its argument.
  const sx = x + 190;
  const sw = w - 190;
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.roundRect(sx, y + 26, sw, 9, 5); ctx.fill();
  ctx.fillStyle = '#6fb8d8';
  ctx.beginPath(); ctx.roundRect(sx, y + 26, Math.max(6, sw * (c.stamina / c.staminaMax)), 9, 5); ctx.fill();
  text(ctx, 'its strength', sx - 10, y + 36, { size: 12.5, align: 'right', color: '#a8cfe0' });
}

function stars(ctx, x, y, n, size = 17) {
  ctx.font = `${size}px Georgia, serif`;
  ctx.textAlign = 'left';
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < n ? '#ffd23e' : 'rgba(255,255,255,0.22)';
    ctx.fillText('★', x + i * (size + 3), y);
  }
}

function drawCatchCard(ctx, g) {
  if (g.phase !== 'landed' || !g.lastCatch) return;
  const c = g.lastCatch;
  const sp = c.species;
  const w = 560;
  const h = 356;
  const x = (W - w) / 2;
  const y = 128;
  // Parchment card, slightly askew, like it was pinned to the pier post.
  ctx.save();
  ctx.translate(W / 2, y + h / 2);
  ctx.rotate(-0.012);
  ctx.translate(-W / 2, -(y + h / 2));
  ctx.fillStyle = '#f7ecd2';
  ctx.strokeStyle = '#b89a5e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(184,154,94,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 10, w - 20, h - 20, 12);
  ctx.stroke();

  text(ctx, 'LANDED', x + 34, y + 48, { size: 15, color: '#8a6a3e', weight: 900 });
  stars(ctx, x + w - 150, y + 48, sp.rarity, 19);
  // The fish itself, big enough to brag about.
  const len = Math.min(360, fishLengthPx(sp, c.sizeT) * 1.9);
  drawFish(ctx, sp, W / 2, y + 138, len, 1, g.time * 5, 1);
  text(ctx, sp.name, W / 2, y + 228, { size: 36, color: '#33302a', align: 'center', weight: 900 });
  text(ctx, sp.latin, W / 2, y + 254, { size: 16, color: '#8a7a5a', align: 'center', weight: 400 });
  const stats = `${c.weightKg.toFixed(2)} kg   ·   ${Math.round(c.lengthCm)} cm   ·   worth ${c.value} coins`;
  text(ctx, stats, W / 2, y + 284, { size: 20, color: '#4a4232', align: 'center', weight: 800 });
  text(ctx, `“${sp.blurb}”`, W / 2, y + 312, { size: 15.5, color: '#7a6a4e', align: 'center', weight: 400 });
  if (c.isNew || c.isBest || c.trophy) {
    const stamp = c.isNew ? 'NEW SPECIES!' : c.trophy ? 'TROPHY!' : 'PERSONAL BEST!';
    ctx.save();
    ctx.translate(x + w - 118, y + 96);
    ctx.rotate(0.16);
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-86, -24, 172, 40, 8);
    ctx.stroke();
    text(ctx, stamp, 0, 5, { size: 19, color: '#c0392b', align: 'center', weight: 900 });
    ctx.restore();
  }
  text(ctx, `creel ${g.creel.length}/${creelCap(g)} · day's worth ${g.earnedToday + creelValue(g)} / ${DAY.goalCoins}`,
    W / 2, y + h - 18, { size: 14.5, color: '#8a7a5a', align: 'center' });
  ctx.restore();
}

function drawShop(ctx, g) {
  if (g.panel !== 'shop') return;
  const w = 520;
  const x = W - w - 24;
  const y = 96;
  const h = 560;
  panel(ctx, x, y, w, h, 16);
  text(ctx, 'The Tackle Shed', x + 28, y + 46, { size: 27, color: GOLD, weight: 900 });
  text(ctx, 'Old Mara sells what the bay respects.', x + 28, y + 72, { size: 14.5, color: '#cfd8e8', weight: 400 });
  coin(ctx, x + w - 128, y + 38, 10);
  text(ctx, `${g.coins}`, x + w - 110, y + 46, { size: 21, weight: 800 });
  button(ctx, x + w - 52, y + 18, 34, 34, '✕', 'close', { size: 16 });

  let rowY = y + 96;
  for (const [track, def] of Object.entries(GEAR)) {
    const owned = def.tiers[g.gear[track]];
    const next = def.tiers[g.gear[track] + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(x + 20, rowY, w - 40, 86, 10);
    ctx.fill();
    text(ctx, def.label.toUpperCase(), x + 38, rowY + 26, { size: 13, color: GOLD, weight: 900 });
    text(ctx, owned.name, x + 38, rowY + 52, { size: 19, weight: 800 });
    text(ctx, owned.note, x + 38, rowY + 74, { size: 13.5, color: '#aebad0', weight: 400 });
    // Tier pips.
    for (let i = 0; i < def.tiers.length; i++) {
      ctx.fillStyle = i <= g.gear[track] ? GOLD : 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(x + w - 196 + i * 18, rowY + 24, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (next) {
      const afford = g.coins >= next.price;
      button(ctx, x + w - 196, rowY + 38, 158, 38,
        `${next.name.split(' ').slice(-2).join(' ')} · ${next.price}c`,
        `buy:${track}`,
        { size: 13.5, color: afford ? '#1c2440' : '#8a94a8', fill: afford ? GOLD : 'rgba(255,255,255,0.08)' });
    } else {
      text(ctx, 'best there is', x + w - 196, rowY + 62, { size: 14, color: '#8fe388' });
    }
    rowY += 98;
  }

  const sellY = y + h - 66;
  if (g.creel.length > 0) {
    button(ctx, x + 20, sellY, w - 40, 46,
      `Sell the creel — ${g.creel.length} fish for ${creelValue(g)} coins`, 'sell',
      { size: 17, color: '#1c2440', fill: '#8fe388' });
  } else {
    text(ctx, 'Creel is empty. The fish are not going to catch themselves.', x + w / 2, sellY + 30,
      { size: 15, color: '#aebad0', align: 'center', weight: 400 });
  }
}

function drawLog(ctx, g) {
  if (g.panel !== 'log') return;
  const w = 560;
  const x = 24;
  const y = 96;
  const h = 560;
  panel(ctx, x, y, w, h, 16);
  text(ctx, 'The Day\u2019s Log', x + 28, y + 46, { size: 27, color: GOLD, weight: 900 });
  text(ctx, `${clockLabel(g.hour)} on the pier · goal ${DAY.goalCoins} coins by ${clockLabel(DAY.endHour)}`,
    x + 28, y + 72, { size: 14.5, color: '#cfd8e8', weight: 400 });
  button(ctx, x + w - 52, y + 18, 34, 34, '✕', 'close', { size: 16 });

  const worth = g.earnedToday + creelValue(g);
  const stats = [
    ['Casts', g.casts], ['Hooked', g.hooked], ['Landed', g.log.length],
    ['Lines snapped', g.snapped], ['Earned', `${g.earnedToday}c`],
    ['Day\u2019s worth', `${worth} / ${DAY.goalCoins}c`],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const sx = x + 28 + col * 176;
    const sy = y + 104 + row * 58;
    text(ctx, String(value), sx, sy + 22, { size: 24, weight: 900, color: INK });
    text(ctx, label, sx, sy + 42, { size: 13, color: '#aebad0' });
  });

  text(ctx, 'SPECIES OF THE BAY', x + 28, y + 248, { size: 13, color: GOLD, weight: 900 });
  let rowY = y + 262;
  for (const sp of SPECIES) {
    const best = g.best[sp.id];
    const caught = g.log.filter((c) => c.species.id === sp.id).length;
    drawFish(ctx, sp, x + 66, rowY + 14, 64, 1, g.time * 4 + rowY, best ? 1 : 0.28);
    text(ctx, best ? sp.name : '???', x + 116, rowY + 12, { size: 16.5, weight: 800, color: best ? INK : '#7a8698' });
    text(ctx, best
      ? `${caught} caught · best ${best.toFixed(2)} kg · ${sp.spots.join(' / ')} · ${Math.floor(sp.hours[0])}:00–${Math.floor(sp.hours[1])}:00`
      : 'not yet. The bay keeps some secrets.',
      x + 116, rowY + 32, { size: 13, color: '#aebad0', weight: 400 });
    stars(ctx, x + w - 128, rowY + 20, sp.rarity, 14);
    rowY += 42;
  }
}

function drawTitle(ctx, g) {
  if (g.phase !== 'title') return;
  ctx.fillStyle = 'rgba(10,14,30,0.42)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'DUSKLINE', W / 2, 196, { size: 96, color: GOLD, align: 'center', weight: 900 });
  text(ctx, 'one evening on the pier', W / 2, 240, { size: 27, color: INK, align: 'center', weight: 400 });
  const lines = [
    'Hold to charge a cast. Release in the gold.',
    'Tap to jig. Strike only when the bobber plunges.',
    'Reel when it rests. Give line when it surges. Lean with its run.',
    `Earn ${DAY.goalCoins} coins before the ferry horn at ${clockLabel(DAY.endHour)}.`,
  ];
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, 312 + i * 36, { size: 20, color: '#e8e2ce', align: 'center' });
  });
  const pulse = 0.75 + Math.sin(g.time * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, '— press SPACE to fish —', W / 2, 510, { size: 24, color: GOLD, align: 'center', weight: 900 });
  ctx.globalAlpha = 1;
  text(ctx, 'A/D spots · B shop · L log · M sound', W / 2, 552, { size: 15.5, color: '#aebad0', align: 'center' });
}

function drawDayEnd(ctx, g) {
  if (g.phase !== 'dayend') return;
  ctx.fillStyle = 'rgba(8,10,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = 620;
  const h = 430;
  const x = (W - w) / 2;
  const y = 130;
  panel(ctx, x, y, w, h, 18);
  text(ctx, 'The ferry horn sounds.', W / 2, y + 66, { size: 34, color: GOLD, align: 'center', weight: 900 });
  const worth = g.earnedToday + creelValue(g);
  text(ctx, g.goalMet
    ? `The day was worth ${worth} coins. Mara owes you a story and a stool.`
    : `The day was worth ${worth} of ${DAY.goalCoins} coins. The bay wins this one.`,
    W / 2, y + 104, { size: 18, align: 'center' });
  const rows = [
    ['Fish landed', g.log.length],
    ['Species found', `${Object.keys(g.best).length} of ${SPECIES.length}`],
    ['Lines snapped', g.snapped],
    ['Heaviest', g.log.length ? `${Math.max(...g.log.map((c) => c.weightKg)).toFixed(2)} kg` : '—'],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 158 + i * 44;
    text(ctx, label, x + 90, ry, { size: 18, color: '#cfd8e8' });
    text(ctx, String(value), x + w - 90, ry, { size: 20, align: 'right', weight: 900 });
  });
  if (g.creel.length > 0) {
    button(ctx, x + 90, y + h - 104, w - 180, 44,
      `Sell the last creel — ${creelValue(g)} coins`, 'sell',
      { size: 16.5, color: '#1c2440', fill: '#8fe388' });
  }
  text(ctx, 'SPACE — keep fishing into the night    ·    R — a new evening',
    W / 2, y + h - 28, { size: 15.5, color: '#aebad0', align: 'center' });
}

export function drawHud(ctx, g) {
  buttons.length = 0;
  if (g.phase !== 'title') drawTopBar(ctx, g);
  drawWind(ctx, g);
  drawPower(ctx, g);
  drawFightGauges(ctx, g);
  drawCatchCard(ctx, g);
  drawShop(ctx, g);
  drawLog(ctx, g);
  drawTitle(ctx, g);
  drawDayEnd(ctx, g);
  drawHint(ctx, g);
}

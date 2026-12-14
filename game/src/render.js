// Painting the evening: sky that ages from gold to ink, a pier, cutaway
// water so the fish are part of the picture, and a line you can read.
// Everything is drawn fresh each frame; nothing is an image file.

import { VIEW, SPOTS, spotOf, skyAt } from './world.js';
import { rodTip } from './angler.js';
import { drawFish, fishLengthPx } from './fishart.js';

const W = VIEW.w;
const H = VIEW.h;
const SURFACE = VIEW.surfaceY;
const DECK_Y = SURFACE - 26;

function night01(hour) {
  return Math.max(0, Math.min(1, (hour - 19.4) / 1.6));
}

function drawSky(ctx, g) {
  const [top, horizon] = skyAt(g.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE);
  grad.addColorStop(0, top);
  grad.addColorStop(1, horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE + 2);

  const night = night01(g.hour);
  // Stars fade in as the light leaves.
  if (night > 0.05) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % (SURFACE - 130);
      const tw = 0.5 + 0.5 * Math.sin(g.time * 2 + i * 1.7);
      ctx.globalAlpha = night * (0.25 + 0.6 * tw);
      ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // The sun walks down to the water; the moon takes the later shift.
  const sunT = Math.max(0, Math.min(1, (g.hour - 16) / 4.1));
  const sunX = 880 + sunT * 240;
  const sunY = 120 + sunT * sunT * (SURFACE - 132);
  if (g.hour < 20.3) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(0.25, 'rgba(255,170,90,0.35)');
    glow.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = skyAt(g.hour)[4];
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  if (night > 0.1) {
    const mx = 1090;
    const my = 92;
    const glow = ctx.createRadialGradient(mx, my, 6, mx, my, 120);
    glow.addColorStop(0, `rgba(230,235,255,${0.5 * night})`);
    glow.addColorStop(1, 'rgba(230,235,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = '#f2f0e0';
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(190,195,215,0.7)';
    ctx.beginPath(); ctx.arc(mx - 8, my - 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 9, my + 8, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 3, my - 12, 2.8, 0, Math.PI * 2); ctx.fill();
  }

  // Clouds: slow, flat-bottomed, lit from underneath at dusk.
  ctx.fillStyle = night > 0.5 ? 'rgba(30,36,66,0.85)' : 'rgba(255,244,230,0.8)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + g.time * (3 + i)) % (W + 320)) - 160;
    const cy = 52 + (i % 3) * 44;
    const s = 0.8 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44 * s, cy + 6 * s, 52 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 48 * s, cy + 5 * s, 58 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds heading home, until dark.
  if (night < 0.6) {
    ctx.strokeStyle = 'rgba(40,44,70,0.75)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 211 + g.time * 26) % (W + 120)) - 60;
      const by = 96 + (i % 3) * 30 + Math.sin(g.time * 1.3 + i) * 6;
      const flap = Math.sin(g.time * 7 + i * 2.1) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap);
      ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
      ctx.stroke();
    }
  }
}

function drawHeadland(ctx, g) {
  const night = night01(g.hour);
  // Far hills, two depths of silhouette.
  ctx.fillStyle = night > 0.5 ? '#1a2145' : '#5d7a9e';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  ctx.quadraticCurveTo(180, SURFACE - 118, 420, SURFACE - 66);
  ctx.quadraticCurveTo(700, SURFACE - 128, 980, SURFACE - 58);
  ctx.quadraticCurveTo(1140, SURFACE - 92, W, SURFACE - 40);
  ctx.lineTo(W, SURFACE);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = night > 0.5 ? '#121838' : '#42607f';
  ctx.beginPath();
  ctx.moveTo(760, SURFACE);
  ctx.quadraticCurveTo(980, SURFACE - 86, 1130, SURFACE - 54);
  ctx.quadraticCurveTo(1220, SURFACE - 66, W, SURFACE - 30);
  ctx.lineTo(W, SURFACE);
  ctx.closePath(); ctx.fill();

  // The lighthouse on the point; its beam wakes with the dark.
  const lx = 1152;
  const ly = SURFACE - 58;
  ctx.fillStyle = night > 0.5 ? '#232a52' : '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly);
  ctx.lineTo(lx - 9, ly - 86);
  ctx.lineTo(lx + 9, ly - 86);
  ctx.lineTo(lx + 13, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c84a3a';
  ctx.fillRect(lx - 11.4, ly - 62, 22.8, 13);
  ctx.fillRect(lx - 10.2, ly - 34, 20.4, 12);
  ctx.fillStyle = '#2c3248';
  ctx.fillRect(lx - 11, ly - 98, 22, 13);
  ctx.beginPath();
  ctx.moveTo(lx - 14, ly - 98);
  ctx.lineTo(lx, ly - 114);
  ctx.lineTo(lx + 14, ly - 98);
  ctx.closePath(); ctx.fill();
  const lampOn = g.hour > 18.9;
  ctx.fillStyle = lampOn ? '#ffe9a8' : '#9fb4c4';
  ctx.fillRect(lx - 6, ly - 95, 12, 9);
  if (lampOn) {
    const ang = Math.sin(g.time * 0.32) * 0.5 + Math.PI;
    const grad = ctx.createRadialGradient(lx, ly - 90, 4, lx, ly - 90, 430);
    grad.addColorStop(0, 'rgba(255,233,168,0.4)');
    grad.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 90);
    ctx.arc(lx, ly - 90, 430, ang - 0.09, ang + 0.09);
    ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.shadowColor = '#ffe9a8';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(lx, ly - 90, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // A sailboat that minds its own business.
  const bx = 900 + Math.sin(g.time * 0.05) * 60;
  const bob = Math.sin(g.time * 1.1) * 2;
  ctx.fillStyle = night > 0.5 ? '#1c2447' : '#f4efe2';
  ctx.beginPath();
  ctx.moveTo(bx, SURFACE - 66 + bob);
  ctx.lineTo(bx, SURFACE - 8 + bob);
  ctx.lineTo(bx + 34, SURFACE - 8 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = night > 0.5 ? '#161d3c' : '#e2d8c2';
  ctx.beginPath();
  ctx.moveTo(bx - 4, SURFACE - 56 + bob);
  ctx.lineTo(bx - 4, SURFACE - 8 + bob);
  ctx.lineTo(bx - 26, SURFACE - 8 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a3626';
  ctx.beginPath();
  ctx.moveTo(bx - 34, SURFACE - 6 + bob);
  ctx.lineTo(bx + 42, SURFACE - 6 + bob);
  ctx.lineTo(bx + 32, SURFACE + 4 + bob);
  ctx.lineTo(bx - 24, SURFACE + 4 + bob);
  ctx.closePath(); ctx.fill();
}

function floorYAt(x) {
  // The bay floor: shallow shelf under the reeds, falling away to the deep.
  if (x < 430) return 548 + (x / 430) * 60;
  if (x < 720) return 608 + ((x - 430) / 290) * 66;
  return 674 + Math.min(18, (x - 720) / 40);
}

function drawWater(ctx, g) {
  const [, , waterTop, waterDeep] = skyAt(g.hour);
  const grad = ctx.createLinearGradient(0, SURFACE, 0, H);
  grad.addColorStop(0, waterTop);
  grad.addColorStop(1, waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  // Light shafts while there is light to shaft.
  const day = 1 - night01(g.hour);
  if (day > 0.15) {
    ctx.save();
    ctx.globalAlpha = 0.1 * day;
    ctx.fillStyle = '#fff2c8';
    for (let i = 0; i < 5; i++) {
      const x = 560 + i * 150 + Math.sin(g.time * 0.4 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE);
      ctx.lineTo(x + 46, SURFACE);
      ctx.lineTo(x + 130, H);
      ctx.lineTo(x + 40, H);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // The floor: sand, then rock, with weed standing in the shallows.
  ctx.fillStyle = night01(g.hour) > 0.5 ? '#1d2c3a' : '#8a7a52';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, floorYAt(x));
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 149.7) % W;
    ctx.beginPath();
    ctx.ellipse(x, floorYAt(x) + 12 + (i % 4) * 8, 16 + (i % 5) * 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rocks at the deep spot.
  ctx.fillStyle = night01(g.hour) > 0.5 ? '#232f42' : '#5c6672';
  for (const [rx, rs] of [[806, 46], [880, 34], [752, 26], [1010, 40], [1120, 30]]) {
    ctx.beginPath();
    ctx.ellipse(rx, floorYAt(rx) + 6, rs, rs * 0.52, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.ellipse(rx - rs * 0.3, floorYAt(rx) - rs * 0.28, rs * 0.4, rs * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night01(g.hour) > 0.5 ? '#232f42' : '#5c6672';
  }
  // Weed beds swaying in the shallows and off the pier.
  ctx.strokeStyle = night01(g.hour) > 0.5 ? '#173d33' : '#2e7a52';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = 60 + ((i * 67.3) % 640);
    const base = floorYAt(x) + 4;
    const hgt = 44 + (i % 5) * 15;
    const sway = Math.sin(g.time * 1.2 + i * 1.3) * 9;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + sway * 0.4, base - hgt * 0.6, x + sway, base - hgt);
    ctx.stroke();
  }

  // Ambient fish: the bay is alive whether or not you are catching.
  for (const f of g.fish) {
    const len = fishLengthPx(f.sp, 0.45) * f.scale;
    drawFish(ctx, f.sp, f.x, f.y, len, f.dir, f.phase, f.mood === 'curious' ? 0.95 : 0.72);
  }

  // Surface: a bright skin with moving wavelets and the sun's road.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, SURFACE - 2, W, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const y = SURFACE + 8 + (i % 5) * 13;
    const x = ((i * 197.3 + g.time * (14 + (i % 4) * 7)) % (W + 120)) - 60;
    const len = 26 + (i % 4) * 16;
    ctx.globalAlpha = 0.5 - (i % 5) * 0.08;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (g.hour < 20.3) {
    const sunT = Math.max(0, Math.min(1, (g.hour - 16) / 4.1));
    const sunX = 880 + sunT * 240;
    ctx.fillStyle = 'rgba(255,190,110,0.5)';
    for (let i = 0; i < 16; i++) {
      const y = SURFACE + 6 + i * 9;
      const w = 30 + i * 9 + Math.sin(g.time * 3 + i * 2.2) * 16;
      ctx.globalAlpha = 0.55 - i * 0.03;
      ctx.fillRect(sunX - w / 2 + Math.sin(g.time * 2 + i) * 8, y, w, 3);
    }
    ctx.globalAlpha = 1;
  }
}

function drawPier(ctx, g) {
  const night = night01(g.hour);
  // Posts down into the water.
  ctx.fillStyle = '#4a3421';
  for (let x = 40; x <= 700; x += 110) {
    ctx.fillRect(x, DECK_Y, 13, SURFACE + 96 - DECK_Y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, SURFACE + 30, 13, 66);
    ctx.fillStyle = '#4a3421';
  }
  // Deck planks.
  for (let x = 0; x < 736; x += 46) {
    ctx.fillStyle = (x / 46) % 2 ? '#7a5a38' : '#84643e';
    ctx.fillRect(x, DECK_Y, 44, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, DECK_Y + 13, 44, 2);
    ctx.fillStyle = 'rgba(255,235,200,0.14)';
    ctx.fillRect(x, DECK_Y, 44, 2);
  }
  ctx.fillStyle = '#5d4226';
  ctx.fillRect(0, DECK_Y + 15, 736, 9);

  // Reeds at the shallows spot, cattails and all.
  ctx.strokeStyle = night > 0.5 ? '#1d4034' : '#3d7a4a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 15; i++) {
    const x = 196 + i * 13 + Math.sin(i * 7.3) * 5;
    const hgt = 92 + (i % 4) * 22;
    const sway = Math.sin(g.time * 1.1 + i) * 6 + g.wind * 12;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE + 26);
    ctx.quadraticCurveTo(x + sway * 0.3, SURFACE - hgt * 0.55, x + sway, SURFACE - hgt);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#6b4423';
      ctx.beginPath();
      ctx.ellipse(x + sway, SURFACE - hgt + 12, 4.5, 15, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lanterns on the pier posts; they earn their keep after dark.
  for (const x of [150, 470, 690]) {
    ctx.fillStyle = '#3c2a18';
    ctx.fillRect(x - 3, DECK_Y - 64, 6, 64);
    ctx.fillRect(x - 3, DECK_Y - 64, 26, 5);
    const lx = x + 20;
    const ly = DECK_Y - 44;
    const lit = g.hour > 18.6;
    if (lit) {
      const glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 96);
      glow.addColorStop(0, 'rgba(255,205,120,0.55)');
      glow.addColorStop(1, 'rgba(255,205,120,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 100, ly - 100, 200, 200);
    }
    ctx.fillStyle = '#2c3248';
    ctx.fillRect(lx - 8, ly - 13, 16, 4);
    ctx.fillStyle = lit ? '#ffd98a' : '#8fa5b5';
    ctx.fillRect(lx - 6, ly - 9, 12, 15);
    ctx.fillStyle = '#2c3248';
    ctx.fillRect(lx - 8, ly + 6, 16, 4);
  }

  // Spot markers: a painted ring and name board where you may stand.
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  for (const [i, spot] of SPOTS.entries()) {
    const active = i === g.spotIndex;
    ctx.fillStyle = active ? 'rgba(255,217,138,0.9)' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(spot.x + 14, DECK_Y + 8, 30, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if ((g.phase === 'idle' || g.phase === 'title') && !g.panel) {
      ctx.fillStyle = 'rgba(20,26,44,0.72)';
      const label = spot.name;
      const w = ctx.measureText(label).width + 18;
      ctx.beginPath();
      ctx.roundRect(spot.x + 14 - w / 2, DECK_Y - 34, w, 21, 6);
      ctx.fill();
      ctx.fillStyle = active ? '#ffd98a' : '#cfd8e8';
      ctx.fillText(label, spot.x + 14, DECK_Y - 19);
    }
  }
  ctx.textAlign = 'left';
}

function drawAngler(ctx, g) {
  const x = g.anglerX;
  const feetY = DECK_Y;
  const night = night01(g.hour);
  const lean = g.phase === 'fight' ? Math.min(1, g.cast.tension) * 7 : 0;
  const bob = Math.sin(g.time * 1.6) * 1.4;
  const hipY = feetY - 62 + bob;
  const shoulderY = feetY - 108 + bob;

  // Creel and bucket beside the boots: the day's worth, sitting there.
  ctx.fillStyle = '#8a6a3e';
  ctx.beginPath();
  ctx.moveTo(x - 58, feetY);
  ctx.lineTo(x - 52, feetY - 30);
  ctx.lineTo(x - 20, feetY - 30);
  ctx.lineTo(x - 14, feetY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b4f28';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 58 + i * 2, feetY - i * 8);
    ctx.lineTo(x - 14 - i * 2, feetY - i * 8);
    ctx.stroke();
  }
  if (g.creel.length > 0) {
    const top = g.creel[g.creel.length - 1];
    drawFish(ctx, top.species, x - 36, feetY - 34, 44, 1, g.time * 3, 1);
  }
  ctx.fillStyle = '#54626e';
  ctx.beginPath();
  ctx.moveTo(x + 52, feetY);
  ctx.lineTo(x + 56, feetY - 26);
  ctx.lineTo(x + 84, feetY - 26);
  ctx.lineTo(x + 88, feetY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,210,235,0.8)';
  ctx.fillRect(x + 57, feetY - 26, 26, 4);

  // Legs and boots.
  ctx.strokeStyle = '#33404f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 4, hipY); ctx.lineTo(x - 6, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, hipY); ctx.lineTo(x + 26, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#2a2018';
  ctx.fillRect(x - 16, feetY - 7, 22, 7);
  ctx.fillRect(x + 18, feetY - 7, 24, 7);

  // Jacket, leaning into the fight when there is one.
  ctx.fillStyle = night > 0.5 ? '#7a4a2e' : '#b8642e';
  ctx.beginPath();
  ctx.moveTo(x - 12, hipY + 6);
  ctx.quadraticCurveTo(x - 16, shoulderY + 6, x + 2 + lean * 0.4, shoulderY - 4);
  ctx.quadraticCurveTo(x + 24 + lean, shoulderY + 2, x + 22, hipY + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,170,0.85)';
  ctx.fillRect(x + 2 + lean * 0.4, shoulderY + 2, 5, hipY - shoulderY);

  // Head, hat, and a face that has seen this fish before.
  const headX = x + 8 + lean * 0.7;
  const headY = shoulderY - 18;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d6e3a';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 8, 21, 5.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX, headY - 13, 12.5, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c3248';
  ctx.beginPath(); ctx.arc(headX + 7, headY - 1, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5c3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(headX + 6, headY + 5, 4.5, 0.2, Math.PI * 0.75);
  ctx.stroke();

  // Arms to the rod grip; the far arm works the reel during a fight.
  const gripX = x + 30 + lean;
  const gripY = shoulderY + 26;
  ctx.strokeStyle = night > 0.5 ? '#6e422a' : '#a85a28';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 14 + lean * 0.5, shoulderY + 8);
  ctx.quadraticCurveTo(x + 30, shoulderY + 22, gripX, gripY);
  ctx.stroke();
  const reelSpin = g.phase === 'fight' ? Math.sin(g.time * 14) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(x + 6 + lean * 0.5, shoulderY + 10);
  ctx.quadraticCurveTo(x + 22, shoulderY + 34, gripX - 8, gripY + 12 + reelSpin * 0.4);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 5.5, 0, Math.PI * 2); ctx.fill();

  // The rod: a bending curve from grip to tip, bend set by the moment.
  const tip = rodTip(g);
  const buttX = gripX - 26;
  const buttY = gripY + 14;
  const midX = (buttX + tip.x) / 2 + 14;
  const midY = (buttY + tip.y) / 2 - 26 + lean * 1.6;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#6e5636';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(midX, midY);
  ctx.quadraticCurveTo((midX + tip.x) / 2 + 6, (midY + tip.y) / 2 - 8, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#2c3248';
  ctx.beginPath(); ctx.arc(gripX - 10, gripY + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d4de';
  ctx.beginPath(); ctx.arc(gripX - 10, gripY + 12, 3.4, 0, Math.PI * 2); ctx.fill();
  return { tip, gripX, gripY };
}

function drawLineAndLure(ctx, g, tip) {
  const c = g.cast;
  if (!c) return;
  let endX = null;
  let endY = null;
  let tension = 0;
  if (g.phase === 'flying' || g.phase === 'waiting' || g.phase === 'bite') {
    endX = c.lureX;
    endY = g.phase === 'flying' ? c.lureY : SURFACE - 2 - c.bobDip * -14;
    if (g.phase !== 'flying') endY = SURFACE + 2 + c.bobDip * 16;
  } else if (g.phase === 'fight' && c.fish) {
    endX = c.fish.x + 30;
    endY = c.fish.y - 6;
    if (c.fish.jumpT > 0) endY -= Math.sin((0.62 - c.fish.jumpT) / 0.62 * Math.PI) * 120;
    tension = c.tension;
  }
  if (endX === null) return;

  // Sag when slack, a singing straightedge when the fish pulls.
  const sag = Math.max(0, 46 - tension * 52) + (g.phase === 'waiting' ? 22 : 0);
  const hot = tension > 0.85;
  ctx.strokeStyle = hot ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.85)';
  ctx.lineWidth = hot ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + endX) / 2, (tip.y + endY) / 2 + sag, endX, endY);
  ctx.stroke();

  if (g.phase === 'flying' || g.phase === 'waiting' || g.phase === 'bite') {
    // The bobber: red over white, and it tells the truth about nibbles.
    const dip = g.phase === 'flying' ? 0 : c.bobDip * 15;
    const bx = c.lureX;
    const by = g.phase === 'flying' ? c.lureY : SURFACE + 1 + dip + Math.sin(g.time * 2.4) * 1.6;
    if (g.phase !== 'flying') {
      ctx.strokeStyle = 'rgba(240,248,255,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, by + 6);
      ctx.lineTo(bx, c.lureY);
      ctx.stroke();
      // The lure itself, glinting at depth.
      const lureTier = g.gear.lure;
      ctx.save();
      if (lureTier === 2) { ctx.shadowColor = '#ffe98a'; ctx.shadowBlur = 16; }
      ctx.fillStyle = lureTier === 0 ? '#e8dcc0' : lureTier === 1 ? '#e09a4a' : '#ffe98a';
      ctx.beginPath();
      ctx.ellipse(bx, c.lureY, 7, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#f4f1e6';
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d83a2e';
    ctx.beginPath(); ctx.arc(bx, by, 7, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a2a20';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(bx, by - 7); ctx.lineTo(bx, by - 15); ctx.stroke();
    if (g.phase === 'bite') {
      // The plunge, marked so nobody can miss what the game is asking.
      ctx.fillStyle = '#ffd23e';
      ctx.font = '900 44px Georgia, serif';
      ctx.textAlign = 'center';
      const pop = 1 + Math.sin(g.time * 18) * 0.08;
      ctx.save();
      ctx.translate(bx, by - 44);
      ctx.scale(pop, pop);
      ctx.strokeStyle = 'rgba(90,40,0,0.9)';
      ctx.lineWidth = 6;
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
      ctx.textAlign = 'left';
    }
  }

  if (g.phase === 'fight' && c.fish) {
    const f = c.fish;
    const len = fishLengthPx(f.sp, f.caught.sizeT);
    let fy = f.y;
    let tilt = 0;
    if (f.jumpT > 0) {
      const jt = (0.62 - f.jumpT) / 0.62;
      fy = SURFACE - Math.sin(jt * Math.PI) * 128;
      tilt = (jt - 0.5) * -1.5 * f.runDir;
    }
    ctx.save();
    ctx.translate(f.x, fy);
    ctx.rotate(tilt);
    ctx.translate(-f.x, -fy);
    drawFish(ctx, f.sp, f.x, fy, len, f.runDir, f.phase, 1);
    ctx.restore();
    // Surge tell: the fish shakes and the water boils before it runs.
    if (c.surge === 1) {
      ctx.strokeStyle = 'rgba(255,210,62,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(f.x, Math.min(fy, SURFACE + 30), len * 0.42 + Math.sin(g.time * 16) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx, g) {
  for (const r of g.ripples) {
    if (r.t < 0) continue;
    const t = r.t / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r + t * 64, (r.r + t * 64) * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of g.particles) {
    const t = p.t / p.life;
    ctx.fillStyle = `rgba(220,242,255,${0.9 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fireflies over the reeds once it is properly dark.
  if (night01(g.hour) > 0.35) {
    ctx.save();
    ctx.shadowColor = '#ffe98a';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffe98a';
    for (let i = 0; i < 14; i++) {
      const x = 150 + ((i * 83.7 + Math.sin(g.time * 0.5 + i * 2.4) * 46) % 560);
      const y = SURFACE - 40 - ((i * 37.3) % 90) + Math.cos(g.time * 0.8 + i) * 12;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(g.time * 1.4 + i * 1.9));
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

export function drawScene(ctx, g) {
  ctx.save();
  if (g.shake > 0.1) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  drawSky(ctx, g);
  drawHeadland(ctx, g);
  drawWater(ctx, g);
  drawPier(ctx, g);
  const { tip } = drawAngler(ctx, g);
  drawLineAndLure(ctx, g, tip);
  drawParticles(ctx, g);
  ctx.restore();
}

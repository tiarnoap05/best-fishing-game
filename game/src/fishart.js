// Drawing the fish: one painter per species, all vector shapes on canvas,
// so a pike reads as a pike and the Old King reads as a rumor with fins.
// Every painter draws facing right, centered on (0,0), `len` long, with a
// tail-beat phase `ph`. Callers flip with ctx.scale for direction.

function bodyPath(ctx, len, h, noseT = 0.5) {
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.bezierCurveTo(len * (noseT - 0.12), -h / 2, -len * 0.28, -h / 2, -len / 2, -h * 0.1);
  ctx.lineTo(-len / 2, h * 0.1);
  ctx.bezierCurveTo(-len * 0.28, h / 2, len * (noseT - 0.12), h / 2, len / 2, 0);
  ctx.closePath();
}

function tailFin(ctx, len, h, ph, color, fork = 0.5) {
  const wag = Math.sin(ph) * h * 0.22;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 2, 0);
  ctx.quadraticCurveTo(-len / 2 - len * 0.16, -h * fork + wag, -len / 2 - len * 0.2, -h * (fork + 0.12) + wag);
  ctx.quadraticCurveTo(-len / 2 - len * 0.1, wag * 0.6, -len / 2 - len * 0.2, h * (fork + 0.12) + wag);
  ctx.quadraticCurveTo(-len / 2 - len * 0.16, h * fork + wag, -len / 2 + 2, 0);
  ctx.fill();
}

function eye(ctx, x, y, r, glow = null) {
  if (glow) {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(x + r * 0.3, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
}

function scales(ctx, len, h, color) {
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.4;
  for (let row = -2; row <= 2; row++) {
    for (let i = 0; i < 7; i++) {
      const x = -len * 0.34 + i * len * 0.11 + (row % 2) * len * 0.05;
      const y = row * h * 0.17;
      ctx.beginPath();
      ctx.arc(x, y, h * 0.14, -0.4, Math.PI * 0.75);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function gradientBody(ctx, sp, len, h) {
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  return grad;
}

const painters = {
  minnow(ctx, sp, len, ph) {
    const h = len * 0.34;
    tailFin(ctx, len, h, ph, sp.fin, 0.42);
    ctx.fillStyle = gradientBody(ctx, sp, len, h);
    bodyPath(ctx, len, h);
    ctx.fill();
    ctx.strokeStyle = sp.stripe;
    ctx.lineWidth = Math.max(2, len * 0.045);
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, Math.sin(ph) * 2);
    ctx.quadraticCurveTo(0, -h * 0.08, len * 0.4, 0);
    ctx.stroke();
    ctx.fillStyle = sp.fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.05, -h * 0.42);
    ctx.quadraticCurveTo(len * 0.08, -h * 0.85, len * 0.2, -h * 0.4);
    ctx.closePath(); ctx.fill();
    eye(ctx, len * 0.34, -h * 0.1, Math.max(2.2, len * 0.045));
  },

  perch(ctx, sp, len, ph) {
    const h = len * 0.46;
    tailFin(ctx, len, h, ph, sp.fin, 0.5);
    ctx.fillStyle = gradientBody(ctx, sp, len, h);
    bodyPath(ctx, len, h);
    ctx.fill();
    ctx.save();
    bodyPath(ctx, len, h);
    ctx.clip();
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = -len * 0.3 + i * len * 0.16;
      ctx.beginPath();
      ctx.moveTo(x, -h / 2);
      ctx.lineTo(x + len * 0.07, -h / 2);
      ctx.lineTo(x + len * 0.02, h / 2);
      ctx.lineTo(x - len * 0.05, h / 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Glass: a bright spine of light through the middle.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(-len / 2, -h * 0.05, len, h * 0.1);
    ctx.restore();
    ctx.fillStyle = sp.fin;
    ctx.beginPath(); // spiny dorsal, like a little sail
    ctx.moveTo(-len * 0.28, -h * 0.44);
    for (let i = 0; i <= 5; i++) {
      const x = -len * 0.28 + i * len * 0.11;
      ctx.lineTo(x + len * 0.04, -h * (0.78 - i * 0.05));
      ctx.lineTo(x + len * 0.08, -h * 0.46);
    }
    ctx.closePath(); ctx.fill();
    eye(ctx, len * 0.33, -h * 0.12, Math.max(2.4, len * 0.05));
  },

  bream(ctx, sp, len, ph) {
    const h = len * 0.62;
    tailFin(ctx, len, h, ph, sp.fin, 0.55);
    ctx.fillStyle = gradientBody(ctx, sp, len, h);
    bodyPath(ctx, len, h, 0.42);
    ctx.fill();
    ctx.save();
    bodyPath(ctx, len, h, 0.42);
    ctx.clip();
    scales(ctx, len, h, sp.stripe);
    ctx.restore();
    ctx.fillStyle = sp.fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.3, -h * 0.4);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.72, len * 0.14, -h * 0.42);
    ctx.quadraticCurveTo(-len * 0.08, -h * 0.3, -len * 0.3, -h * 0.4);
    ctx.fill();
    ctx.beginPath(); // pectoral fan
    ctx.moveTo(len * 0.12, h * 0.08);
    ctx.quadraticCurveTo(-len * 0.08, h * 0.34 + Math.sin(ph) * 3, len * 0.02, h * 0.42);
    ctx.quadraticCurveTo(len * 0.16, h * 0.3, len * 0.12, h * 0.08);
    ctx.fill();
    eye(ctx, len * 0.3, -h * 0.14, Math.max(2.6, len * 0.05));
    ctx.strokeStyle = sp.stripe;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(len * 0.42, h * 0.08, len * 0.045, 0, Math.PI * 2);
    ctx.stroke();
  },

  pike(ctx, sp, len, ph) {
    const h = len * 0.26;
    tailFin(ctx, len, h, ph, sp.fin, 0.62);
    ctx.fillStyle = gradientBody(ctx, sp, len, h);
    ctx.beginPath(); // long torpedo with a duckbill snout
    ctx.moveTo(len / 2, h * 0.06);
    ctx.lineTo(len * 0.3, -h * 0.34);
    ctx.bezierCurveTo(len * 0.05, -h / 2, -len * 0.34, -h / 2, -len / 2, -h * 0.12);
    ctx.lineTo(-len / 2, h * 0.12);
    ctx.bezierCurveTo(-len * 0.3, h / 2, len * 0.1, h / 2, len * 0.32, h * 0.3);
    ctx.lineTo(len / 2, h * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#e8e4b0';
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 26; i++) {
      const x = -len * 0.46 + ((i * 37) % 100) / 100 * len * 0.86;
      const y = (((i * 53) % 100) / 100 - 0.5) * h * 0.8;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.028, h * 0.09, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.fillStyle = sp.fin; // dorsal set far back, pike-style
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, -h * 0.4);
    ctx.quadraticCurveTo(-len * 0.3, -h * 0.95, -len * 0.16, -h * 0.44);
    ctx.closePath(); ctx.fill();
    // Teeth. Small, numerous, sincere.
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      const x = len * 0.34 + i * len * 0.026;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.14);
      ctx.lineTo(x + len * 0.012, h * 0.3);
      ctx.lineTo(x + len * 0.024, h * 0.14);
      ctx.closePath(); ctx.fill();
    }
    eye(ctx, len * 0.3, -h * 0.16, Math.max(2.4, len * 0.04));
  },

  catfish(ctx, sp, len, ph) {
    const h = len * 0.4;
    tailFin(ctx, len, h, ph, sp.fin, 0.4);
    ctx.fillStyle = gradientBody(ctx, sp, len, h);
    ctx.beginPath(); // broad flat head tapering to a ribbon tail
    ctx.moveTo(len / 2, 0);
    ctx.bezierCurveTo(len * 0.42, -h / 2, len * 0.1, -h / 2, -len * 0.2, -h * 0.3);
    ctx.bezierCurveTo(-len * 0.4, -h * 0.16, -len / 2, -h * 0.08, -len / 2, 0);
    ctx.bezierCurveTo(-len / 2, h * 0.08, -len * 0.4, h * 0.16, -len * 0.2, h * 0.3);
    ctx.bezierCurveTo(len * 0.1, h / 2, len * 0.42, h / 2, len / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sp.fin;
    ctx.beginPath(); // long low dorsal
    ctx.moveTo(-len * 0.34, -h * 0.3);
    ctx.quadraticCurveTo(0, -h * 0.62, len * 0.3, -h * 0.42);
    ctx.quadraticCurveTo(0, -h * 0.34, -len * 0.34, -h * 0.3);
    ctx.fill();
    ctx.beginPath(); // pectoral paddle
    ctx.moveTo(len * 0.22, h * 0.2);
    ctx.quadraticCurveTo(len * 0.02, h * 0.62 + Math.sin(ph) * 3, -len * 0.06, h * 0.5);
    ctx.quadraticCurveTo(len * 0.1, h * 0.24, len * 0.22, h * 0.2);
    ctx.fill();
    // Whiskers: the whole point of a catfish.
    ctx.strokeStyle = sp.belly;
    ctx.lineWidth = Math.max(1.6, len * 0.014);
    ctx.lineCap = 'round';
    for (const [dy, bend] of [[-0.12, -0.5], [0.02, -0.15], [0.16, 0.35]]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * dy);
      ctx.quadraticCurveTo(len * 0.72, h * (dy + bend * 0.4) + Math.sin(ph * 0.7) * 3, len * 0.86, h * (dy + bend));
      ctx.stroke();
    }
    eye(ctx, len * 0.36, -h * 0.18, Math.max(2.2, len * 0.038));
  },

  eel(ctx, sp, len, ph) {
    const h = len * 0.17;
    // A swimming ribbon: the body is a sine wave with a head.
    ctx.lineCap = 'round';
    for (const [w, color] of [[h, sp.body], [h * 0.55, sp.belly]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const x = len / 2 - t * len;
        const y = Math.sin(ph + t * 5.2) * h * 0.9 * t;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Lantern spots along the flank, lit from inside.
    ctx.save();
    ctx.shadowColor = '#9fffd9';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#c9ffe6';
    for (let i = 1; i <= 6; i++) {
      const t = i / 7;
      const x = len / 2 - t * len;
      const y = Math.sin(ph + t * 5.2) * h * 0.9 * t;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(2, h * 0.16), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    eye(ctx, len * 0.44, -h * 0.2, Math.max(2.2, len * 0.035), '#9fffd9');
  },

  kingcarp(ctx, sp, len, ph) {
    const h = len * 0.56;
    tailFin(ctx, len, h, ph, sp.fin, 0.6);
    ctx.fillStyle = gradientBody(ctx, sp, len, h);
    bodyPath(ctx, len, h, 0.44);
    ctx.fill();
    ctx.save();
    bodyPath(ctx, len, h, 0.44);
    ctx.clip();
    scales(ctx, len, h, sp.stripe);
    // A crown of darker gold along the back, because of course.
    ctx.fillStyle = 'rgba(138,92,20,0.5)';
    ctx.beginPath();
    ctx.ellipse(len * 0.05, -h * 0.52, len * 0.42, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = sp.fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.34, -h * 0.38);
    ctx.quadraticCurveTo(-len * 0.02, -h * 0.78, len * 0.2, -h * 0.4);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.28, -len * 0.34, -h * 0.38);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(len * 0.14, h * 0.1);
    ctx.quadraticCurveTo(-len * 0.1, h * 0.4 + Math.sin(ph) * 4, len * 0.0, h * 0.48);
    ctx.quadraticCurveTo(len * 0.18, h * 0.32, len * 0.14, h * 0.1);
    ctx.fill();
    // Barbels and a wise, unbothered mouth.
    ctx.strokeStyle = sp.stripe;
    ctx.lineWidth = Math.max(1.8, len * 0.016);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(len * 0.44, h * 0.1);
    ctx.quadraticCurveTo(len * 0.56, h * 0.24, len * 0.52, h * 0.38);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(len * 0.4, h * 0.12, len * 0.05, 0.3, Math.PI * 1.5);
    ctx.stroke();
    eye(ctx, len * 0.3, -h * 0.16, Math.max(3, len * 0.052));
  },
};

export function drawFish(ctx, sp, x, y, len, dir, ph, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // The body flexes against the tail beat.
  ctx.rotate(Math.sin(ph) * 0.045);
  (painters[sp.id] || painters.perch)(ctx, sp, len, ph);
  ctx.restore();
}

export function fishLengthPx(sp, sizeT) {
  const base = { minnow: 44, perch: 74, bream: 92, pike: 138, catfish: 128, eel: 150, kingcarp: 168 };
  return (base[sp.id] || 80) * (0.72 + sizeT * 0.55);
}

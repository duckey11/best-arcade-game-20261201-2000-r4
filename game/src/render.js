// Render: the night river valley, the glowing wind lanes, the moth,
// the fiends and the wardens — all vector shapes, no external assets.
import { CANVAS_W, CANVAS_H, LANES } from './config.js';

// Deterministic star field, so the valley looks the same every run.
const STARS = [];
for (let i = 0; i < 90; i++) {
  const s = Math.sin(i * 127.1) * 43758.5453;
  const frac = s - Math.floor(s);
  const s2 = Math.sin(i * 311.7) * 12543.21;
  const frac2 = s2 - Math.floor(s2);
  STARS.push({ x: frac * CANVAS_W, y: frac2 * 300, r: 0.6 + frac2 * 1.6, tw: frac * Math.PI * 2 });
}

export function drawBackground(ctx, time, windX) {
  // Deep night sky fading into river dark.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, '#070b1e');
  sky.addColorStop(0.55, '#0d1533');
  sky.addColorStop(1, '#101c2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Stars, twinkling.
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 1.3 + s.tw));
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon, top-left clear of the HUD text.
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(300, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d1533';
  ctx.beginPath();
  ctx.arc(288, 76, 30, 0, Math.PI * 2);
  ctx.fill();

  // Parallax river bands, drifting with the wind.
  for (let i = 0; i < 4; i++) {
    const y = 560 + i * 62;
    const off = ((time * (18 + i * 10) * Math.sign(windX || 1)) % 120 + 120) % 120;
    ctx.strokeStyle = `rgba(56, 120, 180, ${0.16 - i * 0.025})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = -120; x <= CANVAS_W + 120; x += 60) {
      const yy = y + Math.sin((x + off) * 0.02 + i) * 6;
      if (x === -120) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Far bank silhouette.
  ctx.fillStyle = '#060a18';
  ctx.beginPath();
  ctx.moveTo(0, 700);
  for (let x = 0; x <= CANVAS_W; x += 80) ctx.lineTo(x, 700 + Math.sin(x * 0.01) * 14);
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.lineTo(0, CANVAS_H);
  ctx.closePath();
  ctx.fill();
}

// The wind lanes: glowing bands with chevrons showing the wind's push.
export function drawLanes(ctx, lanes, litIndex, time) {
  lanes.forEach((lane, i) => {
    const lit = i === litIndex;
    ctx.fillStyle = lit ? 'rgba(251, 191, 36, 0.13)' : 'rgba(125, 211, 252, 0.05)';
    ctx.fillRect(0, lane.y, CANVAS_W, lane.height);
    ctx.strokeStyle = lit ? 'rgba(251, 191, 36, 0.55)' : 'rgba(125, 211, 252, 0.18)';
    ctx.lineWidth = lit ? 2 : 1;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(0, lane.y, CANVAS_W, lane.height);
    ctx.setLineDash([]);
    // Chevrons flowing with the wind.
    const dir = lane.dirX >= 0 ? 1 : -1;
    const speed = 60 + Math.abs(lane.dirX) * 120;
    ctx.fillStyle = lit ? 'rgba(253, 230, 138, 0.75)' : 'rgba(165, 243, 252, 0.3)';
    for (let k = 0; k < 9; k++) {
      const base = (((time * speed + k * 150) % (CANVAS_W + 300)) - 150) * dir;
      const x = dir > 0 ? base : CANVAS_W - base;
      const y = lane.y + lane.height / 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 12);
      ctx.lineTo(x + dir * 14, y);
      ctx.lineTo(x, y + 12);
      ctx.lineTo(x + dir * 7, y);
      ctx.closePath();
      ctx.fill();
    }
    if (lit) {
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('TIDE LANE  +10 / sec', 16, lane.y + 22);
    }
  });
}

function drawShape(ctx, shape, x, y, r, color, angle, t, flash) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  ctx.fillStyle = flash > 0 ? '#ffffff' : color;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  switch (shape) {
    case 'blob': {
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = r * (0.85 + 0.2 * Math.sin(a * 3 + t * 4));
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'moth': {
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.9, r * 0.7); ctx.lineTo(0, r * 0.3);
      ctx.lineTo(-r * 0.9, r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'dart': {
      ctx.beginPath();
      ctx.moveTo(r, 0); ctx.lineTo(-r * 0.8, -r * 0.6); ctx.lineTo(-r * 0.4, 0);
      ctx.lineTo(-r * 0.8, r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'hex': {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'eye': {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(r * 0.3, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(r * 0.3, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + t * 2;
        const rr = i % 2 === 0 ? r : r * 0.45;
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'drop': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.2);
      ctx.quadraticCurveTo(r, 0, 0, r);
      ctx.quadraticCurveTo(-r, 0, 0, -r * 1.2);
      ctx.fill(); ctx.stroke();
      break;
    }
    case 'wisp': {
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 'thief': {
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'shield': {
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, -r * 0.3); ctx.lineTo(r * 0.6, r * 0.8);
      ctx.lineTo(0, r); ctx.lineTo(-r * 0.6, r * 0.8); ctx.lineTo(-r * 0.85, -r * 0.3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

// The player: a lantern moth, wings beating, lantern glowing.
export function drawPlayer(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const flap = Math.sin(time * 14) * 0.5;
  // Glow.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 60);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.5)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.fill();
  // Wings.
  ctx.rotate(p.angle);
  ctx.fillStyle = p.invuln > 0 && Math.floor(time * 12) % 2 === 0 ? '#fef9c3' : '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(-6, -14 - flap * 6, 16, 9 + flap * 4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(-6, 14 + flap * 6, 16, 9 + flap * 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Body and lantern.
  ctx.fillStyle = '#78350f';
  ctx.beginPath(); ctx.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath(); ctx.arc(10, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.arc(12, -3, 1.6, 0, Math.PI * 2); ctx.fill();
  // Ember shield ring.
  if (p.shield) {
    ctx.strokeStyle = 'rgba(252, 165, 165, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawFiend(ctx, e) {
  // Telegraphs: divers and snipers show their intent before they strike.
  if (e.type === 'diver' && e.state === 'hover') {
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.6)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + (e.vx || 0), e.y + (e.vy || 0)); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (e.type === 'sniper' && e.state === 'aim') {
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.angle) * 700, e.y + Math.sin(e.angle) * 700);
    ctx.stroke();
  }
  if (e.type === 'dasher' && e.state === 'idle' && Math.floor(e.t * 6) % 2 === 0) {
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 6, 0, Math.PI * 2); ctx.stroke();
  }
  const angle = e.type === 'shielded' || e.type === 'sniper' ? e.angle : (e.type === 'spinner' ? e.t : 0);
  drawShape(ctx, e.shape, e.x, e.y, e.radius, e.color, angle, e.t, e.flash);
  // Shielded fiends carry a visible front plate.
  if (e.type === 'shielded') {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, e.radius + 3, -0.9, 0.9); ctx.stroke();
    ctx.restore();
  }
  // Health pips for tougher fiends.
  if (e.maxHp > 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < e.maxHp; i++) {
      ctx.beginPath();
      ctx.arc(e.x - (e.maxHp - 1) * 5 + i * 10, e.y - e.radius - 10, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = i < e.hp ? '#f87171' : 'rgba(255,255,255,0.25)';
      ctx.fill();
    }
  }
}

export function drawBoss(ctx, b, time) {
  // Aura.
  const aura = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.radius + 70);
  aura.addColorStop(0, b.color + '55');
  aura.addColorStop(1, b.color + '00');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.radius + 70, 0, Math.PI * 2); ctx.fill();
  // Crown / storm body.
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = b.flash > 0 ? '#ffffff' : b.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.sin(time * 0.8) * 0.1;
    const rr = i % 2 === 0 ? b.radius : b.radius * 0.62;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Eye.
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(0, 0, b.radius * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, b.radius * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Named state, readable at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(b.name + '  ·  ' + b.state, b.x, b.y - b.radius - 26);
}

export function drawBullets(ctx, bullets, enemyBullets) {
  for (const b of bullets) {
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.4)';
    ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of enemyBullets) {
    ctx.fillStyle = b.color || '#f87171';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r || 6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawMotes(ctx, motes, time) {
  for (const m of motes) {
    const pulse = 1 + Math.sin(time * 5 + m.phase) * 0.2;
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(m.x, m.y, 7 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.beginPath(); ctx.arc(m.x, m.y, 13 * pulse, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawRelics(ctx, relics, time) {
  for (const r of relics) {
    const bob = Math.sin(time * 3 + r.phase) * 4;
    ctx.save();
    ctx.translate(r.x, r.y + bob);
    ctx.fillStyle = r.color;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rr = i % 2 === 0 ? 15 : 8;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(r.key[0].toUpperCase(), 0, 4);
    ctx.restore();
  }
}

export function drawMines(ctx, mines, time) {
  for (const m of mines) {
    const blink = Math.floor(time * 4 + m.phase) % 2 === 0;
    ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
    ctx.beginPath(); ctx.arc(m.x, m.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(m.x, m.y, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fecaca';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + m.phase;
      ctx.beginPath();
      ctx.arc(m.x + Math.cos(a) * 14, m.y + Math.sin(a) * 14, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

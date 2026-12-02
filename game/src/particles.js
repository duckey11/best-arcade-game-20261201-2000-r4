// Particles: sparks, embers, dash trails and floating score text,
// plus the screen shake that sells every hit.
export function createParticles() {
  const parts = [];
  const texts = [];
  let shake = 0;

  return {
    addShake(amount) { shake = Math.min(18, shake + amount); },
    get shake() { return shake; },
    consumeShake(dt) { shake = Math.max(0, shake - dt * 40); },

    burst(x, y, color, n, speed) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.3 + Math.random() * 0.7) * (speed || 220);
        parts.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 0.4 + Math.random() * 0.5, maxLife: 0.9,
          size: 2 + Math.random() * 4, color,
        });
      }
    },
    trail(x, y, color) {
      parts.push({ x, y, vx: 0, vy: 0, life: 0.35, maxLife: 0.35, size: 5, color });
    },
    emberDrift(x, y) {
      parts.push({
        x, y, vx: -20 - Math.random() * 30, vy: -12 - Math.random() * 20,
        life: 2 + Math.random() * 2, maxLife: 4, size: 1.5 + Math.random() * 2.5,
        color: Math.random() < 0.5 ? '#ff9a3c' : '#fbbf24', drift: true,
      });
    },
    floatText(x, y, text, color) {
      texts.push({ x, y, text, color: color || '#fde68a', life: 1.1, maxLife: 1.1 });
    },

    update(dt) {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.drift) { p.vx *= 0.96; p.vy *= 0.96; }
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i];
        t.life -= dt;
        t.y -= 42 * dt;
        if (t.life <= 0) texts.splice(i, 1);
      }
    },

    draw(ctx) {
      for (const p of parts) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 17px monospace';
      for (const t of texts) {
        ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    },
  };
}

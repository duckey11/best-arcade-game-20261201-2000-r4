// HUD: score at the top centre, lives in a corner, the current number,
// the combo meter, the boss health bar and the dash cooldown — all drawn
// on the canvas so they read in a screenshot. Title and game-over
// screens live here too.
import { CANVAS_W, CANVAS_H, FEATS } from './config.js';

function mothIcon(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const flap = Math.sin(time * 10) * 0.4;
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(-8, -12 - flap * 5, 14, 8, -0.5, 0, Math.PI * 2);
  ctx.ellipse(-8, 12 + flap * 5, 14, 8, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath(); ctx.arc(9, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, best, unlockedFeats, time) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  mothIcon(ctx, CANVAS_W / 2, 130, 2.2, time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('EMBERWING TIDE', CANVAS_W / 2, 250);
  ctx.fillStyle = '#a5f3fc';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('12 CURRENTS  ·  14 EMBER-FIENDS  ·  7 RELICS  ·  3 STORM WARDENS', CANVAS_W / 2, 288);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '18px monospace';
  ctx.fillText('You are Emberwing, a lantern moth guarding the night river.', CANVAS_W / 2, 340);
  ctx.fillText('Ride the glowing tide lanes: they pay +10 score every second.', CANVAS_W / 2, 368);
  ctx.fillText('Skim past fiends, scoop up light motes, and ride your combo to x8.', CANVAS_W / 2, 396);
  ctx.fillText('Arrows / WASD to fly  ·  mouse to aim  ·  SPACE or CLICK to dash', CANVAS_W / 2, 432);
  ctx.fillText('Shoot is automatic  ·  M mute  ·  R restart', CANVAS_W / 2, 460);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', CANVAS_W / 2, 520);
  if (best > 0) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('BEST SCORE: ' + best.toLocaleString('en-US'), CANVAS_W / 2, 560);
  }
  // Feats, unlocked ones lit.
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('FEATS  ' + unlockedFeats.size + ' / ' + FEATS.length, CANVAS_W / 2, 606);
  ctx.font = '13px monospace';
  const cols = 4;
  FEATS.forEach((f, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 200 + col * 230;
    const y = 632 + row * 22;
    ctx.fillStyle = unlockedFeats.has(f.id) ? '#fde047' : '#475569';
    ctx.textAlign = 'left';
    ctx.fillText((unlockedFeats.has(f.id) ? '★ ' : '☆ ') + f.label, x, y);
  });
  ctx.textAlign = 'center';
}

export function drawHud(ctx, g) {
  // SCORE, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('SCORE ' + Math.floor(g.score).toLocaleString('en-US'), CANVAS_W / 2 + 2, 46);
  ctx.fillStyle = '#fde047';
  ctx.fillText('SCORE ' + Math.floor(g.score).toLocaleString('en-US'), CANVAS_W / 2, 44);

  // LIVES, top-left corner, as moth icons.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('LIVES', 20, 32);
  for (let i = 0; i < g.lives; i++) mothIcon(ctx, 44 + i * 34, 58, 0.9, g.time);
  if (g.lives <= 1) {
    ctx.fillStyle = '#f87171';
    ctx.fillText('LAST MOTH!', 20, 92);
  }

  // CURRENT number, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a5f3fc';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('CURRENT ' + g.current + ' / 12', CANVAS_W - 20, 36);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px monospace';
  ctx.fillText(g.currentName, CANVAS_W - 20, 60);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('FIENDS DOWN ' + g.killsThisCurrent + ' / ' + g.quota, CANVAS_W - 20, 84);

  // Combo meter, under the score.
  if (g.comboMult > 1 || g.comboTimer > 0) {
    const w = 200;
    const x = CANVAS_W / 2 - w / 2;
    const y = 62;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(x, y, w * Math.max(0, g.comboTimer / 3), 10);
    ctx.fillStyle = '#fdba74';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('COMBO x' + g.comboMult, CANVAS_W / 2, y + 30);
  }

  // Dash cooldown, bottom-left.
  const ready = g.dashCooldown <= 0 || g.effects['gale-wings'] > 0;
  ctx.textAlign = 'left';
  ctx.fillStyle = ready ? '#4ade80' : '#94a3b8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(ready ? 'DASH READY  [SPACE]' : 'DASH ' + g.dashCooldown.toFixed(1) + 's', 20, CANVAS_H - 20);

  // Active relic effects, bottom-right.
  ctx.textAlign = 'right';
  let ry = CANVAS_H - 20;
  for (const [key, t] of Object.entries(g.effects)) {
    if (t <= 0) continue;
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(key.toUpperCase().replace('-', ' ') + ' ' + t.toFixed(0) + 's', CANVAS_W - 20, ry);
    ry -= 20;
  }
  if (g.shield) {
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('EMBER SHIELD READY', CANVAS_W - 20, ry);
  }

  // Boss health bar, top centre under the score.
  if (g.boss) {
    const w = 460;
    const x = CANVAS_W / 2 - w / 2;
    const y = 104;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 8, y - 22, w + 16, 52);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(g.boss.name + '  ·  ' + g.boss.state, CANVAS_W / 2, y - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(x, y, w, 14);
    ctx.fillStyle = g.boss.color;
    ctx.fillRect(x, y, w * Math.max(0, g.boss.hp / g.boss.maxHp), 14);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, 14);
  }
}

export function drawBanner(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.55)';
  ctx.fillRect(0, 300, CANVAS_W, 130);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 44px monospace';
  ctx.fillText(title, CANVAS_W / 2, 352);
  if (subtitle) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '20px monospace';
    ctx.fillText(subtitle, CANVAS_W / 2, 392);
  }
}

export function drawGameOver(ctx, g, time) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 56px monospace';
  ctx.fillText('THE LANTERN FADES', CANVAS_W / 2, 150);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 40px monospace';
  ctx.fillText('FINAL SCORE  ' + Math.floor(g.score).toLocaleString('en-US'), CANVAS_W / 2, 230);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('BEST  ' + g.best.toLocaleString('en-US') + (g.newBest ? '  —  NEW BEST!' : ''), CANVAS_W / 2, 272);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '18px monospace';
  ctx.fillText('Reached current ' + g.current + '  ·  ' + g.kills + ' fiends down  ·  ' + g.grazes + ' grazes  ·  best combo x' + g.bestCombo, CANVAS_W / 2, 312);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', CANVAS_W / 2, 360);
  // Feats earned this run, then the full feat list.
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('FEATS  ' + g.feats.size + ' / ' + FEATS.length, CANVAS_W / 2, 410);
  ctx.font = '14px monospace';
  const cols = 4;
  FEATS.forEach((f, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 200 + col * 230;
    const y = 438 + row * 22;
    ctx.fillStyle = g.feats.has(f.id) ? '#fde047' : '#475569';
    ctx.textAlign = 'left';
    ctx.fillText((g.feats.has(f.id) ? '★ ' : '☆ ') + f.label, x, y);
  });
  ctx.textAlign = 'center';
  mothIcon(ctx, CANVAS_W / 2, 620, 1.6, time);
}

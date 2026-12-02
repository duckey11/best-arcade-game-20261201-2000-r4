// Main: the game loop, states, collisions and scoring.
// States: title → playing → gameover. Banners overlay play.
import { CANVAS_W, CANVAS_H, PLAYER, LANES, LANE_SCORE_PER_SEC, SCORE, COMBO, RELICS, RELIC_KEYS, RELIC_DROP_CHANCE, BEST_KEY, FEATS } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { spawnFiend, updateFiend, makeBoss, updateBoss } from './enemies.js';
import { windOf, litLaneIndex, spawnPoint, pickType, spawnInterval, clearQuota, bossName, currentTitle } from './currents.js';
import { createParticles } from './particles.js';
import { drawBackground, drawLanes, drawPlayer, drawFiend, drawBoss, drawBullets, drawMotes, drawRelics, drawMines } from './render.js';
import { drawTitle, drawHud, drawBanner, drawGameOver } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const fx = createParticles();

function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage unavailable */ }
}

const g = {
  state: 'title', // title | playing | gameover
  time: 0,
  score: 0, best: loadBest(), newBest: false,
  lives: 3, current: 1, currentName: 'FIRST BREEZE', quota: 8,
  killsThisCurrent: 0, kills: 0, grazes: 0, motesGot: 0,
  comboChain: 0, comboMult: 1, comboTimer: 0, bestCombo: 1,
  dashCooldown: 0, dashT: 0,
  spawnT: 0, moteT: 1,
  nextExtraLife: SCORE.extraLifeEvery,
  banner: null, bannerT: 0, nextCurrent: 0,
  boss: null, bossKills: 0,
  feats: new Set(), relicTypes: new Set(),
  noHitThisCurrent: true,
  player: null,
  enemies: [], bullets: [], enemyBullets: [], motes: [], relics: [], mines: [],
  effects: {}, shield: false,
  windX: 60, windY: 0, windPush: 1,
  lanes: LANES.map((l) => ({ ...l, dirX: 1 })),
};

function freshPlayer() {
  return {
    x: CANVAS_W / 2, y: 200, vx: 0, vy: 0,
    radius: PLAYER.radius, angle: 0, fireT: 0,
    invuln: 0, shield: false,
  };
}
g.player = freshPlayer();

function unlockFeat(id) {
  if (g.feats.has(id)) return;
  g.feats.add(id);
  const f = FEATS.find((x) => x.id === id);
  if (f) fx.floatText(g.player.x, g.player.y - 40, 'FEAT: ' + f.label, '#fde047');
}

function addScore(base, useCombo) {
  let v = base * (useCombo ? g.comboMult : 1);
  if (g.effects['golden-moth'] > 0) v *= 2;
  g.score += v;
  // Extra life every 30,000 points.
  while (g.score >= g.nextExtraLife) {
    g.nextExtraLife += SCORE.extraLifeEvery;
    g.lives += 1;
    fx.floatText(g.player.x, g.player.y - 50, 'EXTRA LIFE!', '#4ade80');
  }
  checkScoreFeats();
  return v;
}

function checkScoreFeats() {
  if (g.score >= 30000) unlockFeat('score-30k');
  if (g.score >= 100000) unlockFeat('score-100k');
  if (g.score >= 10000 && g.lives === 3 && g.kills >= 0 && !g.everHit) unlockFeat('score-10k-clean');
}

function chainEvent() {
  g.comboChain += 1;
  g.comboMult = Math.min(COMBO.maxMult, 1 + g.comboChain);
  g.comboTimer = COMBO.windowSec;
  if (g.comboMult > g.bestCombo) g.bestCombo = g.comboMult;
  if (g.comboMult >= 4) unlockFeat('combo-x4');
  if (g.comboMult >= 8) unlockFeat('combo-x8');
}

function resetRun() {
  g.score = 0; g.lives = 3; g.current = 1;
  g.kills = 0; g.grazes = 0; g.motesGot = 0;
  g.comboChain = 0; g.comboMult = 1; g.comboTimer = 0; g.bestCombo = 1;
  g.dashCooldown = 0; g.dashT = 0;
  g.spawnT = 0; g.moteT = 1;
  g.nextExtraLife = SCORE.extraLifeEvery;
  g.banner = null; g.bannerT = 0; g.nextCurrent = 0;
  g.boss = null; g.bossKills = 0;
  g.feats = new Set(); g.relicTypes = new Set();
  g.effects = {}; g.shield = false; g.newBest = false; g.everHit = false;
  g.enemies = []; g.bullets = []; g.enemyBullets = []; g.motes = []; g.relics = []; g.mines = [];
  g.player = freshPlayer();
}

function startCurrent(n) {
  g.current = n;
  const def = currentTitle(n);
  g.currentName = def.split(' — ')[1] || def;
  g.quota = clearQuota(n);
  g.killsThisCurrent = 0;
  g.noHitThisCurrent = true;
  g.spawnT = 0.6;
  const wind = windOf(n);
  g.windX = wind.x; g.windY = wind.y;
  const dir = wind.x >= 0 ? 1 : -1;
  g.lanes.forEach((lane, i) => { lane.dirX = dir * (i === 1 ? -1 : 1) * 0.8 + dir * 0.2; });
  if (n >= 13) unlockFeat('endless');
  const boss = bossName(n);
  if (boss) {
    g.boss = makeBoss(boss);
    g.banner = { title: boss, subtitle: g.boss.intro };
    g.bannerT = 2.6;
    audio.boss();
  } else {
    g.boss = null;
    g.banner = { title: 'CURRENT ' + n, subtitle: g.currentName };
    g.bannerT = 2.0;
  }
}

function startGame() {
  resetRun();
  g.state = 'playing';
  audio.unlock();
  audio.startBass();
  startCurrent(1);
}

function clearCurrent() {
  if (g.nextCurrent > 0) return; // already clearing; never pay the bonus twice
  const bonus = SCORE.currentClearBase * g.current;
  addScore(bonus, false);
  fx.floatText(g.player.x, g.player.y - 50, 'CURRENT CLEAR  +' + bonus.toLocaleString('en-US'), '#fde047');
  audio.clear();
  if (g.current === 2) unlockFeat('current-2');
  if (g.current === 4) unlockFeat('current-4');
  if (g.current === 8) unlockFeat('current-8');
  if (g.noHitThisCurrent) unlockFeat('no-hit-current');
  g.enemies = [];
  g.enemyBullets = [];
  g.mines = [];
  g.banner = { title: 'CURRENT ' + g.current + ' CLEAR', subtitle: 'BONUS +' + bonus.toLocaleString('en-US') };
  g.bannerT = 2.4;
  g.nextCurrent = g.current + 1;
}

function gameOver() {
  g.state = 'gameover';
  g.newBest = g.score > g.best;
  if (g.newBest) { g.best = Math.floor(g.score); saveBest(g.best); }
  audio.stopBass();
  audio.gameover();
  fx.addShake(10);
}

function hurtPlayer() {
  if (g.player.invuln > 0 || g.state !== 'playing') return;
  if (g.shield) {
    g.shield = false;
    g.player.invuln = 1.2;
    fx.burst(g.player.x, g.player.y, '#fca5a5', 24, 260);
    fx.floatText(g.player.x, g.player.y - 40, 'SHIELD HELD', '#fca5a5');
    audio.hit();
    return;
  }
  g.everHit = true;
  g.lives -= 1;
  g.comboChain = 0; g.comboMult = 1; g.comboTimer = 0;
  g.player.invuln = PLAYER.invulnTime;
  fx.burst(g.player.x, g.player.y, '#f87171', 30, 300);
  fx.addShake(12);
  audio.hurt();
  if (g.lives <= 0) {
    gameOver();
  } else {
    g.player.x = CANVAS_W / 2; g.player.y = 400;
    g.player.vx = 0; g.player.vy = 0;
  }
}

function killFiend(e, awardScore) {
  const idx = g.enemies.indexOf(e);
  if (idx >= 0) g.enemies.splice(idx, 1);
  fx.burst(e.x, e.y, e.color, 18, 240);
  fx.addShake(3);
  audio.hit();
  if (awardScore !== false) {
    const v = addScore(e.score, false);
    fx.floatText(e.x, e.y - 20, '+' + v, '#fde68a');
  }
  g.kills += 1;
  g.killsThisCurrent += 1;
  if (g.kills === 50) unlockFeat('kills-50');
  if (g.kills === 100) unlockFeat('kills-100');  // Splitter bursts into two wisps; cinder bursts into three bolts.
  if (e.type === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const w = spawnFiend('wisp', e.x + (i === 0 ? -14 : 14), e.y);
      g.enemies.push(w);
    }
  }
  if (e.type === 'cinder') {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      g.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 5, color: '#ef4444' });
    }
  }
  // Relic drop.
  if (Math.random() < RELIC_DROP_CHANCE) {
    const key = RELIC_KEYS[Math.floor(Math.random() * RELIC_KEYS.length)];
    g.relics.push({ key, label: RELICS[key].label, color: RELICS[key].color, x: e.x, y: e.y, phase: Math.random() * 6 });
  }
  if (!g.boss && g.killsThisCurrent >= g.quota) clearCurrent();
}

function applyRelic(r) {
  const def = RELICS[r.key];
  g.relicTypes.add(r.key);
  unlockFeat('first-relic');
  if (g.relicTypes.size >= RELIC_KEYS.length) unlockFeat('all-relics');
  fx.floatText(g.player.x, g.player.y - 40, def.label, def.color);
  audio.relic();
  if (r.key === 'lantern-flare') {
    // Flash: every fiend on screen falls, bullets vanish.
    for (const e of [...g.enemies]) killFiend(e, true);
    g.enemyBullets = [];
    g.mines = [];
    fx.burst(g.player.x, g.player.y, '#fde047', 60, 420);
    fx.addShake(8);
  } else if (r.key === 'ember-shield') {
    g.shield = true;
  } else {
    g.effects[r.key] = def.duration;
  }
}

// World handle handed to enemy updates.
const world = {
  get player() { return g.player; },
  get windX() { return g.windX * g.windPush; },
  get windY() { return g.windY * g.windPush; },
  set windPush(v) { g.windPush = v; },
  addEnemyBullet(x, y, vx, vy, r, color) {
    g.enemyBullets.push({ x, y, vx, vy, r, color });
  },
  addMine(x, y) {
    g.mines.push({ x, y, phase: Math.random() * 6, life: 12 });
  },
  spawnFiendAt(type, x, y) {
    g.enemies.push(spawnFiend(type, x, y));
  },
  nearestMote(x, y) {
    let bestMote = null, bestD = Infinity;
    for (const m of g.motes) {
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < bestD) { bestD = d; bestMote = m; }
    }
    return bestMote;
  },
  stealMote(mote) {
    const i = g.motes.indexOf(mote);
    if (i >= 0) g.motes.splice(i, 1);
    fx.floatText(mote.x, mote.y, 'STOLEN!', '#e879f9');
  },
};

function fireBullets() {
  const p = g.player;
  const twin = g.effects['twin-sparks'] > 0;
  let ax, ay;
  if (input.mouseSeen) { ax = input.mouseX - p.x; ay = input.mouseY - p.y; }
  else { ax = p.vx; ay = p.vy; if (Math.hypot(ax, ay) < 10) { ax = 1; ay = 0; } }
  const d = Math.hypot(ax, ay) || 1;
  const bx = ax / d, by = ay / d;
  const shots = twin ? [-0.12, 0.12] : [0];
  for (const off of shots) {
    const ca = Math.cos(off), sa = Math.sin(off);
    const dx = bx * ca - by * sa, dy = bx * sa + by * ca;
    g.bullets.push({
      x: p.x + dx * 22, y: p.y + dy * 22,
      vx: dx * PLAYER.bulletSpeed, vy: dy * PLAYER.bulletSpeed,
      r: 5,
    });
  }
  audio.shoot();
}

function update(dt) {
  g.time += dt;
  fx.update(dt);
  fx.consumeShake(dt);
  if (input.muteQueued) { input.muteQueued = false; audio.toggleMute(); }

  if (g.state === 'title') {
    if (input.anyKey || input.mouseDown) {
      input.anyKey = false; input.mouseDown = false;
      startGame();
    }
    return;
  }
  if (g.state === 'gameover') {
    if (input.restartQueued || input.mouseDown) {
      input.restartQueued = false; input.mouseDown = false;
      startGame();
    }
    return;
  }

  // Playing.
  const slow = g.effects['slow-tide'] > 0;
  const sdt = slow ? dt * 0.45 : dt;
  g.windPush = 1;

  const p = g.player;
  // Banner countdown; advance to the next current when it ends.
  if (g.bannerT > 0) {
    g.bannerT -= dt;
    if (g.bannerT <= 0) {
      g.banner = null;
      if (g.nextCurrent > 0) { const n = g.nextCurrent; g.nextCurrent = 0; startCurrent(n); }
    }
  }

  // Movement: arrows/WASD with glide inertia, plus the tide-wind push.
  let ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const il = Math.hypot(ix, iy) || 1;
  ix /= il; iy /= il;
  p.vx += ix * PLAYER.accel * sdt;
  p.vy += iy * PLAYER.accel * sdt;
  p.vx += g.windX * g.windPush * 0.35 * sdt;
  p.vy += g.windY * g.windPush * 0.35 * sdt;
  const damp = Math.exp(-PLAYER.damping * sdt);
  p.vx *= damp; p.vy *= damp;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > PLAYER.maxSpeed) { p.vx *= PLAYER.maxSpeed / sp; p.vy *= PLAYER.maxSpeed / sp; }
  if (input.dashQueued) {
    input.dashQueued = false;
    const noCd = g.effects['gale-wings'] > 0;
    if ((g.dashCooldown <= 0 || noCd) && g.dashT <= 0) {
      let dx = ix, dy = iy;
      if (Math.hypot(dx, dy) < 0.1) {
        if (input.mouseSeen) { dx = input.mouseX - p.x; dy = input.mouseY - p.y; }
        else { dx = Math.cos(p.angle); dy = Math.sin(p.angle); }
        const dd = Math.hypot(dx, dy) || 1; dx /= dd; dy /= dd;
      }
      p.vx = dx * PLAYER.dashSpeed;
      p.vy = dy * PLAYER.dashSpeed;
      g.dashT = PLAYER.dashTime;
      g.dashCooldown = noCd ? 0 : PLAYER.dashCooldown;
      audio.dash();
    }
  }
  if (g.dashCooldown > 0) g.dashCooldown -= dt;
  if (g.dashT > 0) {
    g.dashT -= dt;
    fx.trail(p.x, p.y, '#fde047');
  }
  p.x += p.vx * sdt;
  p.y += p.vy * sdt;
  p.x = Math.max(20, Math.min(CANVAS_W - 20, p.x));
  p.y = Math.max(20, Math.min(CANVAS_H - 20, p.y));
  if (Math.hypot(p.vx, p.vy) > 20) p.angle = Math.atan2(p.vy, p.vx);
  if (p.invuln > 0) p.invuln -= dt;
  p.shield = g.shield; // renderer reads the flag off the player

  // Lane score: riding a lit tide lane pays from the first second.
  const lit = litLaneIndex(g.time);
  const lane = LANES[lit];
  if (p.y >= lane.y && p.y <= lane.y + lane.height) {
    const v = addScore(LANE_SCORE_PER_SEC * sdt, false);
    void v;
  }

  // Auto-fire.
  p.fireT -= sdt;
  if (p.fireT <= 0) { p.fireT = PLAYER.fireInterval; fireBullets(); }

  // Spawning.
  if (!g.banner || g.bannerT <= 0) {
    g.spawnT -= sdt;
    if (g.spawnT <= 0) {
      g.spawnT = spawnInterval(g.current);
      const type = pickType(g.current);
      const pt = spawnPoint(type);
      g.enemies.push(spawnFiend(type, pt.x, pt.y));
    }
  }
  // Motes drift in regularly.
  g.moteT -= sdt;
  if (g.moteT <= 0) {
    g.moteT = 2.2;
    if (g.motes.length < 6) {
      g.motes.push({ x: 80 + Math.random() * 1120, y: 80 + Math.random() * 640, phase: Math.random() * 6 });
    }
  }

  // Effects tick down.
  for (const k of Object.keys(g.effects)) {
    g.effects[k] -= dt;
    if (g.effects[k] <= 0) delete g.effects[k];
  }
  if (g.comboTimer > 0) {
    g.comboTimer -= dt;
    if (g.comboTimer <= 0) { g.comboChain = 0; g.comboMult = 1; }
  }

  // Enemies.
  for (const e of [...g.enemies]) {
    updateFiend(e, sdt, world);
    if (e.x < -120 || e.x > 1450 || e.y < -60 || e.y > 860) {
      g.enemies.splice(g.enemies.indexOf(e), 1);
    }
  }
  // Boss.
  if (g.boss) updateBoss(g.boss, sdt, world);

  // Bullets.
  for (const b of [...g.bullets]) {
    b.x += b.vx * sdt; b.y += b.vy * sdt;
    if (b.x < -20 || b.x > CANVAS_W + 20 || b.y < -20 || b.y > CANVAS_H + 20) {
      g.bullets.splice(g.bullets.indexOf(b), 1);
      continue;
    }
    // Hit a fiend?
    let consumed = false;
    for (const e of [...g.enemies]) {
      if (Math.hypot(b.x - e.x, b.y - e.y) < b.r + e.radius) {
        // Shielded fiends are immune from the front.
        if (e.type === 'shielded') {
          const dot = ((b.vx * Math.cos(e.angle) + b.vy * Math.sin(e.angle)) / (Math.hypot(b.vx, b.vy) || 1));
          if (dot > 0.5) {
            fx.floatText(b.x, b.y - 12, 'BLOCKED', '#94a3b8');
            consumed = true;
            break;
          }
        }
        e.hp -= PLAYER.bulletDamage;
        e.flash = 0.08;
        fx.burst(b.x, b.y, '#fde047', 4, 120);
        consumed = true;
        if (e.hp <= 0) killFiend(e, true);
        break;
      }
    }
    if (consumed) { g.bullets.splice(g.bullets.indexOf(b), 1); continue; }
    // Hit the boss?
    if (g.boss && Math.hypot(b.x - g.boss.x, b.y - g.boss.y) < b.r + g.boss.radius) {
      g.boss.hp -= PLAYER.bulletDamage;
      g.boss.flash = 0.08;
      fx.burst(b.x, b.y, '#fde047', 4, 120);
      g.bullets.splice(g.bullets.indexOf(b), 1);
      if (g.boss.hp <= 0) {
        const boss = g.boss;
        g.boss = null;
        fx.burst(boss.x, boss.y, boss.color, 70, 420);
        fx.addShake(14);
        addScore(SCORE.bossKill, false);
        fx.floatText(boss.x, boss.y - 60, 'WARDEN DOWN  +10,000', '#fde047');
        audio.clear();
        g.bossKills += 1;
        unlockFeat('first-boss');
        if (g.bossKills >= 2) unlockFeat('second-boss');
        if (g.bossKills >= 3) unlockFeat('third-boss');
        clearCurrent();
      }
    }
  }

  // Enemy bullets and mines drift; touching one hurts.
  for (const b of [...g.enemyBullets]) {
    b.x += b.vx * sdt; b.y += b.vy * sdt;
    if (b.x < -30 || b.x > CANVAS_W + 30 || b.y < -30 || b.y > CANVAS_H + 30) {
      g.enemyBullets.splice(g.enemyBullets.indexOf(b), 1);
      continue;
    }
    if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.radius - 4) {
      g.enemyBullets.splice(g.enemyBullets.indexOf(b), 1);
      hurtPlayer();
    }
  }
  for (const m of [...g.mines]) {
    m.life -= sdt;
    m.x += g.windX * 0.2 * sdt;
    if (m.life <= 0) { g.mines.splice(g.mines.indexOf(m), 1); continue; }
    if (Math.hypot(m.x - p.x, m.y - p.y) < 10 + p.radius) {
      g.mines.splice(g.mines.indexOf(m), 1);
      fx.burst(m.x, m.y, '#ef4444', 22, 280);
      hurtPlayer();
    }
  }

  // Fiend contact and graze.
  for (const e of [...g.enemies]) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < e.radius + p.radius) {
      killFiend(e, false); // ramming a fiend costs the moth a life too
      hurtPlayer();
      continue;
    }
    if (!e.grazed && d < e.radius + p.radius + 26) {
      e.grazed = true;
      g.grazes += 1;
      chainEvent();
      const v = addScore(SCORE.graze, true);
      fx.floatText(p.x, p.y - 30, 'GRAZE +' + v, '#fdba74');
      audio.graze();
      unlockFeat('first-graze');
      if (g.grazes >= 10) unlockFeat('grazes-10');
    }
  }
  // Boss contact and graze.
  if (g.boss) {
    const b = g.boss;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < b.radius + p.radius) hurtPlayer();
    else if (!b.grazed && d < b.radius + p.radius + 30) {
      b.grazed = true;
      chainEvent();
      const v = addScore(SCORE.graze, true);
      fx.floatText(p.x, p.y - 30, 'GRAZE +' + v, '#fdba74');
      audio.graze();
    }
  }

  // Motes: magnet pulls them in, touching one banks it.
  for (const m of [...g.motes]) {
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (g.effects['mote-magnet'] > 0 && d < 420) {
      const pull = 420;
      m.x += ((p.x - m.x) / (d || 1)) * pull * sdt;
      m.y += ((p.y - m.y) / (d || 1)) * pull * sdt;
    }
    if (d < 26 + p.radius * 0.5) {
      g.motes.splice(g.motes.indexOf(m), 1);
      g.motesGot += 1;
      chainEvent();
      const v = addScore(SCORE.mote, true);
      fx.floatText(m.x, m.y - 14, '+' + v, '#fde047');
      fx.burst(m.x, m.y, '#fde047', 8, 160);
      audio.mote();
      unlockFeat('first-mote');
    }
  }

  // Relic pickups.
  for (const r of [...g.relics]) {
    if (Math.hypot(r.x - p.x, r.y - p.y) < 30 + p.radius) {
      g.relics.splice(g.relics.indexOf(r), 1);
      applyRelic(r);
    }
  }

  // Ambient drifting embers.
  if (Math.random() < 0.3) fx.emberDrift(Math.random() * CANVAS_W, CANVAS_H - 10);
}

function draw() {
  ctx.save();
  if (fx.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  }
  drawBackground(ctx, g.time, g.windX);
  drawLanes(ctx, g.lanes, litLaneIndex(g.time), g.time);

  if (g.state === 'title') {
    fx.draw(ctx);
    drawTitle(ctx, g.best, g.feats, g.time);
    ctx.restore();
    return;
  }

  drawMotes(ctx, g.motes, g.time);
  drawRelics(ctx, g.relics, g.time);
  drawMines(ctx, g.mines, g.time);
  for (const e of g.enemies) drawFiend(ctx, e);
  if (g.boss) drawBoss(ctx, g.boss, g.time);
  drawBullets(ctx, g.bullets, g.enemyBullets);
  drawPlayer(ctx, g.player, g.time);
  fx.draw(ctx);
  // On the game-over screen the panel carries everything; the HUD and
  // any banner stay out of its way.
  if (g.state !== 'gameover') {
    drawHud(ctx, g);
    if (g.banner) drawBanner(ctx, g.banner.title, g.banner.subtitle);
  }
  if (g.state === 'gameover') drawGameOver(ctx, g, g.time);
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------
// Hooks for screenshots and automated play-tests. ?scene=play puts the
// game mid-current, ?scene=boss jumps to a warden fight, ?scene=gameover
// shows the final screen. The live game never uses these.
// ------------------------------------------------------------------
window.__emberwing = {
  game: g,
  start: startGame,
  state: () => g.state,
  score: () => g.score,
  current: () => g.current,
  lives: () => g.lives,
  boss: () => (g.boss ? g.boss.name : null),
};

function applyScene() {
  const scene = new URLSearchParams(location.search).get('scene');
  if (!scene || scene === 'title') return;
  startGame();
  if (scene === 'play') {
    g.score = 1250;
    g.current = 3;
    g.currentName = 'EMBER DRIFT';
    g.comboChain = 2; g.comboMult = 3; g.comboTimer = 2.4;
    g.killsThisCurrent = 5;
    for (let i = 0; i < 6; i++) {
      const type = ['drifter', 'weaver', 'diver', 'wisp', 'ember', 'spinner'][i];
      g.enemies.push(spawnFiend(type, 700 + i * 80, 140 + i * 90));
    }
    g.motes.push({ x: 500, y: 300, phase: 1 }, { x: 900, y: 500, phase: 2 });
    g.banner = null; g.bannerT = 0;
  } else if (scene === 'boss') {
    g.score = 8450;
    g.current = 4;
    g.currentName = 'STORM WARDEN';
    g.boss = makeBoss('HOWLING GALE');
    g.boss.hp = Math.floor(g.boss.maxHp * 0.7);
    g.boss.state = 'GUST';
    g.killsThisCurrent = 4;
    for (let i = 0; i < 3; i++) g.enemies.push(spawnFiend('gust', 800 + i * 120, 200 + i * 120));
    g.banner = null; g.bannerT = 0;
  } else if (scene === 'gameover') {
    g.score = 18230;
    g.best = Math.max(g.best, 18230);
    g.current = 6;
    g.currentName = 'CINDER RAIN';
    g.quota = 16;
    g.kills = 47; g.grazes = 12; g.bestCombo = 6;
    g.feats.add('first-graze'); g.feats.add('first-mote'); g.feats.add('combo-x4');
    g.feats.add('current-2'); g.feats.add('current-4'); g.feats.add('first-boss');
    g.banner = null; g.bannerT = 0;
    g.state = 'gameover';
  }
}

applyScene();
requestAnimationFrame(frame);

// Enemies: fourteen ember-fiends, each with its own readable behaviour,
// plus the three storm wardens with named, visible attack states.
import { FIENDS, BOSSES } from './config.js';

let nextId = 1;

export function spawnFiend(type, x, y) {
  const def = FIENDS[type];
  return {
    id: nextId++, kind: 'fiend', type,
    x, y, vx: 0, vy: 0,
    hp: def.hp, maxHp: def.hp,
    radius: def.radius, score: def.score, color: def.color, shape: def.shape,
    t: 0, phase: Math.random() * Math.PI * 2,
    state: 'enter', stateT: 0, angle: Math.PI,
    grazed: false, flash: 0,
    baseSpeed: def.speed,
    mineT: 2, shotT: 1.5, burstT: 2,
    targetX: x, targetY: y,
  };
}

function toward(e, tx, ty, speed) {
  const dx = tx - e.x, dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: (dx / d) * speed, y: (dy / d) * speed };
}

// One behaviour per type. `w` is the world the fiend can read and poke:
// player position, wind, and spawners for bullets, mines and fiends.
export function updateFiend(e, dt, w) {
  e.t += dt;
  e.stateT += dt;
  if (e.flash > 0) e.flash -= dt;
  const p = w.player;

  switch (e.type) {
    case 'drifter': {
      // Slow straight glide, carried a little by the wind.
      if (e.state === 'enter') { e.vx = -e.baseSpeed; e.vy = 20; e.state = 'go'; }
      e.vx += w.windX * 0.3 * dt;
      break;
    }
    case 'weaver': {
      // Sine wave across the screen.
      e.vx = -e.baseSpeed;
      e.vy = Math.sin(e.t * 3 + e.phase) * 130;
      break;
    }
    case 'diver': {
      // Telegraph, then dive at the moth.
      if (e.state === 'enter') { e.vx = -40; e.vy = 0; e.state = 'hover'; e.stateT = 0; }
      else if (e.state === 'hover') {
        e.vx *= 0.98; e.vy *= 0.98;
        if (e.stateT > 0.7) {
          const v = toward(e, p.x, p.y, 420);
          e.vx = v.x; e.vy = v.y;
          e.state = 'dive'; e.stateT = 0;
        }
      } else if (e.state === 'dive' && e.stateT > 0.9) { e.state = 'hover'; e.stateT = 0; }
      break;
    }
    case 'splitter': {
      e.vx = -e.baseSpeed;
      e.vy = Math.sin(e.t * 2 + e.phase) * 50;
      break;
    }
    case 'shielded': {
      // Armoured from the front: approach head-on, shield facing the moth.
      const v = toward(e, p.x, p.y, e.baseSpeed);
      e.vx = v.x * 0.6; e.vy = v.y * 0.6;
      e.angle = Math.atan2(p.y - e.y, p.x - e.x);
      break;
    }
    case 'sniper': {
      // Stop, aim a visible line, fire one fast ember bolt.
      if (e.state === 'enter') { e.vx = -e.baseSpeed; e.state = 'move'; e.stateT = 0; }
      else if (e.state === 'move' && e.stateT > 1.2) { e.state = 'aim'; e.stateT = 0; }
      else if (e.state === 'aim') {
        e.vx *= 0.9; e.vy *= 0.9;
        e.angle = Math.atan2(p.y - e.y, p.x - e.x);
        if (e.stateT > 0.8) {
          w.addEnemyBullet(e.x, e.y, Math.cos(e.angle) * 380, Math.sin(e.angle) * 380, 6, '#f43f5e');
          e.state = 'move'; e.stateT = 0;
        }
      }
      break;
    }
    case 'spinner': {
      // Spin in place, firing a radial ring every couple of seconds.
      e.vx = -25; e.vy = Math.sin(e.t * 1.5 + e.phase) * 40;
      e.burstT -= dt;
      if (e.burstT <= 0) {
        e.burstT = 2.2;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + e.phase;
          w.addEnemyBullet(e.x, e.y, Math.cos(a) * 170, Math.sin(a) * 170, 5, '#facc15');
        }
      }
      break;
    }
    case 'dasher': {
      // Sit still, flash, then shoot across the screen at the moth.
      if (e.state === 'enter') { e.vx = 0; e.vy = 0; e.state = 'idle'; e.stateT = 0; }
      else if (e.state === 'idle' && e.stateT > 1.2) {
        const v = toward(e, p.x, p.y, 520);
        e.vx = v.x; e.vy = v.y;
        e.state = 'dash'; e.stateT = 0;
      } else if (e.state === 'dash' && e.stateT > 0.55) {
        e.vx = 0; e.vy = 0; e.state = 'idle'; e.stateT = 0;
      }
      break;
    }
    case 'miner': {
      // Drift down slowly, dropping floating ember mines.
      e.vx = -30; e.vy = 35;
      e.mineT -= dt;
      if (e.mineT <= 0) {
        e.mineT = 2.5;
        w.addMine(e.x, e.y);
      }
      break;
    }
    case 'wisp': {
      // Tiny, fast, swarms the moth with jitter.
      const v = toward(e, p.x, p.y, e.baseSpeed);
      const jx = Math.sin(e.t * 9 + e.phase) * 60;
      const jy = Math.cos(e.t * 7 + e.phase) * 60;
      e.vx = v.x + jx; e.vy = v.y + jy;
      break;
    }
    case 'ember': {
      // Falls from above trailing fire, swaying side to side.
      e.vx = Math.sin(e.t * 2 + e.phase) * 40;
      e.vy = e.baseSpeed;
      break;
    }
    case 'gust': {
      // Carried by the tide-wind itself: very fast along the wind.
      e.vx = w.windX * 2.4 - 40;
      e.vy = w.windY * 2.4 + Math.sin(e.t * 4 + e.phase) * 30;
      break;
    }
    case 'lantern-thief': {
      // Hunts the nearest light mote, steals it, then flees to the edge.
      if (e.state === 'enter') { e.state = 'hunt'; }
      if (e.state === 'hunt') {
        const mote = w.nearestMote(e.x, e.y);
        if (mote) {
          const v = toward(e, mote.x, mote.y, e.baseSpeed * 1.4);
          e.vx = v.x; e.vy = v.y;
          if (Math.hypot(mote.x - e.x, mote.y - e.y) < 24) {
            w.stealMote(mote);
            e.state = 'flee';
          }
        } else {
          const v = toward(e, p.x, p.y, e.baseSpeed * 0.7);
          e.vx = v.x; e.vy = v.y;
        }
      } else {
        e.vx = 260; e.vy = -60;
      }
      break;
    }
    case 'cinder': {
      // Slow ember that bursts into three bolts when it dies (see main.js).
      e.vx = -e.baseSpeed;
      e.vy = Math.sin(e.t * 2.5 + e.phase) * 60;
      break;
    }
    default: {
      e.vx = -e.baseSpeed;
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  // Fiends never leave the top or bottom of the valley.
  if (e.y < 20) e.y = 20;
  if (e.y > 780) e.y = 780;
}

// ---------------------------------------------------------------- bosses

export function makeBoss(name) {
  const def = BOSSES[name];
  return {
    id: nextId++, kind: 'boss', name,
    x: 1050, y: 400, vx: 0, vy: 0,
    hp: def.hp, maxHp: def.hp,
    radius: def.radius, score: def.score, color: def.color,
    t: 0, state: def.states[2], stateT: 0, stateIdx: 2,
    states: def.states, intro: def.intro,
    grazed: false, flash: 0, shotT: 1,
  };
}

function bossNextState(b) {
  b.stateIdx = (b.stateIdx + 1) % b.states.length;
  b.state = b.states[b.stateIdx];
  b.stateT = 0;
}

export function updateBoss(b, dt, w) {
  b.t += dt;
  b.stateT += dt;
  if (b.flash > 0) b.flash -= dt;
  const p = w.player;

  if (b.name === 'HOWLING GALE') {
    if (b.state === 'GUST') {
      // Wind shoves everything; the warden spawns gust-fiends.
      w.windPush = 2.2;
      b.vx = -60; b.vy = Math.sin(b.t * 2) * 120;
      b.shotT -= dt;
      if (b.shotT <= 0) { b.shotT = 2.4; w.spawnFiendAt('gust', b.x - 40, b.y); }
      if (b.stateT > 3.2) bossNextState(b);
    } else if (b.state === 'SWEEP') {
      // Sweep across the screen trailing ember bolts.
      b.vx = -260; b.vy = Math.cos(b.t * 1.4) * 160;
      b.shotT -= dt;
      if (b.shotT <= 0) {
        b.shotT = 0.35;
        w.addEnemyBullet(b.x - 30, b.y, -260, (Math.random() - 0.5) * 160, 6, '#7dd3fc');
      }
      if (b.x < 260 || b.stateT > 4) { bossNextState(b); b.x = Math.max(b.x, 300); }
    } else { // CALM
      b.vx = -20; b.vy = Math.sin(b.t) * 30;
      if (b.stateT > 2.4) bossNextState(b);
    }
  } else if (b.name === 'STATIC CROWN') {
    if (b.state === 'CHARGE') {
      // Hang still, gathering charge, sparks crackling.
      b.vx *= 0.9; b.vy *= 0.9;
      b.shotT -= dt;
      if (b.shotT <= 0) {
        b.shotT = 0.4;
        const a = Math.random() * Math.PI * 2;
        w.addEnemyBullet(b.x, b.y, Math.cos(a) * 120, Math.sin(a) * 120, 4, '#facc15');
      }
      if (b.stateT > 2.2) bossNextState(b);
    } else if (b.state === 'SPARK') {
      // Three radial bursts in quick succession.
      b.shotT -= dt;
      if (b.shotT <= 0) {
        b.shotT = 0.7;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + b.t;
          w.addEnemyBullet(b.x, b.y, Math.cos(a) * 200, Math.sin(a) * 200, 5, '#facc15');
        }
      }
      b.vx = -40; b.vy = Math.sin(b.t * 2) * 60;
      if (b.stateT > 2.4) bossNextState(b);
    } else { // VENT
      b.vx = 40; b.vy = -30;
      b.shotT -= dt;
      if (b.shotT <= 0) { b.shotT = 1.1; w.addMine(b.x - 20, b.y); }
      if (b.stateT > 2.6) bossNextState(b);
    }
  } else { // THE BLACK TIDE
    if (b.state === 'SURGE') {
      const v = toward(b, p.x, p.y, 300);
      b.vx = v.x; b.vy = v.y;
      if (b.stateT > 2.2) bossNextState(b);
    } else if (b.state === 'CRASH') {
      // A heavy crash: one big radial burst plus mines.
      b.vx *= 0.85; b.vy *= 0.85;
      b.shotT -= dt;
      if (b.shotT <= 0) {
        b.shotT = 1.4;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          w.addEnemyBullet(b.x, b.y, Math.cos(a) * 220, Math.sin(a) * 220, 6, '#a78bfa');
        }
        w.addMine(b.x - 30, b.y + 30);
        w.addMine(b.x - 30, b.y - 30);
      }
      if (b.stateT > 2.8) bossNextState(b);
    } else { // EBB
      b.vx = 120; b.vy = Math.sin(b.t) * 40;
      if (b.x > 1100) b.vx = 0;
      if (b.stateT > 2.6) bossNextState(b);
    }
  }

  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.y < 70) b.y = 70;
  if (b.y > 730) b.y = 730;
  if (b.x < 220) b.x = 220;
  if (b.x > 1180) b.x = 1180;
}

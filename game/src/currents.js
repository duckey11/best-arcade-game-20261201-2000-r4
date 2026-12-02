// Currents: spawn patterns, escalation and the tide-wind itself.
// Each current has its own wind angle and speed; the wind pushes the
// moth and the gust-fiends, and one lit lane always pays score.
import { currentDef, LANES } from './config.js';

// Wind vector for a current, in pixels per second.
export function windOf(current) {
  const def = currentDef(current);
  const a = (def.windAngle * Math.PI) / 180;
  return { x: Math.cos(a) * def.windSpeed, y: Math.sin(a) * def.windSpeed, def };
}

// The lit lane rotates slowly so the player keeps moving to stay in the
// paying wind; at least one lane is always lit.
export function litLaneIndex(timeSec) {
  return Math.floor(timeSec / 6) % LANES.length;
}

// Pick a spawn point for a fiend of the given type: most enter from the
// right edge, embers drop from the top, wisps slip in from either side.
export function spawnPoint(type, rand) {
  const r = rand || Math.random;
  if (type === 'ember') return { x: 100 + r() * 1080, y: -20 };
  if (type === 'wisp' && r() < 0.25) return { x: -20, y: 80 + r() * 640 };
  return { x: 1300, y: 60 + r() * 680 };
}

// Choose the next fiend type for this current, weighted toward the
// current's own mix, with a rare off-mix surprise.
export function pickType(current, rand) {
  const r = rand || Math.random;
  const def = currentDef(current);
  const mix = def.mix;
  if (r() < 0.12) {
    const all = ['drifter', 'weaver', 'diver', 'splitter', 'shielded', 'sniper', 'spinner', 'dasher', 'miner', 'wisp', 'ember', 'gust', 'lantern-thief', 'cinder'];
    return all[Math.floor(r() * all.length)];
  }
  return mix[Math.floor(r() * mix.length)];
}

// How fast this current spawns, and how many fiends must fall to clear it.
export function spawnInterval(current) {
  return currentDef(current).spawnEvery;
}
export function clearQuota(current) {
  return currentDef(current).quota;
}
export function bossName(current) {
  return currentDef(current).boss || null;
}
export function currentTitle(current) {
  const def = currentDef(current);
  return `CURRENT ${def.n} — ${def.name}`;
}

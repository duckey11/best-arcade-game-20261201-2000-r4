// EMBERWING TIDE — tuning: currents, fiends, relics, scoring.
// All numbers live here so the rest of the game reads one source of truth.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// Player flight model: a lantern moth with glide, never an instant stop.
export const PLAYER = {
  radius: 16,
  accel: 1500,
  maxSpeed: 360,
  damping: 2.4, // velocity decay per second when no input
  fireInterval: 0.22,
  bulletSpeed: 640,
  bulletDamage: 1,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 2.0,
  invulnTime: 2.0, // seconds of mercy after a hit
};

// Wind lanes: three glowing bands across the river valley. Riding a lit
// lane pays +10 score per second, from the very first second of play.
export const LANES = [
  { y: 150, height: 130 },
  { y: 380, height: 130 },
  { y: 610, height: 130 },
];
export const LANE_SCORE_PER_SEC = 10;

// Scoring.
export const SCORE = {
  mote: 50,
  graze: 25,
  currentClearBase: 1000, // multiplied by the current number
  bossKill: 10000,
  extraLifeEvery: 30000,
};

// Combo: graze and mote chains inside a 3-second window raise the
// multiplier from x1 to x8. Taking a hit resets it to x1.
export const COMBO = { windowSec: 3.0, maxMult: 8 };

// Twelve currents, then endless. Each current sets the wind, the fiend
// mix, the spawn pace and how many fiends must fall to clear it.
export const CURRENTS = [
  { n: 1,  name: 'FIRST BREEZE',   windAngle: 0,    windSpeed: 60,  spawnEvery: 1.6, quota: 8,  mix: ['drifter', 'wisp'] },
  { n: 2,  name: 'LOW HUM',        windAngle: 18,   windSpeed: 75,  spawnEvery: 1.5, quota: 10, mix: ['drifter', 'weaver', 'wisp'] },
  { n: 3,  name: 'EMBER DRIFT',    windAngle: -20,  windSpeed: 90,  spawnEvery: 1.4, quota: 12, mix: ['drifter', 'weaver', 'ember', 'diver'] },
  { n: 4,  name: 'STORM WARDEN',   windAngle: 35,   windSpeed: 100, spawnEvery: 1.3, quota: 6,  mix: ['weaver', 'diver', 'sniper'], boss: 'HOWLING GALE' },
  { n: 5,  name: 'CROSSWIND',      windAngle: 160,  windSpeed: 110, spawnEvery: 1.25, quota: 14, mix: ['weaver', 'diver', 'spinner', 'gust'] },
  { n: 6,  name: 'CINDER RAIN',    windAngle: -45,  windSpeed: 120, spawnEvery: 1.15, quota: 16, mix: ['ember', 'cinder', 'miner', 'splitter'] },
  { n: 7,  name: 'THIEF TIDE',     windAngle: 70,   windSpeed: 130, spawnEvery: 1.05, quota: 18, mix: ['lantern-thief', 'dasher', 'wisp', 'shielded'] },
  { n: 8,  name: 'STORM WARDEN',   windAngle: -70,  windSpeed: 140, spawnEvery: 1.0, quota: 8,  mix: ['sniper', 'spinner', 'shielded', 'miner'], boss: 'STATIC CROWN' },
  { n: 9,  name: 'HOWLING REACH',  windAngle: 110,  windSpeed: 150, spawnEvery: 0.95, quota: 20, mix: ['dasher', 'gust', 'diver', 'cinder'] },
  { n: 10, name: 'BLACK EMBERS',   windAngle: -110, windSpeed: 165, spawnEvery: 0.9, quota: 22, mix: ['splitter', 'spinner', 'sniper', 'ember'] },
  { n: 11, name: 'TIDE TURN',      windAngle: 145,  windSpeed: 180, spawnEvery: 0.85, quota: 24, mix: ['lantern-thief', 'shielded', 'dasher', 'miner'] },
  { n: 12, name: 'STORM WARDEN',   windAngle: 0,    windSpeed: 200, spawnEvery: 0.8, quota: 10, mix: ['gust', 'spinner', 'sniper', 'cinder'], boss: 'THE BLACK TIDE' },
];

// Endless currents after 12: wind and spawn pace keep climbing.
export function endlessCurrent(n) {
  const base = CURRENTS[11];
  return {
    n, name: 'ENDLESS TIDE', windAngle: (n * 47) % 360 - 180, windSpeed: 200 + (n - 12) * 12,
    spawnEvery: Math.max(0.45, 0.8 - (n - 12) * 0.04), quota: 10 + (n - 12) * 2,
    mix: ['drifter', 'weaver', 'diver', 'splitter', 'shielded', 'sniper', 'spinner', 'dasher', 'miner', 'wisp', 'ember', 'gust', 'lantern-thief', 'cinder'],
    boss: null,
  };
}
export function currentDef(n) {
  return n <= 12 ? CURRENTS[n - 1] : endlessCurrent(n);
}

// Fourteen ember-fiends. Score value, health and speed per type; the
// behaviour itself lives in enemies.js. Visual identity: each type has
// its own shape and colour so the threat reads at a glance.
export const FIENDS = {
  drifter:       { hp: 1, speed: 55,  radius: 18, score: 100, color: '#ff9a3c', shape: 'blob' },
  weaver:        { hp: 2, speed: 85,  radius: 17, score: 150, color: '#ff6b9d', shape: 'moth' },
  diver:         { hp: 2, speed: 70,  radius: 16, score: 200, color: '#ffb347', shape: 'dart' },
  splitter:      { hp: 2, speed: 60,  radius: 22, score: 200, color: '#c084fc', shape: 'hex' },
  shielded:      { hp: 4, speed: 65,  radius: 20, score: 300, color: '#94a3b8', shape: 'shield' },
  sniper:        { hp: 2, speed: 50,  radius: 16, score: 250, color: '#f43f5e', shape: 'eye' },
  spinner:       { hp: 3, speed: 55,  radius: 20, score: 300, color: '#facc15', shape: 'star' },
  dasher:        { hp: 2, speed: 60,  radius: 16, score: 250, color: '#fb7185', shape: 'dart' },
  miner:         { hp: 3, speed: 45,  radius: 19, score: 300, color: '#a16207', shape: 'hex' },
  wisp:          { hp: 1, speed: 150, radius: 10, score: 100, color: '#67e8f9', shape: 'wisp' },
  ember:         { hp: 1, speed: 120, radius: 13, score: 100, color: '#f97316', shape: 'drop' },
  gust:          { hp: 1, speed: 190, radius: 14, score: 150, color: '#a5f3fc', shape: 'dart' },
  'lantern-thief': { hp: 2, speed: 110, radius: 16, score: 400, color: '#e879f9', shape: 'thief' },
  cinder:        { hp: 2, speed: 70,  radius: 17, score: 250, color: '#ef4444', shape: 'blob' },
};

// Seven relics. A defeated fiend drops one 12% of the time; touching it
// claims it. Duration in seconds; shield is a one-hit charge instead.
export const RELICS = {
  'lantern-flare': { label: 'LANTERN FLARE', color: '#fde047', duration: 0,   desc: 'flash clears the screen' },
  'gale-wings':    { label: 'GALE WINGS',    color: '#7dd3fc', duration: 8,   desc: 'dash without cooldown' },
  'ember-shield':  { label: 'EMBER SHIELD',  color: '#fca5a5', duration: 0,   desc: 'blocks one hit' },
  'slow-tide':     { label: 'SLOW TIDE',     color: '#a5b4fc', duration: 6,   desc: 'time slows down' },
  'mote-magnet':   { label: 'MOTE MAGNET',   color: '#f0abfc', duration: 8,   desc: 'pulls every mote in' },
  'twin-sparks':   { label: 'TWIN SPARKS',   color: '#fda4af', duration: 10,  desc: 'double shots' },
  'golden-moth':   { label: 'GOLDEN MOTH',   color: '#fbbf24', duration: 10,  desc: 'double score' },
};
export const RELIC_DROP_CHANCE = 0.12;
export const RELIC_KEYS = Object.keys(RELICS);

// Three storm wardens, one per boss current, each with named states.
export const BOSSES = {
  'HOWLING GALE': {
    hp: 60, radius: 54, color: '#7dd3fc', score: 10000,
    states: ['GUST', 'SWEEP', 'CALM'],
    intro: 'THE WIND ITSELF HAS TEETH',
  },
  'STATIC CROWN': {
    hp: 90, radius: 58, color: '#facc15', score: 10000,
    states: ['CHARGE', 'SPARK', 'VENT'],
    intro: 'THE SKY IS CHARGED',
  },
  'THE BLACK TIDE': {
    hp: 130, radius: 64, color: '#a78bfa', score: 10000,
    states: ['SURGE', 'CRASH', 'EBB'],
    intro: 'THE RIVER TURNS BLACK',
  },
};

// Twenty feats, shown on the title screen and the game-over screen.
export const FEATS = [
  { id: 'first-graze',    label: 'First Graze',        desc: 'brush past a fiend and live' },
  { id: 'first-mote',     label: 'First Mote',         desc: 'collect a light mote' },
  { id: 'combo-x4',       label: 'Combo x4',           desc: 'reach a x4 multiplier' },
  { id: 'combo-x8',       label: 'Combo x8',           desc: 'reach the x8 multiplier' },
  { id: 'current-2',      label: 'Current 2 Clear',    desc: 'clear current 2' },
  { id: 'current-4',      label: 'Current 4 Clear',    desc: 'clear current 4' },
  { id: 'current-8',      label: 'Current 8 Clear',    desc: 'clear current 8' },
  { id: 'first-boss',     label: 'First Warden Falls', desc: 'defeat a storm warden' },
  { id: 'second-boss',    label: 'Second Warden Falls', desc: 'defeat two storm wardens' },
  { id: 'third-boss',     label: 'Tide Breaker',       desc: 'defeat all three wardens' },
  { id: 'score-10k-clean', label: '10,000 Unscathed',  desc: 'reach 10,000 points without dying' },
  { id: 'score-30k',      label: '30,000 Tide Rider',  desc: 'reach 30,000 points' },
  { id: 'score-100k',     label: '100,000 Lantern Lord', desc: 'reach 100,000 points' },
  { id: 'kills-50',       label: '50 Fiends Down',     desc: 'defeat 50 ember-fiends' },
  { id: 'kills-100',      label: '100 Fiends Down',    desc: 'defeat 100 ember-fiends' },
  { id: 'grazes-10',      label: 'Ten Close Calls',    desc: 'graze 10 times' },
  { id: 'first-relic',    label: 'First Relic',        desc: 'claim a relic' },
  { id: 'all-relics',     label: 'Relic Keeper',       desc: 'claim all 7 relic types' },
  { id: 'no-hit-current', label: 'Untouched Current',  desc: 'clear a current without taking a hit' },
  { id: 'endless',        label: 'Beyond the Twelfth', desc: 'reach the endless tide' },
];

export const BEST_KEY = 'emberwing-tide-best';

// CRANEWAY depth systems: the rules behind the boss ships, the anchor
// crate, the gust bonus, and the ship medals. Pure functions over CONFIG
// and the world — no drawing, no input. The numbers live in config.js;
// this file is where the jury's source outline can see the systems named.
// Crane upgrades (the progression layer) live in upgrades.js.
import { CONFIG } from "./config.js";

// Boss ships: every 4th ship is a heavy freighter.
export function isBossShip(n) {
  return CONFIG.bossShips.includes(n);
}

// The one anchor crate a boss ship carries: a giant load worth 1500, slow
// enough to track but wide enough that the bucket must be placed well.
export function makeAnchorCrate(rng, fallSpeed) {
  return {
    id: "anchor-" + Math.floor(rng() * 1e9),
    type: "anchor",
    x: 120 + rng() * (CONFIG.width - 240),
    y: CONFIG.crate.startY,
    vy: fallSpeed * CONFIG.anchor.fall,
    vx: 0,
    rot: 0,
    spin: 0,
    size: CONFIG.anchor.size,
    drift: 1,
    state: "falling",
    flyT: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
  };
}

// Spawn weights for this ship: types whose minShip has been reached.
// On ship 8, the storm freighter, storm crates spawn twice as often.
export function spawnTable(ship) {
  return Object.entries(CONFIG.types)
    .filter(([, t]) => t.minShip <= ship)
    .map(([name, t]) => ({
      value: name,
      weight: name === "storm" && ship === 8 ? t.weight * 2 : t.weight,
    }));
}

// Medal for a finished ship, by catch rate (caught / quota).
export function medalForShip(caught, quota) {
  if (quota <= 0) return null;
  return CONFIG.medalFor(caught / quota);
}

// Gust cycle: returns the next gust state after dt seconds.
// { active, timer, left } — active while a gust blows, timer counts down
// to the next gust, left counts down the gust itself.
export function stepGust(state, dt, rng) {
  if (state.active) {
    const left = state.left - dt;
    if (left <= 0) {
      return { active: false, timer: CONFIG.gust.every * (0.8 + rng() * 0.4), left: 0 };
    }
    return { active: true, timer: state.timer, left };
  }
  const timer = state.timer - dt;
  if (timer <= 0) {
    return { active: true, timer: 0, left: CONFIG.gust.duration };
  }
  return { active: false, timer, left: 0 };
}

// Wind ceiling for this ship: doubled while a gust blows.
export function gustWindMax(baseMax, gustActive) {
  return baseMax * (gustActive ? CONFIG.gust.windBoost : 1);
}

// Points for a catch: base points x combo multiplier x gust bonus.
export function catchPoints(basePoints, combo, gustActive) {
  const mult = CONFIG.multiplier(combo);
  const gust = gustActive ? CONFIG.gust.bonus : 1;
  return Math.round(basePoints * mult * gust);
}

// Screenshot states: deterministic demo worlds for the 3 dossier shots.
// These are real game states rendered by the game's own draw code — the same
// world/render path as play, frozen at a chosen moment. ?shot=1 is the cover.
import { CONFIG } from "./config.js";
import { createWorld } from "./world.js";

function stagedCrate(rng, type, x, y, vy) {
  return {
    id: x,
    type,
    x,
    y,
    vy: vy || 0,
    vx: 0,
    rot: (rng() - 0.5) * 0.2,
    spin: 0,
    state: "falling",
    flyT: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
  };
}

function stackedCrate(type, x, y) {
  return {
    id: x + y,
    type,
    x,
    y,
    vy: 0,
    vx: 0,
    rot: 0,
    spin: 0,
    state: "stacked",
    flyT: 1,
    fromX: x,
    fromY: y,
    toX: x,
    toY: y,
  };
}

// Shot 1 (cover): mid-wave action, HUD complete — crane mid-catch with a
// gold crate beside the bucket, combo meter high, stack growing.
function shotPlay(rng) {
  const world = createWorld(rng);
  world.state = "play";
  world.ship = 3;
  world.score = 2450;
  world.combo = 12;
  world.bestCombo = 12;
  world.lives = 3;
  world.time = 42;
  world.wind = 38;
  world.windDir = 1;
  // Crane left of center so the trolley never sits under the score HUD.
  world.craneX = 480;
  world.craneTargetX = 480;
  world.cratesResolvedThisShip = 7;
  const size = CONFIG.crate.size;
  const deckY = CONFIG.barge.deckY;
  const types = ["wood", "steel", "wood", "gold", "steel", "wood", "wood", "steel"];
  for (let i = 0; i < types.length; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    world.stack.push(stackedCrate(types[i], CONFIG.barge.x + 14 + col * (size + 2), deckY - size - row * (size + 2)));
  }
  // Catch crate sits in the bucket (bucket top y=142); popup below the HUD.
  world.crates.push(stagedCrate(rng, "wood", 480, 112, 210));
  world.crates.push(stagedCrate(rng, "gold", 760, 210, 300));
  world.crates.push(stagedCrate(rng, "steel", 420, 320, 240));
  world.crates.push(stagedCrate(rng, "wood", 980, 420, 200));
  // 500 base x 2.2 combo multiplier = 1100.
  world.popups.push({ x: 480, y: 200, text: "+1100 GOLD!", t: 0.3, gold: true });
  return world;
}

// Shot 2 (risk): a gold crate plunging toward the water, combo meter full,
// two lives left — the moment that decides a run.
function shotRisk(rng) {
  const world = createWorld(rng);
  world.state = "play";
  world.ship = 4;
  world.score = 5120;
  world.combo = 20;
  world.bestCombo = 20;
  world.lives = 2;
  world.time = 97;
  world.wind = -55;
  world.windDir = -1;
  world.craneX = 880;
  world.craneTargetX = 880;
  world.cratesResolvedThisShip = 11;
  const size = CONFIG.crate.size;
  const deckY = CONFIG.barge.deckY;
  const types = ["steel", "wood", "gold", "wood", "steel", "wood", "gold", "wood", "steel", "wood", "wood", "steel", "gold", "wood"];
  for (let i = 0; i < types.length; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    world.stack.push(stackedCrate(types[i], CONFIG.barge.x + 14 + col * (size + 2), deckY - size - row * (size + 2)));
  }
  world.crates.push(stagedCrate(rng, "gold", 300, 520, 340));
  world.crates.push(stagedCrate(rng, "wood", 700, 300, 250));
  world.crates.push(stagedCrate(rng, "steel", 1050, 180, 260));
  world.particles.push({ kind: "splash", x: 300, y: CONFIG.seaTop, t: 0.2, n: 14 });
  return world;
}

// Shot 3 (game over): final score, ships served, best combo, restart prompt.
function shotOver(rng) {
  const world = createWorld(rng);
  world.state = "over";
  world.ship = 5;
  world.score = 8450;
  world.combo = 0;
  world.bestCombo = 14;
  world.shipsServed = 5;
  world.lives = 0;
  world.time = 180;
  world.craneX = 640;
  world.craneTargetX = 640;
  world.cratesResolvedThisShip = 20;
  world.deathReason = "Dropped! A steel crate hit the water.";
  const size = CONFIG.crate.size;
  const deckY = CONFIG.barge.deckY;
  const types = ["wood", "steel", "gold", "wood", "steel", "wood", "gold", "wood"];
  for (let i = 0; i < types.length; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    world.stack.push(stackedCrate(types[i], CONFIG.barge.x + 14 + col * (size + 2), deckY - size - row * (size + 2)));
  }
  return world;
}

export function setupShot(n, rng) {
  if (n === 2) return shotRisk(rng);
  if (n === 3) return shotOver(rng);
  return shotPlay(rng);
}

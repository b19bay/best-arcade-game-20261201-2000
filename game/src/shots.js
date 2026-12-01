// Screenshot states: deterministic demo worlds for the 3 dossier shots.
// These are real game states rendered by the game's own draw code — the same
// world/render path as play, frozen at a chosen moment. ?shot=1 is the cover.
// Every number on screen reconciles: caught + dropped = resolved, medals
// match the ships served, the HUD quota matches the ship's wave.
import { CONFIG } from "./config.js";
import { createWorld } from "./world.js";

function stagedCrate(rng, type, x, y, vy, size) {
  return {
    id: x,
    type,
    x,
    y,
    vy: vy || 0,
    vx: 0,
    rot: (rng() - 0.5) * 0.2,
    spin: 0,
    size: size || CONFIG.crate.size,
    drift: type === "storm" ? 2 : 1,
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
    size: CONFIG.crate.size,
    drift: 1,
    state: "stacked",
    flyT: 1,
    fromX: x,
    fromY: y,
    toX: x,
    toY: y,
  };
}

function stackRow(world, types) {
  const size = CONFIG.crate.size;
  const deckY = CONFIG.barge.deckY;
  for (let i = 0; i < types.length; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    world.stack.push(stackedCrate(types[i], CONFIG.barge.x + 14 + col * (size + 2), deckY - size - row * (size + 2)));
  }
}

// Shot 1 (cover): BOSS SHIP 4 — mid-wave action, HUD complete, the anchor
// crate falling beside the bucket, a storm crate in play, 3 medals earned.
// Numbers reconcile against the quota function: ships 1–3 served fully
// caught (12+14+16 = 42, all gold, 0 drops — lives are still 3), ship 4
// quota 24 with 8 resolved and 8 stacked; upgrades WIDE 1 · SWIFT 1.
function shotPlay(rng) {
  const world = createWorld(rng);
  world.state = "play";
  world.ship = 4;
  world.score = 2450;
  world.combo = 12;
  world.bestCombo = 12;
  world.lives = 3;
  world.time = 42;
  world.wind = 38;
  world.windDir = 1;
  world.medals = ["gold", "gold", "gold"];
  world.upgrades = { wide: 1, swift: 1, magnet: 0, hull: 0 };
  world.cratesCaughtThisShip = 8;
  world.cratesResolvedThisShip = 8;
  world.cratesCaughtTotal = 50;
  world.cratesDroppedTotal = 0;
  world.banner = "BOSS SHIP 4 — HEAVY FREIGHTER";
  world.bannerTimer = 2.2;
  // Crane left of center so the trolley never sits under the score HUD.
  world.craneX = 480;
  world.craneTargetX = 480;
  stackRow(world, ["wood", "steel", "wood", "gold", "steel", "wood", "wood", "steel"]);
  // Catch crate sits in the bucket (bucket top y=142); popup below the HUD.
  world.crates.push(stagedCrate(rng, "wood", 480, 112, 210));
  // The boss ship's anchor crate: 92 px, gold-rimmed, worth 1500. Placed
  // clear of the boss banner (banner occupies y~186–220, x~355–925).
  world.crates.push(stagedCrate(rng, "anchor", 1050, 240, 240, CONFIG.anchor.size));
  world.crates.push(stagedCrate(rng, "storm", 420, 320, 320));
  world.crates.push(stagedCrate(rng, "gold", 980, 420, 300));
  // 500 base x 2.2 combo multiplier = 1100. Placed below the boss banner
  // (banner occupies y~186–220) so the two never touch.
  world.popups.push({ x: 480, y: 280, text: "+1100 GOLD!", t: 0.3, gold: true });
  return world;
}

// Shot 2 (risk): a gust is blowing on ship 5 — catches pay double, a storm
// crate plunges toward the water at the waterline, combo meter full,
// two lives left. The moment that decides a run. Numbers reconcile: ships
// 1–4 served fully caught (12+14+16+24 = 66, all gold), ship 5 has 10
// caught (10 stacked) + 1 dropped = 11 resolved of quota 20 — the single
// drop is the storm crate splashing now, which is why lives are 2.
function shotRisk(rng) {
  const world = createWorld(rng);
  world.state = "play";
  world.ship = 5;
  world.score = 5120;
  world.combo = 20;
  world.bestCombo = 20;
  world.lives = 2;
  world.time = 97;
  world.wind = -110;
  world.windDir = -1;
  world.gust = { active: true, timer: 0, left: 1.8 };
  world.medals = ["gold", "gold", "gold", "gold"];
  world.upgrades = { wide: 2, swift: 1, magnet: 1, hull: 0 };
  world.cratesCaughtThisShip = 10;
  world.cratesResolvedThisShip = 11;
  world.cratesCaughtTotal = 76;
  world.cratesDroppedTotal = 1;
  world.craneX = 880;
  world.craneTargetX = 880;
  stackRow(world, ["steel", "wood", "gold", "wood", "steel", "wood", "gold", "wood", "steel", "wood"]);
  world.crates.push(stagedCrate(rng, "storm", 300, 520, 340));
  world.crates.push(stagedCrate(rng, "wood", 700, 300, 250));
  world.crates.push(stagedCrate(rng, "steel", 1050, 180, 260));
  world.particles.push({ kind: "splash", x: 300, y: CONFIG.seaTop, t: 0.2, n: 14 });
  // Storm 300 x 3.0 combo x 2 gust = 1800.
  world.popups.push({ x: 300, y: 470, text: "+1800 GUST ×2!", t: 0.3, gold: true });
  return world;
}

// Shot 3 (game over): final score, ships served, best combo, run totals that
// reconcile, and the medal row. Ships 1–4 served fully caught — quotas
// 12+14+16+24 = 66 (ship 4 is a boss ship: 10 + 2*4 + 6 = 24, NOT 18) —
// ship 5 ended the run: 8 caught + 3 dropped = 11 resolved; caught total
// 74, dropped total 3, resolved 77. All four served ships are gold: no
// drops happened before ship 5, so every served ship's catch rate is 1.0.
function shotOver(rng) {
  const world = createWorld(rng);
  world.state = "over";
  world.ship = 5;
  world.score = 8450;
  world.combo = 0;
  world.bestCombo = 14;
  world.shipsServed = 4;
  world.lives = 0;
  world.time = 180;
  world.craneX = 640;
  world.craneTargetX = 640;
  world.cratesCaughtThisShip = 8;
  world.cratesResolvedThisShip = 11;
  world.cratesCaughtTotal = 74;
  world.cratesDroppedTotal = 3;
  world.medals = ["gold", "gold", "gold", "gold"];
  world.upgrades = { wide: 2, swift: 1, magnet: 1, hull: 1 };
  world.deathReason = "Dropped! A steel crate hit the water.";
  stackRow(world, ["wood", "steel", "gold", "wood", "steel", "wood", "gold", "wood"]);
  return world;
}

export function setupShot(n, rng) {
  if (n === 2) return shotRisk(rng);
  if (n === 3) return shotOver(rng);
  return shotPlay(rng);
}

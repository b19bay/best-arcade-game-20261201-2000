// CRANEWAY world: crane, falling crates, barge stack, waves, scoring, lives.
// Pure logic — no drawing here. Invariants (property-tested):
// score never decreases on a catch; lives decrease by exactly 1 per
// dropped crate; wave n fall speed >= wave n-1; combo resets only on a miss;
// HUD values always equal game state.
import { CONFIG } from "./config.js";
import { pickWeighted } from "./random.js";

const TYPE_LIST = Object.entries(CONFIG.types).map(([name, t]) => ({
  value: name,
  weight: t.weight,
}));

export function createWorld(rng) {
  return {
    rng,
    state: "title", // title | play | paused | over
    ship: 1,
    score: 0,
    lives: CONFIG.lives,
    combo: 0,
    bestCombo: 0,
    shipsServed: 0,
    cratesCaughtThisShip: 0,
    cratesResolvedThisShip: 0,
    spawnedThisShip: 0,
    craneX: CONFIG.width / 2,
    craneTargetX: CONFIG.width / 2,
    time: 0,
    spawnTimer: 0.8,
    wind: 0,
    windTimer: 0,
    windDir: 1,
    crates: [],
    stack: [],
    particles: [],
    popups: [],
    banner: null,
    bannerTimer: 0,
    deathReason: "",
    shake: 0,
  };
}

export function waveOf(world) {
  return CONFIG.wave(world.ship);
}

export function resetWorld(world, rng) {
  const fresh = createWorld(rng || world.rng);
  fresh.state = "play";
  return fresh;
}

function spawnCrate(world) {
  const wave = waveOf(world);
  const type = pickWeighted(world.rng, TYPE_LIST);
  const def = CONFIG.types[type];
  world.spawnedThisShip += 1;
  world.crates.push({
    id: world.time + world.crates.length,
    type,
    x: 60 + world.rng() * (CONFIG.width - 120),
    y: CONFIG.crate.startY,
    vy: wave.fallSpeed * def.fall,
    vx: 0,
    rot: (world.rng() - 0.5) * 0.3,
    spin: (world.rng() - 0.5) * 0.6,
    state: "falling", // falling | flying | stacked | gone
    flyT: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
  });
}

function stackSlot(world) {
  const cols = 10;
  const size = CONFIG.crate.size;
  const n = world.stack.length;
  const col = n % cols;
  const row = Math.floor(n / cols);
  return {
    x: CONFIG.barge.x + 14 + col * (size + 2),
    y: CONFIG.barge.deckY - size - row * (size + 2),
  };
}

function catchCrate(world, crate) {
  const def = CONFIG.types[crate.type];
  world.combo += 1;
  if (world.combo > world.bestCombo) world.bestCombo = world.combo;
  const mult = CONFIG.multiplier(world.combo);
  const gained = Math.round(def.points * mult);
  world.score += gained;
  const slot = stackSlot(world);
  crate.state = "flying";
  crate.flyT = 0;
  crate.fromX = crate.x;
  crate.fromY = crate.y;
  crate.toX = slot.x;
  crate.toY = slot.y;
  world.popups.push({
    x: crate.x,
    y: crate.y - 10,
    text: "+" + gained + (crate.type === "gold" ? " GOLD!" : ""),
    t: 0,
    gold: crate.type === "gold",
  });
  world.cratesCaughtThisShip += 1;
  world.cratesResolvedThisShip += 1;
  return crate.type;
}

function dropCrate(world, crate) {
  crate.state = "gone";
  world.lives -= 1;
  world.combo = 0;
  world.cratesResolvedThisShip += 1;
  world.deathReason = "Dropped! A " + crate.type + " crate hit the water.";
  world.shake = 10;
  world.particles.push({
    kind: "splash",
    x: crate.x,
    y: CONFIG.seaTop,
    t: 0,
    n: 14,
  });
}

function nextShip(world) {
  world.shipsServed += 1;
  world.stack = [];
  if (world.ship >= CONFIG.ships) {
    world.state = "over";
    world.deathReason = "All " + CONFIG.ships + " ships served — the harbor cheers!";
    return;
  }
  world.ship += 1;
  world.cratesCaughtThisShip = 0;
  world.cratesResolvedThisShip = 0;
  world.spawnedThisShip = 0;
  world.spawnTimer = 1.2;
  world.banner = "SHIP " + world.ship + " — FASTER FALLS" + (world.ship >= 3 ? " + WIND GUSTS" : "");
  world.bannerTimer = 2.2;
}

// One fixed step. dt is seconds (1/60). Returns events for audio: caught type, "miss", "ship", "over".
export function updateWorld(world, input, dt) {
  const events = [];
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;

  for (const p of world.popups) p.t += dt;
  world.popups = world.popups.filter((p) => p.t < 1.1);
  for (const p of world.particles) p.t += dt;
  world.particles = world.particles.filter((p) => p.t < 0.9);

  if (world.state !== "play") return events;

  const wave = waveOf(world);

  // Wind gusts from ship 3: direction flips every ~4 s, ramps in and out.
  if (wave.wind) {
    world.windTimer -= dt;
    if (world.windTimer <= 0) {
      world.windTimer = 3.5 + world.rng() * 1.5;
      world.windDir *= -1;
    }
    const target = world.windDir * wave.windMax;
    world.wind += (target - world.wind) * Math.min(1, dt * 1.5);
  } else {
    world.wind = 0;
  }

  // Crane steering: mouse sets the target, keys nudge it. Same-frame response.
  if (input.mouseActive && input.mouseX !== null) {
    world.craneTargetX = input.mouseX;
  }
  if (input.left) world.craneTargetX -= CONFIG.crane.speed * dt;
  if (input.right) world.craneTargetX += CONFIG.crane.speed * dt;
  world.craneTargetX = Math.max(CONFIG.crane.minX, Math.min(CONFIG.crane.maxX, world.craneTargetX));
  // The trolley chases the target fast enough to feel instant.
  const dx = world.craneTargetX - world.craneX;
  world.craneX += dx * Math.min(1, dt * 18);

  // Spawn crates until the ship's quota is out.
  const quota = wave.quota;
  if (world.spawnedThisShip < quota) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnCrate(world);
      world.spawnTimer = wave.spawnEvery * (0.75 + world.rng() * 0.5);
    }
  }

  const bucketY = CONFIG.crane.railY + CONFIG.crane.cableLen;
  for (const crate of world.crates) {
    if (crate.state === "falling") {
      crate.vy += 26 * dt;
      crate.y += crate.vy * dt;
      crate.x += (world.wind * 0.55 + crate.vx) * dt;
      crate.rot += crate.spin * dt;
      if (crate.x < 24) crate.x = 24;
      if (crate.x > CONFIG.width - 24) crate.x = CONFIG.width - 24;
      // Caught in the bucket?
      const half = CONFIG.crane.bucketW / 2;
      if (
        crate.y + CONFIG.crate.size / 2 >= bucketY - 6 &&
        crate.y < bucketY + CONFIG.crane.bucketH &&
        Math.abs(crate.x - world.craneX) < half + CONFIG.crate.size / 2 - 6
      ) {
        const kind = catchCrate(world, crate);
        events.push(kind === "gold" ? "gold" : "catch");
      } else if (crate.y >= CONFIG.seaTop - 8) {
        dropCrate(world, crate);
        events.push("miss");
        if (world.lives <= 0) {
          world.state = "over";
          events.push("over");
        }
      }
    } else if (crate.state === "flying") {
      crate.flyT += dt / 0.25;
      const t = Math.min(1, crate.flyT);
      const e = 1 - (1 - t) * (1 - t);
      crate.x = crate.fromX + (crate.toX - crate.fromX) * e;
      crate.y = crate.fromY + (crate.toY - crate.fromY) * e;
      if (t >= 1) {
        crate.state = "stacked";
        world.stack.push(crate);
      }
    }
  }
  world.crates = world.crates.filter((c) => c.state !== "gone");

  // Ship complete once every crate of the quota resolved and none is flying.
  if (
    world.cratesResolvedThisShip >= quota &&
    !world.crates.some((c) => c.state === "flying" || c.state === "falling")
  ) {
    events.push("ship");
    nextShip(world);
  }
  return events;
}

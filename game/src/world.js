// CRANEWAY world: crane, falling crates, barge stack, waves, scoring, lives.
// Pure logic — no drawing here. Invariants (property-tested):
// score never decreases on a catch; lives decrease by exactly 1 per
// dropped crate; wave n fall speed >= wave n-1; combo resets only on a miss;
// HUD values always equal game state; caught + dropped totals always equal
// resolved totals; the crane answers in the same frame; upgrades persist
// across ships and only change score/lives through buyUpgrade.
import { CONFIG } from "./config.js";
import { pickWeighted } from "./random.js";
import { spawnTable, makeAnchorCrate, medalForShip, stepGust, gustWindMax, catchPoints } from "./depth.js";
import { freshUpgrades, buyUpgrade, bucketWidth, craneSpeed, magnetRadius, bossAnchorCount } from "./upgrades.js";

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
    cratesCaughtTotal: 0,
    cratesDroppedTotal: 0,
    medals: [], // one entry per served ship: "gold" | "silver" | "bronze" | null
    upgrades: freshUpgrades(), // crane upgrades, bought between ships, last the run
    pendingShip: 0, // the next ship number while the upgrade offer is open
    gust: { active: false, timer: CONFIG.gust.every, left: 0 },
    anchorSpawned: false,
    anchorsSpawned: 0, // anchor crates spawned this ship (1 on ship 4, 2 on ship 8)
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
  const type = pickWeighted(world.rng, spawnTable(world.ship));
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
    size: CONFIG.crate.size,
    drift: def.drift,
    state: "falling", // falling | flying | stacked | gone
    flyT: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
  });
}

function spawnAnchor(world) {
  const wave = waveOf(world);
  world.anchorSpawned = true;
  world.anchorsSpawned += 1;
  world.spawnedThisShip += 1;
  world.crates.push(makeAnchorCrate(world.rng, wave.fallSpeed));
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

function crateDef(crate) {
  return crate.type === "anchor" ? CONFIG.anchor : CONFIG.types[crate.type];
}

function catchCrate(world, crate) {
  const def = crateDef(crate);
  world.combo += 1;
  if (world.combo > world.bestCombo) world.bestCombo = world.combo;
  const gained = catchPoints(def.points, world.combo, world.gust.active);
  world.score += gained;
  const slot = stackSlot(world);
  crate.state = "flying";
  crate.flyT = 0;
  crate.fromX = crate.x;
  crate.fromY = crate.y;
  crate.toX = slot.x;
  crate.toY = slot.y;
  let suffix = "";
  if (crate.type === "gold") suffix = " GOLD!";
  else if (crate.type === "anchor") suffix = " ANCHOR!";
  else if (crate.type === "storm") suffix = " STORM!";
  if (world.gust.active) suffix += " GUST ×2!";
  world.popups.push({
    x: crate.x,
    y: crate.y - 10,
    text: "+" + gained + suffix,
    t: 0,
    gold: crate.type === "gold" || crate.type === "anchor",
  });
  world.cratesCaughtThisShip += 1;
  world.cratesCaughtTotal += 1;
  world.cratesResolvedThisShip += 1;
  return crate.type;
}

function dropCrate(world, crate) {
  crate.state = "gone";
  world.lives -= 1;
  world.combo = 0;
  world.cratesResolvedThisShip += 1;
  world.cratesDroppedTotal += 1;
  world.deathReason =
    crate.type === "anchor"
      ? "Dropped! The anchor crate hit the water."
      : "Dropped! A " + crate.type + " crate hit the water.";
  world.shake = 10;
  world.particles.push({
    kind: "splash",
    x: crate.x,
    y: CONFIG.seaTop,
    t: 0,
    n: 14,
  });
}

// A ship is served: medal by catch rate, stack cleared, gust reset. The
// run ends here on the last ship; otherwise the upgrade offer opens and the
// next ship waits in pendingShip until the player sails on.
function finishShip(world) {
  const finishedWave = waveOf(world);
  world.shipsServed += 1;
  world.medals.push(medalForShip(world.cratesCaughtThisShip, finishedWave.quota));
  world.stack = [];
  world.anchorSpawned = false;
  world.anchorsSpawned = 0;
  world.gust = { active: false, timer: CONFIG.gust.every, left: 0 };
  if (world.ship >= CONFIG.ships) {
    world.state = "over";
    world.deathReason = "All " + CONFIG.ships + " ships served — the harbor cheers!";
    return;
  }
  world.pendingShip = world.ship + 1;
  world.state = "upgrade";
}

function startShip(world, n) {
  world.ship = n;
  world.pendingShip = 0;
  world.cratesCaughtThisShip = 0;
  world.cratesResolvedThisShip = 0;
  world.spawnedThisShip = 0;
  world.spawnTimer = 1.2;
  const nextWave = waveOf(world);
  world.banner =
    n === 8
      ? "BOSS SHIP 8 — STORM FREIGHTER · TWO ANCHORS"
      : nextWave.isBoss
        ? "BOSS SHIP " + n + " — HEAVY FREIGHTER"
        : "SHIP " + n + " — FASTER FALLS" + (n >= 3 ? " + WIND GUSTS" : "");
  world.bannerTimer = 2.2;
  world.state = "play";
}

// Buy one upgrade level from the offer (input key 1–4). Returns true when
// the purchase landed; score, lives, and levels change only through
// buyUpgrade, so an unaffordable or maxed track changes nothing.
export function buyFromOffer(world, track) {
  const result = buyUpgrade(world.upgrades, world.score, world.lives, track);
  if (!result) return false;
  world.upgrades = result.upgrades;
  world.score = result.score;
  world.lives = result.lives;
  return true;
}

// Sail on from the upgrade offer: start the pending ship.
export function advanceFromUpgrade(world) {
  if (world.state !== "upgrade" || !world.pendingShip) return false;
  startShip(world, world.pendingShip);
  return true;
}

function nextShip(world) {
  finishShip(world);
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

  // Gust cycle from ship 3: a gust blows every ~6 s for 2.5 s. Wind doubles
  // during a gust, and every catch made in a gust pays double.
  if (world.ship >= 3) {
    world.gust = stepGust(world.gust, dt, world.rng);
  } else {
    world.gust.active = false;
  }

  // Wind gusts from ship 3: direction flips every ~4 s, ramps in and out.
  if (wave.wind) {
    world.windTimer -= dt;
    if (world.windTimer <= 0) {
      world.windTimer = 3.5 + world.rng() * 1.5;
      world.windDir *= -1;
    }
    const target = world.windDir * gustWindMax(wave.windMax, world.gust.active);
    world.wind += (target - world.wind) * Math.min(1, dt * 1.5);
  } else {
    world.wind = 0;
  }

  // Crane steering: mouse sets the target, keys nudge it. The trolley snaps
  // to the target in the same frame — controls answer instantly, no lag.
  // Key speed grows with the SWIFT CRANE upgrade.
  if (input.mouseActive && input.mouseX !== null) {
    world.craneTargetX = input.mouseX;
  }
  const speed = craneSpeed(world.upgrades);
  if (input.left) world.craneTargetX -= speed * dt;
  if (input.right) world.craneTargetX += speed * dt;
  world.craneTargetX = Math.max(CONFIG.crane.minX, Math.min(CONFIG.crane.maxX, world.craneTargetX));
  world.craneX = world.craneTargetX;

  // Boss ships: anchor crates on top of the normal quota flow. Ship 4
  // carries one, mid-ship; ship 8, the storm freighter, carries two — the
  // second drops late, four crates before the quota runs out.
  const anchorTarget = bossAnchorCount(world.ship);
  if (wave.isBoss && world.anchorsSpawned < anchorTarget) {
    const trigger =
      world.anchorsSpawned === 0 ? Math.floor(wave.quota / 2) : wave.quota - 4;
    if (world.spawnedThisShip >= trigger) spawnAnchor(world);
  }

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
  const bucketHalf = bucketWidth(world.upgrades) / 2;
  const magnetR = magnetRadius(world.upgrades);
  for (const crate of world.crates) {
    if (crate.state === "falling") {
      crate.vy += 26 * dt;
      crate.y += crate.vy * dt;
      crate.x += (world.wind * 0.55 * (crate.drift || 1) + crate.vx) * dt;
      crate.rot += crate.spin * dt;
      // MAGNET upgrade: near the bucket, falling crates drift toward the
      // crane — a near miss becomes a catch.
      if (magnetR > 0 && crate.y > bucketY - 320) {
        const dx = world.craneX - (crate.x + crate.size / 2);
        if (Math.abs(dx) < magnetR) {
          crate.vx = Math.max(-160, Math.min(160, crate.vx + dx * dt * 2));
        }
      }
      if (crate.x < 24) crate.x = 24;
      if (crate.x > CONFIG.width - 24) crate.x = CONFIG.width - 24;
      // Caught in the bucket? Compare crate CENTRE to the crane — the old
      // test used the crate's left edge, which skewed the catch zone by
      // half a crate (worse for the 92 px anchor crate). The bucket is
      // wider with the WIDE BUCKET upgrade.
      const half = bucketHalf;
      const cx = crate.x + crate.size / 2;
      if (
        crate.y + crate.size / 2 >= bucketY - 6 &&
        crate.y < bucketY + CONFIG.crane.bucketH &&
        Math.abs(cx - world.craneX) < half + crate.size / 2 - 6
      ) {
        const kind = catchCrate(world, crate);
        events.push(kind === "gold" || kind === "anchor" ? "gold" : "catch");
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

// CRANEWAY crane upgrades: persistent progression between ships.
// Between ships the player spends score on four tracks; every purchase
// lasts the whole run. Pure functions over the upgrade levels — no drawing,
// no input. The numbers live here; the rules that apply them live in
// world.js (bucket width, crane speed, magnet pull, spare hull).
export const UPGRADE_TRACKS = {
  wide: {
    key: "1",
    name: "WIDE BUCKET",
    max: 3,
    costs: [400, 900, 1600],
    effect: "+14 px bucket width per level",
  },
  swift: {
    key: "2",
    name: "SWIFT CRANE",
    max: 3,
    costs: [400, 900, 1600],
    effect: "+15% crane speed per level",
  },
  magnet: {
    key: "3",
    name: "MAGNET",
    max: 3,
    costs: [600, 1200, 2000],
    effect: "pulls near crates to the bucket, 70 / 120 / 170 px",
  },
  hull: {
    key: "4",
    name: "SPARE HULL",
    max: 1,
    costs: [2500],
    effect: "restores 1 lost life, once per run",
  },
};

export function freshUpgrades() {
  return { wide: 0, swift: 0, magnet: 0, hull: 0 };
}

// Cost of the next level of a track, or null when the track is maxed.
export function upgradeCost(track, level) {
  const def = UPGRADE_TRACKS[track];
  if (!def || level >= def.max) return null;
  return def.costs[level];
}

// Can this track be bought right now? Spare hull needs a lost life.
export function canBuy(upgrades, score, lives, track) {
  const cost = upgradeCost(track, upgrades[track]);
  if (cost === null) return false;
  if (score < cost) return false;
  if (track === "hull" && lives >= 3) return false;
  return true;
}

// Buy one level: returns the new { upgrades, score, lives } or null when
// the purchase is not allowed (maxed, unaffordable, or hull not needed).
export function buyUpgrade(upgrades, score, lives, track) {
  if (!canBuy(upgrades, score, lives, track)) return null;
  const cost = upgradeCost(track, upgrades[track]);
  const next = { ...upgrades, [track]: upgrades[track] + 1 };
  return { upgrades: next, score: score - cost, lives: track === "hull" ? lives + 1 : lives };
}

// Effective crane stats for the current upgrade levels.
export function bucketWidth(upgrades) {
  return 118 + 14 * upgrades.wide;
}
export function craneSpeed(upgrades) {
  return 540 * (1 + 0.15 * upgrades.swift);
}
export function magnetRadius(upgrades) {
  return [0, 70, 120, 170][upgrades.magnet];
}

// One-line summary for the HUD and the game-over panel.
export function upgradeSummary(upgrades) {
  return (
    "WIDE " + upgrades.wide +
    " · SWIFT " + upgrades.swift +
    " · MAGNET " + upgrades.magnet +
    " · HULL " + upgrades.hull
  );
}

// Display rows for the between-ships upgrade offer: one per track, with
// its next cost (or null when maxed) and whether it can be bought now.
export function upgradeOfferRows(upgrades, score, lives) {
  return Object.entries(UPGRADE_TRACKS).map(([track, def]) => ({
    track,
    key: def.key,
    name: def.name,
    level: upgrades[track],
    max: def.max,
    cost: upgradeCost(track, upgrades[track]),
    effect: def.effect,
    canBuy: canBuy(upgrades, score, lives, track),
  }));
}

// Boss variety: ship 4 carries one anchor crate; ship 8, the storm
// freighter, carries two — the second drops late in the ship.
export function bossAnchorCount(ship) {
  return ship === 8 ? 2 : 1;
}

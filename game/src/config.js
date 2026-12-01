// CRANEWAY config: waves, speeds, scoring, depth systems. One place for
// every tunable number. Depth systems live here as numbers; the rules that
// use them live in depth.js (boss ships, gusts, medals).
export const CONFIG = {
  width: 1280,
  height: 720,
  seaTop: 640,
  barge: { x: 380, width: 520, deckY: 600, hullH: 62 },
  crane: {
    railY: 46,
    trolleyW: 96,
    cableLen: 96,
    bucketW: 118,
    bucketH: 44,
    speed: 540,
    minX: 70,
    maxX: 1210,
  },
  crate: { size: 46, startY: -60 },
  lives: 3,
  ships: 8,
  comboCap: 20,
  multiplierCap: 3,
  // Boss ships: every 4th ship is a heavy freighter — bigger quota, faster
  // spawns, anchor crates worth 1500 mid-ship. Ship 4 carries one anchor;
  // ship 8, the storm freighter, carries two and spawns faster still.
  bossShips: [4, 8],
  bossQuotaBonus: 6,
  anchor: { label: "ANCHOR", points: 1500, size: 92, fall: 1.2 },
  // Gusts: on ships 3+, a gust blows every ~6 s for 2.5 s — wind doubles and
  // every catch made during a gust pays double. Timing the catch is the
  // second risk mechanic (gold pays for speed, gusts pay for timing).
  gust: { every: 6, duration: 2.5, windBoost: 2, bonus: 2 },
  // Medals: one per ship served, by catch rate — the mastery layer.
  medals: { gold: 0.9, silver: 0.75, bronze: 0.6 },
  types: {
    wood: { label: "WOOD", points: 100, color: "#b5763a", edge: "#7a4a1e", weight: 0.55, fall: 1.0, minShip: 1, drift: 1 },
    steel: { label: "STEEL", points: 150, color: "#7f9fb5", edge: "#46647a", weight: 0.3, fall: 1.15, minShip: 1, drift: 1 },
    gold: { label: "GOLD", points: 500, color: "#f2c230", edge: "#a67c00", weight: 0.15, fall: 1.4, minShip: 1, drift: 1 },
    storm: { label: "STORM", points: 300, color: "#7b5cff", edge: "#4a2fb5", weight: 0.1, fall: 1.6, minShip: 3, drift: 2 },
  },
  // Wave n (ship n, 1-based): quota, spawn interval, fall speed, wind.
  // Boss ships get +6 quota and faster spawns; ship 8, the storm
  // freighter, spawns faster still and carries a second anchor crate.
  wave(n) {
    const isBoss = this.bossShips.includes(n);
    return {
      quota: 10 + 2 * n + (isBoss ? this.bossQuotaBonus : 0),
      spawnEvery: Math.max(0.45, 1.5 - 0.09 * n - (isBoss ? 0.25 : 0) - (n === 8 ? 0.1 : 0)),
      fallSpeed: 140 + 22 * n,
      wind: n >= 3 ? 1 : 0,
      windMax: 62,
      isBoss,
    };
  },
  // Medal for a ship's catch rate (caught / quota). Null below bronze.
  medalFor(rate) {
    if (rate >= this.medals.gold) return "gold";
    if (rate >= this.medals.silver) return "silver";
    if (rate >= this.medals.bronze) return "bronze";
    return null;
  },
  // Multiplier from consecutive catches: +0.1 per catch, capped.
  multiplier(combo) {
    return Math.min(1 + Math.min(combo, this.comboCap) * 0.1, this.multiplierCap);
  },
};

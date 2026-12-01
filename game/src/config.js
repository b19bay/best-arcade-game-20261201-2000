// CRANEWAY config: waves, speeds, scoring. One place for every tunable number.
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
  types: {
    wood: { label: "WOOD", points: 100, color: "#b5763a", edge: "#7a4a1e", weight: 0.55, fall: 1.0 },
    steel: { label: "STEEL", points: 150, color: "#7f9fb5", edge: "#46647a", weight: 0.3, fall: 1.15 },
    gold: { label: "GOLD", points: 500, color: "#f2c230", edge: "#a67c00", weight: 0.15, fall: 1.4 },
  },
  // Wave n (ship n, 1-based): quota, spawn interval, fall speed, wind.
  wave(n) {
    return {
      quota: 10 + 2 * n,
      spawnEvery: Math.max(0.55, 1.5 - 0.09 * n),
      fallSpeed: 140 + 22 * n,
      wind: n >= 3 ? 1 : 0,
      windMax: 62,
    };
  },
  // Multiplier from consecutive catches: +0.1 per catch, capped.
  multiplier(combo) {
    return Math.min(1 + Math.min(combo, this.comboCap) * 0.1, this.multiplierCap);
  },
};

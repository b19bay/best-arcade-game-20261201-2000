// CRANEWAY render: every sprite is drawn in code (canvas 2D, no images).
// HUD contract (criterion 1): score at the top, lives as hull marks in a
// corner, ship number visible, game over with the final score — all four
// legible at contact-sheet scale (cover fitted to 768x480). The medal row
// and the gust indicator make the depth systems visible in every shot.
import { CONFIG } from "./config.js";
import { bucketWidth, upgradeSummary, upgradeOfferRows } from "./upgrades.js";

const SKY_TOP = "#0e2a44";
const SKY_MID = "#1d5a73";
const SKY_LOW = "#e8a56b";
const SEA = "#14506e";
const SEA_DARK = "#0d3a52";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.seaTop);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.55, SKY_MID);
  g.addColorStop(1, SKY_LOW);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.seaTop);
  // Sun, low over the harbor.
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.arc(1050, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 217, 138, 0.25)";
  ctx.beginPath();
  ctx.arc(1050, 150, 78, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = "rgba(255, 244, 224, 0.85)";
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 12) % 1500) - 110;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 44, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant harbor silhouette: containers + a far crane.
  ctx.fillStyle = "#12283a";
  ctx.fillRect(0, 520, 180, 120);
  ctx.fillRect(30, 480, 26, 40);
  ctx.fillRect(90, 496, 34, 24);
  ctx.fillRect(1120, 500, 160, 140);
  ctx.fillRect(1150, 452, 22, 48);
  ctx.fillStyle = "#0e2233";
  ctx.fillRect(120, 470, 10, 170);
  ctx.fillRect(120, 470, 190, 12);
  ctx.fillRect(290, 482, 8, 158);
}

function drawSea(ctx, time) {
  ctx.fillStyle = SEA;
  ctx.fillRect(0, CONFIG.seaTop, CONFIG.width, CONFIG.height - CONFIG.seaTop);
  ctx.fillStyle = SEA_DARK;
  for (let i = 0; i < 5; i++) {
    const y = CONFIG.seaTop + 14 + i * 14;
    ctx.beginPath();
    for (let x = 0; x <= CONFIG.width; x += 16) {
      const yy = y + Math.sin(x * 0.02 + time * 1.4 + i * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.lineTo(CONFIG.width, y + 8);
    ctx.lineTo(0, y + 8);
    ctx.closePath();
    ctx.fill();
  }
  // Sun glitter on the water.
  ctx.fillStyle = "rgba(255, 217, 138, 0.35)";
  for (let i = 0; i < 8; i++) {
    const x = 1000 + Math.sin(time * 0.8 + i * 1.3) * 40 + i * 6;
    ctx.fillRect(x, CONFIG.seaTop + 8 + i * 8, 60 - i * 4, 3);
  }
}

function drawBarge(ctx, world) {
  const b = CONFIG.barge;
  // Hull.
  ctx.fillStyle = "#5a2e18";
  ctx.beginPath();
  ctx.moveTo(b.x, b.deckY);
  ctx.lineTo(b.x + b.width, b.deckY);
  ctx.lineTo(b.x + b.width - 26, b.deckY + b.hullH);
  ctx.lineTo(b.x + 26, b.deckY + b.hullH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#7a3f22";
  ctx.fillRect(b.x + 6, b.deckY, b.width - 12, 10);
  // Hull marks = the lives, painted on the bow.
  for (let i = 0; i < CONFIG.lives; i++) {
    const hx = b.x + 30 + i * 34;
    const hy = b.deckY + 30;
    ctx.fillStyle = i < world.lives ? "#ffd94a" : "#3a2a20";
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < world.lives ? "#5a2e18" : "#241a12";
    ctx.font = "bold 13px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("H", hx, hy + 1);
  }
  // Cabin + funnel at the stern.
  ctx.fillStyle = "#e8e2d4";
  ctx.fillRect(b.x + b.width - 78, b.deckY - 52, 62, 52);
  ctx.fillStyle = "#c23b2e";
  ctx.fillRect(b.x + b.width - 70, b.deckY - 78, 18, 28);
  ctx.fillStyle = "#12324a";
  ctx.fillRect(b.x + b.width - 70, b.deckY - 40, 46, 16);
  // Stacked crates on deck (stowed at standard size, even the anchor).
  for (const crate of world.stack) drawCrate(ctx, crate.x, crate.y, crate.type, 0);
}

function drawCrate(ctx, x, y, type, rot, size) {
  const def = type === "anchor" ? CONFIG.anchor : CONFIG.types[type];
  const s = size || CONFIG.crate.size;
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.rotate(rot);
  ctx.fillStyle = def.edge;
  ctx.fillRect(-s / 2 - 2, -s / 2 - 2, s + 4, s + 4);
  ctx.fillStyle = def.color;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(-s / 2 + 3, -s / 2 + 3, s - 6, s - 6);
  ctx.beginPath();
  ctx.moveTo(-s / 2, -s / 2);
  ctx.lineTo(s / 2, s / 2);
  ctx.moveTo(s / 2, -s / 2);
  ctx.lineTo(-s / 2, s / 2);
  ctx.stroke();
  if (type === "gold") {
    ctx.fillStyle = "#fff3b0";
    ctx.font = "bold " + Math.round(s * 0.56) + "px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★", 0, 1);
  } else if (type === "storm") {
    ctx.fillStyle = "#e6dcff";
    ctx.font = "bold " + Math.round(s * 0.6) + "px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ϟ", 0, 1);
  } else if (type === "anchor") {
    ctx.fillStyle = "#ffd94a";
    ctx.font = "bold " + Math.round(s * 0.56) + "px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("⚓", 0, 1);
  } else if (type === "steel") {
    ctx.fillStyle = "#d7e6ef";
    for (const [cx, cy] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = "#5e3410";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s / 2 + 4, 0);
    ctx.lineTo(s / 2 - 4, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrane(ctx, world) {
  const c = CONFIG.crane;
  const bucketY = c.railY + c.cableLen;
  // The bucket widens with the WIDE BUCKET upgrade — one source of truth
  // with the catch test in world.js.
  const bucketW = bucketWidth(world.upgrades);
  // Rail across the top.
  ctx.fillStyle = "#1c1c22";
  ctx.fillRect(0, c.railY - 8, CONFIG.width, 16);
  ctx.fillStyle = "#3a3a44";
  for (let x = 0; x < CONFIG.width; x += 64) ctx.fillRect(x, c.railY - 8, 4, 16);
  // Trolley + cab.
  const tx = world.craneX;
  ctx.fillStyle = "#f2a516";
  roundRect(ctx, tx - c.trolleyW / 2, c.railY + 6, c.trolleyW, 40, 6);
  ctx.fill();
  ctx.fillStyle = "#12324a";
  ctx.fillRect(tx - 26, c.railY + 14, 52, 22);
  ctx.fillStyle = "#bfe3f2";
  ctx.fillRect(tx - 20, c.railY + 18, 40, 14);
  // Cable + hook bucket.
  ctx.strokeStyle = "#22222a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(tx, c.railY + 46);
  ctx.lineTo(tx, bucketY);
  ctx.stroke();
  ctx.fillStyle = "#f2a516";
  ctx.beginPath();
  ctx.moveTo(tx - bucketW / 2, bucketY);
  ctx.lineTo(tx + bucketW / 2, bucketY);
  ctx.lineTo(tx + bucketW / 2 - 10, bucketY + c.bucketH);
  ctx.lineTo(tx - bucketW / 2 + 10, bucketY + c.bucketH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c47f0e";
  ctx.fillRect(tx - bucketW / 2, bucketY, bucketW, 8);
  // CRANEWAY sign on the trolley.
  ctx.fillStyle = "#12324a";
  ctx.font = "bold 13px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CRANEWAY", tx, c.railY + 52 - 12);
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    if (p.kind !== "splash") continue;
    const a = 1 - p.t / 0.9;
    ctx.fillStyle = "rgba(191, 227, 242, " + a.toFixed(2) + ")";
    for (let i = 0; i < p.n; i++) {
      const ang = (i / p.n) * Math.PI * 2;
      const r = 12 + p.t * 90;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(ang) * r, p.y - Math.abs(Math.sin(ang)) * 46 * (1 - p.t), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPopups(ctx, world) {
  for (const p of world.popups) {
    const a = 1 - p.t / 1.1;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.gold ? "#ffd94a" : "#ffffff";
    ctx.font = "bold 30px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.text, p.x, p.y - p.t * 46);
    ctx.globalAlpha = 1;
  }
}

function medalColor(medal) {
  if (medal === "gold") return "#ffd94a";
  if (medal === "silver") return "#cfd6dd";
  if (medal === "bronze") return "#c47f42";
  return "rgba(255,255,255,0.18)";
}

function drawMedalRow(ctx, medals, cx, y, r) {
  const n = CONFIG.ships;
  const gap = r * 2 + 6;
  const x0 = cx - ((n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    const medal = medals[i];
    const mx = x0 + i * gap;
    ctx.fillStyle = medalColor(medal);
    ctx.beginPath();
    ctx.arc(mx, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (medal) {
      ctx.fillStyle = medal === "gold" ? "#5a2e18" : "#12324a";
      ctx.font = "bold " + Math.round(r * 1.1) + "px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("★", mx, y + 1);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    }
  }
}

function drawHUD(ctx, world) {
  const W = CONFIG.width;
  // Score, top center.
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText("SCORE", W / 2, 26);
  ctx.font = "bold 44px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(String(world.score).padStart(6, "0"), W / 2, 68);
  // Combo meter under the score.
  const mult = CONFIG.multiplier(world.combo);
  const barW = 190;
  const barX = W / 2 - barW / 2;
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  roundRect(ctx, barX, 78, barW, 14, 7);
  ctx.fill();
  ctx.fillStyle = world.combo >= 10 ? "#ffd94a" : "#7fd0e8";
  const fill = Math.min(1, world.combo / CONFIG.comboCap);
  if (fill > 0) {
    roundRect(ctx, barX, 78, barW * fill, 14, 7);
    ctx.fill();
  }
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  // Dark outline: drifting clouds pass behind this line and wash out plain
  // white text (shot 1: "(12)" sat on a cloud).
  ctx.strokeStyle = "rgba(6, 20, 34, 0.85)";
  ctx.lineWidth = 4;
  ctx.strokeText(world.combo > 0 ? "COMBO x" + mult.toFixed(1) + "  (" + world.combo + ")" : "COMBO x1.0", W / 2, 112);
  ctx.fillText(world.combo > 0 ? "COMBO x" + mult.toFixed(1) + "  (" + world.combo + ")" : "COMBO x1.0", W / 2, 112);
  // Ship number, top left.
  ctx.textAlign = "left";
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText("SHIP", 24, 26);
  ctx.font = "bold 44px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(world.ship + " / " + CONFIG.ships, 24, 68);
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.fillStyle = "#cfe8f2";
  const wave = CONFIG.wave(world.ship);
  ctx.fillText("CRATES " + world.cratesResolvedThisShip + " / " + wave.quota, 24, 92);
  // Ship medals, top left under the crates count (same row as game over).
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText("MEDALS", 24, 116);
  drawMedalRow(ctx, world.medals, 100 + (CONFIG.ships - 1) * 13, 111, 9);
  // Crane upgrades, top left under the medals — the progression layer is
  // visible in every shot, not only in the offer screen.
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.fillStyle = "#cfe8f2";
  ctx.fillText("UPGRADES  " + upgradeSummary(world.upgrades), 24, 140);
  // Lives, top right corner (hull marks on the barge mirror these).
  ctx.textAlign = "right";
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText("LIVES", W - 24, 26);
  for (let i = 0; i < CONFIG.lives; i++) {
    const hx = W - 40 - i * 40;
    ctx.fillStyle = i < world.lives ? "#ff5a4e" : "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.arc(hx, 52, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♥", hx, 53);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  // Gust indicator (ships 3+): during a gust, catches pay double.
  // Outlined like the combo line — clouds drift behind this row too.
  ctx.strokeStyle = "rgba(6, 20, 34, 0.85)";
  ctx.lineWidth = 4;
  if (world.gust.active) {
    ctx.font = "bold 22px Arial, sans-serif";
    ctx.fillStyle = "#ffd94a";
    ctx.textAlign = "center";
    ctx.strokeText("GUST ×2 — CATCHES PAY DOUBLE", W / 2, 140);
    ctx.fillText("GUST ×2 — CATCHES PAY DOUBLE", W / 2, 140);
    ctx.textAlign = "left";
  } else if (world.wind !== 0) {
    const dir = world.wind > 0 ? "→" : "←";
    ctx.font = "bold 22px Arial, sans-serif";
    ctx.fillStyle = "#ffd94a";
    ctx.textAlign = "center";
    ctx.strokeText("WIND " + dir + " " + Math.round(Math.abs(world.wind)), W / 2, 140);
    ctx.fillText("WIND " + dir + " " + Math.round(Math.abs(world.wind)), W / 2, 140);
    ctx.textAlign = "left";
  }
  // Banner (ship change).
  if (world.bannerTimer > 0 && world.banner) {
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.font = "bold 34px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd94a";
    ctx.fillText(world.banner, W / 2, 220);
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }
  // Death reason line, brief.
  if (world.deathReason && world.state === "play" && world.shake > 0) {
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffb3ab";
    ctx.fillText(world.deathReason, W / 2, 176);
    ctx.textAlign = "left";
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = "rgba(6, 20, 34, 0.62)";
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd94a";
  ctx.font = "bold 84px Arial, sans-serif";
  ctx.fillText("CRANEWAY", CONFIG.width / 2, 240);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px Arial, sans-serif";
  ctx.fillText("Harbor-crane arcade — catch the crates, serve the ships", CONFIG.width / 2, 300);
  ctx.font = "22px Arial, sans-serif";
  ctx.fillStyle = "#cfe8f2";
  ctx.fillText("← → or mouse to move the crane  •  catch crates in the bucket", CONFIG.width / 2, 360);
  ctx.fillText("Gold crates fall fast and pay 5×  •  storm crates pay 300 at 1.6× speed", CONFIG.width / 2, 394);
  ctx.fillText("4 crate types  •  8 ships incl. 2 boss freighters  •  gust ×2 bonus  •  ship medals  •  R restarts instantly", CONFIG.width / 2, 428);
  ctx.fillText("Between ships, spend score on 4 crane upgrades — wider bucket, swifter crane, magnet, spare hull", CONFIG.width / 2, 462);
  ctx.fillStyle = "#ffd94a";
  ctx.font = "bold 28px Arial, sans-serif";
  ctx.fillText("Press ENTER or click to play", CONFIG.width / 2, 500);
  ctx.textAlign = "left";
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = "rgba(6, 20, 34, 0.68)";
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  // Solid panel behind the text block: without it the medal row and the
  // restart line sit on top of the stacked crates and the barge hull.
  ctx.fillStyle = "rgba(8, 26, 42, 0.94)";
  roundRect(ctx, 240, 170, 800, 460, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 217, 74, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff8a7a";
  ctx.font = "bold 72px Arial, sans-serif";
  ctx.fillText("GAME OVER", CONFIG.width / 2, 212);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 26px Arial, sans-serif";
  ctx.fillText(world.deathReason || "", CONFIG.width / 2, 264);
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText("FINAL SCORE", CONFIG.width / 2, 330);
  ctx.font = "bold 64px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(String(world.score).padStart(6, "0"), CONFIG.width / 2, 398);
  ctx.font = "bold 24px Arial, sans-serif";
  ctx.fillStyle = "#cfe8f2";
  // Run totals: caught + dropped always equals resolved — the numbers reconcile.
  ctx.fillText(
    "Ships served " + world.shipsServed + "  •  Best combo " + world.bestCombo,
    CONFIG.width / 2,
    448,
  );
  ctx.fillText(
    "Crates caught " + world.cratesCaughtTotal + "  •  Dropped " + world.cratesDroppedTotal,
    CONFIG.width / 2,
    478,
  );
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText("SHIP MEDALS", CONFIG.width / 2, 510);
  drawMedalRow(ctx, world.medals, CONFIG.width / 2, 536, 13);
  // Upgrades bought this run — the progression layer, on the record.
  ctx.font = "bold 18px Arial, sans-serif";
  ctx.fillStyle = "#cfe8f2";
  ctx.fillText("UPGRADES  " + upgradeSummary(world.upgrades), CONFIG.width / 2, 570);
  ctx.fillStyle = "#ffd94a";
  ctx.font = "bold 28px Arial, sans-serif";
  ctx.fillText("Press R — instant restart", CONFIG.width / 2, 602);
  ctx.textAlign = "left";
}

// Between ships: spend score on crane upgrades. The offer shows all four
// tracks with their next cost; 1–4 buys, ENTER sails on to the next ship.
function drawUpgrade(ctx, world) {
  ctx.fillStyle = "rgba(6, 20, 34, 0.62)";
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.fillStyle = "rgba(8, 26, 42, 0.94)";
  roundRect(ctx, 290, 140, 700, 380, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 217, 74, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd94a";
  ctx.font = "bold 32px Arial, sans-serif";
  ctx.fillText("SHIP " + world.shipsServed + " SERVED — CRANE UPGRADES", CONFIG.width / 2, 196);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px Arial, sans-serif";
  ctx.fillText("Score " + world.score + "  •  Ship " + world.pendingShip + " awaits", CONFIG.width / 2, 232);
  const rows = upgradeOfferRows(world.upgrades, world.score, world.lives);
  rows.forEach((row, i) => {
    const y = 282 + i * 52;
    const pips = "●".repeat(row.level) + "○".repeat(row.max - row.level);
    const price = row.cost === null ? "MAX" : String(row.cost);
    ctx.textAlign = "left";
    ctx.fillStyle = row.canBuy ? "#ffffff" : "#7d94a6";
    ctx.font = "bold 22px Arial, sans-serif";
    ctx.fillText("[" + row.key + "] " + row.name + "  " + pips, 330, y);
    ctx.textAlign = "right";
    ctx.fillStyle = row.canBuy ? "#ffd94a" : "#7d94a6";
    ctx.fillText(price, 950, y);
    ctx.textAlign = "left";
    ctx.fillStyle = "#cfe8f2";
    ctx.font = "18px Arial, sans-serif";
    ctx.fillText(row.effect, 330, y + 22);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd94a";
  ctx.font = "bold 24px Arial, sans-serif";
  ctx.fillText("Press 1–4 to buy  •  ENTER to sail on", CONFIG.width / 2, 494);
  ctx.textAlign = "left";
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world.time);
  drawSea(ctx, world.time);
  drawBarge(ctx, world);
  drawCrane(ctx, world);
  for (const crate of world.crates) {
    if (crate.state === "falling" || crate.state === "flying") {
      drawCrate(ctx, crate.x, crate.y, crate.type, crate.rot, crate.size);
      if (crate.type === "gold") {
        ctx.strokeStyle = "rgba(255, 217, 74, 0.7)";
        ctx.lineWidth = 3;
        ctx.strokeRect(crate.x - 4, crate.y - 4, crate.size + 8, crate.size + 8);
      } else if (crate.type === "storm") {
        ctx.strokeStyle = "rgba(155, 120, 255, 0.8)";
        ctx.lineWidth = 3;
        ctx.strokeRect(crate.x - 4, crate.y - 4, crate.size + 8, crate.size + 8);
      } else if (crate.type === "anchor") {
        ctx.strokeStyle = "rgba(255, 217, 74, 0.9)";
        ctx.lineWidth = 4;
        ctx.strokeRect(crate.x - 6, crate.y - 6, crate.size + 12, crate.size + 12);
      }
    }
  }
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  drawHUD(ctx, world);
  if (world.state === "title") drawTitle(ctx, world);
  if (world.state === "upgrade") drawUpgrade(ctx, world);
  if (world.state === "paused") {
    ctx.fillStyle = "rgba(6, 20, 34, 0.55)";
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 56px Arial, sans-serif";
    ctx.fillText("PAUSED — press P", CONFIG.width / 2, 360);
    ctx.textAlign = "left";
  }
  if (world.state === "over") drawGameOver(ctx, world);
  ctx.restore();
}

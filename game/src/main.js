// CRANEWAY main: fixed-timestep loop, states, instant restart.
// Determinism: the dossier bytes come from main.ts, not from gameplay;
// gameplay uses a time-seeded RNG. Screenshot states (?shot=1..3) render
// one frozen frame and never advance, so captures are identical every run.
import { CONFIG } from "./config.js";
import { createRng } from "./random.js";
import { createInput } from "./input.js";
import { createWorld, resetWorld, updateWorld, buyFromOffer, advanceFromUpgrade } from "./world.js";
import { drawWorld } from "./render.js";
import { createAudio } from "./audio.js";
import { setupShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const audio = createAudio();
const seed = (Date.now() % 2147483647) || 1;
let world = createWorld(createRng(seed));

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
if (shot) {
  // Screenshot mode: stage a fixed state, draw once, stop.
  world = setupShot(Number(shot), createRng(20261201 + Number(shot)));
  drawWorld(ctx, world);
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    input.poll();
    if (input.restartPressed) {
      audio.ensure();
      world = resetWorld(world);
    } else if (world.state === "upgrade" && input.buyKey >= 1 && input.buyKey <= 4) {
      audio.ensure();
      buyFromOffer(world, ["wide", "swift", "magnet", "hull"][input.buyKey - 1]);
    } else if (world.state === "upgrade" && input.startPressed) {
      audio.ensure();
      advanceFromUpgrade(world);
    } else if (input.startPressed) {
      audio.ensure();
      if (world.state === "title" || world.state === "over") {
        world = resetWorld(world);
      }
    } else if (input.pausePressed && world.state === "play") {
      world.state = "paused";
    } else if (input.pausePressed && world.state === "paused") {
      world.state = "play";
    }
    input.consumeEdges();
    while (acc >= STEP) {
      const events = updateWorld(world, input, STEP);
      for (const e of events) {
        if (e === "catch") audio.catch();
        else if (e === "gold") audio.gold();
        else if (e === "miss") audio.miss();
        else if (e === "ship") audio.ship();
        else if (e === "over") audio.over();
      }
      acc -= STEP;
    }
    drawWorld(ctx, world);
  }
  requestAnimationFrame(frame);
}

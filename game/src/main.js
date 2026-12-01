// Sunnypatch Garden — boot. Wires the garden, the renderer, the input
// and the sounds together, then either draws one frozen screenshot frame
// (?shot=…) or runs the live game loop.

import { makeRng } from './random.js';
import {
  buySeed,
  endDay,
  harvestPlot,
  isRipe,
  newGarden,
  plantSeed,
  sellBasket,
  waterPlot,
} from './world.js';
import { drawScene } from './render.js';
import { bindInput } from './input.js';
import { makeSounder } from './sound.js';
import { SHOT_TIME_MS, applyShot, isShotMode } from './shots.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const rng = makeRng(params.get('seed') ?? 'sunny-1');

let garden = newGarden(rng);
const sounder = makeSounder(garden);
applyShot(garden, params);

function clickPlot(index, nowMs) {
  const plot = garden.plots[index];
  if (plot.crop === null) {
    if (plantSeed(garden, index, nowMs)) sounder.plant();
    else sounder.error();
    return;
  }
  if (isRipe(plot)) {
    if (harvestPlot(garden, index)) sounder.harvest();
    return;
  }
  if (waterPlot(garden, index, nowMs)) sounder.water();
  else sounder.error();
}

bindInput(canvas, garden, {
  start() {
    garden.phase = 'play';
    garden.message = 'Day 1 — Spring. Strawberries grow twice as fast now.';
    sounder.start();
  },
  restart() {
    // Keep the same object so input and sound keep pointing at the garden.
    const fresh = newGarden(makeRng(`restart-${Date.now()}`));
    for (const key of Object.keys(fresh)) garden[key] = fresh[key];
    garden.phase = 'play';
    garden.message = 'A new year begins — Spring, day 1.';
    sounder.start();
  },
  endDay() {
    endDay(garden);
    sounder.day();
  },
  sell() {
    if (sellBasket(garden)) sounder.sell();
    else sounder.error();
  },
  buy(kind) {
    if (buySeed(garden, kind)) sounder.plant();
    else sounder.error();
  },
  select(kind) {
    garden.selected = kind;
  },
  mute() {
    garden.muted = !garden.muted;
    garden.message = garden.muted ? 'Sound off.' : 'Sound on.';
  },
  plotClick: clickPlot,
});

if (isShotMode(params)) {
  // One frozen frame at a fixed clock: the same seed, the same pixels.
  drawScene(ctx, garden, SHOT_TIME_MS);
  window.__shotDone = true;
} else {
  const frame = (nowMs) => {
    drawScene(ctx, garden, nowMs);
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}

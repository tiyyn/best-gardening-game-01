// Sunnypatch Garden — the four deterministic scenes the screenshots are
// taken from. A ?shot= URL picks one and a ?seed= fixes it, so the same
// seed always renders the same frame: no wall clock, no mouse, no chance.

// The frozen clock every screenshot is drawn at (ms). Splashes and rain
// hang in mid-air at this instant, which is what makes the renders
// byte-identical from run to run.
export const SHOT_TIME_MS = 1200;

export function shotName(params) {
  return params.get('shot') ?? 'play';
}

export function isShotMode(params) {
  return params.has('shot');
}

// Fill one plot directly: a crop at a chosen growth, optionally watered.
function setPlot(garden, index, kind, growth, watered) {
  const plot = garden.plots[index];
  plot.crop = kind;
  plot.growth = growth;
  plot.watered = watered === true;
}

export function applyShot(garden, params) {
  const shot = shotName(params);
  if (shot === 'start') {
    garden.phase = 'title';
    return;
  }
  if (shot === 'autumn') {
    // Day 15: the third day of autumn, the beds heavy with pumpkins.
    garden.phase = 'play';
    garden.day = 15;
    garden.coins = 83;
    garden.seeds = { carrot: 2, strawberry: 1, tomato: 2, pumpkin: 3 };
    garden.basket = { carrot: 1, strawberry: 0, tomato: 2, pumpkin: 2 };
    garden.selected = 'pumpkin';
    garden.harvested = 18;
    garden.earned = 64;
    garden.planted = 26;
    setPlot(garden, 0, 'pumpkin', 6, true);
    setPlot(garden, 1, 'pumpkin', 4, true);
    setPlot(garden, 2, 'pumpkin', 2, false);
    setPlot(garden, 3, 'pumpkin', 5, true);
    setPlot(garden, 4, 'carrot', 2, true);
    setPlot(garden, 5, 'pumpkin', 6, false);
    setPlot(garden, 6, 'tomato', 4, true);
    setPlot(garden, 7, 'pumpkin', 1, false);
    setPlot(garden, 8, 'strawberry', 3, true);
    setPlot(garden, 9, 'pumpkin', 3, true);
    setPlot(garden, 10, 'pumpkin', 6, true);
    setPlot(garden, 11, 'carrot', 1, false);
    setPlot(garden, 12, 'tomato', 2, false);
    setPlot(garden, 13, 'pumpkin', 4, true);
    setPlot(garden, 14, 'pumpkin', 5, false);
    setPlot(garden, 15, 'strawberry', 1, true);
    garden.message = 'Autumn, day 3 — pumpkins love the autumn sun and grow twice as fast.';
    return;
  }
  if (shot === 'end') {
    // The festival after day 24, with a tidy final score to show.
    garden.phase = 'over';
    garden.day = 24;
    garden.coins = 128;
    garden.seeds = { carrot: 1, strawberry: 0, tomato: 1, pumpkin: 0 };
    garden.basket = { carrot: 2, strawberry: 3, tomato: 1, pumpkin: 1 };
    garden.harvested = 31;
    garden.earned = 96;
    garden.planted = 40;
    setPlot(garden, 0, 'tomato', 4, false);
    setPlot(garden, 5, 'pumpkin', 6, false);
    setPlot(garden, 10, 'carrot', 2, false);
    garden.message = 'The harvest festival is here!';
    return;
  }
  // 'play' (and anything unknown): a summer day with crops at every
  // stage, the can tipped over a tomato plant mid-splash.
  garden.phase = 'play';
  garden.day = 8;
  garden.coins = 47;
  garden.seeds = { carrot: 2, strawberry: 3, tomato: 1, pumpkin: 2 };
  garden.basket = { carrot: 2, strawberry: 1, tomato: 0, pumpkin: 0 };
  garden.selected = 'tomato';
  garden.harvested = 9;
  garden.earned = 31;
  garden.planted = 17;
  setPlot(garden, 0, 'carrot', 2, true);
  setPlot(garden, 1, 'strawberry', 1, true);
  setPlot(garden, 2, 'tomato', 2, false);
  setPlot(garden, 3, 'pumpkin', 3, true);
  setPlot(garden, 4, 'carrot', 0, false);
  setPlot(garden, 5, 'tomato', 4, true);
  setPlot(garden, 6, 'strawberry', 3, true);
  setPlot(garden, 7, 'pumpkin', 1, false);
  setPlot(garden, 8, 'tomato', 1, false);
  setPlot(garden, 9, 'carrot', 2, false);
  setPlot(garden, 10, 'strawberry', 2, true);
  setPlot(garden, 11, 'pumpkin', 5, true);
  setPlot(garden, 12, 'tomato', 3, true);
  setPlot(garden, 13, 'carrot', 1, true);
  setPlot(garden, 14, 'strawberry', 0, false);
  setPlot(garden, 15, 'pumpkin', 6, true);
  garden.splash = { plot: 2, until: Number.POSITIVE_INFINITY };
  garden.hoverPlot = 2;
  garden.mouse = { x: 560, y: 210, inside: true };
  garden.message = 'Summer, day 2 — tomatoes love the heat and grow twice as fast.';
}

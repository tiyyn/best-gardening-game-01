// Sunnypatch Garden — the garden itself: plots, days, seasons, coins,
// seeds and the basket. No drawing here, only the rules, so the logic can
// be reasoned about without a canvas in sight.

import {
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  SEASONS,
  START_COINS,
  START_SEEDS,
  TOTAL_DAYS,
  PLOT_COUNT,
} from './config.js';

export function seasonIndexForDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonForDay(day) {
  return SEASONS[seasonIndexForDay(day)];
}

export function favouredCrop(day) {
  return seasonForDay(day).fav;
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// The year's rain, fixed when the garden is made: about one day in four
// is wet, and a wet day waters every plot for free.
export function makeRainTable(rng) {
  const table = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) table.push(rng() < 0.28);
  return table;
}

export function newGarden(rng) {
  return {
    phase: 'title', // 'title' | 'play' | 'over'
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: { carrot: 0, strawberry: 0, tomato: 0, pumpkin: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => ({ crop: null, growth: 0, watered: false })),
    rain: makeRainTable(rng),
    selected: 'carrot',
    message: 'Welcome to Sunnypatch Garden — pick a seed, then click an empty plot.',
    earned: 0,
    harvested: 0,
    planted: 0,
    muted: false,
    splash: null, // { plot, until } while the watering can is tipped over a plot
    hoverPlot: -1,
    mouse: { x: 0, y: 0, inside: false },
  };
}

export function isRaining(garden) {
  return garden.phase !== 'title' && garden.rain[garden.day - 1] === true;
}

export function growthNeeded(kind) {
  return CROPS[kind].days;
}

export function isRipe(plot) {
  return plot.crop !== null && plot.growth >= growthNeeded(plot.crop);
}

// Stage 0 seed, 1 sprout, 2 growing, 3 ripe — the fraction of the way there.
export function growthStage(plot) {
  if (plot.crop === null) return -1;
  if (isRipe(plot)) return 3;
  const frac = plot.growth / growthNeeded(plot.crop);
  if (frac < 0.34) return 0;
  if (frac < 0.67) return 1;
  return 2;
}

export function basketValue(garden) {
  return CROP_ORDER.reduce((sum, kind) => sum + garden.basket[kind] * CROPS[kind].sell, 0);
}

export function basketCount(garden) {
  return CROP_ORDER.reduce((sum, kind) => sum + garden.basket[kind], 0);
}

export function finalScore(garden) {
  return garden.coins + basketValue(garden);
}

export function plantSeed(garden, plotIndex, nowMs) {
  const plot = garden.plots[plotIndex];
  if (!plot || plot.crop !== null) return false;
  const kind = garden.selected;
  if (garden.seeds[kind] <= 0) {
    garden.message = `No ${CROPS[kind].name} seeds left — buy more at the shop.`;
    return false;
  }
  garden.seeds[kind] -= 1;
  plot.crop = kind;
  plot.growth = 0;
  plot.watered = false;
  garden.planted += 1;
  garden.message = `${CROPS[kind].name} planted. Water it before the day ends!`;
  garden.splash = { plot: plotIndex, until: nowMs + 450 };
  return true;
}

export function waterPlot(garden, plotIndex, nowMs) {
  const plot = garden.plots[plotIndex];
  if (!plot || plot.crop === null) return false;
  if (isRipe(plot)) return false;
  if (plot.watered) {
    garden.message = 'That one is already watered for today.';
    return false;
  }
  plot.watered = true;
  garden.splash = { plot: plotIndex, until: nowMs + 650 };
  garden.message = `Watered the ${CROPS[plot.crop].name}. It will grow overnight.`;
  return true;
}

export function harvestPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !isRipe(plot)) return false;
  garden.basket[plot.crop] += 1;
  garden.harvested += 1;
  garden.message = `${CROPS[plot.crop].name} picked into the basket. Sell it at the stall!`;
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  return true;
}

export function buySeed(garden, kind) {
  const cost = CROPS[kind].seedCost;
  if (garden.coins < cost) {
    garden.message = `Not enough coins for ${CROPS[kind].name} seeds (${cost} coins).`;
    return false;
  }
  garden.coins -= cost;
  garden.seeds[kind] += 1;
  garden.selected = kind;
  garden.message = `Bought a ${CROPS[kind].name} seed for ${cost} coins.`;
  return true;
}

export function sellBasket(garden) {
  const value = basketValue(garden);
  if (value <= 0) {
    garden.message = 'The basket is empty — harvest something ripe first.';
    return false;
  }
  garden.coins += value;
  garden.earned += value;
  garden.basket = { carrot: 0, strawberry: 0, tomato: 0, pumpkin: 0 };
  garden.message = `Sold the harvest for ${value} coins!`;
  return true;
}

// Night falls: watered crops (or every crop on a rainy day) grow a day,
// twice as fast when the season favours them. Then the next day dawns.
export function endDay(garden) {
  const fav = favouredCrop(garden.day);
  const wet = isRaining(garden);
  for (const plot of garden.plots) {
    if (plot.crop === null) continue;
    if (plot.watered || wet) {
      plot.growth += plot.crop === fav ? 2 : 1;
    }
    plot.watered = false;
  }
  garden.splash = null;
  if (garden.day >= TOTAL_DAYS) {
    garden.phase = 'over';
    garden.message = 'The harvest festival is here!';
    return;
  }
  garden.day += 1;
  const season = seasonForDay(garden.day);
  garden.message = wet
    ? `Day ${garden.day} — ${season.name}, day ${dayInSeason(garden.day)}. Rain is coming: free watering!`
    : `Day ${garden.day} — ${season.name}, day ${dayInSeason(garden.day)}. ${CROPS[fav].name} grows twice as fast now.`;
}

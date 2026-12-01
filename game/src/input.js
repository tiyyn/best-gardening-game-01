// Sunnypatch Garden — mouse and keyboard. Clicks are hit-tested against
// the layout render.js computes, so the picture and the buttons can never
// drift apart. Keys: 1-4 pick a seed, Space ends the day, M mutes,
// Enter starts, R restarts after the festival.

import { CROP_ORDER } from './config.js';
import { computeLayout } from './render.js';

function inside(rect, x, y) {
  return rect !== null && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function bindInput(canvas, garden, acts) {
  const toLocal = (event) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * canvas.width,
      y: ((event.clientY - box.top) / box.height) * canvas.height,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = toLocal(event);
    garden.mouse = { x: p.x, y: p.y, inside: true };
    const layout = computeLayout();
    garden.hoverPlot = -1;
    layout.plots.forEach((rect, i) => {
      if (inside(rect, p.x, p.y)) garden.hoverPlot = i;
    });
  });

  canvas.addEventListener('mouseleave', () => {
    garden.mouse.inside = false;
    garden.hoverPlot = -1;
  });

  canvas.addEventListener('click', (event) => {
    const p = toLocal(event);
    const layout = computeLayout();
    const now = performance.now();

    if (garden.phase === 'title') { acts.start(); return; }
    if (garden.phase === 'over') { acts.restart(); return; }

    if (inside(layout.endDayButton, p.x, p.y)) { acts.endDay(); return; }
    if (inside(layout.sellButton, p.x, p.y)) { acts.sell(); return; }

    for (let k = 0; k < CROP_ORDER.length; k++) {
      const row = layout.shopRows[k];
      if (inside(row.buy, p.x, p.y)) { acts.buy(CROP_ORDER[k]); return; }
      if (inside(row.box, p.x, p.y)) { acts.select(CROP_ORDER[k]); return; }
    }

    for (let i = 0; i < layout.plots.length; i++) {
      if (inside(layout.plots[i], p.x, p.y)) { acts.plotClick(i, now); return; }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (garden.phase === 'title' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      acts.start();
      return;
    }
    if (garden.phase === 'over' && (key === 'r' || key === 'R' || key === 'Enter')) {
      acts.restart();
      return;
    }
    if (garden.phase !== 'play') return;
    if (key >= '1' && key <= '4') {
      acts.select(CROP_ORDER[Number(key) - 1]);
      return;
    }
    if (key === ' ') { event.preventDefault(); acts.endDay(); return; }
    if (key === 'm' || key === 'M') { acts.mute(); return; }
    if (key === 's' || key === 'S') { acts.sell(); return; }
  });
}

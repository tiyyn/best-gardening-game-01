// Sunnypatch Garden — everything the eye sees. One canvas, drawn fresh
// every frame from the garden state: the sky, the beds, the crops at their
// four stages, the shop, the basket, the season calendar, the rain and the
// watering can. computeLayout is the single source of truth for where
// things sit, so input.js hit-tests exactly what is drawn here.

import { CROPS, CROP_ORDER, SEASONS, VIEW_W, VIEW_H, DAYS_PER_SEASON, TOTAL_DAYS } from './config.js';
import { basketCount, basketValue, dayInSeason, finalScore, growthStage, isRaining, isRipe, seasonForDay } from './world.js';
import { wobble } from './random.js';

const TOP_H = 56;
const CAL_H = 34;
const SHOP_X = 8;
const SHOP_W = 196;
const GARDEN_X = 212;
const GARDEN_W = 840;
const PANEL_X = 1060;
const PANEL_W = 212;
const BOTTOM_Y = 752;

// Four beds stacked, four plots to a bed.
const BED_H = 152;
const BED_GAP = 12;
const BED_TOP = 100;

export function computeLayout() {
  const plots = [];
  for (let bed = 0; bed < 4; bed++) {
    const bedY = BED_TOP + bed * (BED_H + BED_GAP);
    for (let j = 0; j < 4; j++) {
      const w = (GARDEN_W - 28 - 3 * 12) / 4;
      plots.push({
        x: GARDEN_X + 14 + j * (w + 12),
        y: bedY + 14,
        w,
        h: BED_H - 28,
      });
    }
  }
  const shopRows = CROP_ORDER.map((_, k) => {
    const y = 140 + k * 128;
    return {
      box: { x: SHOP_X, y, w: SHOP_W, h: 118 },
      buy: { x: SHOP_X + 128, y: y + 78, w: 60, h: 28 },
    };
  });
  return {
    plots,
    shopRows,
    endDayButton: { x: VIEW_W - 168, y: 10, w: 156, h: 36 },
    sellButton: { x: PANEL_X + 12, y: 336, w: PANEL_W - 24, h: 40 },
    calendar: { x: SHOP_X, y: TOP_H + 4, w: VIEW_W - 16, h: CAL_H - 8 },
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop, drawn at (cx, baseY) — the soil line — at a scale where
// stage 0 is a scatter of seeds and stage 3 is the full plant.
export function drawCrop(ctx, kind, stage, cx, baseY, scale, sway) {
  const crop = CROPS[kind];
  const s = scale;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-8, -2], [0, -4], [8, -2]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(91,58,30,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const lean = Math.sin(sway) * 0.06;
  ctx.rotate(lean);
  if (kind === 'carrot') {
    leaf(ctx, 0, -6 * s, 26 * s, -0.5, crop.leaf);
    leaf(ctx, 0, -6 * s, 30 * s, 0.05, crop.leaf);
    leaf(ctx, 0, -6 * s, 26 * s, 0.55, crop.leaf);
    if (stage >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-9 * s, -4 * s);
      ctx.lineTo(9 * s, -4 * s);
      ctx.lineTo(2 * s, 16 * s);
      ctx.quadraticCurveTo(0, 21 * s, -2 * s, 16 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,60,0,0.6)';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(-6 * s, 4 * s); ctx.lineTo(6 * s, 4 * s);
      ctx.moveTo(-4 * s, 10 * s); ctx.lineTo(4 * s, 10 * s);
      ctx.stroke();
    }
  } else if (kind === 'strawberry') {
    leaf(ctx, -6 * s, -4 * s, 22 * s, -0.9, crop.leaf);
    leaf(ctx, 6 * s, -4 * s, 22 * s, 0.9, crop.leaf);
    leaf(ctx, 0, -8 * s, 26 * s, 0, crop.leaf);
    const berries = stage === 1 ? [] : stage === 2 ? [[0, -8]] : [[-11, -4], [11, -6], [0, -14]];
    for (const [bx, by] of berries) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(bx * s, by * s, (stage === 2 ? 6 : 9) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd9e0';
      ctx.beginPath();
      ctx.arc((bx - 2) * s, (by - 2) * s, 1.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'tomato') {
    ctx.strokeStyle = '#2f7a33';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4 * s, -22 * s, 0, -34 * s);
    ctx.stroke();
    leaf(ctx, -2 * s, -16 * s, 20 * s, -1.0, crop.leaf);
    leaf(ctx, 2 * s, -26 * s, 20 * s, 1.0, crop.leaf);
    const fruits = stage === 1 ? [] : stage === 2 ? [[-7, -18]] : [[-9, -14], [9, -20], [0, -30]];
    for (const [fx, fy] of fruits) {
      ctx.fillStyle = stage === 2 ? '#7fae4e' : crop.fruit;
      ctx.beginPath();
      ctx.arc(fx * s, fy * s, (stage === 2 ? 6 : 9) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc((fx - 3) * s, (fy - 3) * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // pumpkin: a low vine and one big ribbed fruit on the soil
    leaf(ctx, -14 * s, -4 * s, 24 * s, -0.8, crop.leaf);
    leaf(ctx, 14 * s, -4 * s, 24 * s, 0.8, crop.leaf);
    leaf(ctx, 0, -10 * s, 26 * s, 0, crop.leaf);
    const r = stage === 1 ? 0 : stage === 2 ? 11 : 20;
    if (r > 0) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, -r * s * 0.5, r * s, r * s * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,70,0,0.55)';
      ctx.lineWidth = 1.5 * s;
      for (const off of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.ellipse(off * r * s, -r * s * 0.5, r * s * 0.45, r * s * 0.82, 0, -Math.PI / 2.6, Math.PI / 2.6);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4d8a2f';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, -r * s * 1.25);
      ctx.quadraticCurveTo(3 * s, -r * s * 1.5, 7 * s, -r * s * 1.45);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCan(ctx, x, y, tilt, drops) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // body
  ctx.fillStyle = '#3f8fd2';
  rr(ctx, -26, -16, 52, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#2f6da3';
  rr(ctx, -26, 6, 52, 12, 6);
  ctx.fill();
  // spout, tipped down to the left
  ctx.strokeStyle = '#3f8fd2';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, -8);
  ctx.lineTo(-46, 6);
  ctx.stroke();
  ctx.fillStyle = '#2f6da3';
  ctx.beginPath();
  ctx.arc(-48, 8, 6, 0, Math.PI * 2);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#2f6da3';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(28, 0, 12, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
  // falling drops under the spout
  ctx.fillStyle = '#5db4f0';
  for (const [dx, dy, r] of drops) {
    ctx.beginPath();
    ctx.arc(x - 48 + dx, y + 14 + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlot(ctx, garden, i, rect, timeMs) {
  const plot = garden.plots[i];
  const hovered = garden.hoverPlot === i;
  // soil
  ctx.fillStyle = plot.watered ? '#5a3d24' : '#7a5230';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.fillStyle = plot.watered ? 'rgba(90,140,220,0.25)' : 'rgba(0,0,0,0.12)';
  rr(ctx, rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 8);
  ctx.fill();
  // speckles
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let k = 0; k < 5; k++) {
    const sx = rect.x + 14 + wobble(i * 7 + k, 3) * (rect.w - 28);
    const sy = rect.y + 12 + wobble(i * 11 + k, 9) * (rect.h - 24);
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.crop !== null) {
    const stage = growthStage(plot);
    const sway = timeMs / 1400 + i * 0.7;
    drawCrop(ctx, plot.crop, stage, rect.x + rect.w / 2, rect.y + rect.h - 26, 1.15, sway);
    if (isRipe(plot)) {
      ctx.fillStyle = '#fff3c4';
      rr(ctx, rect.x + rect.w / 2 - 34, rect.y + 8, 68, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#7a4a00';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('READY', rect.x + rect.w / 2, rect.y + 22);
    } else {
      // growth bar along the bottom of the plot
      const frac = plot.growth / CROPS[plot.crop].days;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, rect.x + 10, rect.y + rect.h - 12, rect.w - 20, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#8fce6e';
      rr(ctx, rect.x + 10, rect.y + rect.h - 12, Math.max(6, (rect.w - 20) * Math.min(1, frac)), 6, 3);
      ctx.fill();
    }
    if (plot.watered && !isRipe(plot)) {
      ctx.fillStyle = '#5db4f0';
      for (const [dx, dy] of [[-14, -8], [0, -12], [14, -8]]) {
        ctx.beginPath();
        ctx.arc(rect.x + rect.w / 2 + dx, rect.y + 16 + dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty plot', rect.x + rect.w / 2, rect.y + rect.h / 2 + 5);
  }
  if (hovered) {
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3;
    rr(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
    ctx.stroke();
  }
}

function drawTopBar(ctx, garden, layout) {
  const season = seasonForDay(garden.day);
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Sunnypatch Garden', 14, 35);
  // coins
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(330, 28, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a00';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', 330, 33);
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${garden.coins} coins`, 352, 35);
  // day + season
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${season.name} · Day ${garden.day} of ${TOTAL_DAYS} (day ${dayInSeason(garden.day)} of ${DAYS_PER_SEASON})`, 720, 35);
  // end day button
  const b = layout.endDayButton;
  ctx.fillStyle = '#ffb347';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.fillStyle = '#4a2c00';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('End Day  ⏎', b.x + b.w / 2, b.y + 24);
}

function drawCalendar(ctx, garden, layout) {
  const cal = layout.calendar;
  const gap = 4;
  const cw = (cal.w - gap * (TOTAL_DAYS - 1)) / TOTAL_DAYS;
  ctx.font = 'bold 11px system-ui, sans-serif';
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = cal.x + (d - 1) * (cw + gap);
    const s = seasonForDay(d);
    ctx.fillStyle = s.tint;
    if (d < garden.day) ctx.globalAlpha = 0.45;
    rr(ctx, x, cal.y, cw, cal.h, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2e2a1e';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cw / 2, cal.y + 13);
    if (garden.rain[d - 1]) {
      ctx.fillStyle = '#2f6fd0';
      ctx.beginPath();
      ctx.arc(x + cw / 2, cal.y + cal.h - 7, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (d === garden.day) {
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 3;
      rr(ctx, x - 1, cal.y - 1, cw + 2, cal.h + 2, 6);
      ctx.stroke();
    }
  }
}

function drawShop(ctx, garden, layout) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  rr(ctx, SHOP_X, 96, SHOP_W, 656, 12);
  ctx.fill();
  ctx.fillStyle = '#2e4a2f';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Seed Shop', SHOP_X + 12, 122);
  CROP_ORDER.forEach((kind, k) => {
    const row = layout.shopRows[k];
    const crop = CROPS[kind];
    const selected = garden.selected === kind;
    ctx.fillStyle = selected ? '#fff3c4' : '#f4eeda';
    rr(ctx, row.box.x, row.box.y, row.box.w, row.box.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#e8a100';
      ctx.lineWidth = 3;
      rr(ctx, row.box.x, row.box.y, row.box.w, row.box.h, 10);
      ctx.stroke();
    }
    drawCrop(ctx, kind, 3, row.box.x + 34, row.box.y + 62, 0.9, k * 1.3);
    ctx.fillStyle = '#2e2a1e';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`${k + 1} · ${crop.name}`, row.box.x + 62, row.box.y + 28);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#5a5344';
    ctx.fillText(`seed ${crop.seedCost}¢ · sells ${crop.sell}¢`, row.box.x + 62, row.box.y + 48);
    ctx.fillText(`${crop.days} day${crop.days > 1 ? 's' : ''} · own ${garden.seeds[kind]}`, row.box.x + 62, row.box.y + 66);
    ctx.fillStyle = '#3f8fd2';
    rr(ctx, row.buy.x, row.buy.y, row.buy.w, row.buy.h, 7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUY', row.buy.x + row.buy.w / 2, row.buy.y + 19);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#5a5344';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Click a seed to select it,', SHOP_X + 12, 668);
  ctx.fillText('BUY to buy one more.', SHOP_X + 12, 686);
  ctx.fillText('Click an empty plot to plant.', SHOP_X + 12, 710);
  ctx.fillText('Click a plant to water it,', SHOP_X + 12, 728);
  ctx.fillText('click a ripe one to pick it.', SHOP_X + 12, 746);
}

function drawSidePanel(ctx, garden, layout) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  rr(ctx, PANEL_X, 96, PANEL_W, 656, 12);
  ctx.fill();
  ctx.fillStyle = '#2e4a2f';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Harvest Basket', PANEL_X + 12, 122);
  let y = 146;
  for (const kind of CROP_ORDER) {
    const n = garden.basket[kind];
    drawCrop(ctx, kind, 3, PANEL_X + 30, y + 14, 0.62, 0);
    ctx.fillStyle = '#2e2a1e';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`${CROPS[kind].name}  × ${n}`, PANEL_X + 52, y + 19);
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${CROPS[kind].sell}¢ each`, PANEL_X + 52, y + 36);
    y += 40;
  }
  ctx.fillStyle = '#2e2a1e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Basket: ${basketValue(garden)}¢ · ${basketCount(garden)} items`, PANEL_X + 12, y + 12);
  const b = layout.sellButton;
  ctx.fillStyle = basketValue(garden) > 0 ? '#e86a4a' : '#b9b2a0';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SELL HARVEST  (S)', b.x + b.w / 2, b.y + 26);
  ctx.textAlign = 'left';
  // season card
  const season = seasonForDay(garden.day);
  const fav = CROPS[season.fav];
  ctx.fillStyle = season.tint;
  rr(ctx, PANEL_X + 12, 396, PANEL_W - 24, 118, 10);
  ctx.fill();
  ctx.fillStyle = '#2e2a1e';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`${season.name} — day ${dayInSeason(garden.day)} / ${DAYS_PER_SEASON}`, PANEL_X + 22, 420);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Season favourite: ${fav.name}`, PANEL_X + 22, 444);
  ctx.fillText('grows twice as fast now!', PANEL_X + 22, 464);
  ctx.fillText(isRaining(garden) ? '🌧 Rain today — free watering!' : '☀ No rain — water by hand.', PANEL_X + 22, 488);
  // score so far
  ctx.fillStyle = '#2e4a2f';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`Score so far: ${finalScore(garden)}`, PANEL_X + 12, 556);
  ctx.fillStyle = '#5a5344';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Planted: ${garden.planted} · Picked: ${garden.harvested}`, PANEL_X + 12, 578);
  ctx.fillText(`Earned from sales: ${garden.earned}¢`, PANEL_X + 12, 598);
  ctx.fillText('Keys: 1–4 seeds · Space day', PANEL_X + 12, 640);
  ctx.fillText('M mute · S sell · R restart', PANEL_X + 12, 660);
}

function drawBottomBar(ctx, garden) {
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, BOTTOM_Y, VIEW_W, VIEW_H - BOTTOM_Y);
  ctx.fillStyle = '#fff8e0';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(garden.message, 14, BOTTOM_Y + 30);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cfe6b8';
  ctx.fillText(garden.muted ? '🔇 muted (M)' : '🔊 sound on (M)', VIEW_W - 14, BOTTOM_Y + 30);
  ctx.textAlign = 'left';
}

function drawRain(ctx, timeMs) {
  ctx.save();
  ctx.strokeStyle = 'rgba(90,140,220,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i++) {
    const x = (wobble(i, 5) * (VIEW_W + 120) + (timeMs / 14 + i * 37) % 120) % (VIEW_W + 40) - 20;
    const y = (wobble(i, 11) * VIEW_H + timeMs / 9) % VIEW_H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 22);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTitleScene(ctx, garden, timeMs) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#aee3ff');
  grad.addColorStop(0.55, '#dff3d8');
  grad.addColorStop(1, '#b8e39a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sun
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1120, 110, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.35)';
  ctx.beginPath();
  ctx.arc(1120, 110, 84, 0, Math.PI * 2);
  ctx.fill();
  // hills
  ctx.fillStyle = '#8fce6e';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(320, 470, 640, 550);
  ctx.quadraticCurveTo(960, 620, 1280, 540);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  // decorative beds
  for (let bed = 0; bed < 2; bed++) {
    ctx.fillStyle = '#7a5230';
    rr(ctx, 240, 620 + bed * 80, 800, 62, 12);
    ctx.fill();
    for (let j = 0; j < 4; j++) {
      const kind = CROP_ORDER[(bed * 4 + j) % 4];
      drawCrop(ctx, kind, (bed + j) % 4, 340 + j * 200, 668 + bed * 80, 1.2, timeMs / 1400 + j);
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e4a2f';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('Sunnypatch Garden', VIEW_W / 2, 210);
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillStyle = '#3d5a34';
  ctx.fillText('Grow four crops through four seasons — water, pick, sell, and win the harvest festival.', VIEW_W / 2, 268);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a00';
  const blink = Math.floor(timeMs / 600) % 2 === 0;
  if (blink || timeMs === 1200) ctx.fillText('— Click or press Enter to start —', VIEW_W / 2, 350);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#3d5a34';
  ctx.fillText('🥕 Carrot 2 days · 🍓 Strawberry 3 days · 🍅 Tomato 4 days · 🎃 Pumpkin 6 days', VIEW_W / 2, 420);
  ctx.fillText('Keys 1–4 pick a seed · click a plot to plant, water and pick · Space ends the day', VIEW_W / 2, 456);
  ctx.fillText('Rainy days water everything for free · each season hurries one crop along', VIEW_W / 2, 492);
  ctx.textAlign = 'left';
}

function drawOverPanel(ctx, garden) {
  ctx.fillStyle = 'rgba(20,30,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e0';
  rr(ctx, 340, 150, 600, 470, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e4a2f';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('🎉 Harvest Festival!', VIEW_W / 2, 225);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#3d5a34';
  ctx.fillText('The 24-day year is over. Here is how your garden did:', VIEW_W / 2, 272);
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillStyle = '#b87a00';
  ctx.fillText(`Final score: ${finalScore(garden)}`, VIEW_W / 2, 360);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#2e2a1e';
  ctx.fillText(`Coins in hand: ${garden.coins}¢`, VIEW_W / 2, 420);
  ctx.fillText(`Basket still to sell: ${basketValue(garden)}¢  (${basketCount(garden)} items)`, VIEW_W / 2, 452);
  ctx.fillText(`Planted ${garden.planted} seeds · picked ${garden.harvested} crops · earned ${garden.earned}¢ from sales`, VIEW_W / 2, 484);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a00';
  ctx.fillText('Press R to play again', VIEW_W / 2, 556);
  ctx.textAlign = 'left';
}

export function drawScene(ctx, garden, timeMs) {
  const layout = computeLayout();
  if (garden.phase === 'title') {
    drawTitleScene(ctx, garden, timeMs);
    return;
  }
  const season = seasonForDay(garden.day);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, '#eef3d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBar(ctx, garden, layout);
  drawCalendar(ctx, garden, layout);
  drawShop(ctx, garden, layout);
  // garden beds
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, GARDEN_X - 6, BED_TOP - 8, GARDEN_W + 12, 4 * BED_H + 3 * BED_GAP + 16, 14);
  ctx.fill();
  for (let i = 0; i < garden.plots.length; i++) {
    drawPlot(ctx, garden, i, layout.plots[i], timeMs);
  }
  drawSidePanel(ctx, garden, layout);
  drawBottomBar(ctx, garden);
  if (isRaining(garden)) drawRain(ctx, timeMs);
  // watering can: tipped over a plot while splashing, else in hand over the hovered plot
  if (garden.splash !== null && timeMs <= garden.splash.until) {
    const rect = layout.plots[garden.splash.plot];
    const dropPhase = Math.min(1, (garden.splash.until - timeMs) / 650);
    const drops = [
      [-4, 26 - dropPhase * 20, 3.5],
      [6, 34 - dropPhase * 26, 3],
      [-12, 20 - dropPhase * 14, 2.5],
    ];
    drawCan(ctx, rect.x + rect.w / 2 + 30, rect.y + 26, -0.5, drops);
  } else if (garden.mouse.inside && garden.hoverPlot >= 0) {
    drawCan(ctx, garden.mouse.x - 10, garden.mouse.y - 34, -0.25, []);
  }
  if (garden.phase === 'over') drawOverPanel(ctx, garden);
}

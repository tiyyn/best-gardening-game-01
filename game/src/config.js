// Sunnypatch Garden — every tuning number the garden runs on lives here,
// so balancing the game never means hunting through the drawing code.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const DAYS_PER_SEASON = 6;
export const TOTAL_DAYS = DAYS_PER_SEASON * 4; // four seasons, then the harvest festival ends the year
export const PLOTS_PER_BED = 4;
export const BED_COUNT = 4;
export const PLOT_COUNT = PLOTS_PER_BED * BED_COUNT;

export const START_COINS = 30;
export const START_SEEDS = { carrot: 3, strawberry: 2, tomato: 2, pumpkin: 1 };

// Each season paints the garden its own colour and hurries one crop along:
// a favoured crop banks two days of growth for every watered day.
export const SEASONS = [
  { key: 'spring', name: 'Spring', tint: '#a8d98a', sky: '#cfeeff', fav: 'strawberry' },
  { key: 'summer', name: 'Summer', tint: '#ffd76e', sky: '#b5e3ff', fav: 'tomato' },
  { key: 'autumn', name: 'Autumn', tint: '#eda45e', sky: '#ffe2b8', fav: 'pumpkin' },
  { key: 'winter', name: 'Winter', tint: '#b9cde6', sky: '#e6eef6', fav: 'carrot' },
];

// days: watered days from seed to ripe. sell: coins the market stall pays.
export const CROPS = {
  carrot:     { name: 'Carrot',     days: 2, seedCost: 2,  sell: 4,  fruit: '#ff7a2f', leaf: '#3f9e4d' },
  strawberry: { name: 'Strawberry', days: 3, seedCost: 4,  sell: 8,  fruit: '#e83a5a', leaf: '#2f8f46' },
  tomato:     { name: 'Tomato',     days: 4, seedCost: 6,  sell: 12, fruit: '#e23b2e', leaf: '#3c8a3f' },
  pumpkin:    { name: 'Pumpkin',    days: 6, seedCost: 10, sell: 25, fruit: '#f08c1e', leaf: '#4d8a2f' },
};

export const CROP_ORDER = ['carrot', 'strawberry', 'tomato', 'pumpkin'];

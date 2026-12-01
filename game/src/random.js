// Sunnypatch Garden — a tiny seeded random source. The garden's rain table
// and every screenshot scene draw from it, so one seed always grows the
// same garden and the same frame.

// FNV-1a over the seed text, so '1' and 'sunny-1' land far apart.
export function hashSeed(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Mulberry32: small, fast, and good enough for weather and decoration.
export function mulberry32(a) {
  let s = a >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seedText) {
  return mulberry32(hashSeed(String(seedText)));
}

// A stable 0..1 wobble for one index: used for rain streaks and leaf sway,
// so a frozen screenshot frame never depends on the wall clock.
export function wobble(index, salt) {
  const x = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

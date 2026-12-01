// Starlight Greenhouse — crop catalogue (plain classic-script globals).
// Each star-fruit has its own schedule, price and climate taste.
// Growth is measured in watered days; climate fit scales the daily gain.
const CROPS = [
  {
    id: 'starberry', name: 'Starberry', short: 'STARBERRY',
    seedPrice: 6, sellPrice: 14, growDays: 2,
    temp: [18, 26], hum: [45, 70],
    sprout: '#7ee787', leaf: '#2f9e44', fruit: '#ff5d8f', glow: '#ffd6e8',
    blurb: 'Sweet star-shaped berries. Fast and forgiving.',
  },
  {
    id: 'cometcarrot', name: 'Comet Carrot', short: 'COMET CARROT',
    seedPrice: 3, sellPrice: 7, growDays: 1,
    temp: [14, 24], hum: [35, 60],
    sprout: '#a9e34b', leaf: '#66a80f', fruit: '#ff922b', glow: '#ffe8cc',
    blurb: 'One-day wonder. Small pay, instant turn-around.',
  },
  {
    id: 'sunpepper', name: 'Sunpepper', short: 'SUNPEPPER',
    seedPrice: 8, sellPrice: 18, growDays: 2,
    temp: [24, 32], hum: [30, 55],
    sprout: '#ffd43b', leaf: '#e67700', fruit: '#fa5252', glow: '#fff3bf',
    blurb: 'Loves it hot. Burns bright in a warm dome.',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', short: 'MOONMELON',
    seedPrice: 10, sellPrice: 26, growDays: 3,
    temp: [16, 24], hum: [60, 85],
    sprout: '#b2f2bb', leaf: '#099268', fruit: '#63e6be', glow: '#c3fae8',
    blurb: 'Fat glowing melons. Thirsty — keep the air damp.',
  },
  {
    id: 'nebulagrape', name: 'Nebula Grape', short: 'NEBULA GRAPE',
    seedPrice: 15, sellPrice: 40, growDays: 4,
    temp: [12, 20], hum: [50, 75],
    sprout: '#d0bfff', leaf: '#5f3dc4', fruit: '#9775fa', glow: '#e5dbff',
    blurb: 'The slow prize. Four days to a violet fortune.',
  },
];

// One season's star crop sells double. Rotates each season.
const SEASONS = [
  { name: 'Spring', bonus: 'starberry', tint: '#b2f2bb', sky: '#1d3a2f' },
  { name: 'Summer', bonus: 'sunpepper', tint: '#ffe8a3', sky: '#3a2f1d' },
  { name: 'Autumn', bonus: 'moonmelon', tint: '#ffc9a3', sky: '#33241d' },
  { name: 'Winter', bonus: 'nebulagrape', tint: '#d0ebff', sky: '#1d2733' },
];

const DAYS_PER_SEASON = 7;
const BED_COUNT = 8;
const WATER_TANK_MAX = 100;
const WATER_PER_BED = 12;
const REFILL_COST = 5;
const REFILL_AMOUNT = 50;

function cropById(id) {
  return CROPS.find((c) => c.id === id) || CROPS[0];
}

// Growth gained in one watered day: 1.0 at perfect climate, down to 0.4 far off.
function climateFit(crop, temp, hum) {
  const tempFit = bandFit(temp, crop.temp[0], crop.temp[1]);
  const humFit = bandFit(hum, crop.hum[0], crop.hum[1]);
  return 0.4 + 0.6 * ((tempFit + humFit) / 2);
}

function bandFit(v, lo, hi) {
  if (v >= lo && v <= hi) return 1;
  const d = v < lo ? lo - v : v - hi;
  return Math.max(0, 1 - d / 12);
}

// Stage 0..3 from growth progress 0..1 (0 empty, 1 sprout, 2 growing, 3 mature).
function growthStage(progress) {
  if (progress <= 0) return 0;
  if (progress < 0.4) return 1;
  if (progress < 1) return 2;
  return 3;
}

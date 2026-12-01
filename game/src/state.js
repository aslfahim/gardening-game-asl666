// Starlight Greenhouse — game state and rules.
// One season is 7 days; four seasons make a year. Water and soil carry
// between days: moisture decays overnight and growth needs watered soil.
const GreenhouseState = (() => {
  function blankBed() {
    return { crop: null, progress: 0, water: 0, sparkle: 0 };
  }

  function newGame() {
    return {
      screen: 'title', // title | play | dayend | seasonend | paused
      coins: 40,
      day: 1,
      season: 0, // index into SEASONS
      temp: 22,
      hum: 55,
      water: 100,
      selectedSeed: 'starberry',
      tool: 'can', // can | seed | harvest
      seeds: { starberry: 3, cometcarrot: 3, sunpepper: 2, moonmelon: 1, nebulagrape: 1 },
      harvest: { starberry: 0, cometcarrot: 0, sunpepper: 0, moonmelon: 0, nebulagrape: 0 },
      beds: Array.from({ length: BED_COUNT }, blankBed),
      log: ['Welcome to the Starlight Greenhouse!'],
      dayEarned: 0,
      dayHarvested: 0,
      seasonEarned: 0,
      seasonHarvested: 0,
      seasonPlanted: 0,
      totalEarned: 0,
      totalHarvested: 0,
      hoverBed: -1,
      mouse: { x: 640, y: 400 },
      time: 0,
    };
  }

  function seasonOf(s) { return SEASONS[s.season]; }
  function bonusCrop(s) { return cropById(seasonOf(s).bonus); }

  function sellPriceOf(s, crop) {
    return crop.id === seasonOf(s).bonus ? crop.sellPrice * 2 : crop.sellPrice;
  }

  function log(s, msg) {
    s.log.unshift(msg);
    if (s.log.length > 3) s.log.length = 3;
  }

  function plant(s, bedIdx) {
    const bed = s.beds[bedIdx];
    const crop = cropById(s.selectedSeed);
    if (bed.crop) { AudioFX.error(); log(s, 'That bed is already planted.'); return false; }
    if ((s.seeds[crop.id] || 0) <= 0) { AudioFX.error(); log(s, `No ${crop.name} seeds left — buy more!`); return false; }
    s.seeds[crop.id]--;
    bed.crop = crop.id;
    bed.progress = 0.02;
    bed.water = 0.6;
    s.seasonPlanted++;
    AudioFX.plant();
    log(s, `Planted ${crop.name} in bed ${bedIdx + 1}.`);
    return true;
  }

  function waterBed(s, bedIdx) {
    const bed = s.beds[bedIdx];
    if (s.water < WATER_PER_BED) { AudioFX.error(); log(s, 'Tank is empty — refill it (5c) or sleep.'); return false; }
    if (!bed.crop) { AudioFX.error(); log(s, 'Nothing to water in that bed.'); return false; }
    if (bed.water >= 1) { AudioFX.error(); log(s, 'That bed is already soaked.'); return false; }
    s.water -= WATER_PER_BED;
    bed.water = 1;
    bed.sparkle = 1;
    AudioFX.water();
    log(s, `Watered bed ${bedIdx + 1}.`);
    return true;
  }

  function harvestBed(s, bedIdx) {
    const bed = s.beds[bedIdx];
    if (!bed.crop || bed.progress < 1) { AudioFX.error(); log(s, 'Nothing ripe in that bed yet.'); return false; }
    const crop = cropById(bed.crop);
    s.harvest[crop.id] = (s.harvest[crop.id] || 0) + 1;
    s.dayHarvested++;
    s.seasonHarvested++;
    s.totalHarvested++;
    s.beds[bedIdx] = blankBed();
    AudioFX.harvest();
    log(s, `Harvested a glowing ${crop.name}!`);
    return true;
  }

  function buySeed(s, cropId) {
    const crop = cropById(cropId);
    if (s.coins < crop.seedPrice) { AudioFX.error(); log(s, `Not enough coins for ${crop.name} seeds.`); return false; }
    s.coins -= crop.seedPrice;
    s.seeds[cropId] = (s.seeds[cropId] || 0) + 1;
    AudioFX.coin();
    log(s, `Bought 1 ${crop.name} seed for ${crop.seedPrice}c.`);
    return true;
  }

  function refillTank(s) {
    if (s.water >= WATER_TANK_MAX) { AudioFX.error(); log(s, 'Tank is already full.'); return false; }
    if (s.coins < REFILL_COST) { AudioFX.error(); log(s, 'Need 5c to refill the tank.'); return false; }
    s.coins -= REFILL_COST;
    s.water = Math.min(WATER_TANK_MAX, s.water + REFILL_AMOUNT);
    AudioFX.refill();
    log(s, 'Tank refilled (+50 water).');
    return true;
  }

  function sellHarvest(s) {
    let total = 0, count = 0;
    for (const crop of CROPS) {
      const n = s.harvest[crop.id] || 0;
      if (n > 0) { total += n * sellPriceOf(s, crop); count += n; s.harvest[crop.id] = 0; }
    }
    if (count === 0) { AudioFX.error(); log(s, 'Harvest basket is empty — nothing to sell.'); return false; }
    s.coins += total;
    s.dayEarned += total;
    s.seasonEarned += total;
    s.totalEarned += total;
    AudioFX.coin();
    log(s, `Sold ${count} star-fruit for ${total}c!`);
    return true;
  }

  function endDay(s) {
    // Growth: watered beds advance by climate fit; dry beds stall.
    for (const bed of s.beds) {
      if (!bed.crop) continue;
      const crop = cropById(bed.crop);
      if (bed.water > 0.25) {
        bed.progress = Math.min(1, bed.progress + climateFit(crop, s.temp, s.hum) / crop.growDays);
      }
      bed.water = Math.max(0, bed.water - 0.45);
    }
    // Climate drifts toward the night air; tank tops up a little.
    s.temp += (18 - s.temp) * 0.25;
    s.hum += (60 - s.hum) * 0.2;
    s.water = Math.min(WATER_TANK_MAX, s.water + 30);
    s.day++;
    if (s.day > DAYS_PER_SEASON) {
      s.day = 1;
      s.season = (s.season + 1) % SEASONS.length;
      s.screen = 'seasonend';
      AudioFX.seasonEnd();
      log(s, `Season over! ${seasonOf(s).name} begins.`);
    } else {
      s.screen = 'dayend';
      AudioFX.dayEnd();
    }
    return true;
  }

  function continueFromDayEnd(s) {
    s.dayEarned = 0;
    s.dayHarvested = 0;
    s.screen = 'play';
  }

  function continueFromSeasonEnd(s) {
    s.seasonEarned = 0;
    s.seasonHarvested = 0;
    s.seasonPlanted = 0;
    s.screen = 'play';
  }

  // Deterministic showcase states for screenshots (?shot=cover etc).
  function demoState(kind) {
    const s = newGame();
    s.screen = 'play';
    if (kind === 'cover') {
      s.day = 3; s.coins = 87; s.water = 64; s.temp = 23; s.hum = 62;
      s.seeds = { starberry: 2, cometcarrot: 4, sunpepper: 2, moonmelon: 2, nebulagrape: 1 };
      s.harvest = { starberry: 3, cometcarrot: 2, sunpepper: 1, moonmelon: 0, nebulagrape: 0 };
      const plan = [
        ['starberry', 1], ['cometcarrot', 1], ['sunpepper', 0.55], ['moonmelon', 0.35],
        ['nebulagrape', 0.7], ['starberry', 0.18], ['moonmelon', 1], ['sunpepper', 0.85],
      ];
      plan.forEach(([id, p], i) => { s.beds[i].crop = id; s.beds[i].progress = p; s.beds[i].water = p < 1 ? 0.8 : 0.5; });
      s.beds[2].sparkle = 1;
      s.hoverBed = 2;
      s.mouse = { x: 560, y: 470 };
      s.log = ['Watered bed 3 — Sunpepper loves this warm, damp air.', 'Moonmelon is glowing! Harvest it soon.'];
    } else if (kind === 'harvest') {
      s.day = 7; s.coins = 142; s.water = 58; s.temp = 21; s.hum = 58;
      s.seeds = { starberry: 1, cometcarrot: 2, sunpepper: 1, moonmelon: 1, nebulagrape: 0 };
      s.harvest = { starberry: 5, cometcarrot: 3, sunpepper: 2, moonmelon: 1, nebulagrape: 1 };
      s.dayEarned = 96; s.dayHarvested = 6; s.seasonEarned = 214; s.seasonHarvested = 19;
      s.seasonPlanted = 12; s.totalEarned = 214; s.totalHarvested = 19;
      const plan = [['starberry', 1], ['cometcarrot', 1], [null, 0], ['moonmelon', 0.6], ['nebulagrape', 0.9], [null, 0], ['sunpepper', 1], ['starberry', 0.45]];
      plan.forEach(([id, p], i) => { if (id) { s.beds[i].crop = id; s.beds[i].progress = p; s.beds[i].water = 0.6; } });
      s.screen = 'dayend';
      s.log = ['Day 7 done — the greenhouse glows with ripe star-fruit.'];
    } else if (kind === 'climate') {
      s.day = 5; s.season = 1; s.coins = 163; s.water = 72; s.temp = 29; s.hum = 48;
      s.seeds = { starberry: 1, cometcarrot: 1, sunpepper: 3, moonmelon: 1, nebulagrape: 2 };
      s.harvest = { starberry: 2, cometcarrot: 4, sunpepper: 3, moonmelon: 2, nebulagrape: 0 };
      const plan = [['sunpepper', 1], ['sunpepper', 0.8], ['moonmelon', 1], ['nebulagrape', 0.55], ['starberry', 1], ['cometcarrot', 1], ['sunpepper', 0.4], ['moonmelon', 0.75]];
      plan.forEach(([id, p], i) => { s.beds[i].crop = id; s.beds[i].progress = p; s.beds[i].water = 0.7; });
      s.hoverBed = 0;
      s.mouse = { x: 420, y: 330 };
      s.log = ['Summer heat! Sunpeppers are thriving at 29°C.'];
    }
    return s;
  }

  return {
    newGame, seasonOf, bonusCrop, sellPriceOf, log,
    plant, waterBed, harvestBed, buySeed, refillTank, sellHarvest,
    endDay, continueFromDayEnd, continueFromSeasonEnd, demoState,
  };
})();

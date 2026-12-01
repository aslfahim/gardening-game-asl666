// Starlight Greenhouse — all canvas rendering (1280x800 stage).
// Layout: top HUD bar, left seed+harvest panels, central greenhouse beds,
// right season calendar + climate dials, bottom hint strip.
const Renderer = (() => {
  const W = 1280, H = 800;
  let clickables = [];
  function click(x, y, w, h, action, arg) { clickables.push({ x, y, w, h, action, arg }); }
  function panel(ctx, x, y, w, h, fill, stroke) {
    Sprites.rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke || '#ffffff22';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  function text(ctx, s, x, y, size, color, weight, align) {
    ctx.font = `${weight || 600} ${size}px Trebuchet MS, Verdana, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function bar(ctx, x, y, w, h, frac, color, bg) {
    Sprites.rr(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = bg || '#ffffff22';
    ctx.fill();
    if (frac > 0) {
      Sprites.rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function drawTopBar(ctx, s) {
    panel(ctx, 8, 8, W - 16, 50, '#0b1526ee', '#ffd43b55');
    Sprites.star(ctx, 34, 33, 12, 5, '#ffd43b', s.time / 1200);
    text(ctx, 'STARLIGHT GREENHOUSE', 54, 34, 21, '#ffe8a3', 800);
    // Coins
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(560, 33, 11, 0, Math.PI * 2); ctx.fill();
    text(ctx, '¢', 560, 34, 14, '#7a5b00', 800, 'center');
    text(ctx, String(s.coins), 576, 34, 20, '#ffffff', 800);
    // Day + season
    const season = GreenhouseState.seasonOf(s);
    text(ctx, `Day ${s.day} / 7  ·  ${season.name}`, 660, 34, 17, season.tint, 700);
    // Water tank
    text(ctx, 'WATER', 830, 26, 11, '#a5d8ff', 700);
    bar(ctx, 830, 34, 120, 12, s.water / 100, '#4dabf7');
    text(ctx, `${Math.round(s.water)}`, 956, 40, 13, '#d0ebff', 700);
    // Climate readouts
    text(ctx, `🌡 ${s.temp.toFixed(0)}°C`, 1000, 34, 16, '#ffc9a3', 700);
    text(ctx, `💧 ${s.hum.toFixed(0)}%`, 1090, 34, 16, '#a5d8ff', 700);
    // Mute + pause buttons
    click(1180, 16, 36, 34, 'mute');
    panel(ctx, 1180, 16, 36, 34, '#ffffff14');
    text(ctx, AudioFX.isMuted() ? '🔇' : '🔊', 1198, 34, 16, '#fff', 400, 'center');
    click(1224, 16, 36, 34, 'pause');
    panel(ctx, 1224, 16, 36, 34, '#ffffff14');
    text(ctx, 'II', 1242, 34, 15, '#fff', 800, 'center');
  }

  function drawLeftPanel(ctx, s) {
    panel(ctx, 8, 66, 244, 726, '#0b1526dd', '#ffffff18');
    let y = 88;
    text(ctx, '🛠  TOOLS', 24, y, 15, '#ffe8a3', 800); y += 30;
    const tools = [
      ['can', '💧 Watering Can', 'in hand'],
      ['seed', '🌱 Plant Seeds', 'select a seed'],
      ['harvest', '✂ Harvest', 'pick ripe fruit'],
    ];
    for (const [id, label, hint] of tools) {
      const active = s.tool === id;
      click(20, y - 15, 220, 30, 'tool', id);
      panel(ctx, 20, y - 15, 220, 30, active ? '#ffd43b' : '#ffffff10', active ? '#ffd43b' : '#ffffff22');
      text(ctx, label, 30, y, 14, active ? '#3a2f00' : '#e7f5ff', 700);
      text(ctx, active ? '● IN HAND' : hint, 232, y, 10, active ? '#3a2f00' : '#ffffff88', 600, 'right');
      y += 36;
    }
    y += 8;
    text(ctx, '🌱  SEED INVENTORY', 24, y, 15, '#b2f2bb', 800); y += 26;
    text(ctx, 'click a seed to select · + to buy', 24, y, 11, '#ffffff88', 400); y += 22;
    for (const crop of CROPS) {
      const n = s.seeds[crop.id] || 0;
      const sel = s.selectedSeed === crop.id;
      click(20, y - 16, 188, 34, 'selectSeed', crop.id);
      panel(ctx, 20, y - 16, 188, 34, sel ? '#2f9e44' : '#ffffff0d', sel ? '#7ee787' : '#ffffff18');
      Sprites.star(ctx, 36, y + 1, 7, 5, crop.fruit, 0);
      text(ctx, crop.name, 50, y - 2, 14, '#ffffff', 700);
      text(ctx, `${crop.growDays}d · ${crop.seedPrice}c`, 50, y + 12, 10, '#ffffff99', 400);
      text(ctx, `×${n}`, 196, y + 1, 16, n > 0 ? '#ffe8a3' : '#ff6b6b', 800, 'right');
      click(212, y - 16, 28, 34, 'buySeed', crop.id);
      panel(ctx, 212, y - 16, 28, 34, '#ffd43b22', '#ffd43b66');
      text(ctx, '+', 226, y + 1, 18, '#ffd43b', 800, 'center');
      y += 40;
    }
    y += 6;
    text(ctx, '🧺  HARVEST BASKET', 24, y, 15, '#ffc9a3', 800); y += 26;
    let anyHarvest = false;
    for (const crop of CROPS) {
      const n = s.harvest[crop.id] || 0;
      if (!n) continue;
      anyHarvest = true;
      Sprites.star(ctx, 36, y, 7, 5, crop.fruit, 0);
      text(ctx, `${crop.name} ×${n}`, 50, y, 14, '#ffffff', 600);
      text(ctx, `${n * GreenhouseState.sellPriceOf(s, crop)}c`, 232, y, 13, '#ffd43b', 700, 'right');
      y += 24;
    }
    if (!anyHarvest) { text(ctx, 'Empty — harvest ripe fruit!', 24, y, 12, '#ffffff77', 400); y += 24; }
    y += 10;
    // Log
    text(ctx, '📋  GREENHOUSE LOG', 24, y, 13, '#a5d8ff', 800); y += 22;
    for (const msg of s.log) {
      const short = msg.length > 36 ? msg.slice(0, 35) + '…' : msg;
      text(ctx, '• ' + short, 24, y, 11.5, '#d0ebffcc', 400);
      y += 18;
    }
  }

  function bedRect(i) {
    const col = i % 4, row = Math.floor(i / 4);
    return { x: 272 + col * 188, y: 150 + row * 252, w: 176, h: 236 };
  }

  function drawBeds(ctx, s) {
    // Dome backdrop
    panel(ctx, 260, 66, 752, 726, '#10231acc', '#ffffff14');
    Sprites.drawStars(ctx, 752, 300, s.time, 1234567);
    ctx.save();
    ctx.beginPath();
    Sprites.rr(ctx, 260, 66, 752, 726, 12);
    ctx.clip();
    // Glass arch lines
    ctx.strokeStyle = '#ffffff10';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(260 + i * 125, 66);
      ctx.lineTo(260 + i * 125, 792);
      ctx.stroke();
    }
    ctx.restore();
    text(ctx, '— THE GLASS DOME · 8 BEDS —', 636, 92, 14, '#e7f5ffcc', 700, 'center');
    text(ctx, 'click a bed: plant · water · harvest (with the tool in hand)', 636, 112, 12, '#ffffff88', 400, 'center');
    for (let i = 0; i < BED_COUNT; i++) {
      const bed = s.beds[i];
      const r = bedRect(i);
      const hover = s.hoverBed === i;
      click(r.x, r.y, r.w, r.h, 'bed', i);
      // Bed frame
      panel(ctx, r.x, r.y, r.w, r.h, hover ? '#1d3a2fdd' : '#0d1f16ee', hover ? '#ffd43b' : '#ffffff22');
      // Soil
      Sprites.rr(ctx, r.x + 10, r.y + r.h - 46, r.w - 20, 34, 8);
      ctx.fillStyle = bed.water > 0.25 ? '#5c3a21' : '#8a6d4b';
      ctx.fill();
      ctx.fillStyle = '#ffffff14';
      for (let d = 0; d < 5; d++) {
        ctx.beginPath();
        ctx.arc(r.x + 24 + d * 32, r.y + r.h - 28, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, `BED ${i + 1}`, r.x + 14, r.y + 18, 12, '#ffffff99', 700);
      // Moisture droplet
      text(ctx, bed.water > 0.25 ? '💧 moist' : '🏜 dry', r.x + r.w - 14, r.y + 18, 11, bed.water > 0.25 ? '#74c0fc' : '#ffa94d', 600, 'right');
      if (bed.crop) {
        const crop = cropById(bed.crop);
        const stage = growthStage(bed.progress);
        const fit = climateFit(crop, s.temp, s.hum);
        Sprites.drawCrop(ctx, crop, stage, r.x + 14, r.y + 26, r.w - 28, r.h - 80, s.time, stage === 3);
        text(ctx, crop.name.toUpperCase(), r.x + r.w / 2, r.y + r.h - 58, 13, crop.fruit, 800, 'center');
        if (stage === 3) {
          text(ctx, '★ RIPE — click to harvest ★', r.x + r.w / 2, r.y + 34, 11, '#ffd43b', 800, 'center');
        } else {
          text(ctx, stage === 1 ? 'sprouting…' : stage === 2 ? 'growing…' : '', r.x + r.w / 2, r.y + 34, 11, '#b2f2bb', 600, 'center');
        }
        // Growth bar
        bar(ctx, r.x + 14, r.y + r.h - 76, r.w - 28, 8, bed.progress, fit > 0.85 ? '#7ee787' : fit > 0.6 ? '#ffd43b' : '#ffa94d');
        text(ctx, `${Math.round(bed.progress * 100)}% grown`, r.x + r.w / 2, r.y + r.h - 88, 10, '#ffffffaa', 600, 'center');
        if (fit <= 0.6) text(ctx, 'climate unhappy', r.x + r.w / 2, r.y + r.h - 100, 10, '#ffa94d', 600, 'center');
      } else {
        text(ctx, 'empty soil', r.x + r.w / 2, r.y + 110, 14, '#ffffff66', 600, 'center');
        text(ctx, 'select a seed, then click', r.x + r.w / 2, r.y + 132, 11, '#ffffff55', 400, 'center');
        Sprites.star(ctx, r.x + r.w / 2, r.y + 70, 10, 5, '#ffffff33', 0);
      }
      // Watering can pouring over the hovered / demo bed
      if ((s.tool === 'can' && hover) || bed.sparkle > 0) {
        Sprites.drawWateringCan(ctx, r.x + r.w - 52, r.y + 44, 0.9, -0.35, true);
      }
    }
    // Floating can next to the mouse (the tool in hand)
    if (s.screen === 'play') {
      Sprites.drawWateringCan(ctx, s.mouse.x + 34, s.mouse.y - 6, 0.62, -0.25, false);
    }
  }

  function drawRightPanel(ctx, s) {
    panel(ctx, 1020, 66, 252, 726, '#0b1526dd', '#ffffff18');
    let y = 88;
    const season = GreenhouseState.seasonOf(s);
    const bonus = GreenhouseState.bonusCrop(s);
    text(ctx, '📅  SEASON CALENDAR', 1036, y, 15, '#ffe8a3', 800); y += 28;
    text(ctx, `${season.name} · Day ${s.day} of ${DAYS_PER_SEASON}`, 1036, y, 13, season.tint, 700); y += 24;
    // 7 day cells
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const x = 1036 + (d - 1) * 33;
      const isToday = d === s.day;
      const isPast = d < s.day;
      panel(ctx, x, y, 29, 34, isToday ? '#ffd43b' : isPast ? '#2f9e4455' : '#ffffff0d', isToday ? '#ffd43b' : '#ffffff22');
      text(ctx, String(d), x + 14.5, y + 12, 13, isToday ? '#3a2f00' : '#fff', 800, 'center');
      text(ctx, isToday ? '★' : isPast ? '✓' : '', x + 14.5, y + 25, 10, isToday ? '#3a2f00' : '#7ee787', 700, 'center');
    }
    y += 52;
    text(ctx, `Season bonus: ${bonus.name} sells 2×!`, 1036, y, 12.5, '#ffd43b', 700); y += 8;
    text(ctx, `(${bonus.sellPrice * 2}c each this ${season.name})`, 1036, y, 11, '#ffffff88', 400); y += 30;
    // Climate dials
    text(ctx, '🌡  CLIMATE DIALS', 1036, y, 15, '#ffc9a3', 800); y += 28;
    // Temperature
    text(ctx, `Temperature  ${s.temp.toFixed(0)}°C`, 1036, y, 13, '#fff', 700); y += 20;
    bar(ctx, 1036, y, 170, 12, (s.temp - 10) / 24, '#ff922b');
    text(ctx, '12°', 1036, y + 22, 10, '#ffffff77', 400);
    text(ctx, '34°', 1206, y + 22, 10, '#ffffff77', 400, 'right');
    click(1212, y - 6, 24, 24, 'tempDown'); text(ctx, '−', 1224, y + 6, 18, '#fff', 800, 'center');
    click(1240, y - 6, 24, 24, 'tempUp'); text(ctx, '+', 1252, y + 6, 18, '#fff', 800, 'center');
    y += 46;
    text(ctx, `Humidity  ${s.hum.toFixed(0)}%`, 1036, y, 13, '#fff', 700); y += 20;
    bar(ctx, 1036, y, 170, 12, (s.hum - 20) / 70, '#4dabf7');
    text(ctx, '20%', 1036, y + 22, 10, '#ffffff77', 400);
    text(ctx, '90%', 1206, y + 22, 10, '#ffffff77', 400, 'right');
    click(1212, y - 6, 24, 24, 'humDown'); text(ctx, '−', 1224, y + 6, 18, '#fff', 800, 'center');
    click(1240, y - 6, 24, 24, 'humUp'); text(ctx, '+', 1252, y + 6, 18, '#fff', 800, 'center');
    y += 52;
    text(ctx, 'Match each crop’s taste:', 1036, y, 11.5, '#ffffff99', 400); y += 18;
    text(ctx, 'warm + damp = fast growth', 1036, y, 11.5, '#ffffff99', 400); y += 18;
    text(ctx, 'cold or dry = slow growth', 1036, y, 11.5, '#ffffff99', 400); y += 34;
    // Buttons
    click(1036, y, 220, 44, 'sell');
    panel(ctx, 1036, y, 220, 44, '#ffd43b', '#ffd43b');
    text(ctx, '🧺  SELL HARVEST', 1146, y + 22, 16, '#3a2f00', 800, 'center');
    y += 54;
    click(1036, y, 106, 40, 'refill');
    panel(ctx, 1036, y, 106, 40, '#1971c2', '#4dabf7');
    text(ctx, '💧 Refill 5c', 1089, y + 20, 13, '#fff', 700, 'center');
    click(1150, y, 106, 40, 'restart');
    panel(ctx, 1150, y, 106, 40, '#ffffff14', '#ffffff33');
    text(ctx, '↺ Restart (R)', 1203, y + 20, 13, '#fff', 700, 'center');
    y += 54;
    click(1036, y, 220, 52, 'endDay');
    panel(ctx, 1036, y, 220, 52, '#2f9e44', '#7ee787');
    text(ctx, '🌙  END DAY  (N)', 1146, y + 26, 17, '#ffffff', 800, 'center');
    y += 66;
    text(ctx, 'Season totals so far:', 1036, y, 12, '#ffffff88', 600); y += 20;
    text(ctx, `Earned ${s.seasonEarned}c · Harvested ${s.seasonHarvested} · Planted ${s.seasonPlanted}`, 1036, y, 12, '#d0ebff', 600);
  }

  function drawBottomStrip(ctx, s) {
    panel(ctx, 260, 748, 752, 44, '#0b1526cc', '#ffffff14');
    text(ctx, 'Keys:  1–5 select seed · C can · H harvest · N end day · P pause · R restart · M mute', 636, 770, 13, '#e7f5ffcc', 600, 'center');
  }

  function drawTitle(ctx, s) {
    ctx.fillStyle = '#0a1420';
    ctx.fillRect(0, 0, W, H);
    Sprites.drawStars(ctx, W, H, s.time, 999);
    // Big glowing dome silhouette
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(240, 700);
    ctx.quadraticCurveTo(640, 120, 1040, 700);
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      const x = 340 + i * 150;
      Sprites.drawCrop(ctx, CROPS[i % CROPS.length], 3, x - 40, 560, 80, 140, s.time, true);
    }
    Sprites.drawWateringCan(ctx, 1060, 640, 1.4, -0.3, true);
    text(ctx, '★  STARLIGHT  ★', 640, 200, 30, '#ffd43b', 800, 'center');
    text(ctx, 'GREENHOUSE', 640, 268, 72, '#ffffff', 800, 'center');
    text(ctx, 'Grow exotic star-fruit under glass. Mind the climate, mind the water,', 640, 340, 18, '#b2f2bb', 400, 'center');
    text(ctx, 'and sell your harvest when the season smiles on it.', 640, 366, 18, '#b2f2bb', 400, 'center');
    click(490, 420, 300, 64, 'start');
    panel(ctx, 490, 420, 300, 64, '#ffd43b', '#ffd43b');
    text(ctx, '▶  START GARDENING', 640, 452, 22, '#3a2f00', 800, 'center');
    text(ctx, 'Plant with seeds · Water with the can · Harvest when it glows · Sell at the stall', 640, 520, 15, '#e7f5ffcc', 600, 'center');
    text(ctx, '7 days a season · 4 seasons · the season crop sells double', 640, 546, 14, '#ffffff88', 400, 'center');
    text(ctx, 'Keyboard + mouse · P pause · R restart · M mute · sound: synthesized WebAudio', 640, 700, 13, '#ffffff66', 400, 'center');
    text(ctx, 'A complete gardening game: beds, watering can, seed & harvest inventories, season calendar.', 640, 730, 13, '#ffd43b99', 600, 'center');
  }

  function drawEndOverlay(ctx, s, isSeason) {
    ctx.fillStyle = '#060d18cc';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 390, 150, 500, isSeason ? 480 : 420, '#0b1526f2', '#ffd43b88');
    const season = GreenhouseState.seasonOf(s);
    text(ctx, isSeason ? `✦  ${season.name.toUpperCase()} SEASON COMPLETE  ✦` : `🌙  DAY ${s.day - 1 < 1 ? DAYS_PER_SEASON : s.day - 1} COMPLETE`, 640, 200, 24, '#ffe8a3', 800, 'center');
    text(ctx, isSeason ? 'Season totals' : 'Day totals', 640, 240, 16, '#b2f2bb', 700, 'center');
    const rows = isSeason
      ? [['Coins earned this season', `${s.seasonEarned}c`], ['Fruit harvested', String(s.seasonHarvested)], ['Seeds planted', String(s.seasonPlanted)], ['Total earned so far', `${s.totalEarned}c`], ['Total harvested', String(s.totalHarvested)]]
      : [['Coins earned today', `${s.dayEarned}c`], ['Fruit harvested today', String(s.dayHarvested)], ['Coins in purse', `${s.coins}c`], ['Season so far', `${s.seasonEarned}c earned · ${s.seasonHarvested} harvested`]];
    let y = 280;
    for (const [label, val] of rows) {
      text(ctx, label, 430, y, 16, '#e7f5ff', 600);
      text(ctx, val, 850, y, 16, '#ffd43b', 800, 'right');
      y += 38;
    }
    y += 8;
    text(ctx, isSeason ? `Next season: ${season.name} — ${GreenhouseState.bonusCrop(s).name} sells 2×!` : 'The beds kept their water. Tomorrow the crops grow on.', 640, y, 14, '#d0ebff', 600, 'center');
    y += 60;
    click(490, y, 300, 56, isSeason ? 'continueSeason' : 'continueDay');
    panel(ctx, 490, y, 300, 56, '#2f9e44', '#7ee787');
    text(ctx, isSeason ? '▶  START NEXT SEASON' : '▶  START NEXT DAY', 640, y + 28, 18, '#fff', 800, 'center');
  }

  function drawPaused(ctx) {
    ctx.fillStyle = '#060d18b8';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'II  PAUSED', 640, 360, 44, '#ffffff', 800, 'center');
    text(ctx, 'Press P to resume · R to restart', 640, 420, 18, '#e7f5ffcc', 600, 'center');
    click(490, 460, 300, 56, 'pause');
    panel(ctx, 490, 460, 300, 56, '#ffd43b', '#ffd43b');
    text(ctx, '▶  RESUME', 640, 488, 20, '#3a2f00', 800, 'center');
  }

  function render(ctx, s) {
    clickables = [];
    ctx.clearRect(0, 0, W, H);
    if (s.screen === 'title') { drawTitle(ctx, s); return clickables; }
    drawTopBar(ctx, s);
    drawLeftPanel(ctx, s);
    drawBeds(ctx, s);
    drawRightPanel(ctx, s);
    drawBottomStrip(ctx, s);
    if (s.screen === 'dayend') drawEndOverlay(ctx, s, false);
    else if (s.screen === 'seasonend') drawEndOverlay(ctx, s, true);
    else if (s.screen === 'paused') drawPaused(ctx);
    return clickables;
  }

  return { render, W, H };
})();

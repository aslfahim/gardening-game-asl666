// Starlight Greenhouse — boot, input and the animation loop.
// ?shot=cover|harvest|climate|title stages a scene for screenshots;
// ?seed=N fixes the starfield. No network: everything is local.
(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot') || '';
  const seed = parseInt(params.get('seed') || '42', 10) || 42;

  let state;
  if (shot === 'cover' || shot === 'harvest' || shot === 'climate') {
    state = GreenhouseState.demoState(shot);
  } else if (shot === 'title') {
    state = GreenhouseState.newGame();
    state.screen = 'title';
  } else {
    state = GreenhouseState.newGame();
    // Fresh play: pre-plant a couple of beds so the first screen already lives.
    state.screen = 'play';
    state.beds[0].crop = 'starberry'; state.beds[0].progress = 0.3; state.beds[0].water = 0.8;
    state.beds[4].crop = 'cometcarrot'; state.beds[4].progress = 0.65; state.beds[4].water = 0.7;
  }

  let clickables = [];
  let lastFrame = 0;

  function scaleMouse(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (Renderer.W / rect.width),
      y: (e.clientY - rect.top) * (Renderer.H / rect.height),
    };
  }

  function bedAt(x, y) {
    for (let i = 0; i < 8; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      const bx = 272 + col * 188, by = 150 + row * 252;
      if (x >= bx && x <= bx + 176 && y >= by && y <= by + 236) return i;
    }
    return -1;
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = scaleMouse(e);
    state.mouse = p;
    state.hoverBed = bedAt(p.x, p.y);
  });

  canvas.addEventListener('click', (e) => {
    AudioFX.unlock();
    const p = scaleMouse(e);
    for (const c of clickables) {
      if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) {
        handleAction(c.action, c.arg);
        return;
      }
    }
    // Clicking a bed directly (fallback if the registry missed).
    const b = bedAt(p.x, p.y);
    if (b >= 0 && state.screen === 'play') useBed(b);
  });

  function useBed(i) {
    if (state.tool === 'can') GreenhouseState.waterBed(state, i);
    else if (state.tool === 'seed') GreenhouseState.plant(state, i);
    else GreenhouseState.harvestBed(state, i);
  }

  function handleAction(action, arg) {
    if (action === 'start') { state.screen = 'play'; AudioFX.click(); return; }
    if (action === 'mute') { AudioFX.toggleMute(); return; }
    if (action === 'pause') {
      if (state.screen === 'play') state.screen = 'paused';
      else if (state.screen === 'paused') state.screen = 'play';
      AudioFX.click();
      return;
    }
    if (action === 'restart') { state = GreenhouseState.newGame(); state.screen = 'play'; AudioFX.click(); return; }
    if (state.screen !== 'play' && action !== 'continueDay' && action !== 'continueSeason') return;
    switch (action) {
      case 'tool': state.tool = arg; AudioFX.click(); break;
      case 'selectSeed': state.selectedSeed = arg; state.tool = 'seed'; AudioFX.click(); break;
      case 'buySeed': GreenhouseState.buySeed(state, arg); break;
      case 'bed': useBed(arg); break;
      case 'endDay': GreenhouseState.endDay(state); break;
      case 'sell': GreenhouseState.sellHarvest(state); break;
      case 'refill': GreenhouseState.refillTank(state); break;
      case 'tempUp': state.temp = Math.min(34, state.temp + 1); AudioFX.dial(); break;
      case 'tempDown': state.temp = Math.max(12, state.temp - 1); AudioFX.dial(); break;
      case 'humUp': state.hum = Math.min(90, state.hum + 2); AudioFX.dial(); break;
      case 'humDown': state.hum = Math.max(20, state.hum - 2); AudioFX.dial(); break;
      case 'continueDay': GreenhouseState.continueFromDayEnd(state); break;
      case 'continueSeason': GreenhouseState.continueFromSeasonEnd(state); break;
    }
  }

  window.addEventListener('keydown', (e) => {
    AudioFX.unlock();
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '5') {
      state.selectedSeed = CROPS[Number(k) - 1].id;
      state.tool = 'seed';
      AudioFX.click();
    } else if (k === 'c') { state.tool = 'can'; AudioFX.click(); }
    else if (k === 'h') { state.tool = 'harvest'; AudioFX.click(); }
    else if (k === 'n' && state.screen === 'play') { GreenhouseState.endDay(state); }
    else if (k === 'p' || k === 'escape') { handleAction('pause'); }
    else if (k === 'r') { state = GreenhouseState.newGame(); state.screen = 'play'; AudioFX.click(); }
    else if (k === 'm') { AudioFX.toggleMute(); }
    else if (k === 'enter' && state.screen === 'title') { state.screen = 'play'; }
    else if (k === 'enter' && state.screen === 'dayend') { GreenhouseState.continueFromDayEnd(state); }
    else if (k === 'enter' && state.screen === 'seasonend') { GreenhouseState.continueFromSeasonEnd(state); }
    else if (k === 'arrowup') { state.temp = Math.min(34, state.temp + 1); AudioFX.dial(); }
    else if (k === 'arrowdown') { state.temp = Math.max(12, state.temp - 1); AudioFX.dial(); }
    else if (k === 'arrowright') { state.hum = Math.min(90, state.hum + 2); AudioFX.dial(); }
    else if (k === 'arrowleft') { state.hum = Math.max(20, state.hum - 2); AudioFX.dial(); }
  });

  function frame(ts) {
    state.time = ts;
    // Sparkle decay for watered beds.
    for (const bed of state.beds) if (bed.sparkle > 0) bed.sparkle = Math.max(0, bed.sparkle - 0.02);
    clickables = Renderer.render(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

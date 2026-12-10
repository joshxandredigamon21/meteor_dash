(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const scoreValue = document.getElementById('scoreValue');
  const bestValue = document.getElementById('bestValue');
  const livesValue = document.getElementById('livesValue');
  const overlay = document.getElementById('overlay');
  const overlayEyebrow = document.getElementById('overlayEyebrow');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayMessage = document.getElementById('overlayMessage');
  const primaryBtn = document.getElementById('primaryBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const leftBtn = document.getElementById('leftBtn');
  const rightBtn = document.getElementById('rightBtn');
  const installBtn = document.getElementById('installBtn');

  const LANE_COUNT = 3;
  const BEST_KEY = 'meteorDashBestV1';
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let deferredInstallPrompt = null;
  let swipeStartX = null;

  function readBest() {
    try { return Number(localStorage.getItem(BEST_KEY)) || 0; }
    catch (_error) { return 0; }
  }

  const state = {
    mode: 'ready',
    score: 0,
    best: readBest(),
    lives: 3,
    lane: 1,
    objects: [],
    backgroundStars: [],
    elapsed: 0,
    spawnTimer: 0.65,
    speed: 225,
    invulnerable: 0,
    lastTime: 0,
  };

  bestValue.textContent = String(state.best);

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (!state.backgroundStars.length) {
      state.backgroundStars = Array.from({ length: 58 }, () => ({
        x: Math.random(), y: Math.random(), size: 0.5 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2, alpha: 0.2 + Math.random() * 0.55,
      }));
    }
    draw();
  }

  function laneX(lane) { return width * ((lane + 0.5) / LANE_COUNT); }
  function playerY() { return height - Math.max(55, Math.min(78, height * 0.12)); }
  function currentScore() { return Math.floor(state.score); }

  function updateHud() {
    scoreValue.textContent = String(currentScore());
    bestValue.textContent = String(state.best);
    const full = '♥ '.repeat(state.lives).trim();
    const empty = '♡ '.repeat(3 - state.lives).trim();
    livesValue.textContent = [full, empty].filter(Boolean).join(' ');
    livesValue.setAttribute('aria-label', `${state.lives} sa 3 buhay ang natitira`);
    pauseBtn.disabled = state.mode !== 'running';
    pauseBtn.textContent = state.mode === 'paused' ? '▶' : 'Ⅱ';
    pauseBtn.setAttribute('aria-label', state.mode === 'running' ? 'I-pause ang laro' : 'Pause');
  }

  function showOverlay(kind) {
    overlay.classList.remove('hidden');
    if (kind === 'ready') {
      overlayEyebrow.textContent = 'HANDA KA NA BA?';
      overlayTitle.textContent = 'Meteor Dash';
      overlayMessage.textContent = 'Iwasan ang mga meteor. Kolektahin ang stars para dumami ang puntos mo!';
      primaryBtn.innerHTML = 'Simulan ang laro <span aria-hidden="true">→</span>';
    } else if (kind === 'paused') {
      overlayEyebrow.textContent = 'PAHINGA MUNA';
      overlayTitle.textContent = 'Naka-pause';
      overlayMessage.textContent = 'Naka-freeze ang laro. Kapag handa ka na ulit, ituloy natin!';
      primaryBtn.innerHTML = 'Magpatuloy <span aria-hidden="true">→</span>';
    } else if (kind === 'over') {
      overlayEyebrow.textContent = 'GAME OVER';
      overlayTitle.textContent = 'Nice try, pilot!';
      overlayMessage.textContent = `Puntos mo: ${currentScore()}. ${currentScore() >= state.best ? 'Bagong best score—astig!' : 'Subukan mong talunin ang best score mo!'}`;
      primaryBtn.innerHTML = 'Subukan ulit <span aria-hidden="true">↻</span>';
    }
  }

  function startGame() {
    if (state.mode === 'paused') {
      state.mode = 'running';
      overlay.classList.add('hidden');
      updateHud();
      return;
    }
    state.mode = 'running';
    state.score = 0;
    state.lives = 3;
    state.lane = 1;
    state.objects = [];
    state.elapsed = 0;
    state.spawnTimer = 0.55;
    state.speed = 225;
    state.invulnerable = 0;
    overlay.classList.add('hidden');
    updateHud();
  }

  function pauseGame() {
    if (state.mode !== 'running') return;
    state.mode = 'paused';
    showOverlay('paused');
    updateHud();
  }

  function endGame() {
    state.mode = 'over';
    if (currentScore() > state.best) {
      state.best = currentScore();
      try { localStorage.setItem(BEST_KEY, String(state.best)); }
      catch (_error) { /* The game still works if storage is unavailable. */ }
    }
    showOverlay('over');
    updateHud();
  }

  function changeLane(direction) {
    if (state.mode !== 'running') return;
    state.lane = Math.max(0, Math.min(LANE_COUNT - 1, state.lane + direction));
  }

  function spawnObject() {
    const type = Math.random() < 0.24 ? 'star' : 'meteor';
    state.objects.push({
      type,
      lane: Math.floor(Math.random() * LANE_COUNT),
      y: -34,
      size: type === 'star' ? 13 : 17 + Math.random() * 5,
      spin: Math.random() * Math.PI * 2,
      wobble: Math.random() * Math.PI * 2,
    });
  }

  function update(delta) {
    if (state.mode !== 'running') return;
    state.elapsed += delta;
    state.score += delta * 5;
    state.speed = 225 + Math.min(260, state.score * 1.35);
    state.invulnerable = Math.max(0, state.invulnerable - delta);
    state.spawnTimer -= delta;

    if (state.spawnTimer <= 0) {
      spawnObject();
      const difficulty = Math.floor(state.score / 45) * 0.045;
      state.spawnTimer = Math.max(0.43, 0.92 - difficulty) + Math.random() * 0.14;
    }

    const py = playerY();
    for (let i = state.objects.length - 1; i >= 0; i -= 1) {
      const object = state.objects[i];
      object.y += state.speed * delta * (object.type === 'star' ? 0.94 : 1);
      object.spin += delta * (object.type === 'star' ? 2.6 : 0.7);
      object.wobble += delta * 2.2;

      const hitDistance = object.type === 'star' ? 27 : 30;
      if (object.lane === state.lane && Math.abs(object.y - py) < hitDistance) {
        if (object.type === 'star') {
          state.score += 15;
        } else if (state.invulnerable <= 0) {
          state.lives -= 1;
          state.invulnerable = 1.15;
          if (navigator.vibrate) navigator.vibrate(60);
          if (state.lives <= 0) {
            state.objects.splice(i, 1);
            updateHud();
            endGame();
            return;
          }
        }
        state.objects.splice(i, 1);
        updateHud();
        continue;
      }
      if (object.y > height + 40) state.objects.splice(i, 1);
    }
    updateHud();
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#101942');
    gradient.addColorStop(0.48, '#0b1435');
    gradient.addColorStop(1, '#080d25');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    for (const star of state.backgroundStars) {
      const pulse = 0.65 + Math.sin(state.elapsed * 1.35 + star.phase) * 0.35;
      ctx.globalAlpha = star.alpha * pulse;
      ctx.fillStyle = '#d7e8ff';
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const horizon = height * 0.12;
    ctx.strokeStyle = '#6b8dff16';
    ctx.lineWidth = 1;
    for (let lane = 0; lane <= LANE_COUNT; lane += 1) {
      const x = (width / LANE_COUNT) * lane;
      ctx.beginPath();
      ctx.moveTo(x, horizon);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    const gridOffset = (state.elapsed * (state.mode === 'running' ? state.speed : 90) * 0.24) % 56;
    ctx.strokeStyle = '#637bce12';
    for (let y = horizon + gridOffset; y < height; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(width * 0.5, height * 0.58, 10, width * 0.5, height * 0.58, width * 0.56);
    glow.addColorStop(0, '#3344a018');
    glow.addColorStop(1, '#3344a000');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  function drawMeteor(x, y, size, wobble) {
    ctx.save();
    ctx.translate(x + Math.sin(wobble) * 2.8, y);
    ctx.rotate(Math.sin(wobble * 0.6) * 0.18);
    ctx.shadowColor = '#ff7855';
    ctx.shadowBlur = 19;
    const grad = ctx.createLinearGradient(-size, -size, size, size);
    grad.addColorStop(0, '#ffdc9c');
    grad.addColorStop(0.38, '#ff936d');
    grad.addColorStop(1, '#d74868');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-size * 0.76, -size * 0.12);
    ctx.lineTo(-size * 0.43, -size * 0.83);
    ctx.lineTo(size * 0.2, -size * 0.95);
    ctx.lineTo(size * 0.87, -size * 0.36);
    ctx.lineTo(size * 0.74, size * 0.46);
    ctx.lineTo(size * 0.1, size * 0.9);
    ctx.lineTo(-size * 0.7, size * 0.54);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#a93f59aa';
    ctx.beginPath(); ctx.arc(-size * 0.22, -size * 0.1, size * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(size * 0.32, size * 0.27, size * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawStar(x, y, size, spin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.shadowColor = '#ffd766';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffe17a';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? size : size * 0.44;
      const angle = -Math.PI / 2 + (Math.PI * i) / 5;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShip(x, y) {
    if (state.invulnerable > 0 && Math.floor(state.elapsed * 16) % 2 === 0) return;
    const size = Math.min(24, width * 0.065);
    ctx.save();
    ctx.translate(x, y);
    const flameLength = size * (1.05 + Math.sin(state.elapsed * 25) * 0.17);
    const flame = ctx.createLinearGradient(0, size * 0.2, 0, size + flameLength);
    flame.addColorStop(0, '#fff3a3');
    flame.addColorStop(1, '#ff786c00');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-size * 0.28, size * 0.45);
    ctx.lineTo(0, size + flameLength);
    ctx.lineTo(size * 0.28, size * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = '#68e4ff';
    ctx.shadowBlur = 20;
    const body = ctx.createLinearGradient(-size, -size, size, size);
    body.addColorStop(0, '#f1fdff');
    body.addColorStop(0.45, '#80ecff');
    body.addColorStop(1, '#637dff');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.18);
    ctx.lineTo(size * 0.82, size * 0.72);
    ctx.lineTo(size * 0.25, size * 0.53);
    ctx.lineTo(0, size * 0.76);
    ctx.lineTo(-size * 0.25, size * 0.53);
    ctx.lineTo(-size * 0.82, size * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#27396f';
    ctx.beginPath(); ctx.ellipse(0, -size * 0.1, size * 0.2, size * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8fbff';
    ctx.beginPath(); ctx.ellipse(0, -size * 0.18, size * 0.095, size * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function draw() {
    if (!ctx || !width || !height) return;
    drawBackground();
    for (const object of state.objects) {
      const x = laneX(object.lane);
      if (object.type === 'star') drawStar(x, object.y, object.size, object.spin);
      else drawMeteor(x, object.y, object.size, object.wobble);
    }
    drawShip(laneX(state.lane), playerY());
  }

  function frame(timestamp) {
    const delta = state.lastTime ? Math.min(0.035, (timestamp - state.lastTime) / 1000) : 0;
    state.lastTime = timestamp;
    update(delta);
    draw();
    requestAnimationFrame(frame);
  }

  primaryBtn.addEventListener('click', startGame);
  pauseBtn.addEventListener('click', pauseGame);
  leftBtn.addEventListener('click', () => changeLane(-1));
  rightBtn.addEventListener('click', () => changeLane(1));

  canvas.addEventListener('pointerdown', (event) => {
    swipeStartX = event.clientX;
    try { canvas.setPointerCapture(event.pointerId); } catch (_error) { /* Optional browser feature. */ }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (swipeStartX === null) return;
    const deltaX = event.clientX - swipeStartX;
    if (Math.abs(deltaX) > 24) changeLane(deltaX > 0 ? 1 : -1);
    swipeStartX = null;
  });
  canvas.addEventListener('pointercancel', () => { swipeStartX = null; });

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', ' ', 'a', 'A', 'd', 'D'].includes(event.key)) event.preventDefault();
    if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') changeLane(-1);
    if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') changeLane(1);
    if (event.key === ' ' || event.key === 'Enter') {
      if (state.mode === 'ready' || state.mode === 'over' || state.mode === 'paused') startGame();
      else if (state.mode === 'running') pauseGame();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'running') pauseGame();
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installBtn.hidden = false;
  });
  installBtn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) {
      document.getElementById('installHint').textContent = 'Sa iPhone: buksan sa Safari at piliin ang Share → Add to Home Screen. Sa Android: menu ng Chrome → Install app o Add to Home screen.';
      return;
    }
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installBtn.hidden = true;
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('Hindi na-register ang offline mode:', error));
    });
  }

  if ('ResizeObserver' in window) {
    new ResizeObserver(resizeCanvas).observe(canvas);
  } else {
    window.addEventListener('resize', resizeCanvas);
  }
  resizeCanvas();
  showOverlay('ready');
  updateHud();
  requestAnimationFrame(frame);
})();

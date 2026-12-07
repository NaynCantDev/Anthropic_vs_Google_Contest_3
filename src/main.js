(function (global) {
  'use strict';
  const DCB = (global.DCB = global.DCB || {});

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const renderer = new DCB.Renderer();
  const game = new DCB.Game();

  // DOM refs
  const hudEl = document.getElementById('hud');
  const hudWicks = document.getElementById('hudWicks');
  const hudOilFill = document.getElementById('hudOilFill');
  const hudOilText = document.getElementById('hudOilText');
  const hudCanhName = document.getElementById('hudCanhName');
  const hudProgress = document.getElementById('hudProgress');
  const hudScore = document.getElementById('hudScore');
  const hudBest = document.getElementById('hudBest');
  const canhHintBar = document.getElementById('canhHintBar');
  const canhHintText = document.getElementById('canhHintText');

  const titleOverlay = document.getElementById('titleOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const victoryOverlay = document.getElementById('victoryOverlay');
  const gameoverOverlay = document.getElementById('gameoverOverlay');

  const recStory = document.getElementById('recStory');
  const recEndless = document.getElementById('recEndless');
  const recCombo = document.getElementById('recCombo');

  const btnMute = document.getElementById('btnMute');
  const muteLabel = document.getElementById('muteLabel');
  const btnMotion = document.getElementById('btnMotion');
  const motionLabel = document.getElementById('motionLabel');
  const btnTitleMute = document.getElementById('btnTitleMute');
  const btnTitleMotion = document.getElementById('btnTitleMotion');

  const touchControls = document.getElementById('touchControls');
  const touchStickZone = document.getElementById('touchStickZone');
  const touchStickKnob = document.getElementById('touchStickKnob');
  const btnTouchLantern = document.getElementById('btnTouchLantern');
  const btnTouchDash = document.getElementById('btnTouchDash');

  // Input state
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    pointerX: game.w * 0.5,
    pointerY: game.h * 0.3,
    hasPointer: false,
  };

  let stickTouchId = null;
  let stickVecX = 0;
  let stickVecY = 0;

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = game.w / Math.max(1, rect.width);
    const scaleY = game.h / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function updateMoveAxes() {
    let kx = 0;
    let ky = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) ky -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) ky += 1;

    if (Math.hypot(stickVecX, stickVecY) > 0.08) {
      input.moveX = stickVecX;
      input.moveY = stickVecY;
    } else {
      input.moveX = kx;
      input.moveY = ky;
    }
  }

  // Keyboard listeners
  global.addEventListener('keydown', (e) => {
    const isSpace = e.code === 'Space' || e.key === ' ';
    const isShift = e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift';

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || isSpace) {
      if (game.phase === 'playing') e.preventDefault();
    }

    if (e.code) keys.add(e.code);
    updateMoveAxes();

    if (e.repeat) return;

    if (e.code === 'KeyM') {
      DCB.Audio.toggleMute();
      syncUI();
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (game.phase === 'playing' || game.phase === 'paused') {
        game.togglePause();
        if (game.phase === 'playing' && document.activeElement && document.activeElement.blur) {
          document.activeElement.blur();
        }
        syncUI();
      }
      return;
    }

    if (e.code === 'KeyR') {
      if (game.phase === 'playing' || game.phase === 'paused' || game.phase === 'victory' || game.phase === 'gameover') {
        game.startNewRun(game.mode);
        if (document.activeElement && document.activeElement.blur) {
          document.activeElement.blur();
        }
        syncUI();
      }
      return;
    }

    if (game.phase === 'playing') {
      if (isSpace) {
        game.triggerPrimaryAction(input.hasPointer ? input.pointerX : undefined, input.hasPointer ? input.pointerY : undefined);
      } else if (isShift) {
        game.triggerDash(input.moveX, input.moveY);
      }
    }
  });

  global.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    updateMoveAxes();
  });

  global.addEventListener('blur', () => {
    keys.clear();
    stickVecX = 0;
    stickVecY = 0;
    updateMoveAxes();
  });

  // Mouse & Pointer on Canvas
  canvas.addEventListener('pointermove', (e) => {
    const pt = clientToWorld(e.clientX, e.clientY);
    input.pointerX = pt.x;
    input.pointerY = pt.y;
    input.hasPointer = true;
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (game.phase !== 'playing') return;
    const pt = clientToWorld(e.clientX, e.clientY);
    input.pointerX = pt.x;
    input.pointerY = pt.y;
    input.hasPointer = true;

    if (e.button === 2) {
      game.triggerSecondaryAction(input.moveX, input.moveY);
    } else {
      game.triggerPrimaryAction(pt.x, pt.y);
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Touch Virtual Joystick
  function updateStickFromTouch(touch) {
    const rect = touchStickZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = 32;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    stickVecX = dx / maxR;
    stickVecY = dy / maxR;
    touchStickKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    updateMoveAxes();
  }

  touchStickZone.addEventListener(
    'touchstart',
    (e) => {
      if (stickTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      stickTouchId = t.identifier;
      updateStickFromTouch(t);
      e.preventDefault();
    },
    { passive: false }
  );

  touchStickZone.addEventListener(
    'touchmove',
    (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === stickTouchId) {
          updateStickFromTouch(e.changedTouches[i]);
          e.preventDefault();
          break;
        }
      }
    },
    { passive: false }
  );

  function resetStick(e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === stickTouchId) {
        stickTouchId = null;
        stickVecX = 0;
        stickVecY = 0;
        touchStickKnob.style.transform = 'translate(0, 0)';
        updateMoveAxes();
        break;
      }
    }
  }

  touchStickZone.addEventListener('touchend', resetStick);
  touchStickZone.addEventListener('touchcancel', resetStick);

  btnTouchLantern.addEventListener('click', () => {
    input.hasPointer = false;
    game.triggerPrimaryAction();
  });

  btnTouchDash.addEventListener('click', () => {
    game.triggerDash(input.moveX, input.moveY);
  });

  // Overlay & HUD Button Wiring
  function blurActive() {
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
  }

  function startStory() {
    blurActive();
    DCB.Audio.ensureContext();
    game.startNewRun('story');
    syncUI();
  }

  function startEndless() {
    blurActive();
    DCB.Audio.ensureContext();
    game.startNewRun('endless');
    syncUI();
  }

  document.getElementById('btnStartStory').addEventListener('click', startStory);
  document.getElementById('btnStartEndless').addEventListener('click', startEndless);

  document.getElementById('btnPause').addEventListener('click', () => {
    blurActive();
    game.togglePause();
    syncUI();
  });

  document.getElementById('btnResume').addEventListener('click', () => {
    blurActive();
    game.togglePause();
    syncUI();
  });

  function restartCurrentMode() {
    blurActive();
    DCB.Audio.ensureContext();
    game.startNewRun(game.mode);
    syncUI();
  }

  function goToTitle() {
    game._setupTitleScene();
    syncUI();
  }

  document.getElementById('btnRestartHud').addEventListener('click', restartCurrentMode);
  document.getElementById('btnPauseRestart').addEventListener('click', restartCurrentMode);
  document.getElementById('btnRetry').addEventListener('click', restartCurrentMode);
  document.getElementById('btnVictoryReplay').addEventListener('click', startStory);
  document.getElementById('btnVictoryEndless').addEventListener('click', startEndless);

  document.getElementById('btnPauseMenu').addEventListener('click', goToTitle);
  document.getElementById('btnVictoryMenu').addEventListener('click', goToTitle);
  document.getElementById('btnGoMenu').addEventListener('click', goToTitle);

  function handleMuteToggle() {
    DCB.Audio.toggleMute();
    syncUI();
  }

  function handleMotionToggle() {
    game.setReducedMotion(!game.reducedMotion);
    syncUI();
  }

  btnMute.addEventListener('click', handleMuteToggle);
  btnTitleMute.addEventListener('click', handleMuteToggle);
  btnMotion.addEventListener('click', handleMotionToggle);
  btnTitleMotion.addEventListener('click', handleMotionToggle);

  let lastPhase = '';

  function syncUI() {
    const s = game.getHUDState();

    const showHud = s.phase !== 'title';
    hudEl.classList.toggle('hidden', !showHud);
    canhHintBar.classList.toggle('hidden', s.phase !== 'playing');
    touchControls.classList.toggle('hidden', s.phase !== 'playing');

    titleOverlay.classList.toggle('hidden', s.phase !== 'title');
    pauseOverlay.classList.toggle('hidden', s.phase !== 'paused');
    victoryOverlay.classList.toggle('hidden', s.phase !== 'victory');
    gameoverOverlay.classList.toggle('hidden', s.phase !== 'gameover');

    // Mute & Reduced Motion labels
    muteLabel.textContent = s.muted ? 'Âm: Tắt' : 'Âm: Bật';
    btnTitleMute.textContent = s.muted ? 'Âm thanh: Đang tắt' : 'Âm thanh: Đang bật';
    motionLabel.textContent = s.reducedMotion ? 'Êm: Bật' : 'Êm: Tắt';
    btnTitleMotion.textContent = s.reducedMotion ? 'Giảm rung: Bật' : 'Giảm rung: Tắt';

    if (s.phase === 'title') {
      recStory.textContent = String(s.bestStory);
      recEndless.textContent = String(s.bestEndless);
      recCombo.textContent = String(s.bestCombo);
    }

    if (showHud) {
      // Wicks
      let wicksHtml = '';
      for (let i = 0; i < s.maxHp; i++) {
        wicksHtml += `<span class="wick-dot ${i < s.hp ? '' : 'out'}"></span>`;
      }
      if (hudWicks.innerHTML !== wicksHtml) {
        hudWicks.innerHTML = wicksHtml;
        hudWicks.setAttribute('aria-label', `${s.hp} trên ${s.maxHp} ngọn bấc`);
      }

      // Oil
      hudOilFill.style.width = `${s.oil}%`;
      hudOilFill.classList.toggle('low', s.oil <= 25);
      hudOilText.textContent = s.oil <= 0 ? `Tàn (${s.lowOilGrace.toFixed(1)}s)` : `${s.oil}%`;

      hudCanhName.textContent = s.canhName;
      hudProgress.textContent = s.progressText;
      hudScore.textContent = String(s.score);
      hudBest.textContent = String(s.bestScore);
      canhHintText.textContent = s.canhSubtitle;

      btnTouchLantern.textContent = s.lanternState === 'held' ? 'NÉM ĐÈN' : 'GIẬT BẤC';
    }

    if (s.phase === 'victory' && lastPhase !== 'victory') {
      document.getElementById('vicScore').textContent = String(s.score);
      document.getElementById('vicRank').textContent = s.rankTitle;
      document.getElementById('vicCombo').textContent = `${s.maxComboRun} bóng`;
      document.getElementById('vicKills').textContent = String(s.killsTotal);
      document.getElementById('btnVictoryReplay').focus();
    } else if (s.phase === 'gameover' && lastPhase !== 'gameover') {
      document.getElementById('gameoverReason').textContent = s.failReason || 'Ngọn đèn đã tắt.';
      document.getElementById('goScore').textContent = String(s.score);
      document.getElementById('goBest').textContent = String(s.bestScore);
      document.getElementById('goCombo').textContent = `${s.maxComboRun} bóng`;
      document.getElementById('goKills').textContent = String(s.killsTotal);
      document.getElementById('btnRetry').focus();
    } else if (s.phase === 'paused' && lastPhase !== 'paused') {
      document.getElementById('btnResume').focus();
    }

    lastPhase = s.phase;
  }

  // Expose minimal read-only state hook for verification
  global.__DCB_DEBUG__ = {
    getState: () => game.getHUDState(),
    game,
  };

  // Main Game Loop (fixed max dt cap for stability)
  let lastTime = performance.now();
  let hudAccumulator = 0;

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    game.update(dt, input);
    renderer.render(ctx, game);

    hudAccumulator += dt;
    if (hudAccumulator >= 0.08 || game.phase !== lastPhase) {
      hudAccumulator = 0;
      syncUI();
    }

    global.requestAnimationFrame(tick);
  }

  syncUI();
  global.requestAnimationFrame(tick);
})(window);

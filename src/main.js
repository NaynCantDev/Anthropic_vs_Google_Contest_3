/* Gợn — game flow: screens, input, HUD, progression, saving. */
(function () {
  const C = GON.CONST;
  const F = GON.FIELD;
  const A = GON.Audio;
  const Rn = GON.Render;
  const LEVELS = GON.LEVELS;

  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const screens = ['scrTitle', 'scrIntro', 'scrPause', 'scrResult', 'scrEnding'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
    $('hud').hidden = !(state === 'play' || state === 'paused' || state === 'intro' || state === 'result');
    if (id) {
      const btn = $(id).querySelector('.btn.primary:not([hidden])');
      if (btn) setTimeout(() => btn.focus({ preventScroll: true }), 60);
    }
  }

  // ---------- persistence ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };
  let best = store.get('gon.best', 0);
  let unlocked = store.get('gon.unlocked', 0); // highest night index reached
  let saved = store.get('gon.run', null); // {level, score, wishes}

  // ---------- view ----------
  const view = { W: 0, H: 0, dpr: 1, s: 1, ox: 0, oy: 0 };
  function resize() {
    view.W = window.innerWidth;
    view.H = window.innerHeight;
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(view.W * view.dpr);
    canvas.height = Math.round(view.H * view.dpr);
    view.s = Math.min(view.W / F.w, view.H / F.h);
    view.ox = (view.W - F.w * view.s) / 2;
    view.oy = (view.H - F.h * view.s) / 2;
    Rn.resize(view);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- state ----------
  let state = 'title';
  let world = null;
  let levelIndex = 0;
  let run = { score: 0, wishes: [] };
  let finaleTimer = 0;
  let hint = { i: 0, t: 0, done: false, extra: null, extraT: 0, shownRelight: false };
  const aim = { x: F.w / 2, y: F.h * 0.55, charge: 0, active: false, keyboard: false, visible: false, pointerId: null };
  const keys = new Set();

  const DEMO = {
    flow: 40, meander: 12, count: 6, need: 0, interval: 2.2,
    spawnX: [260, 340, 200, 400, 300, 230],
    moon: { x: 300, y: 720, r: 78 }, rocks: [], whirls: [], hints: [],
  };
  let demoTimer = 1.5;

  function startDemo() {
    world = GON.createWorld(DEMO, { demo: true });
  }

  function goTitle() {
    state = 'title';
    startDemo();
    const btnC = $('btnContinue');
    if (saved && saved.level > 0 && saved.level < LEVELS.length) {
      btnC.hidden = false;
      btnC.textContent = 'Tiếp tục · ' + LEVELS[saved.level].night;
    } else btnC.hidden = true;
    $('titleBest').textContent = best > 0 ? 'Kỷ lục: ' + best.toLocaleString('vi-VN') + ' điểm' : '';
    hideHint();
    show('scrTitle');
  }

  function beginRun(fromSaved) {
    if (fromSaved && saved) {
      run = { score: saved.score || 0, wishes: saved.wishes || [] };
      loadLevel(saved.level);
    } else {
      run = { score: 0, wishes: [] };
      loadLevel(0);
    }
  }

  function loadLevel(i) {
    levelIndex = i;
    const lv = LEVELS[i];
    world = GON.createWorld(lv);
    state = 'intro';
    aim.active = false; aim.charge = 0;
    $('introNight').textContent = lv.night;
    $('introName').textContent = lv.name;
    $('introStory').textContent = lv.story;
    $('introGoal').innerHTML = 'Đưa ít nhất <b>' + lv.need + ' / ' + lv.count + '</b> ngọn đèn còn sáng về bóng trăng';
    $('hudNight').textContent = lv.night;
    $('hudName').textContent = lv.name;
    buildLamps(lv.count);
    hint = { i: 0, t: 0, done: false, extra: null, extraT: 0, shownRelight: hint.shownRelight };
    hideHint();
    updateHud(true);
    show('scrIntro');
  }

  function play() {
    A.init();
    A.click();
    state = 'play';
    show(null);
    $('hud').hidden = false;
    canvas.focus && canvas.focus({ preventScroll: true });
  }

  function pause() {
    if (state !== 'play') return;
    state = 'paused';
    aim.active = false; aim.charge = 0;
    show('scrPause');
  }
  function resume() {
    if (state !== 'paused') return;
    state = 'play';
    show(null);
  }
  function restartLevel() { loadLevel(levelIndex); play(); }

  // ---------- HUD ----------
  let lastHud = '';
  function buildLamps(n) {
    const el = $('hudLamps');
    el.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'lamp';
      s.dataset.s = 'wait';
      el.appendChild(s);
    }
    lastHud = '';
  }
  function lampState(i) {
    const l = world.lanterns[i];
    if (!l) return 'wait';
    if (l.state === 'delivered') return 'home';
    if (l.state !== 'float') return 'lost';
    return l.lit ? 'lit' : 'out';
  }
  function updateHud(force) {
    if (!world || world.demo) return;
    const lv = world.level;
    const states = [];
    for (let i = 0; i < lv.count; i++) states.push(lampState(i));
    const score = run.score + world.score;
    const key = states.join(',') + '|' + score + '|' + world.streak + '|' + world.delivered;
    if (!force && key === lastHud) return;
    lastHud = key;
    const lamps = $('hudLamps').children;
    states.forEach((s, i) => { if (lamps[i] && lamps[i].dataset.s !== s) lamps[i].dataset.s = s; });
    $('hudGoal').innerHTML = 'Về trăng <b>' + world.delivered + '</b> · cần <b>' + lv.need + '</b> / ' + lv.count;
    $('hudScore').textContent = score.toLocaleString('vi-VN');
    $('hudStreak').textContent = world.streak > 1 ? 'chuỗi ×' + Math.min(5, world.streak) : '';
  }

  // ---------- hints ----------
  function showHint(text) {
    const el = $('hint');
    if (el.textContent !== text) el.textContent = text;
    el.classList.add('show');
  }
  function hideHint() { $('hint').classList.remove('show'); }
  function updateHints(dt) {
    if (hint.extra) {
      hint.extraT -= dt;
      showHint(hint.extra);
      if (hint.extraT <= 0) { hint.extra = null; hideHint(); }
      return;
    }
    const hs = world.level.hints;
    if (hint.done || !hs.length) return;
    hint.t += dt;
    showHint(hs[hint.i]);
    const firstNeedsAction = levelIndex === 0 && hint.i === 0;
    const ready = firstNeedsAction ? world.ripplesUsed > 0 && hint.t > 2.5 : hint.t > 6.5;
    if (ready) {
      hint.i++;
      hint.t = 0;
      if (hint.i >= hs.length) { hint.done = true; hideHint(); }
    }
  }
  function flashHint(text, secs) { hint.extra = text; hint.extraT = secs || 4.5; }

  // ---------- events ----------
  function announce(text) { $('sr').textContent = text; }
  function handleEvents() {
    const evs = world.events;
    if (!evs.length) return;
    world.events = [];
    if (world.demo) return;
    for (const e of evs) {
      switch (e.type) {
        case 'ripple': A.ripple(e.charge); break;
        case 'deliver': A.deliver(e.streak); announce('Một ngọn đèn đã về trăng: ' + e.lantern.wish); break;
        case 'extinguish':
          A.extinguish();
          announce('Một ngọn đèn đã tắt');
          if (!hint.shownRelight && levelIndex > 0) {
            hint.shownRelight = true;
            flashHint('Đèn tắt sẽ chìm khi vòng đếm hết — đẩy một đèn đang sáng chạm vào để truyền lửa!', 5);
          }
          break;
        case 'relight': A.relight(); announce('Lửa truyền lửa'); break;
        case 'lost': A.lose(); break;
        case 'end': onLevelEnd(e.result); break;
      }
    }
  }

  // ---------- results ----------
  function stars(n) {
    let s = '';
    for (let i = 0; i < 3; i++) s += i < n ? '★' : '<span class="off">★</span>';
    return s;
  }
  function stat(dt, dd, cls) { return '<dt' + (cls ? ' class="' + cls + '"' : '') + '>' + dt + '</dt><dd' + (cls ? ' class="' + cls + '"' : '') + '>' + dd + '</dd>'; }

  function onLevelEnd(result) {
    const lv = world.level;
    const w = world;
    aim.active = false;
    hideHint();
    const isLast = levelIndex === LEVELS.length - 1;
    if (result === 'win') {
      const perfect = w.delivered === lv.count;
      const bonus = 200 + levelIndex * 100 + (perfect ? 500 : 0);
      const nightScore = w.score + bonus;
      run.score += nightScore;
      run.wishes = run.wishes.concat(w.deliveredWishes);
      best = Math.max(best, run.score);
      store.set('gon.best', best);
      unlocked = Math.max(unlocked, levelIndex + 1);
      store.set('gon.unlocked', unlocked);
      if (isLast) {
        saved = null;
        store.set('gon.run', null);
        startFinale();
        return;
      }
      saved = { level: levelIndex + 1, score: run.score, wishes: run.wishes };
      store.set('gon.run', saved);
      A.win();
      const st = perfect ? 3 : w.delivered >= lv.need + 1 ? 2 : 1;
      $('resultStars').innerHTML = stars(st);
      $('resultStars').setAttribute('aria-label', st + ' trên 3 sao');
      $('resultH').textContent = perfect ? 'Trọn vẹn cả đêm' : 'Đêm đã sáng';
      $('resultLine').textContent = w.delivered + ' lời ước đã tới được trăng.';
      $('resultStats').innerHTML =
        stat('Đèn về trăng', w.delivered + ' / ' + lv.count) +
        stat('Lửa truyền lửa', w.relights) +
        stat('Chuỗi dài nhất', '×' + Math.min(5, w.bestStreak)) +
        stat('Gợn sóng đã dùng', w.ripplesUsed) +
        stat(perfect ? 'Thưởng đêm (hoàn hảo)' : 'Thưởng đêm', '+' + bonus) +
        stat('Tổng điểm', run.score.toLocaleString('vi-VN'), 'total');
      setResultButtons('Đêm tiếp theo: ' + LEVELS[levelIndex + 1].name, () => { loadLevel(levelIndex + 1); }, 'Chơi lại đêm này', () => { run.score -= nightScore; run.wishes = run.wishes.slice(0, run.wishes.length - w.deliveredWishes.length); restartLevel(); });
    } else {
      A.fail();
      $('resultStars').innerHTML = '';
      $('resultStars').removeAttribute('aria-label');
      $('resultH').textContent = 'Chưa đủ đèn về trăng';
      $('resultLine').textContent = 'Cần ít nhất ' + lv.need + ' ngọn đèn còn sáng chạm tới bóng trăng. Đèn trôi khỏi dòng, chìm hay bị xoáy nuốt đều không tính.';
      $('resultStats').innerHTML =
        stat('Đèn về trăng', w.delivered + ' / ' + lv.count) +
        stat('Đèn mất', w.lost) +
        stat('Lửa truyền lửa', w.relights);
      setResultButtons('Thử lại đêm này', restartLevel, 'Đọc lại lời bà', () => loadLevel(levelIndex));
    }
    state = 'result';
    show('scrResult');
  }

  let resultMain = null, resultAlt = null;
  function setResultButtons(mainText, mainFn, altText, altFn) {
    $('btnResultMain').textContent = mainText;
    $('btnResultAlt').textContent = altText;
    resultMain = mainFn;
    resultAlt = altFn;
  }

  function startFinale() {
    state = 'finale';
    finaleTimer = 0;
    $('hud').hidden = true;
    A.finale();
    GON.startRisers(world, run.wishes);
    const shown = run.wishes.slice(-6);
    shown.forEach((wish, i) => {
      setTimeout(() => {
        if (state !== 'finale') return;
        const x = 140 + (i % 2) * 320 + (Math.random() - 0.5) * 40;
        GON.addPopup(world, x, 520 - i * 70, '“' + wish + '”', 'wish');
      }, 900 + i * 700);
    });
  }

  function showEnding() {
    state = 'ending';
    const gotFinal = run.wishes[run.wishes.length - 1] === GON.FINAL_WISH || run.wishes.indexOf(GON.FINAL_WISH) >= 0;
    $('endingLine').textContent = gotFinal
      ? 'Ngọn đèn cuối cùng đã về với trăng. Gửi bà — năm nay con tự thả đèn rồi.'
      : 'Ngọn đèn của bà trôi lạc mất, nhưng ' + run.wishes.length + ' lời ước khác đã tới nơi. Sang năm, con lại thả.';
    best = Math.max(best, run.score);
    store.set('gon.best', best);
    $('endingStats').innerHTML =
      stat('Lời ước về trăng', run.wishes.length) +
      stat('Tổng điểm', run.score.toLocaleString('vi-VN'), 'total') +
      stat('Kỷ lục', best.toLocaleString('vi-VN'));
    show('scrEnding');
  }

  // ---------- input ----------
  function toField(e) {
    return {
      x: Math.max(-40, Math.min(F.w + 40, (e.clientX - view.ox) / view.s)),
      y: Math.max(-40, Math.min(F.h + 40, (e.clientY - view.oy) / view.s)),
    };
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'play' || aim.active) return;
    e.preventDefault();
    A.init();
    const p = toField(e);
    aim.x = p.x; aim.y = p.y;
    aim.active = true; aim.charge = 0; aim.keyboard = false; aim.visible = true;
    aim.pointerId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!aim.active || e.pointerId !== aim.pointerId) return;
    const p = toField(e);
    aim.x = p.x; aim.y = p.y;
  });
  function releasePointer(e) {
    if (!aim.active || e.pointerId !== aim.pointerId) return;
    fire();
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', (e) => { if (e.pointerId === aim.pointerId) { aim.active = false; aim.charge = 0; } });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function fire() {
    if (state === 'play') GON.addRipple(world, aim.x, aim.y, aim.charge);
    aim.active = false;
    aim.charge = 0;
    aim.pointerId = null;
    aim.visible = aim.keyboard;
  }

  const MOVE_KEYS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1 };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') { toggleMute(); return; }
    if (state === 'play') {
      if (MOVE_KEYS[e.code]) {
        keys.add(e.code);
        if (!aim.keyboard) { aim.keyboard = true; aim.visible = true; }
        e.preventDefault();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!e.repeat && !aim.active) {
          A.init();
          aim.keyboard = true; aim.visible = true; aim.active = true; aim.charge = 0; aim.pointerId = 'kb';
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); pause(); }
      else if (e.code === 'KeyR') { restartLevel(); }
    } else if (state === 'paused') {
      if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); resume(); }
      else if (e.code === 'KeyR') restartLevel();
    }
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if ((e.code === 'Space' || e.code === 'Enter') && aim.active && aim.pointerId === 'kb') fire();
  });
  window.addEventListener('blur', () => { keys.clear(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function toggleMute() {
    A.setMuted(!A.muted);
    syncMute();
  }
  function syncMute() {
    const b = $('btnMute');
    b.classList.toggle('muted', A.muted);
    b.setAttribute('aria-label', A.muted ? 'Bật tiếng (phím M)' : 'Tắt tiếng (phím M)');
    b.setAttribute('aria-pressed', A.muted ? 'true' : 'false');
  }
  syncMute();

  // buttons
  const on = (id, fn) => $(id).addEventListener('click', (e) => { A.init(); A.click(); fn(e); });
  on('btnMute', () => toggleMute());
  on('btnStart', () => { saved = null; store.set('gon.run', null); beginRun(false); });
  on('btnContinue', () => beginRun(true));
  on('btnGo', play);
  on('btnPause', pause);
  on('btnResume', resume);
  on('btnRestartLevel', restartLevel);
  on('btnHomeFromPause', goTitle);
  on('btnResultMain', () => resultMain && resultMain());
  on('btnResultAlt', () => resultAlt && resultAlt());
  on('btnHomeFromResult', goTitle);
  on('btnAgain', () => { saved = null; store.set('gon.run', null); beginRun(false); });
  on('btnHomeFromEnding', goTitle);

  // ---------- loop ----------
  function demoDirector(dt) {
    demoTimer -= dt;
    if (demoTimer > 0) return;
    demoTimer = 1.6 + Math.random() * 1.2;
    const cands = world.lanterns.filter((l) => l.state === 'float' && l.y > 120 && l.y < 600);
    if (!cands.length) return;
    const l = cands[(Math.random() * cands.length) | 0];
    const dx = world.moon.x - l.x, dy = world.moon.y - l.y;
    const d = Math.hypot(dx, dy) || 1;
    GON.addRipple(world, l.x - (dx / d) * 55, l.y - (dy / d) * 55, Math.min(1, d / 600));
  }

  // Fixed-step simulation: stays real-time on slow frames, never explodes after a stall.
  const STEP = 1 / 60;
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    const frameDt = Math.min(0.2, Math.max(0, (now - last) / 1000));
    last = now;
    acc += document.hidden ? 0 : frameDt;
    let steps = 0;
    while (acc >= STEP && steps < 12) { tick(STEP); acc -= STEP; steps++; }
    if (steps === 12) acc = 0;
    render(steps * STEP);
    requestAnimationFrame(frame);
  }

  function tick(dt) {

    if (state === 'play') {
      if (aim.active) aim.charge = Math.min(1, aim.charge + dt / C.CHARGE_TIME);
      if (aim.keyboard && keys.size) {
        const sp = 420 * dt;
        if (keys.has('ArrowLeft') || keys.has('KeyA')) aim.x -= sp;
        if (keys.has('ArrowRight') || keys.has('KeyD')) aim.x += sp;
        if (keys.has('ArrowUp') || keys.has('KeyW')) aim.y -= sp;
        if (keys.has('ArrowDown') || keys.has('KeyS')) aim.y += sp;
        aim.x = Math.max(0, Math.min(F.w, aim.x));
        aim.y = Math.max(0, Math.min(F.h, aim.y));
      }
      GON.updateWorld(world, dt);
      handleEvents();
      updateHints(dt);
      updateHud(false);
    } else if (state === 'title') {
      demoDirector(dt);
      GON.updateWorld(world, dt);
      world.events.length = 0;
    } else if (state === 'result') {
      GON.updateWorld(world, dt);
      world.events = world.events.filter((e) => e.type !== 'end');
      handleEvents();
    } else if (state === 'finale' || state === 'ending') {
      GON.updateWorld(world, dt);
      world.events.length = 0;
      if (state === 'finale') {
        world.moon.pulse = Math.max(world.moon.pulse, 0.6 + Math.sin(world.t * 2) * 0.2);
        finaleTimer += dt;
        if (finaleTimer > 6.5) showEnding();
      }
    } else if (state === 'intro') {
      world.t += dt;
    }
  }

  function render(dt) {
    const effDt = state === 'paused' ? 0 : dt;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    Rn.drawBackground(ctx, view);
    Rn.drawWorld(ctx, world, view, effDt, state === 'play' ? aim : null, reducedMotion);
  }

  // expose a tiny debug/test handle (read-only use in smoke tests)
  window.__gon = {
    get state() { return state; },
    get world() { return world; },
    get run() { return run; },
    loadLevel, play,
    step(sec) { for (let i = 0; i < Math.round(sec * 60); i++) tick(STEP); },
  };

  goTitle();
  requestAnimationFrame(frame);
})();

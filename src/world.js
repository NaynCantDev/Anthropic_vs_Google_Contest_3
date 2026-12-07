/* Gợn — simulation: the river, its lanterns, ripples, rocks and whirlpools.
 * Pure game logic. Emits events into world.events for audio / UI to consume.
 */
(function () {
  const C = GON.CONST;
  const F = GON.FIELD;
  const MAX_PARTICLES = 380;
  const MAX_POPUPS = 16;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function makeRock(def) {
    const pts = [];
    const n = 11;
    for (let i = 0; i < n; i++) pts.push(0.82 + Math.random() * 0.3);
    return { x: def.x, y: def.y, r: def.r, pts, foam: Math.random() * 6 };
  }

  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  GON.createWorld = function (level, opts) {
    opts = opts || {};
    const m = level.moon;
    return {
      level,
      demo: !!opts.demo,
      t: 0,
      lanterns: [],
      ripples: [],
      particles: [],
      popups: [],
      risers: [],
      rocks: level.rocks.map(makeRock),
      whirls: level.whirls.map((w) => Object.assign({ ang: Math.random() * 6 }, w)),
      moon: { x: m.x, y: m.y, r: m.r, bx: m.x, amp: m.amp || 0, speed: m.speed || 0, pulse: 0 },
      spawnIndex: 0,
      spawnTimer: opts.demo ? 0.2 : 0.9,
      wishes: shuffled(GON.WISHES),
      delivered: 0,
      lost: 0,
      relights: 0,
      ripplesUsed: 0,
      streak: 0,
      bestStreak: 0,
      score: 0,
      deliveredWishes: [],
      shake: 0,
      cooldown: 0,
      finished: false,
      endTimer: -1,
      result: null,
      events: [],
      nextId: 1,
    };
  };

  function spawnLantern(w) {
    const lv = w.level;
    const i = w.spawnIndex;
    const special = lv.special && i === lv.count - 1;
    const x = lv.spawnX ? lv.spawnX[i % lv.spawnX.length] : rand(140, 460);
    const l = {
      id: w.nextId++,
      x: x + rand(-8, 8),
      y: -30,
      vx: 0,
      vy: lv.flow,
      r: C.LANTERN_R,
      lit: true,
      state: 'float',
      sink: 0,
      entered: false,
      rot: Math.random() * Math.PI,
      phase: Math.random() * 10,
      anim: 0,
      special,
      hue: Math.random(),
      wish: special ? GON.FINAL_WISH : w.wishes[i % w.wishes.length],
      index: i,
    };
    w.lanterns.push(l);
    w.spawnIndex++;
    w.events.push({ type: 'spawn', lantern: l });
  }

  GON.addRipple = function (w, x, y, charge) {
    if (w.cooldown > 0) return false;
    charge = clamp(charge, 0, 1);
    const ease = charge * charge * (3 - 2 * charge);
    w.ripples.push({
      x, y,
      R: 0,
      maxR: C.RIPPLE_MIN_R + (C.RIPPLE_MAX_R - C.RIPPLE_MIN_R) * ease,
      power: C.RIPPLE_MIN_P + (C.RIPPLE_MAX_P - C.RIPPLE_MIN_P) * ease,
      charge: ease,
      hit: new Set(),
      age: 0,
    });
    w.cooldown = C.RIPPLE_COOLDOWN;
    w.ripplesUsed++;
    const n = 6 + Math.round(ease * 10);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(30, 90) * (0.6 + ease);
      addParticle(w, x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.4, 0.8), 'drop', rand(1.2, 2.4));
    }
    w.events.push({ type: 'ripple', charge: ease, x, y });
    return true;
  };

  function addParticle(w, x, y, vx, vy, life, kind, size) {
    if (w.particles.length >= MAX_PARTICLES) w.particles.shift();
    w.particles.push({ x, y, vx, vy, life, max: life, kind, size });
  }

  function addPopup(w, x, y, text, style) {
    if (w.popups.length >= MAX_POPUPS) w.popups.shift();
    w.popups.push({ x, y, text, style: style || 'info', life: style === 'wish' ? 3.2 : 1.6, max: style === 'wish' ? 3.2 : 1.6 });
  }
  GON.addPopup = addPopup;

  function burst(w, x, y, n, kind, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(0.3, 1) * speed;
      addParticle(w, x, y, Math.cos(a) * s, Math.sin(a) * s - 10, rand(0.5, 1.2), kind, rand(1.5, 3.2));
    }
  }

  function extinguish(w, l, reason) {
    if (!l.lit) return;
    l.lit = false;
    l.sink = 0;
    w.streak = 0;
    burst(w, l.x, l.y, 10, 'smoke', 40);
    w.shake = Math.max(w.shake, 6);
    addPopup(w, l.x, l.y - 30, reason === 'rock' ? 'Đèn tắt!' : 'Tắt rồi…', 'bad');
    w.events.push({ type: 'extinguish', lantern: l });
  }

  function relight(w, l, from) {
    l.lit = true;
    l.sink = 0;
    w.relights++;
    w.score += 60;
    burst(w, (l.x + from.x) / 2, (l.y + from.y) / 2, 18, 'spark', 110);
    addPopup(w, l.x, l.y - 34, 'Lửa truyền lửa! +60', 'good');
    w.events.push({ type: 'relight', lantern: l });
  }

  function lose(w, l, state, text) {
    l.state = state;
    l.anim = 0;
    w.lost++;
    w.streak = 0;
    addPopup(w, clamp(l.x, 60, F.w - 60), clamp(l.y - 30, 40, F.h - 20), text, 'bad');
    w.events.push({ type: 'lost', lantern: l, state });
  }

  function deliver(w, l) {
    l.state = 'delivered';
    l.anim = 0;
    l.fromX = l.x;
    l.fromY = l.y;
    w.delivered++;
    w.streak++;
    w.bestStreak = Math.max(w.bestStreak, w.streak);
    const mult = Math.min(w.streak, 5);
    const pts = 100 * mult + (l.special ? 300 : 0);
    w.score += pts;
    w.moon.pulse = 1;
    w.deliveredWishes.push(l.wish);
    burst(w, l.x, l.y, 26, 'spark', 140);
    addPopup(w, w.moon.x, w.moon.y - w.moon.r - 18, '“' + l.wish + '”', 'wish');
    addPopup(w, l.x, l.y - 30, mult > 1 ? '+' + pts + '  chuỗi ×' + mult : '+' + pts, 'good');
    w.events.push({ type: 'deliver', lantern: l, streak: w.streak });
  }

  function currentAt(w, x, y) {
    const lv = w.level;
    return {
      x: Math.sin(y * 0.012 + w.t * 0.6) * lv.meander + Math.sin(x * 0.02 + w.t * 0.3) * lv.meander * 0.3,
      y: lv.flow,
    };
  }
  GON.currentAt = currentAt;

  GON.updateWorld = function (w, dt) {
    w.t += dt;
    w.cooldown = Math.max(0, w.cooldown - dt);
    w.shake = Math.max(0, w.shake - dt * 30);
    const lv = w.level;
    const moon = w.moon;
    if (moon.amp) moon.x = moon.bx + Math.sin(w.t * moon.speed) * moon.amp;
    moon.pulse = Math.max(0, moon.pulse - dt * 1.2);
    for (const wh of w.whirls) wh.ang += dt * (wh.spin > 0 ? 1.6 : -1.6);

    // spawn
    if (w.spawnIndex < lv.count || w.demo) {
      w.spawnTimer -= dt;
      if (w.spawnTimer <= 0) {
        if (w.demo) {
          if (w.lanterns.filter((l) => l.state === 'float').length < 5) {
            if (w.spawnIndex >= lv.count) w.spawnIndex = 0;
            spawnLantern(w);
          }
          w.spawnTimer = lv.interval;
        } else {
          spawnLantern(w);
          w.spawnTimer = lv.interval;
        }
      }
    }

    // ripples
    for (let i = w.ripples.length - 1; i >= 0; i--) {
      const rp = w.ripples[i];
      rp.R += C.RIPPLE_SPEED * dt;
      rp.age += dt;
      if (rp.R <= rp.maxR) {
        for (const l of w.lanterns) {
          if (l.state !== 'float' || rp.hit.has(l.id)) continue;
          const dx = l.x - rp.x;
          const dy = l.y - rp.y;
          const d = Math.hypot(dx, dy);
          if (d - l.r <= rp.R) {
            rp.hit.add(l.id);
            if (d > rp.maxR + l.r) continue;
            const k = 1 - clamp(d / rp.maxR, 0, 1);
            const imp = rp.power * (0.35 + 0.65 * k);
            let nx = dx, ny = dy;
            if (d < 1) { const a = Math.random() * Math.PI * 2; nx = Math.cos(a); ny = Math.sin(a); } else { nx /= d; ny /= d; }
            l.vx += nx * imp;
            l.vy += ny * imp;
            l.rot += (Math.random() - 0.5) * 0.6;
          }
        }
      }
      if (rp.R > rp.maxR + 60) w.ripples.splice(i, 1);
    }

    // lanterns
    const drag = 1 - Math.exp(-C.DRAG * dt);
    const floating = [];
    for (const l of w.lanterns) {
      if (l.state !== 'float') { l.anim += dt; continue; }
      floating.push(l);
      const cur = currentAt(w, l.x, l.y);
      l.vx += (cur.x - l.vx) * drag;
      l.vy += (cur.y - l.vy) * drag;

      for (const wh of w.whirls) {
        const dx = wh.x - l.x, dy = wh.y - l.y;
        const d = Math.hypot(dx, dy);
        if (d < wh.r && d > 0.01) {
          const f = 1 - d / wh.r;
          const nx = dx / d, ny = dy / d;
          const pull = wh.pull * (0.3 + 0.7 * f);
          l.vx += (nx * pull + -ny * wh.spin * f) * dt;
          l.vy += (ny * pull + nx * wh.spin * f) * dt;
          l.rot += wh.spin * 0.0004 * f;
          if (d < C.SWALLOW_R) {
            burst(w, l.x, l.y, 12, 'smoke', 50);
            lose(w, l, 'swallowed', 'Xoáy nước nuốt mất…');
          }
        }
      }
      if (l.state !== 'float') continue;

      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.rot += l.vx * 0.0015 * dt * 10;

      if (!l.entered && l.y > l.r + 4) l.entered = true;
      if (l.entered && l.y < l.r) { l.y = l.r; l.vy = Math.abs(l.vy) * 0.4; }
      if (l.x < l.r) { l.x = l.r; l.vx = Math.abs(l.vx) * 0.5; }
      if (l.x > F.w - l.r) { l.x = F.w - l.r; l.vx = -Math.abs(l.vx) * 0.5; }

      for (const rk of w.rocks) {
        const dx = l.x - rk.x, dy = l.y - rk.y;
        const d = Math.hypot(dx, dy);
        const min = rk.r + l.r * 0.85;
        if (d < min && d > 0.01) {
          const nx = dx / d, ny = dy / d;
          l.x = rk.x + nx * min;
          l.y = rk.y + ny * min;
          const vn = l.vx * nx + l.vy * ny;
          if (vn < 0) { l.vx -= 1.5 * vn * nx; l.vy -= 1.5 * vn * ny; }
          burst(w, l.x - nx * l.r, l.y - ny * l.r, 6, 'drop', 60);
          if (l.lit && !w.demo) extinguish(w, l, 'rock');
        }
      }

      if (!l.lit) {
        l.sink += dt;
        if (Math.random() < dt * 3) addParticle(w, l.x + rand(-4, 4), l.y - 4, rand(-6, 6), -rand(12, 24), 1.2, 'smoke', rand(2, 4));
        if (l.sink >= C.SINK_TIME) { burst(w, l.x, l.y, 8, 'drop', 40); lose(w, l, 'sunk', 'Đèn chìm mất…'); continue; }
      } else if (Math.random() < dt * 4) {
        addParticle(w, l.x + rand(-3, 3), l.y - 6, rand(-5, 5), -rand(14, 26), rand(0.5, 0.9), 'ember', rand(1, 1.8));
      }

      // reached the moon
      if (l.lit && Math.hypot(l.x - moon.x, l.y - moon.y) < moon.r - l.r * 0.3) {
        if (w.demo) { l.state = 'delivered'; l.anim = 0; l.fromX = l.x; l.fromY = l.y; w.moon.pulse = 1; burst(w, l.x, l.y, 14, 'spark', 100); }
        else deliver(w, l);
        continue;
      }

      if (l.y > F.h + 40) {
        if (w.demo) { l.state = 'lost'; continue; }
        lose(w, l, 'drifted', l.lit ? 'Trôi mất rồi…' : 'Trôi mất…');
      }
    }

    // lantern ↔ lantern: soft collisions + passing the flame
    for (let i = 0; i < floating.length; i++) {
      const a = floating[i];
      if (a.state !== 'float') continue;
      for (let j = i + 1; j < floating.length; j++) {
        const b = floating[j];
        if (b.state !== 'float') continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = a.r + b.r;
        if (d < min && d > 0.01) {
          const nx = dx / d, ny = dy / d;
          const push = (min - d) / 2;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) {
            const jimp = -rv * 0.8;
            a.vx -= nx * jimp; a.vy -= ny * jimp;
            b.vx += nx * jimp; b.vy += ny * jimp;
          }
          if (!w.demo) {
            if (a.lit && !b.lit) relight(w, b, a);
            else if (b.lit && !a.lit) relight(w, a, b);
          }
        }
      }
    }

    // particles
    for (let i = w.particles.length - 1; i >= 0; i--) {
      const p = w.particles[i];
      p.life -= dt;
      if (p.life <= 0) { w.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const damp = p.kind === 'drop' ? 3 : 1.2;
      p.vx -= p.vx * damp * dt;
      p.vy -= p.vy * damp * dt;
    }
    for (let i = w.popups.length - 1; i >= 0; i--) {
      const p = w.popups[i];
      p.life -= dt;
      p.y -= dt * (p.style === 'wish' ? 10 : 22);
      if (p.life <= 0) w.popups.splice(i, 1);
    }
    for (let i = w.risers.length - 1; i >= 0; i--) {
      const r = w.risers[i];
      r.t += dt;
      if (r.t < 0) continue;
      // rise, then settle into place as a star over the river
      r.y += (r.ty - r.y) * Math.min(1, dt * 0.9);
      r.x += (r.tx - r.x) * Math.min(1, dt * 0.6) + Math.sin(r.t * 1.3 + r.phase) * 6 * dt;
    }
    if (w.demo) {
      w.lanterns = w.lanterns.filter((l) => l.state === 'float' || l.anim < 2);
      return;
    }

    // end conditions
    if (!w.finished) {
      const resolved = w.lanterns.filter((l) => l.state !== 'float').length;
      const allSpawned = w.spawnIndex >= lv.count;
      const impossible = lv.count - w.lost < lv.need;
      if ((allSpawned && resolved === lv.count) || impossible) {
        w.finished = true;
        w.result = w.delivered >= lv.need ? 'win' : 'fail';
        w.endTimer = w.result === 'win' ? 1.6 : 1.3;
      }
    } else if (w.endTimer > 0) {
      w.endTimer -= dt;
      if (w.endTimer <= 0) {
        w.endTimer = 0;
        w.events.push({ type: 'end', result: w.result });
      }
    }
  };

  /** Finale: every wish of the run rises from the moon as a light. */
  GON.startRisers = function (w, wishes) {
    const n = Math.min(wishes.length, 40);
    for (let i = 0; i < n; i++) {
      w.risers.push({
        x: w.moon.x + rand(-w.moon.r * 0.6, w.moon.r * 0.6),
        y: w.moon.y + rand(-10, 10),
        tx: i === n - 1 ? F.w / 2 : rand(40, F.w - 40),
        ty: i === n - 1 ? 150 : rand(40, 520),
        t: -i * 0.16,
        phase: Math.random() * 6,
        size: rand(3, 5),
        special: i === n - 1 && wishes[wishes.length - 1] === GON.FINAL_WISH,
      });
    }
  };
})();

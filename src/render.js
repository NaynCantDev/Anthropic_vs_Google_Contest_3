/* Gợn — canvas renderer. Ink-blue night river, paper lotus lanterns, moon on water. */
(function () {
  const F = GON.FIELD;
  const C = GON.CONST;
  const R = {};
  const TAU = Math.PI * 2;

  const COL = {
    bank: '#060a14',
    cream: '#f3e9d2',
    gold: '#f2c46d',
    red: '#d9483b',
  };

  function sprite(size, stops) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach((s) => grd.addColorStop(s[0], s[1]));
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return c;
  }
  const GLOW = sprite(128, [[0, 'rgba(255,196,120,0.55)'], [0.3, 'rgba(255,150,70,0.2)'], [1, 'rgba(255,110,40,0)']]);
  const MOONGLOW = sprite(256, [[0, 'rgba(255,236,190,0.45)'], [0.45, 'rgba(242,196,109,0.12)'], [1, 'rgba(242,196,109,0)']]);
  const SPARK = sprite(32, [[0, 'rgba(255,240,200,1)'], [0.4, 'rgba(255,200,120,0.5)'], [1, 'rgba(255,160,80,0)']]);

  // deterministic noise for the banks
  function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

  let bg = null;
  let streaks = [];

  R.resize = function (view) {
    bg = document.createElement('canvas');
    bg.width = Math.round(view.W * view.dpr);
    bg.height = Math.round(view.H * view.dpr);
    const g = bg.getContext('2d');
    g.scale(view.dpr, view.dpr);
    const W = view.W, H = view.H;
    const x0 = view.ox, x1 = view.ox + F.w * view.s;

    const water = g.createLinearGradient(0, 0, 0, H);
    water.addColorStop(0, '#0a1630');
    water.addColorStop(0.55, '#0f2446');
    water.addColorStop(1, '#0c1c38');
    g.fillStyle = water;
    g.fillRect(0, 0, W, H);

    // banks with an ink-brush edge
    const bankW = x0;
    if (bankW > 4) {
      for (const side of [-1, 1]) {
        g.beginPath();
        const edge = side < 0 ? x0 : x1;
        const outer = side < 0 ? 0 : W;
        g.moveTo(outer, 0);
        for (let y = 0; y <= H + 20; y += 16) {
          const n = hash(y * 0.05 + (side > 0 ? 50 : 0)) * 8 + (Math.sin(y * 0.013 + side) + 1) * 5;
          g.lineTo(edge + side * n, y);
        }
        g.lineTo(outer, H);
        g.closePath();
        g.fillStyle = COL.bank;
        g.fill();
        // edge ink strokes
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          for (let y = 0; y <= H + 20; y += 16) {
            const n = hash(y * 0.05 + (side > 0 ? 50 : 0)) * 8 + (Math.sin(y * 0.013 + side) + 1) * 5;
            const x = edge + side * (n + k * 3 + 1);
            if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
          }
          g.strokeStyle = 'rgba(243,233,210,' + (0.07 - k * 0.02) + ')';
          g.lineWidth = 1.2;
          g.stroke();
        }
        // reeds
        const count = Math.floor(H / 22);
        for (let i = 0; i < count; i++) {
          const y = hash(i * 3.1 + side) * H;
          const reach = Math.min(bankW - 6, 60);
          if (reach < 8) continue;
          const xb = edge + side * (20 + hash(i * 7.7 + side) * reach);
          const h = 14 + hash(i * 1.3 + side) * 28;
          g.beginPath();
          g.moveTo(xb, y);
          g.quadraticCurveTo(xb + side * 3, y - h * 0.6, xb + side * (6 + hash(i) * 6), y - h);
          g.strokeStyle = 'rgba(64,92,88,0.55)';
          g.lineWidth = 1.3;
          g.stroke();
        }
        // stilt houses with warm windows on the far banks
        if (bankW > 150) {
          const nh = Math.max(2, Math.floor(H / 170));
          for (let i = 0; i < nh; i++) {
            const hy = (i + 0.5) * (H / nh) + (hash(i * 4.4 + side) - 0.5) * 60;
            const hx = edge + side * (Math.min(bankW * 0.62, 260) + hash(i * 6.1 + side) * Math.min(bankW * 0.2, 80));
            const hw = 46 + hash(i * 3.3 + side) * 30;
            const hh = 30 + hash(i * 8.8 + side) * 16;
            g.fillStyle = '#0b1424';
            g.fillRect(hx - hw / 2, hy - hh / 2, hw, hh);
            g.beginPath();
            g.moveTo(hx - hw / 2 - 8, hy - hh / 2);
            g.lineTo(hx, hy - hh / 2 - 18);
            g.lineTo(hx + hw / 2 + 8, hy - hh / 2);
            g.closePath();
            g.fillStyle = '#101c30';
            g.fill();
            const wins = 1 + Math.floor(hash(i * 2.7 + side) * 3);
            for (let k = 0; k < wins; k++) {
              const wx = hx - hw / 2 + ((k + 0.5) / wins) * hw - 4;
              const grd = g.createRadialGradient(wx + 4, hy, 0, wx + 4, hy, 26);
              grd.addColorStop(0, 'rgba(242,196,109,0.22)');
              grd.addColorStop(1, 'rgba(242,196,109,0)');
              g.fillStyle = grd;
              g.fillRect(wx - 22, hy - 26, 52, 52);
              g.fillStyle = hash(i + k * 5 + side) > 0.3 ? 'rgba(242,196,109,0.75)' : 'rgba(242,196,109,0.25)';
              g.fillRect(wx, hy - 5, 8, 10);
            }
          }
        }
        // lotus leaves near the water
        for (let i = 0; i < Math.floor(H / 120); i++) {
          const y = 60 + hash(i * 9.3 + side * 4) * (H - 120);
          const x = edge + side * (30 + hash(i * 2.2 + side) * Math.min(bankW * 0.4, 60));
          const r = 10 + hash(i * 5.5 + side) * 12;
          g.beginPath();
          g.moveTo(x, y);
          g.arc(x, y, r, 0.35, TAU - 0.05);
          g.closePath();
          g.fillStyle = 'rgba(28,62,56,0.85)';
          g.fill();
          g.strokeStyle = 'rgba(120,170,150,0.15)';
          g.stroke();
        }
      }
    }

    // subtle paper grain
    g.globalAlpha = 0.035;
    for (let i = 0; i < (W * H) / 900; i++) {
      g.fillStyle = hash(i * 0.37) > 0.5 ? '#ffffff' : '#000000';
      g.fillRect(hash(i * 1.7) * W, hash(i * 2.9) * H, 1.5, 1.5);
    }
    g.globalAlpha = 1;

    // flow streaks in field space (extended above / below the field)
    streaks = [];
    for (let i = 0; i < 70; i++) {
      streaks.push({ x: Math.random() * F.w, y: Math.random() * (F.h + 400) - 200, len: 10 + Math.random() * 26, a: 0.04 + Math.random() * 0.08, sp: 0.7 + Math.random() * 0.6 });
    }
  };

  R.drawBackground = function (ctx, view) {
    if (bg) ctx.drawImage(bg, 0, 0, view.W, view.H);
  };

  function drawStreaks(ctx, w, dt, view) {
    const top = -view.oy / view.s - 20;
    const bottom = (view.H - view.oy) / view.s + 20;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    for (const s of streaks) {
      const cur = GON.currentAt(w, s.x, s.y);
      s.x += cur.x * dt * s.sp;
      s.y += cur.y * dt * s.sp;
      if (s.y > bottom) { s.y = top; s.x = Math.random() * F.w; }
      if (s.y < top - 50) s.y = bottom;
      ctx.strokeStyle = 'rgba(243,233,210,' + s.a + ')';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.quadraticCurveTo(s.x + cur.x * 0.3 + 2, s.y + s.len * 0.5, s.x + cur.x * 0.15, s.y + s.len);
      ctx.stroke();
    }
  }

  function drawMoon(ctx, w, t, reduced) {
    const m = w.moon;
    const pulse = m.pulse;
    const g = m.r * (3.4 + pulse * 1.2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(MOONGLOW, m.x - g, m.y - g, g * 2, g * 2);
    ctx.globalCompositeOperation = 'source-over';

    // the shimmering reflection: broken horizontal strokes
    const rows = 11;
    ctx.lineCap = 'round';
    for (let i = 0; i < rows; i++) {
      const v = (i / (rows - 1)) * 2 - 1;
      const y = m.y + v * m.r * 0.92;
      const half = Math.sqrt(Math.max(0, 1 - v * v)) * m.r * 0.92;
      const wob = reduced ? 0 : Math.sin(t * 2.1 + i * 1.7) * 4;
      const segs = 3;
      for (let k = 0; k < segs; k++) {
        const a = -half + (k / segs) * half * 2 + wob + (reduced ? 0 : Math.sin(t * 1.3 + i + k) * 3);
        const b = a + (half * 2) / segs - 6 - (hash(i * 4 + k) * 10);
        if (b <= a) continue;
        ctx.strokeStyle = 'rgba(250,232,185,' + (0.42 + pulse * 0.4 + hash(i + k * 3) * 0.2) + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(m.x + a, y);
        ctx.lineTo(m.x + b, y);
        ctx.stroke();
      }
    }
    // the target ring (dashed, slowly turning) so the goal reads clearly
    ctx.save();
    ctx.setLineDash([10, 9]);
    ctx.lineDashOffset = reduced ? 0 : -t * 12;
    ctx.strokeStyle = 'rgba(242,196,109,' + (0.55 + pulse * 0.45) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r + 4 + pulse * 10, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawWhirl(ctx, wh, t) {
    const grd = ctx.createRadialGradient(wh.x, wh.y, 0, wh.x, wh.y, wh.r);
    grd.addColorStop(0, 'rgba(2,5,12,0.95)');
    grd.addColorStop(0.25, 'rgba(4,10,24,0.6)');
    grd.addColorStop(1, 'rgba(4,10,24,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(wh.x, wh.y, wh.r, 0, TAU);
    ctx.fill();
    ctx.lineCap = 'round';
    const dir = wh.spin > 0 ? 1 : -1;
    for (let k = 0; k < 7; k++) {
      const rr = wh.r * (0.16 + k * 0.125);
      const a0 = wh.ang * (1.4 - k * 0.12) + k * 1.9;
      ctx.strokeStyle = 'rgba(200,220,240,' + (0.5 - k * 0.05) + ')';
      ctx.lineWidth = 2 - k * 0.15;
      ctx.beginPath();
      ctx.arc(wh.x, wh.y, rr, a0, a0 + dir * (1.4 + k * 0.1), dir < 0);
      ctx.stroke();
    }
    // danger core marker (shape, not only colour)
    ctx.strokeStyle = 'rgba(217,72,59,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wh.x, wh.y, C.SWALLOW_R, 0, TAU);
    ctx.stroke();
  }

  function drawRock(ctx, rk, t) {
    // upstream foam
    ctx.strokeStyle = 'rgba(243,233,210,' + (0.12 + Math.sin(t * 3 + rk.foam) * 0.05) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rk.x, rk.y + 2, rk.r + 7 + Math.sin(t * 2 + rk.foam) * 2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    const n = rk.pts.length;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const rr = rk.r * rk.pts[i % n];
      const x = rk.x + Math.cos(a) * rr, y = rk.y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#070f1d';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,214,232,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(40,58,86,0.5)';
    ctx.beginPath();
    ctx.ellipse(rk.x - rk.r * 0.25, rk.y - rk.r * 0.3, rk.r * 0.35, rk.r * 0.2, -0.5, 0, TAU);
    ctx.fill();
  }

  function petal(ctx, len, wid) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(wid, -len * 0.55, 0, -len);
    ctx.quadraticCurveTo(-wid, -len * 0.55, 0, 0);
    ctx.closePath();
  }

  function drawLantern(ctx, l, t, w) {
    let scale = 1, alpha = 1, x = l.x, y = l.y;
    if (l.state === 'delivered') {
      const k = Math.min(1, l.anim / 1.2);
      x = l.fromX + (w.moon.x - l.fromX) * k * 0.6;
      y = l.fromY + (w.moon.y - l.fromY) * k * 0.6 - k * 20;
      scale = 1 + k * 0.35;
      alpha = 1 - Math.max(0, (l.anim - 0.8) / 1.0);
      if (alpha <= 0) return;
    } else if (l.state !== 'float') {
      alpha = 1 - l.anim / 0.9;
      scale = 1 - l.anim * 0.4;
      if (alpha <= 0) return;
    } else if (!l.lit) {
      const k = l.sink / C.SINK_TIME;
      scale = 1 - k * 0.25;
      alpha = 1 - k * 0.45;
    }
    const r = l.r * scale;
    const bob = Math.sin(t * 2 + l.phase) * 0.05;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // water shadow / leaf base
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 4, r * 1.2, r * 1.05, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1d4a3e';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.12, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,200,170,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.rotate(l.rot + bob);
    let outer, inner, edge;
    if (l.special) { outer = l.lit ? '#f1e4c4' : '#8a8478'; inner = l.lit ? '#f6d58a' : '#9b927f'; edge = 'rgba(120,90,40,0.5)'; }
    else if (l.lit) { outer = l.hue > 0.5 ? '#e05a6d' : '#e36a52'; inner = '#f7b2a6'; edge = 'rgba(110,20,30,0.45)'; }
    else { outer = '#5d4f5a'; inner = '#857682'; edge = 'rgba(0,0,0,0.4)'; }

    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * TAU);
      petal(ctx, r * 1.02, r * 0.5);
      ctx.fillStyle = outer;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i / 6) * TAU + 0.3);
      petal(ctx, r * 0.68, r * 0.36);
      ctx.fillStyle = inner;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(-(l.rot + bob));
    // candle
    ctx.fillStyle = '#f3e9d2';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, TAU);
    ctx.fill();
    if (l.lit) {
      const fl = 1 + Math.sin(t * 17 + l.phase * 3) * 0.12 + Math.sin(t * 7.3 + l.phase) * 0.08;
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.18, r * 0.13 * fl, r * 0.3 * fl, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff6dc';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.12, r * 0.06, r * 0.14 * fl, 0, 0, TAU);
      ctx.fill();
    } else if (l.state === 'float') {
      // remaining time ring before it sinks — a shape cue, not just colour
      const left = 1 - l.sink / C.SINK_TIME;
      ctx.strokeStyle = 'rgba(243,233,210,0.75)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, -Math.PI / 2, -Math.PI / 2 + left * TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(243,233,210,0.15)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGlows(ctx, w, t) {
    ctx.globalCompositeOperation = 'lighter';
    for (const l of w.lanterns) {
      if (!l.lit) continue;
      let a = 1, x = l.x, y = l.y;
      if (l.state === 'delivered') {
        const k = Math.min(1, l.anim / 1.2);
        x = l.fromX + (w.moon.x - l.fromX) * k * 0.6;
        y = l.fromY + (w.moon.y - l.fromY) * k * 0.6 - k * 20;
        a = Math.max(0, 1 - Math.max(0, (l.anim - 0.6) / 1.2));
        if (a <= 0) continue;
      } else if (l.state !== 'float') continue;
      const fl = 1 + Math.sin(t * 9 + l.phase) * 0.06;
      const g = l.r * (l.special ? 5.4 : 4.4) * fl;
      ctx.globalAlpha = a;
      ctx.drawImage(GLOW, x - g, y - g, g * 2, g * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawRipples(ctx, w) {
    for (const rp of w.ripples) {
      const k = rp.R / rp.maxR;
      const a = Math.max(0, 1 - k) * (0.45 + rp.charge * 0.4);
      if (a <= 0.01) continue;
      ctx.strokeStyle = 'rgba(243,233,210,' + a + ')';
      ctx.lineWidth = 2 + rp.charge * 1.5;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, Math.max(0, rp.R), 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(243,233,210,' + a * 0.45 + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, Math.max(0, rp.R * 0.8), 0, TAU);
      ctx.stroke();
      if (rp.R > 30) {
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.R * 0.6, 0, TAU);
        ctx.strokeStyle = 'rgba(243,233,210,' + a * 0.2 + ')';
        ctx.stroke();
      }
    }
  }

  function drawParticles(ctx, w) {
    for (const p of w.particles) {
      const k = p.life / p.max;
      if (p.kind === 'smoke') {
        ctx.fillStyle = 'rgba(170,170,180,' + k * 0.25 + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (2 - k), 0, TAU);
        ctx.fill();
      } else if (p.kind === 'drop') {
        ctx.fillStyle = 'rgba(220,235,250,' + k * 0.7 + ')';
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of w.particles) {
      if (p.kind !== 'spark' && p.kind !== 'ember') continue;
      const k = p.life / p.max;
      const s = p.size * 4 * (p.kind === 'ember' ? k : 0.6 + k);
      ctx.globalAlpha = k;
      ctx.drawImage(SPARK, p.x - s, p.y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawRisers(ctx, w, t) {
    if (!w.risers.length) return;
    ctx.globalCompositeOperation = 'lighter';
    for (const r of w.risers) {
      if (r.t < 0) continue;
      const a = Math.min(1, r.t * 2) * (0.75 + Math.sin(t * 4 + r.phase) * 0.25);
      const s = r.size * (r.special ? 9 : 6);
      ctx.globalAlpha = a;
      ctx.drawImage(r.special ? GLOW : SPARK, r.x - s, r.y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawPopups(ctx, w) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of w.popups) {
      const k = p.life / p.max;
      const a = Math.min(1, k * 3) * Math.min(1, (1 - k) * 8 + 0.2);
      if (p.style === 'wish') {
        ctx.font = 'italic 22px "Palatino Linotype", Georgia, "Times New Roman", serif';
        ctx.fillStyle = 'rgba(250,236,200,' + a + ')';
      } else if (p.style === 'bad') {
        ctx.font = '600 17px Georgia, "Times New Roman", serif';
        ctx.fillStyle = 'rgba(255,190,175,' + a + ')';
      } else {
        ctx.font = '600 17px Georgia, "Times New Roman", serif';
        ctx.fillStyle = 'rgba(255,222,150,' + a + ')';
      }
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 8;
      const x = Math.max(110, Math.min(F.w - 110, p.x));
      ctx.fillText(p.text, x, p.y);
      ctx.shadowBlur = 0;
    }
  }

  function drawAim(ctx, aim, t) {
    if (!aim || !aim.visible) return;
    const c = aim.charge;
    const ease = c * c * (3 - 2 * c);
    const reach = C.RIPPLE_MIN_R + (C.RIPPLE_MAX_R - C.RIPPLE_MIN_R) * ease;
    if (aim.active) {
      ctx.save();
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = 'rgba(243,233,210,' + (0.18 + ease * 0.25) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, reach, 0, TAU);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(242,196,109,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, 16, -Math.PI / 2, -Math.PI / 2 + ease * TAU);
      ctx.stroke();
    }
    if (aim.keyboard || aim.active) {
      ctx.strokeStyle = 'rgba(243,233,210,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, 9 + Math.sin(t * 4) * 1, 0, TAU);
      ctx.moveTo(aim.x - 4, aim.y); ctx.lineTo(aim.x + 4, aim.y);
      ctx.moveTo(aim.x, aim.y - 4); ctx.lineTo(aim.x, aim.y + 4);
      ctx.stroke();
    }
  }

  R.drawWorld = function (ctx, w, view, dt, aim, reduced) {
    const t = w.t;
    ctx.save();
    let sx = 0, sy = 0;
    if (w.shake > 0 && !reduced) { sx = (Math.random() - 0.5) * w.shake; sy = (Math.random() - 0.5) * w.shake; }
    ctx.setTransform(view.dpr * view.s, 0, 0, view.dpr * view.s, view.dpr * (view.ox + sx), view.dpr * (view.oy + sy));
    drawStreaks(ctx, w, dt, view);
    drawMoon(ctx, w, t, reduced);
    for (const wh of w.whirls) drawWhirl(ctx, wh, t);
    for (const rk of w.rocks) drawRock(ctx, rk, t);
    drawRipples(ctx, w);
    for (const l of w.lanterns) drawLantern(ctx, l, t, w);
    drawGlows(ctx, w, t);
    drawParticles(ctx, w);
    drawRisers(ctx, w, t);
    drawAim(ctx, aim, t);
    drawPopups(ctx, w);
    ctx.restore();
  };

  GON.Render = R;
})();

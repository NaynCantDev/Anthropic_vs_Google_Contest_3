(function (global) {
  'use strict';
  const DCB = (global.DCB = global.DCB || {});
  const { PALETTE, TUNING } = DCB.Config;
  const Geo = DCB.Geo;

  class Renderer {
    constructor() {
      this.w = TUNING.WORLD_W;
      this.h = TUNING.WORLD_H;

      this.paperCanvas = this._createOffscreen(this.w, this.h);
      this.paperCtx = this.paperCanvas.getContext('2d');

      this.lightMapCanvas = this._createOffscreen(this.w, this.h);
      this.lightMapCtx = this.lightMapCanvas.getContext('2d');

      this.singleLightCanvas = this._createOffscreen(this.w, this.h);
      this.singleLightCtx = this.singleLightCanvas.getContext('2d');

      this._buildPaperTexture();
    }

    _createOffscreen(w, h) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }

    _buildPaperTexture() {
      const ctx = this.paperCtx;
      const w = this.w;
      const h = this.h;

      // Base warm giấy dó gradient
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 140, w * 0.5, h * 0.5, w * 0.72);
      bg.addColorStop(0, '#F7EDD7');
      bg.addColorStop(0.68, PALETTE.paper);
      bg.addColorStop(1, PALETTE.paperEdge);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle mulberry fiber lines (giấy dó)
      ctx.save();
      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 420; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const len = 8 + rand() * 26;
        const ang = rand() * Math.PI * 2;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(138, 107, 65, 0.08)' : 'rgba(255, 250, 238, 0.25)';
        ctx.lineWidth = 0.8 + rand() * 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }

      // Traditional ink arena border & woodblock corner flourishes
      const m = TUNING.ARENA_MARGIN;
      ctx.strokeStyle = 'rgba(27, 26, 34, 0.36)';
      ctx.lineWidth = 2;
      ctx.strokeRect(m - 8, m - 8, w - (m - 8) * 2, h - (m - 8) * 2);

      ctx.strokeStyle = 'rgba(201, 56, 39, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(m - 2, m - 2, w - (m - 2) * 2, h - (m - 2) * 2);

      // Central shadow-theater stage circle
      ctx.strokeStyle = 'rgba(27, 26, 34, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, 165, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, 290, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Corner vermilion stamp brackets
      const corners = [
        [m - 8, m - 8, 1, 1],
        [w - m + 8, m - 8, -1, 1],
        [m - 8, h - m + 8, 1, -1],
        [w - m + 8, h - m + 8, -1, -1],
      ];
      ctx.strokeStyle = 'rgba(201, 56, 39, 0.52)';
      ctx.lineWidth = 2.4;
      for (const [cx, cy, sx, sy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + sy * 22);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + sx * 22, cy);
        ctx.stroke();
      }
      ctx.restore();
    }

    render(ctx, state) {
      const w = this.w;
      const h = this.h;
      const time = state.time;

      ctx.save();
      if (state.shakeX || state.shakeY) {
        ctx.translate(state.shakeX, state.shakeY);
      }

      // 1. Lit Giấy Dó background
      ctx.drawImage(this.paperCanvas, 0, 0);

      // 2. Boss shockwave telegraphs (under entities)
      if (state.boss && state.boss.active) {
        this._drawBossFloorRings(ctx, state.boss, time);
      }

      // 4. Oil Lotuses (Hoa Đăng)
      for (let i = 0; i < state.lotuses.length; i++) {
        this._drawLotus(ctx, state.lotuses[i], time);
      }

      // 5. Boss roots (Hạt Chu Sa) & tethers
      if (state.boss && state.boss.active) {
        this._drawBoss(ctx, state.boss, time);
      }

      // 6. Enemies (under darkness pass)
      for (let i = 0; i < state.enemies.length; i++) {
        this._drawEnemy(ctx, state.enemies[i], time, false);
      }

      // 7. Pillars (Stone & Bronze Mirror)
      for (let i = 0; i < state.pillars.length; i++) {
        this._drawPillar(ctx, state.pillars[i], time);
      }

      // 8. Dash afterimages & Player
      if (state.player) {
        this._drawPlayer(ctx, state.player, time);
      }

      // 9. Ember Thread (Sợi Bấc Lửa) base pass
      if (state.player && state.lantern && state.lantern.state !== 'held') {
        this._drawEmberThread(ctx, state, false);
      }

      // 10. Lantern
      if (state.lantern) {
        this._drawLantern(ctx, state.lantern, state.oil, time);
      }

      // 11. Real-time 2D Shadow & Light Map compositing
      this._buildLightMap(state);
      ctx.drawImage(this.lightMapCanvas, 0, 0);

      // 12. Over-darkness luminous elements (readable crisp targets & juicy FX)
      this._drawOverDarkness(ctx, state, time);

      // 13. Dawn golden wash on victory
      if (state.dawnProgress > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 224, 145, ${(state.dawnProgress * 0.24).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawOnboardingFloor(ctx, state) {
      const ob = state.onboarding;
      if (ob.hasThrown && ob.hasExposed && ob.hasSliced) return;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';

      const steps = [
        { done: ob.hasThrown, text: '1. Nhấn Chuột / Space: NÉM ĐÈN vòng sau trụ đá' },
        { done: ob.hasExposed, text: '2. Ánh sáng hắt vào Ma Đói → Hiện ấn LỘ BÓNG' },
        { done: ob.hasSliced, text: '3. Nhấn Chuột / Space: GIẬT SỢI BẤC để cắt bóng!' },
      ];

      const boxW = 470;
      const boxH = 82;
      const bx = (this.w - boxW) * 0.5;
      const by = 52;
      ctx.fillStyle = 'rgba(14, 18, 30, 0.80)';
      ctx.strokeStyle = 'rgba(245, 184, 65, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 10);
      else ctx.rect(bx, by, boxW, boxH);
      ctx.fill();
      ctx.stroke();

      const yBase = by + 18;
      for (let i = 0; i < steps.length; i++) {
        const s = steps[i];
        const isCurrent = !s.done && (i === 0 || steps[i - 1].done);
        ctx.fillStyle = s.done
          ? '#65D9C7'
          : isCurrent
          ? '#FFF1C1'
          : 'rgba(243, 231, 206, 0.6)';
        ctx.fillText(s.done ? '✓ ' + s.text : s.text, this.w * 0.5, yBase + i * 23);
      }
      ctx.restore();
    }

    _buildLightMap(state) {
      const lm = this.lightMapCtx;
      const sl = this.singleLightCtx;
      const w = this.w;
      const h = this.h;

      const darknessAlpha = Math.max(0.06, 0.89 * (1 - state.dawnProgress * 0.92));

      lm.globalCompositeOperation = 'source-over';
      lm.clearRect(0, 0, w, h);
      lm.fillStyle = `rgba(12, 16, 28, ${darknessAlpha.toFixed(3)})`;
      lm.fillRect(0, 0, w, h);

      const lights = state.lights || [];
      const pillars = state.pillars || [];

      for (let i = 0; i < lights.length; i++) {
        const light = lights[i];
        if (light.radius <= 1) continue;

        sl.globalCompositeOperation = 'source-over';
        sl.clearRect(0, 0, w, h);

        const grad = sl.createRadialGradient(light.x, light.y, light.radius * 0.14, light.x, light.y, light.radius);
        const alpha = light.intensity !== undefined ? light.intensity : 1;
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(0.62, `rgba(255, 255, 255, ${(alpha * 0.88).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        sl.fillStyle = grad;
        sl.beginPath();
        sl.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
        sl.fill();

        // Carve hard real-time shadows from each pillar
        sl.globalCompositeOperation = 'destination-out';
        sl.fillStyle = 'rgba(0, 0, 0, 1)';
        for (let pIdx = 0; pIdx < pillars.length; pIdx++) {
          const p = pillars[pIdx];
          if (light.ignorePillarId && p.id === light.ignorePillarId) continue;
          const quad = Geo.computeShadowQuad(light.x, light.y, p, 1800);
          if (!quad) continue;
          sl.beginPath();
          sl.moveTo(quad[0], quad[1]);
          sl.lineTo(quad[2], quad[3]);
          sl.lineTo(quad[4], quad[5]);
          sl.lineTo(quad[6], quad[7]);
          sl.closePath();
          sl.fill();
        }

        // Subtract carved light from darkness map
        lm.globalCompositeOperation = 'destination-out';
        lm.drawImage(this.singleLightCanvas, 0, 0);
      }

      // Soft ambient visibility halo immediately around player so player never loses themselves
      if (state.player && state.lantern && state.lantern.state !== 'held') {
        lm.globalCompositeOperation = 'destination-out';
        const pg = lm.createRadialGradient(state.player.x, state.player.y, 12, state.player.x, state.player.y, 82);
        pg.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
        pg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        lm.fillStyle = pg;
        lm.beginPath();
        lm.arc(state.player.x, state.player.y, 82, 0, Math.PI * 2);
        lm.fill();
      }

      lm.globalCompositeOperation = 'source-over';
      sl.globalCompositeOperation = 'source-over';
    }

    _drawPillar(ctx, p, time) {
      ctx.save();
      ctx.translate(p.x, p.y);

      // Soft ground drop shadow
      ctx.fillStyle = 'rgba(27, 26, 34, 0.16)';
      ctx.beginPath();
      ctx.arc(4, 6, p.r + 3, 0, Math.PI * 2);
      ctx.fill();

      if (p.type === 'mirror') {
        const lit = p.litActive;
        const grad = ctx.createRadialGradient(-8, -8, 4, 0, 0, p.r);
        grad.addColorStop(0, lit ? '#FFF4C8' : '#EED191');
        grad.addColorStop(0.65, lit ? '#E2A33E' : '#B78132');
        grad.addColorStop(1, '#5D4018');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = lit ? PALETTE.warmFlame : PALETTE.ink;
        ctx.lineWidth = lit ? 3 : 2.2;
        ctx.stroke();

        // Concentric bronze mirror ring
        ctx.strokeStyle = lit ? 'rgba(255, 241, 193, 0.9)' : 'rgba(27, 26, 34, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.62, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating rune notches when ignited
        const rot = time * (lit ? 1.4 : 0.25);
        for (let k = 0; k < 4; k++) {
          const a = rot + (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * p.r * 0.38, Math.sin(a) * p.r * 0.38);
          ctx.lineTo(Math.cos(a) * p.r * 0.8, Math.sin(a) * p.r * 0.8);
          ctx.stroke();
        }
      } else {
        // Ink-carved stone pillar
        const grad = ctx.createRadialGradient(-10, -10, 6, 0, 0, p.r);
        grad.addColorStop(0, '#625D64');
        grad.addColorStop(0.75, '#34313B');
        grad.addColorStop(1, '#1A1920');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Lotus carving in center
        ctx.strokeStyle = 'rgba(243, 231, 206, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.54, 0, Math.PI * 2);
        ctx.stroke();

        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * p.r * 0.34, Math.sin(a) * p.r * 0.34, p.r * 0.14, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _drawLotus(ctx, lotus, time) {
      ctx.save();
      ctx.translate(lotus.x, lotus.y);
      const bob = Math.sin(time * 3 + lotus.phase) * 2.5;
      ctx.translate(0, bob);

      // Water ripple
      const rippleR = 22 + ((time * 18 + lotus.phase * 8) % 14);
      ctx.strokeStyle = `rgba(56, 163, 148, ${(0.55 - ((rippleR - 22) / 14) * 0.45).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
      ctx.stroke();

      // Petals
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + time * 0.35;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? PALETTE.jadeLotus : PALETTE.jadeBright;
        ctx.beginPath();
        ctx.ellipse(9, 0, 9, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }

      // Oil flame center
      ctx.fillStyle = PALETTE.warmFlame;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawEnemy(ctx, e, time, overDarkness) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const pulse = 1 + Math.sin(time * 7 + e.id) * 0.08;

      if (!overDarkness) {
        if (e.lit) {
          // Lộ Bóng (Exposed): solid bold silhouette + rotating reticle
          ctx.fillStyle = e.type === 'den_ta' ? '#2A1828' : e.type === 'bong_nap' ? '#1E2332' : '#1B1A22';
          ctx.beginPath();
          this._enemyShapePath(ctx, e, time);
          ctx.fill();

          ctx.strokeStyle = PALETTE.vermilionBright;
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else {
          // Ẩn Bóng (Hidden): translucent smoky ink + dashed border + closed eye crescent
          ctx.fillStyle = 'rgba(27, 26, 34, 0.56)';
          ctx.beginPath();
          this._enemyShapePath(ctx, e, time);
          ctx.fill();

          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(243, 231, 206, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);

          // Closed eye arc (dual channel: distinct from exposed diamond)
          ctx.strokeStyle = 'rgba(243, 231, 206, 0.72)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 1, 6, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      } else {
        // Over-darkness pass
        if (e.lit) {
          // Vermilion core diamond
          ctx.save();
          ctx.rotate(time * 2.2);
          ctx.fillStyle = PALETTE.vermilionBright;
          ctx.strokeStyle = PALETTE.warmFlame;
          ctx.lineWidth = 1.6;
          const s = 6.5 * pulse;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Rotating lock reticle
          ctx.save();
          ctx.rotate(-time * 1.8);
          ctx.strokeStyle = e.marked ? '#FFF1C1' : PALETTE.vermilionBright;
          ctx.lineWidth = e.marked ? 2.6 : 1.6;
          const rr = e.r + (e.marked ? 8 * pulse : 5);
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2;
            ctx.beginPath();
            ctx.arc(0, 0, rr, a - 0.35, a + 0.35);
            ctx.stroke();
          }
          ctx.restore();

          if (e.marked) {
            // Marked by Ember Thread: unmistakable outer ring
            ctx.strokeStyle = 'rgba(255, 117, 90, 0.9)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, e.r + 12, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (e.type === 'den_ta') {
          // Faint ominous violet glint on Đèn Tà even in shadows so player reads danger
          ctx.fillStyle = 'rgba(180, 120, 255, 0.55)';
          ctx.beginPath();
          ctx.arc(-4, -2, 2.2, 0, Math.PI * 2);
          ctx.arc(4, -2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _enemyShapePath(ctx, e, time) {
      const r = e.r;
      if (e.type === 'ma_doi') {
        // Jagged ink sprite
        const pts = 8;
        for (let i = 0; i < pts; i++) {
          const a = (i / pts) * Math.PI * 2 + time * 0.9;
          const rr = i % 2 === 0 ? r * 1.06 : r * 0.78;
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (e.type === 'bong_nap') {
        // Horned crescent shadow stalker
        ctx.arc(0, 0, r, 0.35, Math.PI * 2 - 0.35);
        ctx.lineTo(r * 0.35, 0);
        ctx.closePath();
      } else {
        // Đèn Tà: sharp diamond-lantern snuffer
        ctx.moveTo(0, -r * 1.18);
        ctx.lineTo(r * 0.95, 0);
        ctx.lineTo(0, r * 1.18);
        ctx.lineTo(-r * 0.95, 0);
        ctx.closePath();
      }
    }

    _drawBossFloorRings(ctx, boss, time) {
      if (!boss.shockwaves) return;
      ctx.save();
      for (let i = 0; i < boss.shockwaves.length; i++) {
        const sw = boss.shockwaves[i];
        if (sw.telegraph > 0) {
          const p = 1 - sw.telegraph / sw.telegraphMax;
          ctx.strokeStyle = `rgba(201, 56, 39, ${(0.25 + p * 0.55).toFixed(2)})`;
          ctx.lineWidth = 2 + p * 2;
          ctx.setLineDash([10, 8]);
          ctx.beginPath();
          ctx.arc(boss.x, boss.y, 68 + p * 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = 'rgba(201, 56, 39, 0.85)';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(boss.x, boss.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(27, 26, 34, 0.9)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(boss.x, boss.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawBoss(ctx, boss, time) {
      ctx.save();
      // Root tethers from tree to each Hạt Chu Sa
      for (let i = 0; i < boss.roots.length; i++) {
        const root = boss.roots[i];
        if (!root.alive) continue;
        ctx.strokeStyle = root.lit ? 'rgba(233, 77, 56, 0.72)' : 'rgba(27, 26, 34, 0.48)';
        ctx.lineWidth = root.lit ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(boss.x, boss.y);
        const mx = (boss.x + root.x) * 0.5 + Math.sin(time * 2 + i) * 16;
        const my = (boss.y + root.y) * 0.5 + Math.cos(time * 2 + i) * 16;
        ctx.quadraticCurveTo(mx, my, root.x, root.y);
        ctx.stroke();

        // Draw Hạt Chu Sa (Shadow Root node)
        ctx.save();
        ctx.translate(root.x, root.y);
        ctx.fillStyle = root.lit ? '#2B161A' : 'rgba(27, 26, 34, 0.72)';
        ctx.beginPath();
        ctx.arc(0, 0, root.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = root.lit ? PALETTE.vermilionBright : 'rgba(243, 231, 206, 0.45)';
        ctx.lineWidth = root.lit ? 2.8 : 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Main Banyan Shadow Tree trunk in center
      ctx.translate(boss.x, boss.y);
      ctx.fillStyle = '#14131B';
      ctx.beginPath();
      ctx.arc(0, 0, boss.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = boss.hitFlash > 0 ? PALETTE.warmFlame : PALETTE.vermilion;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Rotating shadow-leaf canopy arcs
      for (let k = 0; k < 4; k++) {
        const a = time * (0.7 + boss.phase * 0.25) + (k * Math.PI) / 2;
        ctx.strokeStyle = 'rgba(27, 26, 34, 0.82)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, 0, boss.r + 12, a, a + 0.85);
        ctx.stroke();
      }

      // Phase core petals
      for (let p = 0; p < 3; p++) {
        const alive = p < 4 - boss.phase;
        const a = -Math.PI / 2 + (p * Math.PI * 2) / 3;
        ctx.fillStyle = alive ? PALETTE.vermilionBright : 'rgba(243, 231, 206, 0.18)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 16, Math.sin(a) * 16, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, p, time) {
      ctx.save();

      // Dash ink afterimages
      for (let i = 0; i < p.afterimages.length; i++) {
        const af = p.afterimages[i];
        ctx.fillStyle = `rgba(27, 26, 34, ${(af.alpha * 0.36).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(af.x, af.y, p.r * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      if (p.invuln > 0 && Math.floor(time * 18) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      ctx.translate(p.x, p.y);

      // Subtle aim arrow when holding lantern
      ctx.save();
      ctx.rotate(p.aimAngle);
      ctx.fillStyle = 'rgba(201, 56, 39, 0.72)';
      ctx.beginPath();
      ctx.moveTo(p.r + 14, 0);
      ctx.lineTo(p.r + 5, -5);
      ctx.lineTo(p.r + 5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Cloak & vermilion sash
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = PALETTE.vermilionBright;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Stylized Vietnamese conical hat (Nón Lá) silhouette from top-down
      ctx.fillStyle = '#E6CE9E';
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Nón lá apex dot
      ctx.fillStyle = PALETTE.vermilion;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawEmberThread(ctx, state, overDarkness) {
      const p = state.player;
      const l = state.lantern;
      const hasTargets = state.threadTargetCount > 0;
      const isRecalling = l.state === 'recalling';

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(l.x, l.y);

      if (!overDarkness) {
        ctx.strokeStyle = isRecalling ? PALETTE.vermilionBright : 'rgba(245, 184, 65, 0.7)';
        ctx.lineWidth = isRecalling ? 5 : 2.6;
        ctx.stroke();
      } else {
        ctx.strokeStyle = isRecalling
          ? '#FFF1C1'
          : hasTargets
          ? PALETTE.vermilionBright
          : 'rgba(245, 184, 65, 0.9)';
        ctx.lineWidth = isRecalling ? 4.2 : hasTargets ? 3.5 : 2;
        if (!isRecalling && !hasTargets) {
          ctx.setLineDash([7, 6]);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Multi-target preview badge at midpoint of Ember Thread
        if (hasTargets && !isRecalling) {
          const mx = (p.x + l.x) * 0.5;
          const my = (p.y + l.y) * 0.5;
          ctx.fillStyle = PALETTE.vermilion;
          ctx.beginPath();
          ctx.arc(mx, my, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = PALETTE.warmFlame;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.fillStyle = '#FFF7E8';
          ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`×${state.threadTargetCount}`, mx, my + 0.5);
        }
      }
      ctx.restore();
    }

    _drawLantern(ctx, l, oil, time) {
      ctx.save();
      ctx.translate(l.x, l.y);

      const flicker = 1 + Math.sin(time * 17) * 0.06;
      const r = TUNING.LANTERN_RADIUS;

      // Radial oil ring around the lantern itself (subtle diegetic gauge)
      const oilFrac = Geo.clamp(oil / TUNING.MAX_OIL, 0, 1);
      ctx.strokeStyle = 'rgba(27, 26, 34, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = oilFrac < 0.25 ? PALETTE.vermilionBright : PALETTE.lampAmber;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * oilFrac);
      ctx.stroke();

      // Hexagonal paper lantern body
      ctx.fillStyle = l.state === 'recalling' ? PALETTE.vermilionBright : PALETTE.lampAmber;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + l.spin;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Warm flame core
      ctx.fillStyle = PALETTE.warmFlame;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48 * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawOverDarkness(ctx, state, time) {
      // Warm additive halo around active lights
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lights = state.lights || [];
      for (let i = 0; i < lights.length; i++) {
        const light = lights[i];
        const g = ctx.createRadialGradient(light.x, light.y, 4, light.x, light.y, light.radius * 0.55);
        g.addColorStop(0, light.isMirror ? 'rgba(255, 225, 148, 0.24)' : 'rgba(245, 184, 65, 0.22)');
        g.addColorStop(1, 'rgba(245, 184, 65, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(light.x, light.y, light.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Draw exposed enemy cores & Đèn Tà glints over darkness
      for (let i = 0; i < state.enemies.length; i++) {
        this._drawEnemy(ctx, state.enemies[i], time, true);
      }

      // Draw lit boss roots cores over darkness
      if (state.boss && state.boss.active) {
        for (let i = 0; i < state.boss.roots.length; i++) {
          const root = state.boss.roots[i];
          if (!root.alive || !root.lit) continue;
          ctx.save();
          ctx.translate(root.x, root.y);
          ctx.rotate(time * 2.5);
          ctx.fillStyle = PALETTE.vermilionBright;
          ctx.strokeStyle = PALETTE.warmFlame;
          ctx.lineWidth = 2;
          const s = 9;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Ember Thread over darkness
      if (state.player && state.lantern && state.lantern.state !== 'held') {
        this._drawEmberThread(ctx, state, true);
      }

      // Calligraphic slash arcs
      for (let i = 0; i < state.slashes.length; i++) {
        const s = state.slashes[i];
        const alpha = Geo.clamp(s.life / s.maxLife, 0, 1);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 241, 193, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 6 * alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(233, 77, 56, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 11 * alpha;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (let i = 0; i < state.particles.length; i++) {
        const pt = state.particles[i];
        const alpha = Geo.clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating Vietnamese woodblock combo seals & notifications
      for (let i = 0; i < state.popups.length; i++) {
        const pop = state.popups[i];
        const alpha = Geo.clamp(pop.life / Math.min(0.35, pop.maxLife), 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pop.x, pop.y);
        ctx.font = pop.big
          ? '700 22px Cambria, Georgia, "Times New Roman", serif'
          : '700 15px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (pop.seal) {
          const metrics = ctx.measureText(pop.text);
          const pw = metrics.width + 22;
          const ph = 32;
          ctx.fillStyle = 'rgba(201, 56, 39, 0.94)';
          ctx.strokeStyle = '#FFF1C1';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 6) : ctx.rect(-pw / 2, -ph / 2, pw, ph);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFF7E8';
          ctx.fillText(pop.text, 0, 1);
        } else {
          ctx.fillStyle = '#1B1A22';
          ctx.fillText(pop.text, 1, 1);
          ctx.fillStyle = pop.color || '#FFF1C1';
          ctx.fillText(pop.text, 0, 0);
        }
        ctx.restore();
      }

      // Low-oil grace warning border pulse
      if (state.phase === 'playing' && state.oil <= 0 && state.lowOilGrace > 0) {
        const pulse = 0.25 + Math.abs(Math.sin(time * 9)) * 0.35;
        ctx.save();
        ctx.strokeStyle = `rgba(233, 77, 56, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, this.w - 10, this.h - 10);
        ctx.restore();
      }

      // Canh 1 onboarding guide rendered crisply over darkness
      if (state.mode === 'story' && state.canhIndex === 0 && state.phase === 'playing') {
        this._drawOnboardingFloor(ctx, state);
      }
    }
  }

  DCB.Renderer = Renderer;
})(window);

(function (global) {
  'use strict';
  const DCB = (global.DCB = global.DCB || {});
  const { PALETTE, TUNING, CANHS, ENDLESS_ARENA, ENEMY_TYPES, getComboSeal, getRankTitle } = DCB.Config;
  const Geo = DCB.Geo;
  const Audio = DCB.Audio;

  class Game {
    constructor() {
      this.w = TUNING.WORLD_W;
      this.h = TUNING.WORLD_H;
      this.margin = TUNING.ARENA_MARGIN;

      this.phase = 'title'; // 'title' | 'playing' | 'paused' | 'victory' | 'gameover'
      this.mode = 'story'; // 'story' | 'endless'
      this.reducedMotion = false;

      try {
        const rmMedia = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const rmSaved = global.localStorage && global.localStorage.getItem('dcb_reduced_motion');
        this.reducedMotion = rmSaved !== null ? rmSaved === '1' : Boolean(rmMedia);
      } catch (_) {
        this.reducedMotion = false;
      }

      this.bestStory = this._readInt('dcb_best_story', 0);
      this.bestEndless = this._readInt('dcb_best_endless', 0);
      this.bestCombo = this._readInt('dcb_best_combo', 0);

      this.time = 0;
      this.runTime = 0;
      this.hitstop = 0;
      this.shakeTimer = 0;
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this.dawnProgress = 0;

      this.nextId = 1;
      this.pillars = [];
      this.enemies = [];
      this.lotuses = [];
      this.particles = [];
      this.slashes = [];
      this.popups = [];
      this.lights = [];
      this.boss = null;

      this.onboarding = {
        hasThrown: false,
        hasExposed: false,
        hasSliced: false,
      };

      this._setupTitleScene();
    }

    _readInt(key, fallback) {
      try {
        const raw = global.localStorage && global.localStorage.getItem(key);
        const n = raw ? parseInt(raw, 10) : NaN;
        return Number.isFinite(n) ? n : fallback;
      } catch (_) {
        return fallback;
      }
    }

    _writeInt(key, val) {
      try {
        if (global.localStorage) {
          global.localStorage.setItem(key, String(Math.floor(val)));
        }
      } catch (_) {}
    }

    setReducedMotion(flag) {
      this.reducedMotion = Boolean(flag);
      this._writeInt('dcb_reduced_motion', this.reducedMotion ? 1 : 0);
      if (this.reducedMotion) {
        this.hitstop = 0;
        this.shakeTimer = 0;
        this.shakeX = 0;
        this.shakeY = 0;
      }
      return this.reducedMotion;
    }

    _setupTitleScene() {
      this.phase = 'title';
      this.canhIndex = 0;
      this.waveIndex = 0;
      this.pillars = CANHS[1].pillars.map((p) => ({ ...p, litActive: false }));
      this.enemies = [];
      this.lotuses = [];
      this.particles = [];
      this.slashes = [];
      this.popups = [];
      this.boss = null;
      this.dawnProgress = 0;
      this.oil = TUNING.MAX_OIL;
      this.hp = TUNING.MAX_HP;
      this.score = 0;
      this.maxComboRun = 0;
      this.killsTotal = 0;
      this.threadTargetCount = 0;
      this.player = {
        x: this.w * 0.5,
        y: this.h * 0.5,
        r: TUNING.PLAYER_RADIUS,
        aimAngle: 0,
        dashTimer: 0,
        dashCd: 0,
        dashVx: 0,
        dashVy: 0,
        invuln: 0,
        afterimages: [],
      };
      this.lantern = {
        x: this.w * 0.5,
        y: this.h * 0.5,
        vx: 0,
        vy: 0,
        state: 'anchored',
        flightTime: 0,
        spin: 0,
        recallHits: 0,
      };
      this._recomputeLights();
    }

    startNewRun(mode) {
      this.mode = mode === 'endless' ? 'endless' : 'story';
      this.phase = 'playing';
      this.runTime = 0;
      this.hitstop = 0;
      this.shakeTimer = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this.dawnProgress = 0;

      this.hp = TUNING.MAX_HP;
      this.oil = TUNING.MAX_OIL;
      this.lowOilGrace = TUNING.LOW_OIL_GRACE;
      this.flareTimer = 0;
      this.score = 0;
      this.maxComboRun = 0;
      this.killsTotal = 0;
      this.failReason = '';
      this.threadTargetCount = 0;

      this.particles = [];
      this.slashes = [];
      this.popups = [];
      this.lotuses = [];

      this.onboarding = {
        hasThrown: false,
        hasExposed: false,
        hasSliced: false,
      };

      this.player = {
        x: this.w * 0.5,
        y: this.h * 0.74,
        r: TUNING.PLAYER_RADIUS,
        aimAngle: -Math.PI / 2,
        dashTimer: 0,
        dashCd: 0,
        dashVx: 0,
        dashVy: 0,
        invuln: 0,
        afterimages: [],
      };

      this.lantern = {
        x: this.player.x,
        y: this.player.y,
        vx: 0,
        vy: 0,
        state: 'held',
        flightTime: 0,
        spin: 0,
        recallHits: 0,
      };

      if (this.mode === 'story') {
        this.canhIndex = 0;
        this._loadCanh(0);
      } else {
        this.canhIndex = 0;
        this.endlessWave = 1;
        this.endlessTimer = 0.6;
        this.pillars = ENDLESS_ARENA.pillars.map((p) => ({ ...p, litActive: false }));
        this.enemies = [];
        this.boss = null;
        this.lotusTimer = ENDLESS_ARENA.lotusInterval;
        this.canhClearBanner = 0;
        this._addPopup(this.w * 0.5, 165, 'ĐÊM VÔ TẬN BẮT ĐẦU', '#FFF1C1', true, true);
        Audio.playCanhStart();
      }
      this._recomputeLights();
    }

    _loadCanh(idx) {
      const cfg = CANHS[idx];
      this.canhIndex = idx;
      this.pillars = cfg.pillars.map((p) => ({ ...p, litActive: false }));
      this.enemies = [];
      this.lotuses = [];
      this.boss = null;
      this.waveIndex = 0;
      this.waveDelayTimer = cfg.waves.length > 0 ? cfg.waves[0].delay : 0;
      this.lotusTimer = cfg.lotusInterval;
      this.canhClearBanner = 0;

      // Return lantern cleanly to player when a new Canh begins
      this.lantern.state = 'held';
      this.lantern.x = this.player.x;
      this.lantern.y = this.player.y;
      Geo.resolveArenaAndPillars(this.player, this.player.r, this.pillars, this.w, this.h, this.margin);

      if (cfg.isBoss) {
        this._initBoss();
      }

      this._addPopup(this.w * 0.5, 165, cfg.name, '#FFF1C1', true, true);
      Audio.playCanhStart();
    }

    _initBoss() {
      this.boss = {
        active: true,
        x: this.w * 0.5,
        y: this.h * 0.5,
        r: 46,
        phase: 1,
        hitFlash: 0,
        shockwaveTimer: 4.2,
        shockwaves: [],
        roots: [],
      };
      this._spawnBossRoots(1);
    }

    _spawnBossRoots(phase) {
      if (!this.boss) return;
      const count = phase + 1; // 2, 3, 4 roots across phases
      const candidates = [
        { x: 245, y: 150 },
        { x: 875, y: 150 },
        { x: 245, y: 530 },
        { x: 875, y: 530 },
      ];
      this.boss.roots = [];
      for (let i = 0; i < count; i++) {
        const pos = candidates[i % candidates.length];
        this.boss.roots.push({
          id: this.nextId++,
          x: pos.x,
          y: pos.y,
          r: 20,
          alive: true,
          lit: false,
          marked: false,
        });
      }
      // Also summon helper shadows in phase 2 and 3
      if (phase >= 2) {
        this._spawnEnemy('ma_doi');
        this._spawnEnemy('bong_nap');
      }
      if (phase >= 3) {
        this._spawnEnemy('den_ta');
      }
    }

    _spawnEnemy(typeKey) {
      const spec = ENEMY_TYPES[typeKey] || ENEMY_TYPES.ma_doi;
      let sx = 0;
      let sy = 0;
      for (let tries = 0; tries < 14; tries++) {
        const edge = Math.floor(Math.random() * 4);
        if (edge === 0) {
          sx = this.margin + 24 + Math.random() * (this.w - (this.margin + 24) * 2);
          sy = this.margin + 20;
        } else if (edge === 1) {
          sx = this.w - this.margin - 20;
          sy = this.margin + 24 + Math.random() * (this.h - (this.margin + 24) * 2);
        } else if (edge === 2) {
          sx = this.margin + 24 + Math.random() * (this.w - (this.margin + 24) * 2);
          sy = this.h - this.margin - 20;
        } else {
          sx = this.margin + 20;
          sy = this.margin + 24 + Math.random() * (this.h - (this.margin + 24) * 2);
        }
        if (Geo.dist(sx, sy, this.player.x, this.player.y) > 210) break;
      }

      const e = {
        id: this.nextId++,
        type: typeKey,
        x: sx,
        y: sy,
        r: spec.radius,
        lit: false,
        marked: false,
        score: spec.score,
        speedLit: spec.speedLit,
        speedDark: spec.speedDark,
        strafeSeed: Math.random() * Math.PI * 2,
      };
      Geo.resolveArenaAndPillars(e, e.r, this.pillars, this.w, this.h, this.margin);
      this.enemies.push(e);
    }

    _spawnLotus() {
      if (this.lotuses.length >= 2) return;
      for (let tries = 0; tries < 12; tries++) {
        const lx = this.margin + 75 + Math.random() * (this.w - (this.margin + 75) * 2);
        const ly = this.margin + 75 + Math.random() * (this.h - (this.margin + 75) * 2);
        let clear = Geo.dist(lx, ly, this.player.x, this.player.y) > 120;
        for (let i = 0; i < this.pillars.length; i++) {
          if (Geo.dist(lx, ly, this.pillars[i].x, this.pillars[i].y) < this.pillars[i].r + 42) {
            clear = false;
            break;
          }
        }
        if (this.boss && Geo.dist(lx, ly, this.boss.x, this.boss.y) < this.boss.r + 65) {
          clear = false;
        }
        if (clear) {
          this.lotuses.push({
            id: this.nextId++,
            x: lx,
            y: ly,
            r: 20,
            phase: Math.random() * Math.PI * 2,
          });
          return;
        }
      }
    }

    togglePause() {
      if (this.phase === 'playing') {
        this.phase = 'paused';
      } else if (this.phase === 'paused') {
        this.phase = 'playing';
      }
    }

    triggerPrimaryAction(aimWorldX, aimWorldY) {
      if (this.phase !== 'playing') return;
      Audio.ensureContext();

      if (typeof aimWorldX === 'number' && typeof aimWorldY === 'number') {
        this.player.aimAngle = Math.atan2(aimWorldY - this.player.y, aimWorldX - this.player.x);
      }

      if (this.lantern.state === 'held') {
        this._throwLantern(aimWorldX, aimWorldY);
      } else if (this.lantern.state === 'anchored' || (this.lantern.state === 'flying' && this.lantern.flightTime > 0.09)) {
        this._recallLantern();
      }
    }

    triggerSecondaryAction(moveX, moveY) {
      if (this.phase !== 'playing') return;
      Audio.ensureContext();
      if (this.lantern.state === 'anchored' || (this.lantern.state === 'flying' && this.lantern.flightTime > 0.09)) {
        this._recallLantern();
      } else {
        this.triggerDash(moveX, moveY);
      }
    }

    triggerDash(moveX, moveY) {
      if (this.phase !== 'playing') return;
      const p = this.player;
      if (p.dashTimer > 0 || p.dashCd > 0) return;
      Audio.ensureContext();

      let dx = moveX || 0;
      let dy = moveY || 0;
      if (Math.hypot(dx, dy) < 0.1) {
        dx = Math.cos(p.aimAngle);
        dy = Math.sin(p.aimAngle);
      }
      const norm = Geo.normalize(dx, dy);
      p.dashVx = norm.x * TUNING.DASH_SPEED;
      p.dashVy = norm.y * TUNING.DASH_SPEED;
      p.dashTimer = TUNING.DASH_DURATION;
      p.dashCd = TUNING.DASH_COOLDOWN;
      p.invuln = Math.max(p.invuln, TUNING.DASH_DURATION + 0.04);
      Audio.playDash();
    }

    _throwLantern(aimWorldX, aimWorldY) {
      const p = this.player;
      const l = this.lantern;
      let dirX = Math.cos(p.aimAngle);
      let dirY = Math.sin(p.aimAngle);

      if (typeof aimWorldX === 'number' && typeof aimWorldY === 'number') {
        const d = Geo.normalize(aimWorldX - p.x, aimWorldY - p.y);
        if (d.len > 6) {
          dirX = d.x;
          dirY = d.y;
          p.aimAngle = Math.atan2(dirY, dirX);
        }
      }

      l.x = p.x + dirX * 12;
      l.y = p.y + dirY * 12;
      l.vx = dirX * TUNING.THROW_SPEED;
      l.vy = dirY * TUNING.THROW_SPEED;
      l.state = 'flying';
      l.flightTime = 0;
      l.recallHits = 0;
      this.onboarding.hasThrown = true;
      Audio.playThrow();
      this._spawnParticles(l.x, l.y, 7, PALETTE.lampAmber, 140);
    }

    _recallLantern() {
      const l = this.lantern;
      if (l.state === 'held' || l.state === 'recalling') return;
      l.state = 'recalling';
      l.recallHits = 0;
      Audio.playRecall();

      // Immediate Ember Thread sweep check across all exposed/marked targets
      this._sweepThreadAndCorridor(this.player.x, this.player.y, l.x, l.y, true);
    }

    _sweepThreadAndCorridor(x1, y1, x2, y2, includeMarked) {
      const pad = TUNING.THREAD_SLICE_PAD;
      const toKillEnemies = [];
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.lit) continue;
        const hitLine = Geo.pointToSegmentDistSq(e.x, e.y, x1, y1, x2, y2) <= (e.r + pad) * (e.r + pad);
        if (hitLine || (includeMarked && e.marked)) {
          toKillEnemies.push(e);
        }
      }

      const toCollectLotuses = [];
      for (let i = 0; i < this.lotuses.length; i++) {
        const lt = this.lotuses[i];
        if (Geo.pointToSegmentDistSq(lt.x, lt.y, x1, y1, x2, y2) <= (lt.r + pad) * (lt.r + pad)) {
          toCollectLotuses.push(lt);
        }
      }

      const toBreakRoots = [];
      if (this.boss && this.boss.active) {
        for (let i = 0; i < this.boss.roots.length; i++) {
          const root = this.boss.roots[i];
          if (!root.alive || !root.lit) continue;
          const hitLine = Geo.pointToSegmentDistSq(root.x, root.y, x1, y1, x2, y2) <= (root.r + pad) * (root.r + pad);
          if (hitLine || (includeMarked && root.marked)) {
            toBreakRoots.push(root);
          }
        }
      }

      for (let i = 0; i < toCollectLotuses.length; i++) {
        this._collectLotus(toCollectLotuses[i]);
      }

      const totalSliced = toKillEnemies.length + toBreakRoots.length;
      if (totalSliced > 0) {
        this._executeSliceBatch(toKillEnemies, toBreakRoots);
      }
    }

    _collectLotus(lotus) {
      this.lotuses = this.lotuses.filter((x) => x.id !== lotus.id);
      this.oil = Math.min(TUNING.MAX_OIL, this.oil + TUNING.LOTUS_OIL);
      this.lowOilGrace = TUNING.LOW_OIL_GRACE;
      this.score += 120;
      this._spawnParticles(lotus.x, lotus.y, 16, PALETTE.jadeBright, 210);
      this._addPopup(lotus.x, lotus.y - 16, `+${TUNING.LOTUS_OIL} DẦU HOA ĐĂNG`, PALETTE.jadeBright, false, false);
      Audio.playLotus();
    }

    _executeSliceBatch(enemiesToKill, rootsToBreak) {
      const count = enemiesToKill.length + rootsToBreak.length;
      this.lantern.recallHits += count;
      const combo = Math.max(count, this.lantern.recallHits);

      this.onboarding.hasSliced = true;
      this.killsTotal += enemiesToKill.length;
      if (combo > this.maxComboRun) this.maxComboRun = combo;
      if (combo > this.bestCombo) {
        this.bestCombo = combo;
        this._writeInt('dcb_best_combo', this.bestCombo);
      }

      // Oil refill + score scaling
      const oilGain = count * TUNING.OIL_PER_SLICE + (combo > 1 ? (combo - 1) * TUNING.OIL_COMBO_BONUS : 0);
      this.oil = Math.min(TUNING.MAX_OIL, this.oil + oilGain);
      this.lowOilGrace = TUNING.LOW_OIL_GRACE;

      let baseSum = 0;
      for (let i = 0; i < enemiesToKill.length; i++) {
        const e = enemiesToKill[i];
        baseSum += e.score;
        this._addSlash(e.x, e.y);
        this._spawnParticles(e.x, e.y, 14, PALETTE.vermilionBright, 260);
        this._spawnParticles(e.x, e.y, 8, PALETTE.ink, 170);
      }
      for (let i = 0; i < rootsToBreak.length; i++) {
        const r = rootsToBreak[i];
        r.alive = false;
        baseSum += 260;
        this._addSlash(r.x, r.y);
        this._spawnParticles(r.x, r.y, 20, PALETTE.vermilionGlow, 280);
      }

      const gainedScore = baseSum * combo;
      this.score += gainedScore;

      // Remove killed enemies
      if (enemiesToKill.length > 0) {
        const killSet = new Set(enemiesToKill.map((e) => e.id));
        this.enemies = this.enemies.filter((e) => !killSet.has(e.id));
      }

      // Bùng Sáng flare on >=3 multi-slice
      if (combo >= 3) {
        this.flareTimer = TUNING.FLARE_DURATION;
      }

      // Popup seal
      const anchor = enemiesToKill[0] || rootsToBreak[0];
      const sealText = combo >= 2 ? `${getComboSeal(combo)} +${gainedScore}` : `+${gainedScore}`;
      this._addPopup(anchor.x, anchor.y - 22, sealText, '#FFF1C1', combo >= 2, combo >= 2);

      // Juicy hitstop & subtle shake (unless reduced motion)
      if (!this.reducedMotion) {
        this.hitstop = Math.min(0.068, 0.028 + combo * 0.01);
        this.shakeTimer = 0.16;
        this.shakeMag = Math.min(9, 3 + combo * 1.4);
      }

      Audio.playSlice(combo);

      // Check boss phase advancement
      if (this.boss && this.boss.active && rootsToBreak.length > 0) {
        this.boss.hitFlash = 0.35;
        const remaining = this.boss.roots.filter((r) => r.alive).length;
        if (remaining === 0) {
          if (this.boss.phase < 3) {
            this.boss.phase += 1;
            this._addPopup(
              this.boss.x,
              this.boss.y - 68,
              `BÓNG CỔ THỤ — TẦNG ${this.boss.phase}/3`,
              '#FFF1C1',
              true,
              true
            );
            Audio.playBossPhase();
            this._spawnBossRoots(this.boss.phase);
          } else {
            // Boss defeated -> Bình Minh Lên!
            this.boss.active = false;
            this.enemies = [];
            this._triggerVictory();
          }
        }
      }
    }

    _triggerVictory() {
      this.phase = 'victory';
      this.score += Math.round(this.oil * 10 + this.hp * 400);
      if (this.score > this.bestStory) {
        this.bestStory = this.score;
        this._writeInt('dcb_best_story', this.bestStory);
      }
      Audio.playVictory();
    }

    _triggerGameOver(reason) {
      this.phase = 'gameover';
      this.failReason = reason;
      if (this.mode === 'story' && this.score > this.bestStory) {
        this.bestStory = this.score;
        this._writeInt('dcb_best_story', this.bestStory);
      } else if (this.mode === 'endless' && this.score > this.bestEndless) {
        this.bestEndless = this.score;
        this._writeInt('dcb_best_endless', this.bestEndless);
      }
      Audio.playGameOver();
    }

    _addSlash(x, y) {
      const ang = (Math.random() - 0.5) * 1.3 - 0.55;
      const len = 34;
      this.slashes.push({
        x1: x - Math.cos(ang) * len,
        y1: y - Math.sin(ang) * len,
        x2: x + Math.cos(ang) * len,
        y2: y + Math.sin(ang) * len,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    _spawnParticles(x, y, count, color, speed) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= TUNING.MAX_PARTICLES) {
          this.particles.shift();
        }
        const a = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.75);
        const life = 0.28 + Math.random() * 0.36;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 2.5 + Math.random() * 3.5,
          color,
          life,
          maxLife: life,
        });
      }
    }

    _addPopup(x, y, text, color, big, seal) {
      this.popups.push({
        x: Geo.clamp(x, 120, this.w - 120),
        y: Geo.clamp(y, 65, this.h - 65),
        text,
        color,
        big: Boolean(big),
        seal: Boolean(seal),
        life: big ? 1.45 : 0.95,
        maxLife: big ? 1.45 : 0.95,
      });
    }

    update(dt, input) {
      this.time += dt;

      if (this.phase === 'title') {
        this._updateTitleDemo(dt);
        return;
      }

      if (this.phase === 'paused' || this.phase === 'gameover') {
        this._updateEffectsOnly(dt);
        return;
      }

      if (this.phase === 'victory') {
        this.dawnProgress = Math.min(1, this.dawnProgress + dt * 0.55);
        this._updateEffectsOnly(dt);
        this._recomputeLights();
        return;
      }

      // Hitstop pause for crisp impact
      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, this.hitstop - dt);
        this._updateShake(dt);
        return;
      }

      this.runTime += dt;
      if (this.flareTimer > 0) this.flareTimer = Math.max(0, this.flareTimer - dt);

      this._updatePlayer(dt, input);
      this._updateLantern(dt);
      this._recomputeLights();
      this._updateLitStates();
      this._updateOil(dt);
      this._updateLotuses(dt);
      this._updateBoss(dt);
      this._updateEnemies(dt);
      this._updateProgression(dt);
      this._updateEffectsOnly(dt);
      this._updateShake(dt);
    }

    _updateTitleDemo(dt) {
      // Gentle figure-8 lantern demo on title screen
      this.lantern.x = this.w * 0.5 + Math.cos(this.time * 0.7) * 280;
      this.lantern.y = this.h * 0.5 + Math.sin(this.time * 1.4) * 145;
      this.lantern.spin += dt * 1.4;
      this.player.x = this.w * 0.5;
      this.player.y = this.h * 0.5;
      this.player.aimAngle = Math.atan2(this.lantern.y - this.player.y, this.lantern.x - this.player.x);
      this._recomputeLights();
    }

    _updateShake(dt) {
      if (this.shakeTimer > 0 && !this.reducedMotion) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const strength = this.shakeMag * (this.shakeTimer / 0.16);
        this.shakeX = (Math.random() * 2 - 1) * strength;
        this.shakeY = (Math.random() * 2 - 1) * strength;
      } else {
        this.shakeX = 0;
        this.shakeY = 0;
      }
    }

    _updateEffectsOnly(dt) {
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 24 * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
    }

    _updatePlayer(dt, input) {
      const p = this.player;
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);

      if (input.hasPointer) {
        p.aimAngle = Math.atan2(input.pointerY - p.y, input.pointerX - p.x);
      } else if (Math.hypot(input.moveX, input.moveY) > 0.15) {
        p.aimAngle = Math.atan2(input.moveY, input.moveX);
      }

      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.x += p.dashVx * dt;
        p.y += p.dashVy * dt;
        if (Math.random() < 0.75) {
          p.afterimages.push({ x: p.x, y: p.y, alpha: 1 });
        }
      } else {
        const mLen = Math.hypot(input.moveX, input.moveY);
        if (mLen > 0.05) {
          const nx = input.moveX / Math.max(1, mLen);
          const ny = input.moveY / Math.max(1, mLen);
          p.x += nx * TUNING.PLAYER_SPEED * dt;
          p.y += ny * TUNING.PLAYER_SPEED * dt;
        }
      }

      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].alpha -= dt * 5.2;
        if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
      }

      Geo.resolveArenaAndPillars(p, p.r, this.pillars, this.w, this.h, this.margin);
      if (this.boss && this.boss.active) {
        Geo.resolveArenaAndPillars(p, p.r, [this.boss], this.w, this.h, this.margin);
      }
    }

    _updateLantern(dt) {
      const p = this.player;
      const l = this.lantern;
      l.spin += dt * (l.state === 'recalling' ? 11 : l.state === 'flying' ? 6 : 1.5);

      if (l.state === 'held') {
        l.x = p.x;
        l.y = p.y;
        return;
      }

      if (l.state === 'flying') {
        l.flightTime += dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;

        // Bounce off arena walls
        const minX = this.margin + TUNING.LANTERN_RADIUS;
        const maxX = this.w - this.margin - TUNING.LANTERN_RADIUS;
        const minY = this.margin + TUNING.LANTERN_RADIUS;
        const maxY = this.h - this.margin - TUNING.LANTERN_RADIUS;
        if (l.x < minX) {
          l.x = minX;
          l.vx = Math.abs(l.vx) * 0.72;
        } else if (l.x > maxX) {
          l.x = maxX;
          l.vx = -Math.abs(l.vx) * 0.72;
        }
        if (l.y < minY) {
          l.y = minY;
          l.vy = Math.abs(l.vy) * 0.72;
        } else if (l.y > maxY) {
          l.y = maxY;
          l.vy = -Math.abs(l.vy) * 0.72;
        }

        // Bounce cleanly off pillars
        for (let i = 0; i < this.pillars.length; i++) {
          const pl = this.pillars[i];
          const dx = l.x - pl.x;
          const dy = l.y - pl.y;
          const minD = pl.r + TUNING.LANTERN_RADIUS + 2;
          const d = Math.hypot(dx, dy);
          if (d < minD && d > 1e-4) {
            const nx = dx / d;
            const ny = dy / d;
            l.x = pl.x + nx * minD;
            l.y = pl.y + ny * minD;
            const dot = l.vx * nx + l.vy * ny;
            if (dot < 0) {
              l.vx = (l.vx - 2 * dot * nx) * 0.75;
              l.vy = (l.vy - 2 * dot * ny) * 0.75;
              this._spawnParticles(l.x, l.y, 5, PALETTE.lampAmber, 120);
            }
          }
        }

        // Friction + max tether clamp -> anchor smoothly
        l.vx *= Math.pow(0.08, dt);
        l.vy *= Math.pow(0.08, dt);

        const distToPlayer = Geo.dist(l.x, l.y, p.x, p.y);
        if (distToPlayer >= TUNING.MAX_TETHER) {
          const norm = Geo.normalize(l.x - p.x, l.y - p.y);
          l.x = p.x + norm.x * TUNING.MAX_TETHER;
          l.y = p.y + norm.y * TUNING.MAX_TETHER;
          l.vx = 0;
          l.vy = 0;
          l.state = 'anchored';
        } else if (Math.hypot(l.vx, l.vy) < 42 || l.flightTime > 0.55) {
          l.vx = 0;
          l.vy = 0;
          l.state = 'anchored';
        }
      } else if (l.state === 'anchored') {
        // Gentle tether leash if player walks beyond MAX_TETHER + 30
        const d = Geo.dist(l.x, l.y, p.x, p.y);
        if (d > TUNING.MAX_TETHER + 30) {
          const norm = Geo.normalize(l.x - p.x, l.y - p.y);
          l.x = p.x + norm.x * (TUNING.MAX_TETHER + 30);
          l.y = p.y + norm.y * (TUNING.MAX_TETHER + 30);
          Geo.resolveArenaAndPillars(l, TUNING.LANTERN_RADIUS, this.pillars, this.w, this.h, this.margin);
        }
      } else if (l.state === 'recalling') {
        const prevX = l.x;
        const prevY = l.y;
        const dx = p.x - l.x;
        const dy = p.y - l.y;
        const d = Math.hypot(dx, dy);
        const step = TUNING.RECALL_SPEED * dt;

        if (d <= step + 18) {
          this._sweepThreadAndCorridor(prevX, prevY, p.x, p.y, false);
          l.x = p.x;
          l.y = p.y;
          l.state = 'held';
        } else {
          l.x += (dx / d) * step;
          l.y += (dy / d) * step;
          this._sweepThreadAndCorridor(prevX, prevY, l.x, l.y, false);
          if (Math.random() < 0.65) {
            this._spawnParticles(l.x, l.y, 1, PALETTE.warmFlame, 90);
          }
        }
      }
    }

    _recomputeLights() {
      const lights = [];
      const lanternRadius = this.flareTimer > 0 ? TUNING.FLARE_LIGHT_RADIUS : TUNING.LANTERN_LIGHT_RADIUS;
      const oilScale = this.oil <= 0 ? 0.55 : this.oil < 25 ? 0.8 + 0.2 * (this.oil / 25) : 1;

      lights.push({
        x: this.lantern.x,
        y: this.lantern.y,
        radius: lanternRadius * oilScale,
        intensity: 1,
        isMirror: false,
        ignorePillarId: null,
      });

      // Check Bronze Mirror pillars
      for (let i = 0; i < this.pillars.length; i++) {
        const pl = this.pillars[i];
        if (pl.type !== 'mirror') continue;
        const wasLit = Boolean(pl.litActive);
        const d = Geo.dist(this.lantern.x, this.lantern.y, pl.x, pl.y);
        pl.litActive = d <= TUNING.MIRROR_ACTIVATE_RADIUS;
        if (pl.litActive) {
          if (!wasLit && this.phase === 'playing') {
            Audio.playMirrorLit();
            this._addPopup(pl.x, pl.y - pl.r - 14, 'GƯƠNG ĐỒNG KHAI SÁNG!', PALETTE.bronzeGlow, false, false);
          }
          lights.push({
            x: pl.x,
            y: pl.y,
            radius: TUNING.MIRROR_LIGHT_RADIUS,
            intensity: 0.94,
            isMirror: true,
            ignorePillarId: pl.id,
          });
        }
      }

      this.lights = lights;
    }

    _updateLitStates() {
      let threadCount = 0;
      const isOut = this.lantern.state !== 'held';
      const pad = TUNING.THREAD_SLICE_PAD;

      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        const nowLit = Geo.isPointLit(e.x, e.y, this.lights, this.pillars);
        if (nowLit && !e.lit) {
          this.onboarding.hasExposed = true;
          Audio.playExpose();
        }
        e.lit = nowLit;

        if (!nowLit) {
          e.marked = false;
        } else if (isOut) {
          const onThread =
            Geo.pointToSegmentDistSq(e.x, e.y, this.player.x, this.player.y, this.lantern.x, this.lantern.y) <=
            (e.r + pad) * (e.r + pad);
          if (onThread) {
            e.marked = true;
          }
          if (e.marked || onThread) threadCount++;
        } else {
          e.marked = false;
        }
      }

      if (this.boss && this.boss.active) {
        for (let i = 0; i < this.boss.roots.length; i++) {
          const root = this.boss.roots[i];
          if (!root.alive) continue;
          const nowLit = Geo.isPointLit(root.x, root.y, this.lights, this.pillars);
          if (nowLit && !root.lit) {
            Audio.playExpose();
          }
          root.lit = nowLit;
          if (!nowLit) {
            root.marked = false;
          } else if (isOut) {
            const onThread =
              Geo.pointToSegmentDistSq(root.x, root.y, this.player.x, this.player.y, this.lantern.x, this.lantern.y) <=
              (root.r + pad) * (root.r + pad);
            if (onThread) root.marked = true;
            if (root.marked || onThread) threadCount++;
          } else {
            root.marked = false;
          }
        }
      }

      this.threadTargetCount = threadCount;
    }

    _updateOil(dt) {
      const drain = this.lantern.state === 'held' ? TUNING.OIL_DRAIN_HELD : TUNING.OIL_DRAIN_THROWN;
      if (this.oil > 0) {
        this.oil = Math.max(0, this.oil - drain * dt);
        if (this.oil < TUNING.LOW_OIL_THRESHOLD && this.oil > 0) {
          Audio.playLowOilTick();
        }
      } else {
        this.lowOilGrace -= dt;
        Audio.playLowOilTick();
        if (this.lowOilGrace <= 0) {
          this._triggerGameOver('Ngọn đèn đã cạn dầu giữa đêm sâu.');
        }
      }
    }

    _updateLotuses(dt) {
      this.lotusTimer -= dt;
      if (this.lotusTimer <= 0) {
        const interval =
          this.mode === 'story' ? CANHS[this.canhIndex].lotusInterval : ENDLESS_ARENA.lotusInterval;
        this.lotusTimer = interval;
        this._spawnLotus();
      }

      for (let i = this.lotuses.length - 1; i >= 0; i--) {
        const lt = this.lotuses[i];
        if (Geo.dist(lt.x, lt.y, this.player.x, this.player.y) <= lt.r + this.player.r + 6) {
          this._collectLotus(lt);
        }
      }
    }

    _updateBoss(dt) {
      if (!this.boss || !this.boss.active) return;
      const b = this.boss;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

      b.shockwaveTimer -= dt;
      if (b.shockwaveTimer <= 0) {
        b.shockwaveTimer = Math.max(2.6, 4.6 - b.phase * 0.55);
        b.shockwaves.push({
          telegraph: 0.95,
          telegraphMax: 0.95,
          r: 68,
          maxR: 480,
          speed: 220 + b.phase * 30,
          hitPlayer: false,
        });
      }

      for (let i = b.shockwaves.length - 1; i >= 0; i--) {
        const sw = b.shockwaves[i];
        if (sw.telegraph > 0) {
          sw.telegraph -= dt;
        } else {
          sw.r += sw.speed * dt;
          const dPlayer = Geo.dist(b.x, b.y, this.player.x, this.player.y);
          if (!sw.hitPlayer && Math.abs(dPlayer - sw.r) < this.player.r + 6) {
            sw.hitPlayer = true;
            this._hurtPlayer(b.x, b.y);
          }
          if (sw.r >= sw.maxR) {
            b.shockwaves.splice(i, 1);
          }
        }
      }
    }

    _updateEnemies(dt) {
      const p = this.player;
      const l = this.lantern;
      const mainLight = this.lights[0];

      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        let tx = p.x;
        let ty = p.y;

        if (e.type === 'den_ta' && l.state === 'anchored') {
          // Đèn Tà rushes anchored lantern to siphon oil!
          tx = l.x;
          ty = l.y;
        } else if (e.type === 'bong_nap' && this.pillars.length > 0 && mainLight) {
          // Bóng Nấp steers toward shadow pockets behind pillars when lit or mid-range
          const dPlayer = Geo.dist(e.x, e.y, p.x, p.y);
          if (e.lit || dPlayer > 170) {
            const best = this._findShadowPocket(e, mainLight);
            if (best && dPlayer > 110) {
              tx = best.x;
              ty = best.y;
            }
          }
        }

        const dir = Geo.normalize(tx - e.x, ty - e.y);
        const speed = e.lit ? e.speedLit : e.speedDark;
        // Subtle organic weave
        const perpX = -dir.y;
        const perpY = dir.x;
        const weave = Math.sin(this.time * 3 + e.strafeSeed) * 0.18;

        e.x += (dir.x + perpX * weave) * speed * dt;
        e.y += (dir.y + perpY * weave) * speed * dt;

        Geo.resolveArenaAndPillars(e, e.r, this.pillars, this.w, this.h, this.margin);
        if (this.boss && this.boss.active) {
          Geo.resolveArenaAndPillars(e, e.r, [this.boss], this.w, this.h, this.margin);
        }

        // Đèn Tà siphons oil if touching anchored lantern
        if (e.type === 'den_ta' && l.state === 'anchored') {
          if (Geo.dist(e.x, e.y, l.x, l.y) <= e.r + TUNING.LANTERN_RADIUS + 4) {
            this.oil = Math.max(0, this.oil - 11 * dt);
            if (Math.random() < 0.25) {
              this._spawnParticles(l.x, l.y, 1, '#B478FF', 80);
            }
          }
        }

        // Player collision
        if (Geo.dist(e.x, e.y, p.x, p.y) <= e.r + p.r - 3) {
          this._hurtPlayer(e.x, e.y);
        }
      }
    }

    _findShadowPocket(enemy, light) {
      let best = null;
      let bestScore = Infinity;
      for (let i = 0; i < this.pillars.length; i++) {
        const pl = this.pillars[i];
        const d = Geo.normalize(pl.x - light.x, pl.y - light.y);
        const px = Geo.clamp(pl.x + d.x * (pl.r + 36), this.margin + 24, this.w - this.margin - 24);
        const py = Geo.clamp(pl.y + d.y * (pl.r + 36), this.margin + 24, this.h - this.margin - 24);
        const distEnemy = Geo.dist(enemy.x, enemy.y, px, py);
        if (distEnemy < bestScore) {
          bestScore = distEnemy;
          best = { x: px, y: py };
        }
      }
      return best;
    }

    _hurtPlayer(srcX, srcY) {
      const p = this.player;
      if (p.invuln > 0 || this.phase !== 'playing') return;

      this.hp -= 1;
      p.invuln = TUNING.INVULN_DURATION;
      Audio.playHurt();
      this._spawnParticles(p.x, p.y, 16, PALETTE.vermilionBright, 240);

      if (!this.reducedMotion) {
        this.shakeTimer = 0.22;
        this.shakeMag = 8;
      }

      // Gentle knockback on nearby enemies so player isn't trapped
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        const d = Geo.dist(e.x, e.y, p.x, p.y);
        if (d < 130) {
          const n = Geo.normalize(e.x - p.x, e.y - p.y);
          e.x += n.x * 75;
          e.y += n.y * 75;
          Geo.resolveArenaAndPillars(e, e.r, this.pillars, this.w, this.h, this.margin);
        }
      }

      // Safe recovery: recall lantern cleanly if damaged while lantern was anchored far
      if (this.lantern.state === 'anchored') {
        this.lantern.state = 'recalling';
      }

      this._addPopup(p.x, p.y - 24, 'TẮT 1 NGỌN BẤC!', PALETTE.vermilionBright, false, false);

      if (this.hp <= 0) {
        this._triggerGameOver('Ba ngọn bấc đã tắt trước đàn bóng ma.');
      }
    }

    _updateProgression(dt) {
      if (this.mode === 'story') {
        const cfg = CANHS[this.canhIndex];
        if (cfg.isBoss) return;

        if (this.waveIndex < cfg.waves.length) {
          if (this.enemies.length === 0) {
            this.waveDelayTimer -= dt;
            if (this.waveDelayTimer <= 0) {
              const wave = cfg.waves[this.waveIndex];
              for (let i = 0; i < wave.enemies.length; i++) {
                this._spawnEnemy(wave.enemies[i]);
              }
              this.waveIndex += 1;
              if (this.waveIndex < cfg.waves.length) {
                this.waveDelayTimer = cfg.waves[this.waveIndex].delay;
              }
            }
          }
        } else if (this.enemies.length === 0) {
          // Canh cleared!
          if (this.canhClearBanner === 0) {
            this.canhClearBanner = 1.9;
            this.oil = Math.min(TUNING.MAX_OIL, this.oil + 22);
            this._addPopup(this.w * 0.5, this.h * 0.42, `QUA CANH ${this.canhIndex + 1}! +22 DẦU`, PALETTE.jadeBright, true, true);
          } else {
            this.canhClearBanner -= dt;
            if (this.canhClearBanner <= 0) {
              if (this.canhIndex + 1 < CANHS.length) {
                this._loadCanh(this.canhIndex + 1);
              } else {
                this._triggerVictory();
              }
            }
          }
        }
      } else {
        // Endless mode
        if (this.enemies.length === 0) {
          this.endlessTimer -= dt;
          if (this.endlessTimer <= 0) {
            const count = Math.min(14, 4 + this.endlessWave * 2);
            const pool = this.endlessWave === 1 ? ['ma_doi'] : this.endlessWave === 2 ? ['ma_doi', 'bong_nap'] : ['ma_doi', 'bong_nap', 'den_ta'];
            for (let i = 0; i < count; i++) {
              const pick = pool[Math.floor(Math.random() * pool.length)];
              this._spawnEnemy(pick);
            }
            this._addPopup(this.w * 0.5, 165, `ĐỢT BÓNG MA THỨ ${this.endlessWave}`, '#FFF1C1', true, true);
            this.endlessWave += 1;
            this.endlessTimer = 1.1;
          }
        }
      }
    }

    getHUDState() {
      const cfg = this.mode === 'story' ? CANHS[this.canhIndex] : ENDLESS_ARENA;
      const best = this.mode === 'story' ? this.bestStory : this.bestEndless;
      let progressText = '';
      if (this.mode === 'story') {
        if (cfg.isBoss && this.boss) {
          const rootsLeft = this.boss.roots.filter((r) => r.alive).length;
          progressText = `Canh 5/5 · Tầng ${this.boss.phase}/3 · Còn ${rootsLeft} Hạt`;
        } else {
          progressText = `Canh ${this.canhIndex + 1}/5 · Đợt ${Math.min(this.waveIndex, cfg.waves.length)}/${cfg.waves.length}`;
        }
      } else {
        progressText = `Đêm Vô Tận · Đợt ${Math.max(1, (this.endlessWave || 1) - 1)}`;
      }

      return {
        phase: this.phase,
        mode: this.mode,
        hp: this.hp,
        maxHp: TUNING.MAX_HP,
        oil: Math.round(this.oil),
        maxOil: TUNING.MAX_OIL,
        lowOilGrace: this.lowOilGrace,
        score: this.score,
        bestScore: Math.max(best, this.score),
        bestStory: this.bestStory,
        bestEndless: this.bestEndless,
        bestCombo: this.bestCombo,
        maxComboRun: this.maxComboRun,
        killsTotal: this.killsTotal,
        runTime: this.runTime,
        canhName: cfg.name,
        canhSubtitle: cfg.subtitle,
        progressText,
        failReason: this.failReason,
        rankTitle: getRankTitle(this.score, this.phase === 'victory'),
        reducedMotion: this.reducedMotion,
        muted: Audio.muted,
        lanternState: this.lantern ? this.lantern.state : 'held',
        threadTargetCount: this.threadTargetCount,
      };
    }
  }

  DCB.Game = Game;
})(window);

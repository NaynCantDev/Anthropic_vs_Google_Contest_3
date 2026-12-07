(function (global) {
  'use strict';
  const DCB = (global.DCB = global.DCB || {});

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function distSq(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function normalize(x, y) {
    const len = Math.hypot(x, y);
    if (len < 1e-6) return { x: 1, y: 0, len: 0 };
    return { x: x / len, y: y / len, len };
  }

  function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const wx = px - x1;
    const wy = py - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1e-8) return wx * wx + wy * wy;
    let t = (wx * vx + wy * vy) / lenSq;
    t = clamp(t, 0, 1);
    const cx = x1 + t * vx;
    const cy = y1 + t * vy;
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy;
  }

  function segmentIntersectsCircle(x1, y1, x2, y2, cx, cy, r) {
    return pointToSegmentDistSq(cx, cy, x1, y1, x2, y2) <= r * r;
  }

  function resolveArenaAndPillars(entity, radius, pillars, worldW, worldH, margin) {
    entity.x = clamp(entity.x, margin + radius, worldW - margin - radius);
    entity.y = clamp(entity.y, margin + radius, worldH - margin - radius);

    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      const dx = entity.x - p.x;
      const dy = entity.y - p.y;
      const minDist = radius + p.r;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        if (d > 1e-5) {
          const overlap = minDist - d;
          entity.x += (dx / d) * overlap;
          entity.y += (dy / d) * overlap;
        } else {
          entity.x += minDist;
        }
      }
    }

    entity.x = clamp(entity.x, margin + radius, worldW - margin - radius);
    entity.y = clamp(entity.y, margin + radius, worldH - margin - radius);
  }

  function isPointLitByLight(px, py, light, pillars) {
    const dSq = distSq(px, py, light.x, light.y);
    if (dSq > light.radius * light.radius) return false;
    // Slight margin so light close to source isn't blocked if inside
    if (dSq < 4) return true;

    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      if (light.ignorePillarId && p.id === light.ignorePillarId) continue;
      // Forgiving 0.90 factor for edge visibility
      if (segmentIntersectsCircle(light.x, light.y, px, py, p.x, p.y, p.r * 0.9)) {
        return false;
      }
    }
    return true;
  }

  function isPointLit(px, py, lights, pillars) {
    for (let i = 0; i < lights.length; i++) {
      if (isPointLitByLight(px, py, lights[i], pillars)) {
        return true;
      }
    }
    return false;
  }

  function computeShadowQuad(lx, ly, pillar, extendDist) {
    const dx = pillar.x - lx;
    const dy = pillar.y - ly;
    const d = Math.hypot(dx, dy);
    const r = pillar.r;
    if (d <= r + 1) return null;

    const theta = Math.atan2(dy, dx);
    const ratio = clamp(r / d, -0.9999, 0.9999);
    const alpha = Math.asin(ratio);
    const tangentLen = Math.sqrt(Math.max(1, d * d - r * r));

    const a1 = theta - alpha;
    const a2 = theta + alpha;

    const t1x = lx + Math.cos(a1) * tangentLen;
    const t1y = ly + Math.sin(a1) * tangentLen;
    const t2x = lx + Math.cos(a2) * tangentLen;
    const t2y = ly + Math.sin(a2) * tangentLen;

    const ext = extendDist || 1800;
    const f1x = lx + Math.cos(a1) * ext;
    const f1y = ly + Math.sin(a1) * ext;
    const f2x = lx + Math.cos(a2) * ext;
    const f2y = ly + Math.sin(a2) * ext;

    return [t1x, t1y, f1x, f1y, f2x, f2y, t2x, t2y];
  }

  function isPointInDarknessBehindPillar(px, py, light, pillar) {
    if (!light) return false;
    const dLightPillar = dist(light.x, light.y, pillar.x, pillar.y);
    if (dLightPillar <= pillar.r + 2) return false;
    return segmentIntersectsCircle(light.x, light.y, px, py, pillar.x, pillar.y, pillar.r * 0.92);
  }

  DCB.Geo = {
    clamp,
    lerp,
    dist,
    distSq,
    normalize,
    pointToSegmentDistSq,
    segmentIntersectsCircle,
    resolveArenaAndPillars,
    isPointLitByLight,
    isPointLit,
    computeShadowQuad,
    isPointInDarknessBehindPillar,
  };
})(window);

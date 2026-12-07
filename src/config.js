(function (global) {
  'use strict';
  const DCB = (global.DCB = global.DCB || {});

  const PALETTE = {
    paper: '#F3E7CE',
    paperEdge: '#DFC9A1',
    paperDark: '#C9AF82',
    ink: '#1B1A22',
    inkSoft: '#3A353F',
    nightShadow: 'rgba(12, 16, 28, 0.89)',
    vermilion: '#C93827',
    vermilionBright: '#E94D38',
    vermilionGlow: '#FF755A',
    lampAmber: '#F5B841',
    warmFlame: '#FFF1C1',
    jadeLotus: '#38A394',
    jadeBright: '#5AD1BF',
    bronzeMirror: '#D89638',
    bronzeGlow: '#FFE194',
  };

  const TUNING = {
    WORLD_W: 1120,
    WORLD_H: 680,
    ARENA_MARGIN: 42,
    PLAYER_SPEED: 275,
    DASH_SPEED: 690,
    DASH_DURATION: 0.17,
    DASH_COOLDOWN: 0.95,
    PLAYER_RADIUS: 16,
    LANTERN_RADIUS: 14,
    LANTERN_LIGHT_RADIUS: 260,
    FLARE_LIGHT_RADIUS: 325,
    MIRROR_LIGHT_RADIUS: 215,
    MIRROR_ACTIVATE_RADIUS: 290,
    THROW_SPEED: 860,
    RECALL_SPEED: 1420,
    MAX_TETHER: 440,
    MAX_HP: 3,
    MAX_OIL: 100,
    OIL_DRAIN_HELD: 2.4,
    OIL_DRAIN_THROWN: 3.3,
    OIL_PER_SLICE: 12,
    OIL_COMBO_BONUS: 4,
    LOTUS_OIL: 34,
    LOW_OIL_THRESHOLD: 25,
    LOW_OIL_GRACE: 3.5,
    INVULN_DURATION: 1.25,
    FLARE_DURATION: 2.5,
    MAX_PARTICLES: 220,
    THREAD_SLICE_PAD: 24,
  };

  const CANHS = [
    {
      id: 1,
      name: 'Canh 1 — Ánh Lửa Đầu Đêm',
      subtitle: 'Ném đèn vòng sau trụ đá để hắt sáng, rồi giật dây cắt bóng.',
      pillars: [
        { id: 'p1', x: 400, y: 340, r: 42, type: 'stone' },
        { id: 'p2', x: 720, y: 340, r: 42, type: 'stone' },
      ],
      waves: [
        { delay: 0.4, enemies: ['ma_doi', 'ma_doi', 'ma_doi'] },
        { delay: 1.0, enemies: ['ma_doi', 'ma_doi', 'ma_doi'] },
      ],
      lotusInterval: 11,
      isBoss: false,
    },
    {
      id: 2,
      name: 'Canh 2 — Bóng Nấp Sau Trụ',
      subtitle: 'Bóng Nấp biết lẩn vào vùng tối sau cột đá. Ép góc ánh sáng để lôi chúng ra!',
      pillars: [
        { id: 'p1', x: 350, y: 225, r: 40, type: 'stone' },
        { id: 'p2', x: 770, y: 225, r: 40, type: 'stone' },
        { id: 'p3', x: 350, y: 455, r: 40, type: 'stone' },
        { id: 'p4', x: 770, y: 455, r: 40, type: 'stone' },
      ],
      waves: [
        { delay: 0.5, enemies: ['ma_doi', 'ma_doi', 'bong_nap', 'bong_nap'] },
        { delay: 1.0, enemies: ['ma_doi', 'bong_nap', 'bong_nap', 'ma_doi', 'bong_nap', 'bong_nap'] },
      ],
      lotusInterval: 9.5,
      isBoss: false,
    },
    {
      id: 3,
      name: 'Canh 3 — Gương Đồng Phản Chiếu',
      subtitle: 'Đặt đèn gần Trụ Gương Đồng để nhân đôi vùng sáng. Cẩn thận Đèn Tà hút dầu!',
      pillars: [
        { id: 'p1', x: 380, y: 210, r: 38, type: 'mirror' },
        { id: 'p2', x: 740, y: 470, r: 38, type: 'mirror' },
        { id: 'p3', x: 740, y: 210, r: 40, type: 'stone' },
        { id: 'p4', x: 380, y: 470, r: 40, type: 'stone' },
      ],
      waves: [
        { delay: 0.5, enemies: ['ma_doi', 'bong_nap', 'den_ta', 'ma_doi'] },
        { delay: 1.0, enemies: ['bong_nap', 'bong_nap', 'den_ta', 'den_ta'] },
        { delay: 1.0, enemies: ['ma_doi', 'bong_nap', 'bong_nap', 'den_ta', 'den_ta'] },
      ],
      lotusInterval: 8.5,
      isBoss: false,
    },
    {
      id: 4,
      name: 'Canh 4 — Mưa Mực Tối Trời',
      subtitle: 'Bóng ma bủa vây từ bốn phía. Tận dụng gương đồng và trảm liên hoàn để giữ lửa!',
      pillars: [
        { id: 'p1', x: 560, y: 340, r: 42, type: 'stone' },
        { id: 'p2', x: 300, y: 205, r: 36, type: 'mirror' },
        { id: 'p3', x: 820, y: 475, r: 36, type: 'mirror' },
        { id: 'p4', x: 820, y: 205, r: 38, type: 'stone' },
        { id: 'p5', x: 300, y: 475, r: 38, type: 'stone' },
      ],
      waves: [
        { delay: 0.4, enemies: ['ma_doi', 'bong_nap', 'bong_nap', 'den_ta', 'ma_doi'] },
        { delay: 0.9, enemies: ['bong_nap', 'bong_nap', 'den_ta', 'den_ta', 'ma_doi', 'bong_nap'] },
        { delay: 0.9, enemies: ['bong_nap', 'bong_nap', 'den_ta', 'den_ta', 'bong_nap', 'ma_doi'] },
      ],
      lotusInterval: 7.5,
      isBoss: false,
    },
    {
      id: 5,
      name: 'Canh 5 — Trừ Tịch: Bóng Cổ Thụ',
      subtitle: 'Chiếu sáng các Hạt Chu Sa ẩn sau bốn trụ đá và cắt đứt rễ để đón bình minh!',
      pillars: [
        { id: 'p1', x: 355, y: 205, r: 40, type: 'stone' },
        { id: 'p2', x: 765, y: 205, r: 40, type: 'stone' },
        { id: 'p3', x: 355, y: 475, r: 40, type: 'stone' },
        { id: 'p4', x: 765, y: 475, r: 40, type: 'stone' },
      ],
      waves: [],
      lotusInterval: 8.0,
      isBoss: true,
    },
  ];

  const ENDLESS_ARENA = {
    id: 0,
    name: 'Đêm Vô Tận',
    subtitle: 'Giữ ngọn đèn cháy sáng càng lâu càng tốt qua những đợt bóng ma bất tận.',
    pillars: [
      { id: 'e1', x: 560, y: 340, r: 40, type: 'stone' },
      { id: 'e2', x: 320, y: 205, r: 36, type: 'mirror' },
      { id: 'e3', x: 800, y: 475, r: 36, type: 'mirror' },
      { id: 'e4', x: 800, y: 205, r: 38, type: 'stone' },
      { id: 'e5', x: 320, y: 475, r: 38, type: 'stone' },
    ],
    lotusInterval: 8.5,
  };

  const ENEMY_TYPES = {
    ma_doi: {
      name: 'Ma Đói',
      radius: 17,
      speedLit: 78,
      speedDark: 112,
      score: 100,
    },
    bong_nap: {
      name: 'Bóng Nấp',
      radius: 18,
      speedLit: 82,
      speedDark: 162,
      score: 140,
    },
    den_ta: {
      name: 'Đèn Tà',
      radius: 17,
      speedLit: 108,
      speedDark: 148,
      score: 160,
    },
  };

  const COMBO_SEALS = [
    null,
    'NHẤT TRẢM!',
    'NHỊ TRẢM!',
    'TAM TRẢM!',
    'TỨ TUYỆT!',
    'NGŨ HÀNH CẮT!',
  ];

  function getComboSeal(count) {
    if (count >= 6) return 'VẠN ÁNH ĐÈN!';
    return COMBO_SEALS[count] || 'NHẤT TRẢM!';
  }

  function getRankTitle(score, wonStory) {
    if (wonStory && score >= 9500) return 'Bậc Thầy Ánh Sáng';
    if (wonStory || score >= 6000) return 'Người Canh Đêm';
    if (score >= 2800) return 'Thợ Giữ Đèn';
    return 'Đom Đóm Mới Lên';
  }

  DCB.Config = {
    PALETTE,
    TUNING,
    CANHS,
    ENDLESS_ARENA,
    ENEMY_TYPES,
    getComboSeal,
    getRankTitle,
  };
})(window);

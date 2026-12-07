/* Gợn — Đêm Hoa Đăng
 * Level data, wishes and gameplay constants.
 * All positions are in logical field units (600 × 900, river flows top → bottom).
 */
window.GON = window.GON || {};

GON.FIELD = { w: 600, h: 900 };

GON.CONST = {
  SINK_TIME: 9,          // seconds an extinguished lantern stays afloat
  RIPPLE_SPEED: 300,     // px / s wavefront speed
  RIPPLE_MIN_R: 120,     // reach of a quick tap
  RIPPLE_MAX_R: 300,     // reach of a fully gathered ripple
  RIPPLE_MIN_P: 150,     // impulse of a quick tap
  RIPPLE_MAX_P: 340,     // impulse of a fully gathered ripple
  CHARGE_TIME: 0.9,      // seconds to fully gather a ripple
  RIPPLE_COOLDOWN: 0.16,
  DRAG: 1.4,             // how fast lanterns relax back into the current
  LANTERN_R: 22,
  SWALLOW_R: 18,
};

GON.LEVELS = [
  {
    night: 'Đêm thứ nhất',
    name: 'Bến Nước',
    story: 'Bà dặn: muốn lời ước tới được trăng thì đừng chạm tay vào đèn. Chạm vào nước thôi, để nước đưa đi.',
    flow: 44, meander: 6, count: 3, need: 2, interval: 3.4,
    spawnX: [300, 230, 360],
    moon: { x: 420, y: 760, r: 74 },
    rocks: [], whirls: [],
    hints: [
      'Nhấn (hoặc chạm) lên mặt nước để tạo gợn sóng — sóng đẩy đèn ra xa tâm.',
      'Đưa đèn còn sáng vào vòng bóng trăng vàng ở cuối dòng.',
      'Giữ lâu rồi thả để gom một gợn sóng lớn, đẩy xa hơn.',
    ],
  },
  {
    night: 'Đêm thứ hai',
    name: 'Đá Ngầm',
    story: 'Bà bảo đá ngầm không ác, chỉ là đá. Đèn tắt thì mồi lại từ ngọn đèn khác — lửa truyền lửa.',
    flow: 46, meander: 8, count: 5, need: 3, interval: 3.2,
    spawnX: [300, 200, 400, 280, 330],
    moon: { x: 300, y: 790, r: 68 },
    rocks: [
      { x: 300, y: 390, r: 38 },
      { x: 110, y: 610, r: 30 },
      { x: 490, y: 600, r: 32 },
    ],
    whirls: [],
    hints: [
      'Đèn chạm đá sẽ tắt và chìm dần sau vài giây.',
      'Đẩy một đèn đang sáng chạm vào đèn đã tắt để truyền lửa!',
    ],
  },
  {
    night: 'Đêm thứ ba',
    name: 'Xoáy Nước',
    story: 'Có những dòng xoáy kéo mình đi vòng vòng mãi. Bà nói: hít thật sâu, rồi thở ra một lần thôi.',
    flow: 48, meander: 8, count: 6, need: 4, interval: 3.1,
    spawnX: [300, 380, 220, 300, 420, 180],
    moon: { x: 170, y: 790, r: 66 },
    rocks: [
      { x: 110, y: 300, r: 34 },
      { x: 490, y: 660, r: 38 },
    ],
    whirls: [{ x: 320, y: 500, r: 125, pull: 170, spin: 130 }],
    hints: [
      'Xoáy nước nuốt đèn ở tâm. Giữ lâu để gom sóng lớn kéo đèn thoát ra.',
    ],
  },
  {
    night: 'Đêm thứ tư',
    name: 'Trăng Trôi',
    story: 'Trăng không đứng yên đợi ai. Bà bảo phải nhìn theo nhịp nước mà đi.',
    flow: 50, meander: 10, count: 7, need: 4, interval: 2.9,
    spawnX: [300, 200, 400, 300, 250, 350, 300],
    moon: { x: 300, y: 790, r: 72, amp: 120, speed: 0.4 },
    rocks: [
      { x: 150, y: 420, r: 30 },
      { x: 450, y: 420, r: 30 },
    ],
    whirls: [],
    hints: ['Bóng trăng đang trôi — canh nhịp rồi hãy đẩy.'],
  },
  {
    night: 'Rằm tháng Bảy',
    name: 'Vu Lan',
    story: 'Rằm tháng Bảy. Năm nay không còn ai cầm tay con thả đèn nữa.',
    flow: 50, meander: 10, count: 9, need: 5, interval: 2.8,
    spawnX: [300, 220, 380, 300, 180, 420, 260, 340, 300],
    moon: { x: 300, y: 800, r: 64, amp: 110, speed: 0.45 },
    rocks: [
      { x: 300, y: 300, r: 32 },
      { x: 100, y: 660, r: 30 },
      { x: 500, y: 660, r: 30 },
    ],
    whirls: [
      { x: 130, y: 460, r: 100, pull: 150, spin: 120 },
      { x: 470, y: 480, r: 100, pull: 150, spin: -120 },
    ],
    hints: ['Ngọn đèn cuối cùng là của con.'],
    special: true, // the last lantern carries the final wish
  },
];

GON.WISHES = [
  'Mong mẹ khỏe, bớt đau lưng.',
  'Năm sau cả nhà về quê ăn Tết.',
  'Cho ba bớt thức khuya.',
  'Thi đỗ nhé, em gái.',
  'Bình an cho cả xóm.',
  'Mong mưa thuận cho đồng lúa.',
  'Cầu cho thuyền về đủ người.',
  'Mong bạn thân hết buồn.',
  'Cho con đủ can đảm.',
  'Mong ông được thanh thản.',
  'Ước gì gặp lại người cũ.',
  'Cho mèo nhà mình sống lâu.',
  'Mong em bé ngủ ngon.',
  'Cho mẹ một mùa vải được giá.',
  'Bình yên cho người đi xa.',
  'Mong anh hai về sớm.',
  'Cho mình bớt giận dỗi.',
  'Mong cô giáo khỏe.',
  'Cho dòng sông mãi trong.',
  'Mong ai cũng có nhà để về.',
  'Cho con đường làng có đèn.',
  'Gửi chú — con vẫn nhớ.',
];

GON.FINAL_WISH = 'Gửi bà. Năm nay con tự thả đèn rồi.';

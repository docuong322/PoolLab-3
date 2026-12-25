/* Interactive Vietnamese billiards drills.
   Geometry references:
   https://bidahoanganhnam.vn/cach-ngam-lo-bida/
   https://drdavepoolinfo.com/FAQ/stun/90-degree-rule/
   https://drdavepoolinfo.com/FAQ/bank-kick/speed-effects/
   https://drdavepoolinfo.com/faq/30-90-rules/carom/
   The numerical shot examples are tuned for this game's cloth and rails. */
(() => {
  'use strict';

  const point = (x, y) => ({x, y});
  const ball = (id, x, y) => ({id, x, y, vx: 0, vy: 0});
  const zone = (x, y, r) => ({x, y, r});
  const aim = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const pass = message => ({success: true, message});
  const retry = message => ({success: false, message});
  const solution = (angle, power, sx = 0, sy = 0) => ({angle, power, sx, sy});
  const scratch = () => retry('Bi cái đã rơi vào lỗ. Giảm lực và nhìn lại đường bi cái sau va chạm.');
  const potted = (report, id, pocket) => report.pots
    ? report.pots.some(p => p.id === id && p.pocket === pocket)
    : report.potted.includes(id);
  const pocketPoints = [point(0, 0), point(500, 0), point(1000, 0), point(0, 500), point(500, 500), point(1000, 500)];

  // A pocket drill has two independent tests: pot the ball, then control the cue ball.
  function pocketDrill({cue, target, pocket, extra = [], power, sy = 0, correction = 0, kind, win, ...data}) {
    const hole = pocketPoints[pocket];
    const outAngle = aim(target, hole);
    const dx = Math.cos(outAngle), dy = Math.sin(outAngle);
    const ghost = point(target.x - 22.8 * dx, target.y - 22.8 * dy);
    const contact = point(target.x - 11.4 * dx, target.y - 11.4 * dy);
    const best = solution(aim(cue, ghost) + correction, power, 0, sy);
    const centerAngle = aim(cue, target);
    const cut = wrap(best.angle - centerAngle);
    const goal = data.zone;
    const guide = [point(cue.x, cue.y), ghost];
    if (!goal) guide.push(hole);
    else if (kind !== 'stop') guide.push(point(goal.x, goal.y));
    return {
      ...data, mode: 'practice', pocket, balls: [cue, target, ...extra],
      solution: best, ghost, contact, guide,
      assess(balls, report, shot) {
        const white = balls.find(b => b.id === 0);
        if (white.out || report.potted.includes(0)) return scratch();
        const error = wrap(shot.angle - best.angle);
        const offset = Math.abs(wrap(shot.angle - centerAngle));
        const tooThin = offset > Math.abs(cut);
        if (report.first == null) {
          if (Math.abs(error) < .012 && shot.power < power)
            return retry('Bi cái dừng quá sớm. Giữ hướng này và tăng lực.');
          return retry('Bi cái đi hụt. Đưa đường ngắm gần tâm bi ' + target.id + ' hơn.');
        }
        if (report.first !== target.id)
          return retry('Hãy chạm bi ' + target.id + ' trước rồi mới tính đường cho bi tiếp theo.');
        if (report.hits?.[0]?.rails > 0)
          return retry('Bi cái đã chạm băng trước. Hãy ngắm trực tiếp vào tâm bi ảo.');
        if (!potted(report, target.id, pocket)) {
          if (report.potted.includes(target.id))
            return retry('Bi đã vào lỗ khác. Nối lỗ được đánh dấu với tâm bi ' + target.id + ' để tìm lại điểm chết.');
          if (Math.abs(shot.sx) > .15)
            return retry('Áp phê ngang có thể làm lệch hướng. Đưa đầu cơ về trục dọc của bi cái.');
          if (Math.abs(error) < .004 && shot.power < power)
            return retry('Hướng ngắm đã gần đúng. Tăng lực để bi ' + target.id + ' tới miệng lỗ.');
          if (Math.abs(cut) < .002)
            return retry('Cú thẳng cần chạm chính giữa. Căn tâm hai bi và tâm lỗ trên cùng một đường.');
          if (Math.sign(wrap(shot.angle - centerAngle)) !== Math.sign(cut))
            return retry('Bạn đang cắt sai phía. Nối tâm lỗ qua tâm bi mục tiêu để tìm tâm bi ảo.');
          return tooThin
            ? retry('Chạm hơi mỏng. Dịch hướng ngắm vào gần tâm bi ' + target.id + ' một chút.')
            : retry('Chạm hơi dày. Dịch hướng ngắm ra mép bi ' + target.id + ' một chút.');
        }
        if (!goal) return pass(win);
        if (kind === 'position' && (report.hits.some(h => h.id === 2) || report.potted.includes(2)))
          return retry('Bi 1 đã vào lỗ nhưng bi 2 bị động. Giảm lực để giữ nguyên thế bi 2.');
        if (kind === 'follow' && shot.sy <= .05)
          return retry('Đã vào lỗ. Thử đặt đầu cơ cao hơn tâm để tập cú cu-lê.');
        if (kind === 'draw' && shot.sy >= -.05)
          return retry('Đã vào lỗ. Hạ đầu cơ dưới tâm để bi cái xoáy ngược và kéo về.');
        if (report.cueRails > 0)
          return retry('Bi cái đã chạm băng. Giảm lực để bi dừng trong vòng ngay sau va chạm.');
        if (distance(white, goal) <= goal.r) return pass(win);

        const missX = white.x - goal.x, missY = white.y - goal.y;
        const along = missX * dx + missY * dy;
        const across = -missX * dy + missY * dx;
        if (kind === 'tangent' || kind === 'position') {
          if (Math.abs(along) > Math.abs(across))
            return along > 0
              ? retry('Bi cái còn trôi theo bi mục tiêu. Hạ đầu cơ một chút để giảm xoáy tới.')
              : retry('Bi cái bị kéo lùi. Nâng đầu cơ một chút để mở góc chạy.');
          const side = -(goal.x - ghost.x) * dy + (goal.y - ghost.y) * dx;
          return across * side > 0
            ? retry('Bi cái đi quá vùng đích. Giữ góc cắt, giảm lực một nấc.')
            : retry('Bi cái chưa tới vùng đích. Giữ góc cắt, tăng lực một nấc.');
        }
        if (Math.abs(across) > Math.abs(along))
          return retry('Đã vào lỗ nhưng bi cái lệch ngang. Căn thẳng tâm hai bi rồi thử lại.');
        if (kind === 'stop') return along > 0
          ? retry('Bi cái còn tiến. Hạ đầu cơ một chút để triệt bớt xoáy tới.')
          : retry('Bi cái lùi lại. Nâng đầu cơ gần tâm hơn một chút.');
        if (kind === 'draw') return along > 0
          ? retry('Bi cái lùi chưa đủ. Tăng lực hoặc hạ đầu cơ thêm một chút.')
          : retry('Bi cái lùi quá xa. Giảm lực hoặc bớt xoáy ngược.');
        return along > 0
          ? retry('Bi cái tiến quá xa. Giữ độ cao đầu cơ và giảm lực.')
          : retry('Bi cái tiến chưa đủ. Tăng lực hoặc nâng đầu cơ lên một chút.');
      }
    };
  }

  function cushionDrill({cue, target, extra = [], rail, power, sx = 0, win, ...data}) {
    const best = solution(aim(cue, rail), power, sx);
    return {
      ...data, mode: 'practice', balls: [cue, target, ...extra], solution: best,
      guide: [point(cue.x, cue.y), rail, point(target.x, target.y)],
      assess(balls, report, shot) {
        if (report.potted.includes(0)) return scratch();
        if (sx && shot.sx < .1)
          return retry('Đặt đầu cơ lệch sang phải để bi cái đổi hướng khi bật băng.');
        if (!sx && Math.abs(shot.sx) > .15)
          return retry('Bài nút số này dùng đường băng tự nhiên. Bỏ áp phê ngang và thử lại.');
        if (report.first === target.id && report.hits[0].rails === 1)
          return pass(win);
        if (report.first != null && report.hits[0].rails === 0)
          return retry('Bi cái chạm bi trước khi chạm băng. Hãy nhắm vào mốc trên băng dài.');
        if (report.first != null && report.first !== target.id)
          return retry('Bạn chạm bi chắn. Đi qua mốc trên băng để vòng tới bi ' + target.id + '.');
        if (report.cueRails === 0 || (report.cueRails === 1 && shot.power < power - .025))
          return retry('Bi cái chưa đi đủ xa. Giữ góc và tăng lực.');
        if (sx && Math.abs(shot.sx - sx) > .13)
          return shot.sx > sx
            ? retry('Giảm áp phê phải để bi cái bật gần đường thẳng hơn.')
            : retry('Tăng áp phê phải để bi cái bật rộng hơn.');
        return retry(sx
          ? 'Ngắm vuông góc với băng, sau đó chỉnh áp phê phải từng chút một.'
          : 'Lấy nút 3 làm mốc. Chỉnh điểm chạm băng một chút để bù độ nảy của băng.');
      }
    };
  }

  const straight = () => ({cue: ball(0, 503, 284), target: ball(3, 685, 180), pocket: 2});
  const lessons = [
    pocketDrill({
      title: 'Ngắm điểm chết', category: 'Ngắm bi',
      summary: 'Đánh thẳng bi 1 vào lỗ góc được đánh dấu.',
      steps: [
        'Nhìn từ lỗ qua tâm bi 1. Điểm đường này ra khỏi mặt sau bi 1 là điểm chết cần chạm.',
        'Tưởng tượng một bi trắng áp sát điểm chết. Đó là bi ảo.',
        'Ở cú thẳng này, tâm bi cái, tâm bi ảo và tâm lỗ nằm trên một đường. Đánh vào giữa bi cái.'
      ],
      cue: ball(0, 320, 340), target: ball(1, 760, 120), pocket: 2, power: .27,
      win: 'Đúng điểm chết! Bi 1 đi theo đường nối tâm hai bi lúc chạm.'
    }),
    pocketDrill({
      title: 'Cắt bi bằng bi ảo', category: 'Ngắm bi',
      summary: 'Cắt bi 2 vào lỗ góc bằng cách ngắm tâm bi ảo.',
      steps: [
        'Kéo dài đường từ tâm lỗ qua tâm bi 2 thêm đúng một đường kính bi. Đó là tâm bi ảo.',
        'Hướng tâm bi cái tới tâm bi ảo. Ngắm thẳng tâm bi 2 sẽ khiến cú cắt quá dày.',
        'Chạm càng mỏng, bi 2 càng đổi hướng nhiều và nhận ít tốc độ hơn.'
      ],
      cue: ball(0, 325, 231), target: ball(2, 660, 216), pocket: 2, power: .36,
      win: 'Góc cắt chuẩn! Tâm bi cái đã đến đúng vị trí bi ảo.'
    }),
    pocketDrill({
      title: 'Dừng bi cái', category: 'Điều bi',
      summary: 'Đưa bi 3 vào lỗ và giữ bi cái trong vòng ngay điểm chạm.',
      steps: [
        'Ngắm thẳng tâm bi 3. Muốn bi cái dừng, nó cần trượt mà không còn xoáy tới hay xoáy lùi lúc chạm.',
        'Đặt đầu cơ hơi dưới tâm. Ma sát với vải sẽ làm giảm xoáy lùi trên đường đi.',
        'Bi cái còn tiến thì hạ đầu cơ. Nếu bi lùi, nâng đầu cơ gần tâm hơn.'
      ],
      ...straight(), kind: 'stop', zone: zone(665.2, 191.3, 27), power: .42, sy: -.38,
      win: 'Dừng bi tốt! Bạn đã truyền gần hết chuyển động tới cho bi 3.'
    }),
    pocketDrill({
      title: 'Cu-lê tiến bi', category: 'Áp phê',
      summary: 'Đánh cao tâm để bi cái tiến theo bi 3 và dừng trong vòng.',
      steps: [
        'Giữ nguyên đường đánh thẳng của bài trước. Đặt đầu cơ trên tâm bi cái để tạo xoáy tới.',
        'Khi bi 3 đi vào lỗ, phần xoáy còn lại giúp bi cái tiếp tục lăn về phía trước.',
        'Giữ độ xoáy và chỉ đổi lực giữa hai lần thử để cảm nhận quãng đường.'
      ],
      ...straight(), kind: 'follow', zone: zone(785, 123, 48), power: .22, sy: .5,
      win: 'Đúng cự ly! Xoáy tới đưa bi cái tiến vào vùng đích.'
    }),
    pocketDrill({
      title: 'Kéo lùi bi cái', category: 'Áp phê',
      summary: 'Dùng cú trô để bi cái lùi về vòng sau khi bi 3 vào lỗ.',
      steps: [
        'Đặt đầu cơ dưới tâm và đánh thẳng vào bi 3 để tạo xoáy lùi.',
        'Bi cái phải còn xoáy lùi khi chạm bi 3. Đi càng xa, bi càng dễ mất xoáy vì ma sát.',
        'Nếu bi chỉ dừng, tăng lực một chút. Nếu lùi quá xa, đưa đầu cơ gần tâm hơn.'
      ],
      ...straight(), kind: 'draw', zone: zone(577, 242, 52), power: .46, sy: -.6,
      win: 'Cú trô thành công! Xoáy ngược vẫn còn khi bi cái chạm bi 3.'
    }),
    pocketDrill({
      title: 'Đường bi cái 90°', category: 'Điều bi',
      summary: 'Cắt bi 4 vào lỗ và đưa bi cái theo tiếp tuyến tới vòng đích.',
      steps: [
        'Hình dung đường từ bi 4 đến lỗ. Kẻ một đường vuông góc với nó đi qua tâm bi ảo.',
        'Khi bi cái trượt và không có xoáy tới hoặc lùi lúc chạm, nó tách ra theo đường vuông góc này.',
        'Hạ đầu cơ vừa đủ để triệt xoáy tới. Điều chỉnh lực cho bi cái dừng trong vòng.'
      ],
      cue: ball(0, 405, 221), target: ball(4, 615, 205), pocket: 2, kind: 'tangent',
      zone: zone(694, 378, 54), power: .32, sy: -.76, correction: .004,
      win: 'Đúng tiếp tuyến! Hai đường bi tách nhau gần 90°.'
    }),
    cushionDrill({
      title: 'Áp phê ngang', category: 'Áp phê',
      summary: 'Dùng áp phê phải để bi cái chạm một băng rồi trúng bi 3.',
      steps: [
        'Ngắm vuông góc với băng dài ở mốc đã đánh dấu. Nếu đánh tâm, bi sẽ bật gần như thẳng về.',
        'Dịch đầu cơ sang phải tính theo hướng đánh. Khi chạm băng, xoáy ngang làm bi bật lệch sang phải.',
        'Giữ hướng cơ cố định rồi tăng hoặc giảm áp phê để tìm đường chạm bi 3.'
      ],
      cue: ball(0, 375, 245), target: ball(3, 490, 330), rail: point(375, 11.4),
      marks: [{x: 375, y: 24, label: '90°'}], power: .32, sx: .65,
      win: 'Trúng bi 3 sau một băng! Bạn đã dùng xoáy ngang để đổi góc bật.'
    }),
    cushionDrill({
      title: 'Nút số một băng', category: 'Đánh băng',
      summary: 'Dùng các nút 1, 3, 5 để vượt bi chắn và chạm bi 1 sau một băng.',
      steps: [
        'Mỗi chấm trên thành bàn là một nút. Đếm từ góc gần bi cái, lấy góc làm 0.',
        'Hai bi cách băng như nhau và nằm ngang nút 1 và 5. Điểm giữa là nút 3 vì (1 + 5) ÷ 2 = 3.',
        'Ngắm mặt băng gần nút 3, đánh tâm. Tốc độ và độ nảy của băng có thể khiến bạn phải chỉnh đôi chút.'
      ],
      cue: ball(0, 125, 235), target: ball(1, 625, 235), extra: [ball(8, 375, 235)],
      rail: point(375, 11.4), marks: [1, 3, 5].map(n => ({x: n * 125, y: 24, label: String(n)})),
      power: .50,
      win: 'Qua băng chính xác! Điểm giữa hai nút giúp bạn vượt qua bi chắn.'
    }),
    pocketDrill({
      title: 'Gài bi cho cú sau', category: 'Điều bi',
      summary: 'Đánh bi 1 vào lỗ và đưa bi cái về vòng để có đường đánh bi 2.',
      steps: [
        'Trước khi đánh bi 1, nhìn đường từ bi 2 đến lỗ góc gần nó. Vòng đích nằm trên phần kéo dài của đường này.',
        'Cắt bi 1 sao cho bi cái chạy về vùng đó. Căn lực để bi cái dừng trước khi chạm bi 2.',
        'Tập giữ nguyên hướng cơ, chỉ thay đổi lực. Một cú tốt giúp cú kế tiếp dễ hơn.'
      ],
      cue: ball(0, 368, 179), target: ball(1, 590, 170), extra: [ball(2, 829, 391)],
      pocket: 2, kind: 'position', zone: zone(708, 314, 54), power: .31, sy: -.65, correction: .003,
      win: 'Đã gài được bi! Bi 2 còn nguyên và bi cái đã sẵn sàng cho cú tiếp theo.'
    }),
    {
      title: 'Carom nhập môn', category: 'Carom',
      summary: 'Dùng bi trắng chạm bi đỏ rồi chạm bi vàng trong cùng một cú.',
      steps: [
        'Bàn carom không có lỗ. Trong carom tự do, bi cái cần chạm cả hai bi còn lại để ghi điểm.',
        'Ở bài này hãy chạm bi đỏ trước. Ngắm lệch tâm để bi trắng tách về phía bi vàng.',
        'Chạm bi đỏ dày hơn để bi trắng đổi hướng nhiều hơn. Chạm mỏng hơn để bi trắng đi thẳng hơn.'
      ],
      mode: 'carom', balls: [ball(0, 280, 210), ball(2, 510, 198), ball(1, 637, 365)],
      guide: [point(280, 210), point(492, 210), point(637, 365)],
      solution: solution(0, .34, 0, -.45),
      assess(balls, report, shot) {
        if (report.first == null) return retry('Bi trắng chưa chạm bi đỏ. Đưa hướng ngắm gần tâm bi đỏ hơn.');
        if (report.first !== 2) return retry('Bạn đã chạm bi vàng trước. Bài này cần chạm bi đỏ trước.');
        if (report.hits.some(h => h.id === 1))
          return pass('Một điểm carom! Bi trắng đã chạm lần lượt bi đỏ và bi vàng.');
        if (shot.power < .27) return retry('Đã chạm bi đỏ. Tăng lực một chút để bi trắng tới được bi vàng.');
        if (Math.abs(shot.sx) > .1) return retry('Đã chạm bi đỏ. Bỏ xoáy ngang để dễ kiểm soát góc tách.');
        if (Math.abs(wrap(shot.angle)) < .003)
          return retry('Góc đã gần đúng. Hạ đầu cơ nhẹ dưới tâm và thử lại với lực vừa.');
        return wrap(shot.angle) > 0
          ? retry('Hãy chạm bi đỏ dày hơn một chút để bi trắng đổi hướng nhiều hơn.')
          : retry('Hãy chạm bi đỏ mỏng hơn một chút để bi trắng còn đủ đà.');
      }
    }
  ];
  globalThis.Academy = {lessons};
})();

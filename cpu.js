/* The computer player. It looks for shots the way a player does, tries them on
   the same cloth, cushion and ball model as the game, and then plays the best one
   with the hand of its rank.

   A rank is two things. The hand: aim (radians), pow (share of the force) and tip
   (share of the ball) are how far a stroke strays, one standard deviation. The
   head: which shots it knows and how far it thinks ahead. The numbers of the hand
   were set by letting the ranks play each other (see docs/xep-hang.md). */
(part => { (globalThis.Parts ||= []).push(part); part(); })(() => {
  'use strict';
  const PI = Math.PI;
  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const offset = (p, angle, d) => ({x: p.x + Math.cos(angle) * d, y: p.y + Math.sin(angle) * d});
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * PI * Math.random());
  // Share of strokes that stray less than t standard deviations.
  const inside = t => { const x = t / Math.SQRT2, k = 1 / (1 + .3275911 * x);
    return 1 - k * (.254829592 + k * (-.284496736 + k * (1.421413741 + k * (-1.453152027 + k * 1.061405429)))) * Math.exp(-x * x); };

  /* look: how many shots are considered. grid: forces and spins tried for each.
     ahead: how many shots are thought through, trials: how often the best ones are
     rehearsed with the own unsteady hand. shape: how much it matters where the cue
     ball comes to rest for the next ball. keep: chance to go on from ball to ball.
     bold: a pot less likely than this is weighed against a safety.
     Every rank knows every kind of shot. craft: how much more a bank, combination,
     kick or jump strays than a plain pot. eye: error in reading a way over a
     cushion. dare: how often such shots come to mind. hope: how much a player
     overrates the chance to make them. */
  const ranks = {
    h: {name: 'H', info: 'Mới cầm cơ: cố bắn trúng bi. Cũng thử cân, cộng, nhảy bi nhưng hiếm khi được.',
      aim: .0170, pow: .24, tip: .16, look: 1, grid: 1, ahead: 0, shape: 0, trials: 0, keep: .20, craft: 1.55, eye: 0.05, dare: 0.4, hope: 2.4, bold: 0.1},
    g: {name: 'G', info: 'Bắn trúng bi đều, vào được bi gần và thẳng. Cú khó thì hay hỏng.',
      aim: .0098, pow: .18, tip: .12, look: 2, grid: 1, ahead: 0, shape: 0, trials: 0, keep: .32, craft: 1.5, eye: 0.038, dare: 0.5, hope: 2.1, bold: 0.13},
    f: {name: 'F', info: 'Cắt được bi vừa tầm. A băng, cân, nhảy bi trúng ít, trượt nhiều.',
      aim: .0058, pow: .13, tip: .09, look: 4, grid: 2, ahead: 0, shape: .04, trials: 0, keep: .44, craft: 1.42, eye: 0.027, dare: 0.6, hope: 1.8, bold: 0.17},
    e: {name: 'E', info: 'Bắt đầu điều bi. Kỹ thuật khó đã biết cách đánh, chưa ổn định.',
      aim: .0036, pow: .10, tip: .065, look: 5, grid: 3, ahead: 1, shape: .08, trials: 0, keep: .56, craft: 1.35, eye: 0.018, dare: 0.72, hope: 1.55, bold: 0.24},
    d: {name: 'D', info: 'Điều bi bằng cu-lê, cu-đờ. Cân, cộng, phòng thủ khá, nhảy bi còn hên xui.',
      aim: .0030, pow: .080, tip: .055, look: 6, grid: 4, ahead: 1, shape: .12, trials: 3, keep: .66, craft: 1.26, eye: 0.016, dare: 0.85, hope: 1.3, bold: 0.35},
    c: {name: 'C', info: 'Tính trước 2 bi, kỹ thuật khó vào khoảng một nửa.',
      aim: .0021, pow: .062, tip: .045, look: 7, grid: 5, ahead: 2, shape: .16, trials: 4, keep: .75, craft: 1.18, eye: 0.011, dare: 0.95, hope: 1.15, bold: 0.45},
    b: {name: 'B', info: 'Giải hình gọn, nhảy bi và a băng chắc tay, phòng thủ khó chịu.',
      aim: .0014, pow: .048, tip: .034, look: 8, grid: 6, ahead: 2, shape: .18, trials: 5, keep: .84, craft: 1.08, eye: 0.0065, dare: 1, hope: 1.05, bold: 0.62},
    a: {name: 'A', info: 'Dọn bàn thường xuyên, kỹ thuật nào cũng dùng được.',
      aim: .00090, pow: .035, tip: .025, look: 9, grid: 7, ahead: 3, shape: .22, trials: 6, keep: .91, craft: 1.03, eye: 0.0035, dare: 1, hope: 1, bold: 0.8},
    cn: {name: 'Chuyên nghiệp', info: 'Gần như không trượt bi nào. Tính cả hình bi, sai một cú là mất ván.',
      aim: .00030, pow: .012, tip: .008, look: 12, grid: 8, ahead: 3, shape: .24, trials: 8, keep: .965, craft: 1, eye: 0.0014, dare: 1, hope: 1, bold: 0.93}
  };
  /* No cushion and no jump comes out the same twice: what strays beside the hand, in
     radians, even for the best. This is why a hidden ball is worth hiding. */
  const chance = {kick: .0034, bank: .0010, jump: .0011, masse: .0075, combo: .0003};
  /* How a player likes to win. bold: scales the chance below which a safety is weighed.
     art: what a bank, combination, kick or jump gains or loses in favour, hide: the
     same for a safety, pace: how gladly the ball is struck hard. nerve: a shot that
     even a steady hand makes less often than this counts as too fancy. */
  const styles = {
    attack: {name: 'Công', info: 'Sút mạnh, cắt mỏng, hay a băng, cân, cộng, nhảy bi. Ít khi chịu thủ.', bold: .40, art: .07, hide: -.10, pace: .035, nerve: .08},
    even: {name: 'Cân bằng', info: 'Bi chắc thì vào, bi khó thì thủ.', bold: 1, art: -.02, hide: .015, pace: 0, nerve: .60},
    guard: {name: 'Thủ', info: 'Đánh cẩn thận, chỉ vào bi chắc. Bi hơi khó là giấu bi cái.', bold: 1.4, art: -.045, hide: .035, pace: -.01, nerve: .76}
  };
  /* The mood at the table, on top of the style. aim, pow: how much more or less the
     hand strays, bold, hide, art, pace: added to those of the style, think: share of
     the rehearsals. strokes and wait: practice strokes and time before the hit. */
  const tempers = {
    calm: {name: 'Điềm tĩnh', info: 'Đều tay, cú nào cũng như cú nào.', aim: 1, pow: 1, bold: 1, hide: 0, art: 0, pace: 0, think: 1, strokes: 0, wait: 1},
    careful: {name: 'Cẩn thận', info: 'Ngắm lâu, nhấp cơ nhiều, không chắc là thủ.', aim: .93, pow: .92, bold: 1.15, hide: .012, art: -.02, pace: -.012, think: 1.25, strokes: 1, wait: 1.35},
    showy: {name: 'Bay bổng', info: 'Mê cú đẹp, dám thử cú khó, đôi khi hỏng vì ham.', aim: 1.02, pow: 1, bold: .8, hide: -.02, art: .035, pace: .008, think: 1, strokes: 0, wait: 1.05},
    hasty: {name: 'Vội vàng', info: 'Vào là đánh, ít nhấp cơ. Nhanh nhưng dễ sai lực.', aim: 1.12, pow: 1.25, bold: .8, hide: -.015, art: 0, pace: .02, think: .5, strokes: -1, wait: .6}
  };
  /* What a player loves to do; any number of them. A shot of that kind is worth more
     to him than it is, and comes to his mind more often. */
  const likings = {
    route: {name: 'Múa đường hay', info: 'thích đưa bi cái đi nhiều băng'},
    jump: {name: 'Nhảy bi', info: 'bị che là nhảy'},
    bank: {name: 'Cân băng', info: 'thích cân và a băng'},
    combo: {name: 'Cộng bi', info: 'thấy hai bi thẳng hàng là cộng'},
    power: {name: 'Sút mạnh', info: 'thích đánh lực lớn'},
    spin: {name: 'Kéo, xoáy', info: 'hay kéo bi và dùng phê'},
    hide: {name: 'Giấu bi', info: 'thích giấu bi cái hơn là liều'}
  };
  // From the plain name of a style, or from {style, temper, likes}.
  function manner(way) {
    const o = typeof way === 'string' ? {style: way} : way || {}, s = styles[o.style] || styles.even, t = tempers[o.temper] || tempers.calm, love = (o.likes || []).filter(k => likings[k]), is = k => love.includes(k);
    const taste = {jump: is('jump') ? .10 : 0, bank: is('bank') ? .09 : 0, kick: is('bank') ? .05 : 0, combo: is('combo') ? .09 : 0};
    return {...s, bold: s.bold * t.bold * (is('hide') ? 1.12 : 1), art: s.art + t.art, hide: s.hide + t.hide + (is('hide') ? .03 : 0), pace: s.pace + t.pace + (is('power') ? .03 : 0), taste,
      route: is('route') ? .011 : 0, spin: is('spin') ? .03 : 0, aim: t.aim, pow: t.pow, think: t.think, strokes: t.strokes, wait: t.wait, temper: t};
  }
  // Breaks that open the rack and keep the cue ball, found by trying some hundreds
  // of each: place behind the line, angle off the head ball, force, height.
  const breaks = {
    '9': [189.8, 146.5, .0154, .964, -.33], home: [151.1, 164.8, -.0177, .975, .186], high: [186.6, 221.8, .0008, .982, -.262], highHome: [247.4, 198.6, .0031, .996, .08], '10': [241.9, 140.1, -.0035, .97, -.12], '8': [212.2, 179.9, .0112, .975, -.03],
    '6': [241.5, 165.1, .0002, .87, -.05], chinese: [242.6, 196.3, .0123, .836, .02]
  };
  // Levels of saves made before there were ranks.
  const former = {easy: 'g', normal: 'e', hard: 'b'};
  const rankOf = v => ranks[v] ? v : former[v] || 'e';
  const grids = [[],
    [[1, 0, 0]],
    [[1, 0, 0], [1, 0, -.4]],
    [[1, 0, 0], [1, 0, -.5], [1, 0, .5], [1.5, 0, 0]],
    [[1, 0, 0], [1, 0, -.5], [1, 0, .5], [1.5, 0, 0], [1.5, 0, -.6], [1.5, 0, .5], [.75, 0, 0]],
    [[1, 0, 0], [1, 0, -.6], [1, 0, .6], [1.45, 0, 0], [1.45, 0, -.7], [1.45, 0, .6], [.75, 0, 0], [.75, 0, .5], [1.2, .45, 0], [1.2, -.45, 0]],
  ];
  const wide = (forces, ups, sides) => { const g = []; for (const f of forces) for (const y of ups) for (const x of sides) if (Math.hypot(x, y) < .93) g.push([f, x, y]); return g; };
  grids[6] = wide([.78, 1.1, 1.6], [0, -.6, .6], [0, .45, -.45]);
  grids[7] = wide([.72, 1, 1.4, 2], [0, -.45, -.85, .6], [0, .45, -.45]);
  grids[8] = wide([.70, .92, 1.2, 1.6, 2.1], [0, -.45, -.85, .45, .8], [0, .5, -.5]);
  const short = [[1, 0, 0], [1, 0, -.6], [1, 0, .6], [1.5, 0, 0], [1.5, 0, -.7], [.75, 0, 0]];

  /* Yields between small pieces of work, so that thinking can be spread over many
     pictures. Returns {angle, power, sx, sy, kind, place, note}. */
  function* think(state, id = 'e', way = 'even') {
    const style = manner(way), base0 = ranks[rankOf(id)], rank = {...base0, aim: base0.aim * style.aim, pow: base0.pow * style.pow, trials: base0.trials && Math.max(2, Math.round(base0.trials * style.think))}, bold = Math.min(.985, rank.bold * style.bold), mode = state.mode, r = Physics.r, wideR = 2 * r, me = state.turn;
    // What comes to mind this time.
    const mind = {}, knows = w => mind[w] ??= Math.random() < rank.dare + (style.taste[w] ? .3 : 0);
    // What this player gives a kind of shot on top of its worth.
    const charm = o => o.type === 'pot' || o.wins && style.art < 0 ? 0 : Math.min(.125, style.art + (style.taste[o.type] || 0));
    // A long way of the cue ball over the cushions, a ball drawn back or sent with side.
    const dance = (c, got) => (style.route ? style.route * Math.min(3, got.rep.cueRails || 0) : 0) + style.spin * (Math.max(0, -c.sy) * .8 + Math.abs(c.sx) * .5);
    const plain = list => list.filter(b => !b.out).map(b => ({id: b.id, x: b.x, y: b.y}));
    const shot = (angle, power, sx = 0, sy = 0, kind = 'play') => kind === 'jump' ? {angle, power, sx, sy, kind, el: arch(angle)} : {angle, power, sx, sy, kind};
    // How steeply the cue must be held to get over the first ball in the way.
    function arch(angle) {
      const ux = Math.cos(angle), uy = Math.sin(angle), may = PoolStick.range(cue, angle, 'jump'); let near = 1e9;
      for (const b of balls) if (b.id !== cue.id) { const x = b.x - cue.x, y = b.y - cue.y, d = x * ux + y * uy; if (d > 0 && Math.abs(x * uy - y * ux) < wideR) near = Math.min(near, d); }
      const up = Math.asin(Math.min(1, 1.1 * wideR / near));
      return Math.round(clamp(Math.atan(Math.tan(Math.min(1.5, up)) / .73) * 180 / PI + 4, Math.max(may.least, 36), Math.max(may.most, 34)));
    }
    // The stroke as the hand really makes it.
    function played(c) {
      const p = {...c}, hard = 1 + .35 * Math.abs(c.sx) + .5 * Math.max(0, c.power - .5) + (c.kind === 'jump' || c.kind === 'masse' ? .5 : 0), art = c.note && c.note !== 'safe' ? rank.craft : 1;
      p.angle += gauss() * Math.hypot(rank.aim * hard * art, chance[c.note] || 0);
      p.power = clamp(p.power * (1 + gauss() * rank.pow * art), .05, 1);
      p.sx += gauss() * rank.tip; p.sy += gauss() * rank.tip;
      const l = Math.hypot(p.sx, p.sy);
      if (l > .95) { p.sx *= .95 / l; p.sy *= .95 / l; }
      // The ball and the pocket it means, as it would tell them to the other player.
      if (state.calls && !state.opening) { const {rep} = run(c, balls, true); p.call = rep.pots.find(q => q.id !== state.cueId) || {id: legal[0], pocket: 0}; }
      return p;
    }
    const balls = plain(state.balls), cue = balls.find(b => b.id === state.cueId);
    const high = (c, list) => Math.max(c.sy, PoolStick.lowest(list.find(b => b.id === cue.id), c, list));
    const fire = (list, c) => Physics.shoot(list, cue.id, c.angle, c.power, c.sx, high(c, list), c.kind, null, 0, +PoolStick.steep(list.find(b => b.id === cue.id), c).toFixed(4));
    const legal = Rules.legalIds(state), targets = balls.filter(b => legal.includes(b.id));
    if (!cue || !targets.length) return shot(0, .3);
    if (mode === 'carom' || mode === 'three') return yield* carom();
    if (state.opening && !state.inHand) {
      if (mode === 'snooker') return played(shot(.0306, .952));
      const head = targets.reduce((a, b) => b.x < a.x ? b : a), known = breaks[mode === '9' ? state.high ? state.home ? 'highHome' : 'high' : state.home ? 'home' : '9' : mode];
      if (rank.aim > .0032 || !known) return played(shot(direction(cue, head) + (mode === '9' ? state.high ? .003 : state.home ? -.016 : .009 : mode === '10' ? -.014 : -.007), rank.aim > .005 ? .82 : .95, 0, 0, rank.aim > .005 ? 'play' : 'break'));
      const [x, y, off, power, sy] = known, place = {x, y};
      return {...played(shot(direction(place, head) + off, power, 0, sy, 'break')), place};
    }

    /* ---- What lies open ---- */
    const holes = Physics.pockets.map((h, i) => {
      // Aim at the middle of the mouth. half: how far its edges are from there.
      const mid = i % 3 === 1, c = Physics.corner, sx = h.x > 500 ? -1 : 1, sy = h.y > 250 ? -1 : 1;
      return mid ? {mid, x: 500, y: h.y > 250 ? 500 : 0, axis: h.y > 250 ? PI / 2 : -PI / 2, half: Physics.side, i} :
        {mid, x: (h.x > 500 ? 1000 : 0) + sx * c / 2, y: (h.y > 250 ? 500 : 0) + sy * c / 2, axis: Math.atan2(-sy, -sx), half: c / Math.SQRT2, i};
    });
    // Room to either side for a ball that rolls into a mouth from this direction.
    const room = (h, dir) => { const k = Math.cos(wrap(dir - h.axis)); return k < (h.mid ? .52 : .55) ? -1 : h.half * k - r + (h.mid ? 1.2 : 2.6); };
    // Is the lane from a to b free of balls other than these two?
    function free(a, b, list, x1, x2, gap = wideR) {
      const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
      for (const o of list) {
        if (o.id === x1 || o.id === x2 || o.out) continue;
        const t = clamp(((o.x - a.x) * dx + (o.y - a.y) * dy) / l2, 0, 1);
        if ((a.x + t * dx - o.x) ** 2 + (a.y + t * dy - o.y) ** 2 < gap * gap) return false;
      }
      return true;
    }
    const onBed = p => p.x > r - .2 && p.x < 1000.2 - r && p.y > r - .2 && p.y < 500.2 - r;
    // How finely a cut must be aimed: allowed error of the cue's angle.
    function fine(from, t, ghost, allow) {
      const D = distance(from, t), a = wrap(direction(from, ghost) - direction(from, t)), b = D * Math.sin(a), q = wideR * wideR - b * b;
      return allow / Math.max(.4, D * Math.cos(a) / Math.sqrt(Math.max(9, q)) - 1);
    }
    const sigma = Math.hypot(rank.aim, .00022), guess = kind => Math.hypot(sigma * rank.craft, chance[kind]) / rank.hope;
    // Chance to pot: straight geometry only, quick enough to judge a whole table.
    function odds(from, t, h, list, cueId) {
      const dir = direction(t, h), side = room(h, dir);
      if (side <= 0) return 0;
      const ghost = offset(t, dir, -wideR);
      if (!onBed(ghost)) return 0;
      const cut = Math.cos(wrap(direction(from, ghost) - dir));
      if (cut < .17 || !free(t, h, list, t.id, cueId, wideR + .4) || !free(from, ghost, list, t.id, cueId, wideR + .3)) return 0;
      const chance = inside(fine(from, t, ghost, Math.atan(side / Math.max(20, distance(t, h)))) / sigma);
      // Thin cuts are harder to judge than their angle says.
      return chance * (1 - .25 * Math.max(0, .55 - cut) - (rank.aim > .003 ? .35 * Math.max(0, .8 - cut) : 0));
    }
    // Shots left for the player who has this group still on the table.
    function left(s) {
      const on = s.balls.filter(b => !b.out && b.id);
      if (mode === 'snooker') return 4;
      if (Number(mode) && mode !== '8') return Math.max(1, on.length);
      const g = s.groups[s.turn], own = on.filter(b => b.id !== 8 && (!g || (b.id < 8) === (g === 'Trơn')));
      return (g ? own.length : Math.max(1, Math.ceil(own.length / 2))) + 1;
    }
    // Chance to win for whoever is at the table, with p for the first shot.
    const worth = (p, n) => { const run = p * Math.pow(rank.keep, n - 1); return run + (1 - run) * (.27 + .26 * p); };
    function best(s) {
      const white = s.balls.find(b => b.id === s.cueId);
      if (s.inHand || !white || white.out) return .97;
      const ids = Rules.legalIds(s); let p = 0;
      for (const t of s.balls) if (!t.out && ids.includes(t.id)) for (const h of holes) p = Math.max(p, odds(white, t, h, s.balls, s.cueId));
      return Math.max(.07, p);
    }

    /* How well the cue ball lies for the next ball, 0 to 1: close to it, at a handy
       angle, off the cushion and on the side that leads to the ball after it. */
    const soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    function stand(s) {
      if (s.over) return s.winner === me ? 1 : 0;
      const white = s.balls.find(b => b.id === s.cueId);
      if (s.turn !== me || s.inHand || !white || white.out) return 0;
      const ids = Rules.legalIds(s), more = left(s) > 1, turns = Number(mode) && mode !== '8', edge = Math.min(white.x, 1000 - white.x, white.y, 500 - white.y) - r;
      let top = 0, second = 0;
      for (const t of s.balls) if (!t.out && ids.includes(t.id)) {
        // In the games with a fixed order the ball after this one is known.
        const then = turns ? s.balls.reduce((a, b) => !b.out && b.id > t.id && (!a || b.id < a.id) ? b : a, null) : null;
        let mine = 0;
        for (const h of holes) {
          const p = odds(white, t, h, s.balls, s.cueId); if (p < .05) continue;
          const dir = direction(t, h), ghost = offset(t, dir, -wideR), D = distance(white, ghost), go = direction(white, ghost), turn = wrap(go - dir), cut = Math.abs(turn) * 180 / PI;
          const near = (.72 + .28 * soft(15, 75, D)) * (1 - .8 * soft(210, 820, D));
          const angle = more ? (.82 + .18 * soft(2, 10, cut)) * (1 - .75 * soft(34, 72, cut)) : 1 - .8 * soft(12, 68, cut);
          const lead = then && cut > 6 ? .84 + .16 * Math.cos(wrap(dir + Math.sign(turn) * PI / 2 - direction(ghost, then))) : .92;
          mine = Math.max(mine, p * near * angle * lead * (.78 + .22 * soft(1, 16, edge)) * (1 - .3 * soft(260, 800, distance(t, h))));
        }
        if (mine > top) { second = top; top = mine; } else second = Math.max(second, mine);
      }
      // With a free choice of balls a second open one is worth something too.
      return top + .25 * second * (1 - top);
    }
    const shape = got => rank.shape && got.res.success ? rank.shape * (stand(got.next) - .5) : 0;

    /* ---- Trying a shot ---- */
    // Close to a rail the tip cannot get low on the cue ball, for nobody.
    function run(c, from = balls, exact = false) {
      const list = from.map(b => ({id: b.id, x: b.x, y: b.y}));
      if (c.place && from === balls) Object.assign(list.find(b => b.id === cue.id), c.place);
      const rep = fire(list, c);
      if (exact) while (Physics.step(list, 2, rep)); else Physics.run(list, rep);
      return {list, rep};
    }
    function result(c, s = state, exact = false) {
      const {list, rep} = run(c, s === state ? balls : plain(s.balls), exact);
      const next = {...s, balls: list, score: [...s.score], groups: [...s.groups], opening: false, call: c.note === 'push' ? {push: true} : 'free'};
      const res = Rules.finish(next, rep);
      return {next, res, rep, points: next.score[me] - s.score[me]};
    }
    // The chance to win once the balls lie still, seen from this side of the table.
    function value(o, p = best(o.next)) {
      if (o.next.over) return o.next.winner === me ? 1 : 0;
      const w = worth(p, left(o.next));
      return o.next.turn === me && !(o.res.foul) ? w + (mode === 'snooker' ? .028 * o.points : 0) : 1 - w;
    }
    /* Finds the line for a shot with only the balls that take part in it.
       roll: the ball that has to arrive at goal, after so many cushions. */
    function solve(c, cast, roll, goal, rails, slope) {
      let a = c.angle, a0 = 0, m0 = null;
      for (let i = 0; i < 6; i++) {
        const list = cast.map(b => ({id: b.id, x: b.x, y: b.y})), rep = fire(list, {...c, angle: a});
        const who = cast.findIndex(b => b.id === roll), direct = roll === cue.id;
        let miss = null, count = 0, time = -1;
        Physics.run(list, rep, bodies => {
          const b = bodies[who];
          if (b.railTime !== time) { time = b.railTime; count++; }
          if (!direct && rep.first === null || !(b.vx || b.vy) || b.out) return b.out && !direct;
          if (count < rails) return false;
          const d = Math.hypot(goal.x - b.x, goal.y - b.y), v = Math.hypot(b.vx, b.vy), along = ((goal.x - b.x) * b.vx + (goal.y - b.y) * b.vy) / v;
          // After a cushion the path still bends a little: measure late.
          if (rails && d > 130 && along > 60 && count === rails) return false;
          miss = along > 0 ? ((goal.y - b.y) * b.vx - (goal.x - b.x) * b.vy) / v : null;
          return true;
        });
        if (miss === null) { if (m0 === null) return null; a = (a + a0) / 2; continue; }
        if (Math.abs(miss) < .25) return {angle: a, slope};
        if (m0 !== null && Math.abs(a - a0) > 1e-7) { const k = (miss - m0) / (a - a0); if (Math.abs(k) > 20) slope = k; }
        a0 = a; m0 = miss;
        a -= clamp(miss / slope, -.06, .06);
      }
      return Math.abs(m0) < 2.5 ? {angle: a0, slope} : null;
    }

    /* ---- The shots on offer ---- */
    const offers = [], order = {pot: 0, kick: .3, bank: .12, combo: .08, jump: .12};
    const placeable = (p, t) => p.x > r + 4 && p.x < 996 - r && p.y > r + 4 && p.y < 496 - r && balls.every(o => o.id === cue.id || distance(o, p) > wideR + 1.5) &&
      Physics.pockets.every(h => distance(h, p) > h.r + r) && distance(p, t) > wideR + 6;
    function basePower(travel, length, cut) { return clamp(.135 + .00012 * travel + .00022 * length + .22 * (1 - cut), .15, .7); }
    const add = o => { if (o.p > .015) offers.push(o); };
    for (const t of targets) for (const h of holes) {
      const dir = direction(t, h), ghost = offset(t, dir, -wideR), length = distance(t, h);
      const from = !state.inHand ? [cue] : [0, .32, -.32, .6, -.6].flatMap(k => [95, 170, 280].map(d => offset(ghost, dir + k, -d))).filter(p => placeable(p, t));
      for (const f of from) {
        const p = odds(f, t, h, balls, cue.id), cut = Math.cos(wrap(direction(f, ghost) - dir));
        const base = {t, h, from: f, goal: h, roll: t.id, rails: 0, cast: [{...f, id: cue.id}, t], power: basePower(distance(f, ghost), length, cut), angle: direction(f, ghost)};
        const slack = fine(f, t, ghost, Math.atan(Math.max(0, room(h, dir)) / Math.max(20, length)));
        if (p > 0) add({...base, type: 'pot', p, slack});
        else if (knows('jump') && !state.inHand && cut > .5 && distance(f, ghost) > 70 && room(h, dir) > 0 && onBed(ghost) && free(t, h, balls, t.id, cue.id) && !free(f, ghost, balls, t.id, cue.id)) {
          const q = inside(fine(f, t, ghost, Math.atan(room(h, dir) / Math.max(20, length))) / guess('jump') / 1.5);
          add({...base, type: 'jump', slack: slack * .8, p: q * .8, kind: 'jump', forces: [.08, .16, .25, .36, .5, .68]});
        }
        if (state.inHand) continue;
        // Cộng: this ball drives another one in.
        if (knows('combo') && mode !== 'snooker') for (const o of balls) {
          if (o === t || o.id === cue.id) continue;
          if (!Number(mode) || mode === '8') { const g = state.groups[me]; if (o.id === 8 || !g || (o.id < 8) !== (g === 'Trơn')) continue; }
          const d2 = direction(o, h), g2 = offset(o, d2, -wideR), dt = direction(t, g2), g1 = offset(t, dt, -wideR);
          if (room(h, d2) <= 0 || !onBed(g2) || !onBed(g1) || Math.cos(wrap(dt - d2)) < .6 || Math.cos(wrap(direction(f, g1) - dt)) < .45) continue;
          if (!free(o, h, balls, o.id, cue.id) || !free(t, g2, balls, t.id, o.id) || !free(f, g1, balls, t.id, cue.id)) continue;
          const a1 = Math.atan(room(h, d2) / Math.max(20, distance(o, h))), a2 = fine(t, o, g2, a1), slack = fine(f, t, g1, a2), q = inside(slack / guess('combo'));
          add({t, h, from: f, goal: h, roll: o.id, rails: 0, cast: [{...f, id: cue.id}, t, o], power: basePower(distance(f, g1), distance(t, o) + distance(o, h), .7), angle: direction(f, g1), type: 'combo', slack: slack * .9, p: q * .9, wins: String(o.id) === mode});
        }
      }
      yield;
    }
    if (!state.inHand) {
      const mirror = (p, k) => k === 0 ? {x: p.x, y: 2 * r - p.y} : k === 1 ? {x: 2000 - 2 * r - p.x, y: p.y} : k === 2 ? {x: p.x, y: 1000 - 2 * r - p.y} : {x: 2 * r - p.x, y: p.y};
      // Where a mirrored line meets the cushion, unless there is a pocket.
      const touch = (a, m, k) => {
        const u = k === 0 ? (r - a.y) / (m.y - a.y) : k === 2 ? (500 - r - a.y) / (m.y - a.y) : k === 1 ? (1000 - r - a.x) / (m.x - a.x) : (r - a.x) / (m.x - a.x);
        if (!(u > .02 && u < .98)) return null;
        const q = {x: a.x + u * (m.x - a.x), y: a.y + u * (m.y - a.y)}, c = Physics.corner + r;
        return k % 2 ? (q.y > c && q.y < 500 - c ? q : null) : (q.x > c && q.x < 1000 - c && Math.abs(q.x - 500) > Physics.side + r ? q : null);
      };
      for (const t of targets) for (let k = 0; k < 4; k++) {
        // Cân: the object ball goes in off one cushion.
        if (knows('bank')) for (const h of holes) {
          const m = mirror(h, k), q = touch(t, m, k);
          if (!q || distance(q, h) < 60) continue;
          const dir = direction(t, m), ghost = offset(t, dir, -wideR), cut = Math.cos(wrap(direction(cue, ghost) - dir)), side = room(h, direction(q, h));
          if (side <= 0 || cut < .5 || !onBed(ghost) || !free(cue, ghost, balls, t.id, cue.id) || !free(t, q, balls, t.id, cue.id) || !free(q, h, balls, t.id, cue.id)) continue;
          const way = distance(t, m), slack = fine(cue, t, ghost, Math.atan(side / way)), p = inside(slack / Math.hypot(guess('bank'), rank.pow * .010, rank.eye / rank.hope)) * .86;
          add({t, h, from: cue, goal: h, roll: t.id, rails: 1, cast: [cue, t], power: basePower(distance(cue, ghost), way * 1.25, cut) + .06, angle: direction(cue, ghost), type: 'bank', slack: slack * .8, p});
        }
        // A băng: the cue ball goes round by a cushion and pots.
        if (knows('kick')) for (const h of holes) {
          const dir = direction(t, h), ghost = offset(t, dir, -wideR), m = mirror(ghost, k), q = touch(cue, m, k), side = room(h, dir);
          if (!q || side <= 0 || !onBed(ghost)) continue;
          if (Math.cos(wrap(direction(q, ghost) - dir)) < .5 || !free(cue, q, balls, cue.id, t.id) || !free(q, ghost, balls, cue.id, t.id) || !free(t, h, balls, t.id, cue.id)) continue;
          const slack = fine({x: ghost.x + (q.x - ghost.x) / distance(q, ghost) * distance(cue, m), y: ghost.y + (q.y - ghost.y) / distance(q, ghost) * distance(cue, m)}, t, ghost, Math.atan(side / Math.max(20, distance(t, h)))), p = inside(slack / Math.hypot(guess('kick'), rank.pow * .010, rank.eye / rank.hope)) * .8;
          add({t, h, from: cue, goal: h, roll: t.id, rails: 0, cast: [cue, t], power: basePower(distance(cue, m), distance(t, h), .8) + .05, angle: direction(cue, m), type: 'kick', slack: slack * .75, p});
        }
      }
      yield;
    }

    /* ---- Choosing ---- */
    const likes = o => o.p + (o.wins ? .25 : 0) - order[o.type] + 1.6 * charm(o) - (mode === 'snooker' && o.t.id > 15 ? -.02 * (o.t.id - 14) : 0) + (rank.look < 3 ? .25 * Math.random() - .0004 * distance(o.from, o.t) : 0);
    offers.sort((a, b) => likes(b) - likes(a));
    // With the cue ball in hand many places serve the same pot: keep them varied.
    const seen = {}, list = [];
    for (const o of offers) {
      const key = o.type + o.t.id + '-' + o.h.i; seen[key] = (seen[key] || 0) + 1;
      if (seen[key] <= (state.inHand ? 4 : 1) && list.length < rank.look + (state.inHand ? 4 : 0)) list.push(o);
    }
    let found = [];
    const note = o => o.type === 'pot' ? '' : o.type;
    const total = f => f.p * (f.after + f.lies) + (1 - f.p) * .36 + f.fancy + style.pace * (f.c.power - .4) * 2;
    // One pot tried with one force and spin: null if it does not work.
    function* attempt(o, power, sx, sy) {
      const c = {...shot(o.angle, power, sx, sy, o.kind || 'play'), place: state.inHand ? {x: o.from.x, y: o.from.y} : null, note: note(o)};
      // The lowest ranks aim at the ball they see and know nothing of throw.
      if (rank.aim < .015 || o.type !== 'pot') {
        const D = distance(o.from, o.t), slope = Math.max(.4, D / wideR - 1) * Math.max(40, distance(o.t, o.h));
        const line = solve(c, o.cast, o.roll, o.goal, o.rails, slope);
        if (!line) { yield; return null; }
        c.angle = line.angle + (o.rails || o.type === 'kick' ? gauss() * rank.eye : 0);
      }
      if (rank.look < 3) return {c, v: o.p, o};
      const got = result(c); yield;
      if (!got.res.success) return null;
      // Fast balls find a pocket less willing.
      const p = clamp(o.p * (1 - .16 * Math.max(0, c.power - .38) - .05 * Math.abs(sx)), 0, 1);
      const after = value(got, rank.ahead ? undefined : .4);
      // How often a steady hand would make it, and what it costs to try anyway. The
      // better the player, the more readily such a shot is left alone.
      const steady = inside(o.slack / .0016), risky = Math.max(0, style.nerve * (style.taste[o.type] ? .6 : 1) - steady);
      const f = {c, o, p, after, got, lies: shape(got), fancy: charm(o) + dance(c, got) - risky * (rank.aim < .0032 ? 2 : .6), risky};
      f.v = total(f); return f;
    }
    for (const o of list) {
      const forces = o.forces;
      const tries = forces ? forces.map(f => [f, 0, 0]) : grids[o.type === 'pot' ? rank.grid : Math.min(rank.grid, 5)];
      for (const [f, sx, sy] of tries) {
        const got = yield* attempt(o, forces ? f : clamp(o.power * f, .09, .92), sx, sy);
        if (got) found.push(got);
        if (got && rank.look < 3) break;
      }
    }
    found.sort((a, b) => b.v - a.v);
    if (rank.look < 3 && found.length && found[0].o.p > .03) return {...played(found[0].c), note: found[0].c.note};

    // The force of the best ones is settled more finely: it decides where the cue ball stops.
    if (rank.ahead) for (const f of found.slice(0, 2 * rank.ahead + 1)) if (!f.got.next.over) {
      const {power, sx, sy} = f.c;
      for (const k of rank.ahead > 1 ? [.80, .88, .94, 1.07, 1.14, 1.23] : [.86, 1.15]) {
        const got = yield* attempt(f.o, clamp(power * k, .07, .92), sx, sy);
        if (got && got.v > f.v) Object.assign(f, got);
      }
    }
    found.sort((a, b) => b.v - a.v);

    /* Looking further ahead: from where the balls would lie, is there a shot that
       leads on to the one after it? This is what solves a rack. */
    function* onward(s, depth) {
      const white = s.balls.find(b => b.id === s.cueId), ids = Rules.legalIds(s), from = plain(s.balls), opts = [];
      if (s.over || s.inHand || !white || white.out) return null;
      for (const t of from) if (ids.includes(t.id)) for (const h of holes) { const p = odds(white, t, h, from, s.cueId); if (p > .12) opts.push({t, h, p}); }
      opts.sort((a, b) => b.p - a.p);
      let top = 0;
      for (const o of opts.slice(0, depth > 1 ? 2 : 1)) {
        const dir = direction(o.t, o.h), ghost = offset(o.t, dir, -wideR), cut = Math.cos(wrap(direction(white, ghost) - dir)), base = basePower(distance(white, ghost), distance(o.t, o.h), cut);
        const slope = Math.max(.4, distance(white, o.t) / wideR - 1) * Math.max(40, distance(o.t, o.h)), rest = [];
        for (const [f, sx, sy] of short) {
          const c = shot(direction(white, ghost), clamp(base * f, .09, .9), sx, sy), line = solve(c, [{...white, id: cue.id}, o.t], o.t.id, o.h, 0, slope);
          if (!line) continue;
          c.angle = line.angle;
          const got = result(c, s); yield;
          if (got.res.success) rest.push({got, v: value(got)});
        }
        rest.sort((a, b) => b.v - a.v);
        if (!rest.length) { top = Math.max(top, o.p * .3); continue; }
        let v = rest[0].v;
        if (depth > 1) for (const q of rest.slice(0, 2)) { const w = yield* onward(q.got.next, depth - 1); if (w !== null) v = Math.max(v, w); }
        top = Math.max(top, o.p * v + (1 - o.p) * .36);
      }
      return opts.length ? top : null;
    }
    if (rank.ahead > 1) {
      const few = found.slice(0, rank.ahead > 2 ? 9 : 7);
      for (const f of few) {
        if (f.got.next.over) continue;
        const w = yield* onward(f.got.next, rank.ahead - 1);
        if (w !== null) { f.after = .35 * f.after + .65 * w; f.v = total(f); }
      }
      few.sort((a, b) => b.v - a.v); found = few;
    }
    // Rehearse the best ones with the hand as it is.
    if (rank.trials) {
      const few = found.slice(0, rank.trials > 5 ? 5 : 3);
      for (const f of few) {
        let sum = 0, in1 = 0;
        for (let i = 0; i < rank.trials; i++) { const got = result(played(f.c)); yield; sum += value(got) + shape(got); in1 += got.res.success; }
        f.p = .5 * f.p + .5 * (in1 + .5) / (rank.trials + 1);
        f.v = .5 * f.v + .5 * (sum / rank.trials + f.fancy);
      }
      few.sort((a, b) => b.v - a.v); found = few;
    }

    /* ---- No good pot: hide the cue ball, or at least hit something ---- */
    // A careful player is fond of a safety only when it really leaves nothing.
    const tucked = got => { const p = got.next.over || got.next.turn === me ? 1 : best(got.next); return style.hide * (style.hide < 0 ? 1 : clamp(1.25 - 2.5 * p, -1, 1)); };
    const top = found[0];
    /* Right after the break, with nothing good to play: a push out. It should leave a shot
       that can be seen but is a coin toss, for the other player may take it or hand it back. */
    const open = t => [0, .5, -.5, .85, -.85].some(k => { const d = distance(cue, t), a = direction(cue, t) + Math.asin(clamp(k * wideR / d, -1, 1)); return free(cue, offset(cue, a, Math.max(0, d - wideR * Math.sqrt(1 - k * k))), balls, t.id, cue.id); });
    if (state.push && rank.look > 3 && !state.inHand && (!top || top.p < .4) && !open(targets[0])) {
      let good = null;
      for (let i = 0; i < 40; i++) {
        const c = {...shot(i * PI / 20 + gauss() * .05, [.09, .15, .22, .3][i % 4]), note: 'push'}, got = result(c); yield;
        if (got.res.foul || got.next.over) continue;
        const p = best(got.next), v = -Math.abs(p - .42);
        if (!good || v > good.v) good = {c, v};
      }
      if (good && good.v > -.3) return {...played(good.c), note: 'push'};
    }
    if (!top || knows('safe') && (top.p < bold || top.risky > 0)) {
      const plays = [];
      const consider = function* (c) {
        const got = result(c); yield;
        if (got.res.foul || got.next.over && got.next.winner !== me) { plays.push({c, v: got.res.foul ? .02 : 0, got}); return; }
        // A safety that also pots is simply a pot.
        if (got.res.success && c.note === 'safe') c.note = '';
        plays.push({c, got, v: value(got) + (c.note === 'safe' || !c.note ? tucked(got) : 0)});
      };
      const near = targets.slice().sort((a, b) => distance(cue, a) - distance(cue, b)).slice(0, mode === '9' || mode === '10' || mode === '6' ? 1 : 3);
      const deep = rank.look > 7, forces = deep ? [.07, .11, .16, .22, .30, .40, .52] : rank.look > 6 ? [.10, .16, .24, .36, .5] : [.18, .32, .5];
      const thick = deep ? [0, .22, -.22, .45, -.45, .66, -.66, .82, -.82, .94, -.94] : rank.look > 6 ? [0, .35, -.35, .65, -.65, .88, -.88] : [0, .5, -.5, .85, -.85];
      if (!state.inHand) for (const t of near) {
        for (const k of thick) {
          const a = direction(cue, t) + Math.asin(clamp(k * wideR / distance(cue, t), -1, 1)), at = offset(cue, a, Math.max(0, distance(cue, t) - wideR * Math.sqrt(1 - k * k)));
          if (free(cue, at, balls, t.id, cue.id)) {
            if (!knows('safe')) { yield* consider(shot(a, .34)); continue; }
            for (const f of forces) for (const sy of rank.look > 7 ? [0, -.6, .6] : [0]) yield* consider({...shot(a, f, 0, sy), note: 'safe'});
          } else if (knows('jump') && Math.abs(k) < .6) for (const f of rank.look > 6 ? [.1, .22, .36, .55] : [.2, .45]) yield* consider({...shot(a, f, 0, 0, 'jump'), note: 'jump'});
        }
        // Round the ball in the way with a massé, for those who can, close enough to a rail.
        if (rank.look > 6 && !free(cue, offset(t, direction(cue, t), -wideR), balls, t.id, cue.id) && knows('masse') && (style.art > 0 || Math.random() < .4 || !plays.some(p => p.v > .1))) for (const s of [1, -1]) for (const [el, f] of [[50, .56], [50, .74], [58, .6], [58, .8], [66, .72]]) {
          // The ball sets out this far beside the target and comes back to it.
          const out = direction(cue, t) - s * (el * .9 - 21) * PI / 180, may = PoolStick.range(cue, out, 'masse').most; if (may < el) continue;
          for (let k = -3; k <= 3; k++) yield* consider({...shot(out + k * .045, f, s * .85, 0, 'masse'), el, note: 'masse'});
        }
        // A băng: round by one cushion to a ball that is hidden.
        const hidden = !plays.some(p => p.v > .1);
        for (let k = 0; k < 4 && (hidden || knows('safe')); k++) {
          const m = k === 0 ? {x: t.x, y: 2 * r - t.y} : k === 1 ? {x: 2000 - 2 * r - t.x, y: t.y} : k === 2 ? {x: t.x, y: 1000 - 2 * r - t.y} : {x: 2 * r - t.x, y: t.y};
          for (const f of rank.look > 6 ? [.28, .4, .55] : [.4]) {
            const c = {...shot(direction(cue, m), f), note: 'kick'};
            const line = solve(c, [cue], cue.id, t, 1, -distance(cue, m));
            if (line) c.angle = line.angle;
            c.angle += gauss() * rank.eye;
            for (const d of rank.look > 6 ? [0, .6, -.6] : [0]) yield* consider({...c, angle: c.angle + d * r / distance(cue, m)});
          }
        }
      }
      plays.sort((a, b) => b.v - a.v);
      const few = plays.slice(0, deep ? 7 : 4);
      if (rank.trials) {
        for (const f of few) { let sum = 0; for (let i = 0; i < rank.trials; i++) { const got = result(played(f.c)); yield; sum += value(got) + (f.c.note === 'safe' ? tucked(got) : 0); } f.v = .3 * f.v + .7 * sum / rank.trials; }
        few.sort((a, b) => b.v - a.v);
      }
      if (few.length && (!top || few[0].v > top.v + (rank.bold < .6 ? .06 : .01))) return {...played(few[0].c), note: few[0].c.note || ''};
    }
    if (!top) return played(shot(direction(cue, targets[0]) , .4));

    /* The line is settled on the exact model: the middle of all lines that pot. */
    if (rank.aim < .0025) {
      const c = top.c, hits = a => { const g = result({...c, angle: a}, state, true); return g.res.success; };
      const width = Math.max(.0006, Math.min(.012, rank.aim * 2));
      let lo = 0, hi = 0;
      const ok = hits(c.angle); yield;
      if (ok) {
        for (let i = 1; i < 6; i++) { if (!hits(c.angle + i * width / 2)) break; hi = i; yield; }
        for (let i = 1; i < 6; i++) { if (!hits(c.angle - i * width / 2)) break; lo = i; yield; }
        c.angle += (hi - lo) * width / 4;
      } else for (const i of [1, -1, 2, -2, 3, -3, 5, -5]) { const good = hits(c.angle + i * width / 2); yield; if (good) { c.angle += (i + Math.sign(i) * .5) * width / 2; break; } }
    }
    return {...played(top.c), note: top.c.note, sure: top.p};

    /* ---- Carom ---- */
    function* carom() {
      const three = mode === 'three', tries = Math.round(14 + 150 * Math.pow(1 - Math.min(1, Math.log(rank.aim / .0004) / Math.log(45)), 1.4));
      // Across cuts of both object balls, compare the way of the cue ball with the
      // moving second ball, including the count of cushions. Then improve the best.
      let top = null, near = Infinity, scale = 0;
      const cuts = [-.78, .78, -.47, .47, -.94, .94, -.24, .24, 0], phase = Math.random() < .5 ? 1 : -1, good = [];
      for (let i = 0; i < tries * (three ? 3 : 2); i++) {
        const object = targets[i % targets.length], span = Math.asin(Math.min(1, wideR / distance(cue, object))), j = Math.floor(i / targets.length);
        const cut = phase * (cuts[j] ?? Math.random() * 1.92 - .96), power = three ? .45 + .5 * Math.random() : .25 + .35 * Math.random();
        const side = three ? (j % 3 === 0 ? 0 : Math.sign(cut) * .6 * (j % 3 === 1 ? 1 : -1)) : gauss() * .2;
        let c = shot(direction(cue, object) + span * cut, power, side, clamp(gauss() * .3, -.7, .7));
        if (top && i > 6 && i % 3 === 1 && near < 145) c = {...top, angle: top.angle + gauss() * scale * (near < 60 ? .05 : .12)};
        const list = balls.map(b => ({id: b.id, x: b.x, y: b.y})), rep = fire(list, c);
        let miss = Infinity, second = -1, done = false;
        const mine = list.findIndex(b => b.id === cue.id);
        Physics.run(list, rep, bodies => {
          if (rep.first === null) return false;
          if (!legal.includes(rep.first)) return true;
          if (second < 0) second = bodies.findIndex(b => b.id !== cue.id && b.id !== rep.first);
          const hit = rep.hits.find(h => h.id === bodies[second].id);
          if (hit) { done = !three || hit.rails >= 3; return true; }
          if (!three || rep.cueRails >= 3) miss = Math.min(miss, distance(bodies[mine], bodies[second]));
          return rep.cueRails > 7;
        });
        yield;
        if (done) { good.push(c); miss = 0; if (good.length >= 1 + tries / 30) break; }
        if (!top || miss < near) { top = c; near = miss; scale = span; }
      }
      if (!good.length) return played(top);
      // Of the lines that work, the one that forgives the most.
      let choice = good[0], most = -1;
      if (rank.trials) for (const c of good) {
        let n = 0;
        for (let i = 0; i < rank.trials + 2; i++) { const got = result(played(c)); yield; n += got.res.success; }
        if (n > most) { most = n; choice = c; }
      }
      return played(choice);
    }
  }
  function plan(state, id, way) {
    const g = think(state, id, way);
    for (;;) { const n = g.next(); if (n.done) return n.value; }
  }
  globalThis.CPU = {ranks, styles, tempers, likings, manner, rankOf, think, plan};
});

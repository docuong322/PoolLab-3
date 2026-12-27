/* The record of a match. A shot is a blow on balls that lie still, and the same
   blow on the same balls always gives the same picture, so it is enough to keep
   those two. From what each shot did, the best moments are picked. */
(() => {
  'use strict';
  const KEEP = 8;
  globalThis.createReel = ({get, put}) => {
    let tapes = get('tapes', []).filter(t => t?.shots?.length), tape = null, late = 0;
    const save = () => { clearTimeout(late); late = setTimeout(() => put('tapes', tapes.filter(t => t.shots.length)), 400); };
    // A match begins, or goes on after the game was closed.
    function begin(info) {
      tape = tapes.find(t => t.id === info.id) || null;
      if (!tape) { tape = {...info, won: [0, 0], done: false, shots: []}; tapes = [tape, ...tapes.filter(t => t.shots.length)].slice(0, KEEP); }
      return tape;
    }
    // r: rack, n: number of the shot in it, w: who, b: balls, s: shot, x: blow, c: cue, q: cue ball.
    function shot(state, s, blow, rack, n) {
      if (!tape) return;
      const id = Catalog.cues[s.kind || 'play'] && s.club;
      tape.shots.push({r: rack, n, w: state.turn, q: state.cueId, o: state.opening ? 1 : 0, b: state.balls.filter(b => !b.out).map(b => [b.id, b.x, b.y]), s: [s.angle, s.power, s.sx, s.sy, s.kind || 'play', s.el], x: blow, c: id || null});
    }
    // What came of it. e: the report of the physics, res: the word of the rules.
    function result(e, res, state) {
      const t = tape?.shots[tape.shots.length - 1]; if (!t || t.m != null) return;
      const at = id => { const b = t.b.find(b => b[0] === id); return b && {x: b[1], y: b[2]}; }, white = at(t.q), pots = (e.pots || []).filter(p => p.id !== t.q), tags = [];
      t.m = res.message; t.ok = res.success ? 1 : 0; t.f = res.foul ? 1 : 0; t.p = pots.map(p => p.id);
      const before = tape.shots[tape.shots.length - 2]; t.run = t.ok ? (before && before.r === t.r && before.w === t.w && before.ok ? before.run : 0) + 1 : 0;
      let v = 0; const say = (what, k) => { tags.push(what); v += k; };
      if (t.ok && pots.length && !t.o) {
        const first = e.first, hit = e.hits?.[0], ball = at(first);
        if (t.s[4] === 'jump') say('Nhảy bi', 44);
        if (t.s[4] === 'masse') say('Masse', 52);
        if (hit?.rails) say('A băng', 38);
        if (pots.some(p => (e.railBalls || []).includes(p.id))) say('Cân băng', 32);
        else if (pots.some(p => p.id !== first)) say('Đánh cộng', 26);
        else if (white && ball) { const hole = Physics.pockets[pots[0].pocket], far = Math.hypot(ball.x - white.x, ball.y - white.y) + (hole ? Math.hypot(hole.x - ball.x, hole.y - ball.y) : 0); if (far > 940) say('Sút xa', 14 + (far - 940) / 14);
          if (hole) { const a = Math.atan2(ball.y - white.y, ball.x - white.x), b = Math.atan2(hole.y - ball.y, hole.x - ball.x), cut = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); if (cut > 1.05) say('Cắt mỏng', 12 + (cut - 1.05) * 40); } }
      }
      if (!Physics.pockets.length && t.ok) { const n = Math.max(0, ...(e.hits || []).map(h => h.rails || 0)); if (n >= 3) say(n + ' băng', 12 + n * 4); }
      if (pots.length > 1 && t.ok) say('Vào ' + pots.length + ' bi', 12 * pots.length);
      if (t.o && pots.length && t.ok) v += 8;
      if (t.o && state.over && state.winner === t.w) say('Phá ăn luôn', 60);
      if (state.over) { t.e = state.winner; if (state.winner === t.w) say(t.run >= 5 ? (Physics.pockets.length ? 'Dọn bàn ' : 'Chuỗi ') + t.run + ' cú' : 'Cú kết ván', t.run >= 5 ? 46 : 26); }
      t.t = tags; t.v = Math.round(v); save();
    }
    // The score of the match, once a rack is over.
    function score(race) { if (!tape) return; tape.won = [...race.won]; tape.done = !!race.done; tape.at = Date.now(); save(); }
    // A shot taken back is forgotten.
    function back(rack, n) { if (!tape) return; tape.shots = tape.shots.filter(t => t.r < rack || t.r === rack && t.n < n); save(); }
    /* The best moments in the order they happened: at most ten, each with what is
       special about it; the ball that won a rack is always among them. */
    function best(t, rack = null) {
      const all = t.shots.filter(s => s.m != null && (rack == null || s.r === rack));
      let top = all.filter(s => s.v >= 20).sort((a, b) => b.v - a.v).slice(0, 10);
      if (top.length < 5) top = top.concat(all.filter(s => s.ok && (s.p?.length || !Physics.pockets.length) && !top.includes(s)).sort((a, b) => (b.v || 0) - (a.v || 0) || b.run - a.run).slice(0, 5 - top.length));
      return top.sort((a, b) => a.r - b.r || a.n - b.n);
    }
    return {begin, shot, result, score, back, best, get tape() { return tape; }, get tapes() { return tapes.filter(t => t.shots.some(s => s.m != null)); }, none() { tape = null; }, drop(id) { tapes = tapes.filter(t => t.id !== id); if (tape?.id === id) tape = null; save(); }};
  };
})();

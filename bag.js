/* The player's coins and belongings, and the shop where one buys the other. */
(() => {
  'use strict';
  const {shelves, first} = Catalog;
  const names = {play: 'Cơ đánh', break: 'Cơ phá', jump: 'Cơ nhảy', table: 'Bàn', balls: 'Bộ bi', arena: 'Không gian', people: 'Cơ thủ'};
  // What a won rack is worth. Longer games pay more.
  const pay = {h: 15, g: 20, f: 25, e: 30, d: 40, c: 50, b: 60, a: 80, cn: 110, net: 60, local: 10, solo: 15, lesson: 40};
  const weight = {'6': .7, chinese: 1.2, snooker: 2.2, carom: 1.2, three: 1.6};

  // Bars from 1 to 5 that tell the items of a shelf apart.
  const bar = (label, v) => '<span class="stat"><i>' + label + '</i><b style="--v:' + Math.round(Math.max(.08, Math.min(1, v)) * 100) + '%"></b></span>';
  function stats(shelf, item) {
    if (shelf === 'arena' || shelf === 'balls') return '';
    if (shelf === 'people') return '<span class="stat"><i>Trình độ</i><em>' + (item.league === 'pro' ? item.level === 'cn' ? 'Chuyên nghiệp' : 'Hạng ' + CPU.ranks[item.level].name : 'Tự chọn hạng') + '</em></span><span class="stat"><i>Lối đánh</i><em>' + CPU.styles[item.style].name + '</em></span><span class="stat"><i>Tính cách</i><em>' + CPU.tempers[item.temper].name + '</em></span>' + (item.likes?.length ? '<span class="stat"><i>Sở thích</i><em>' + item.likes.map(k => CPU.likings[k].name).join(', ') + '</em></span>' : '');
    if (shelf === 'table') {
      const m = item.make;
      return bar('Băng nảy', (m.rebound - .92) / .15) + bar('Ăn áp phê', (m.grip - .15) / .075) + bar('Nỉ nhanh', (50 - m.roll) / 12) + '<span class="stat"><i>Lỗ góc</i><em>' + item.mouth + '</em></span>';
    }
    return bar('Lực', (item.force - .95) / .14) + bar('Áp phê', (item.spin - .95) / .22) + bar('Đỡ lệch', (1.12 - item.slip) / .6) + '<span class="stat"><i>Đầu cơ</i><em>' + item.tip + ' mm</em></span>';
  }

  globalThis.createBag = ({get, put, ico, openBox, close, notice, bind, changed, tryOut, bell, redraw, person}) => {
    const own = Object.assign({coins: 500, items: {}, use: {}}, get('bag', {}));
    // An item tried in the practice room; forgotten when a match starts.
    let trial = {}, shelf = 'play';
    const save = () => put('bag', own);
    // The test build owns everything (build.js); purchases stay as they were.
    // Otherwise the owner's list says what is free, what costs coins and what is shut.
    const open = Locks.open, shut = (s, id) => !!Locks.of(s, id).shut, cost = (s, id) => Locks.of(s, id).price;
    const has = (s, id) => open || !shut(s, id) && (!cost(s, id) || !!own.items[s + ':' + id]);
    // Looked at in the shop, not chosen yet.
    let peek = {};
    const using = s => peek[s] || trial[s] || (shelves[s][own.use[s]] && has(s, own.use[s]) ? own.use[s] : first(s));
    const item = s => shelves[s][using(s)];
    function earn(n) { n = Math.round(n); if (n > 0) { own.coins += n; save(); } return n; }
    const coins = (n = own.coins) => '<span class="coins">' + ico('coin') + n.toLocaleString('vi-VN') + '</span>';


    /* ---- The shop: one thing in the middle of the screen, turned with a finger ---- */
    const $ = id => document.getElementById(id), hall = $('gallery'), pad = $('galleryPad');
    let open3d = false, id = '', after = null, eye = null, touched = 0, held = new Map(), span = null;
    const list = () => shelf === 'people' ? Catalog.people : shelves[shelf], kindOf = () => shelf in Catalog.cues ? 'cue' : shelf;
    const badge = k => has(shelf, k) ? '' : shut(shelf, k) ? '<i class="lock">' + ico('lock') + '</i>' : '<i class="lock cost">' + cost(shelf, k).toLocaleString('vi-VN') + '</i>';
    const picture = k => 'shop/' + (shelf === 'people' ? 'face' : shelf) + '-' + k + '.jpg';
    const fresh = () => ({yaw: 0, pitch: 0, zoom: 1, roll: 0, slide: 0});
    function shop(at = shelf, back = null) {
      after = back; open3d = true; close(); hall.hidden = false; document.body.classList.add('shopping');
      $('galleryTabs').innerHTML = Object.entries(names).map(([k, n]) => '<button data-shelf="' + k + '">' + n + '</button>').join('');
      for (const b of $('galleryTabs').children) b.onclick = () => stand(b.dataset.shelf);
      stand(at);
    }
    function stand(at) {
      const was = shelf; shelf = at; for (const b of $('galleryTabs').children) b.classList.toggle('selected', b.dataset.shelf === at);
      $('galleryTabs').querySelector('.selected').scrollIntoView({block: 'nearest', inline: 'center'});
      $('galleryList').className = shelf === 'people' ? 'faces' : ''; $('galleryList').innerHTML = Object.entries(list()).map(([k, v], i, all) => (v.group && v.group !== all[i - 1]?.[1].group ? '<h4>' + Catalog.groups[v.group] + '</h4>' : '') + '<button data-item="' + k + '"' + (shut(shelf, k) ? ' class="shut"' : '') + '><img src="' + picture(k) + '" alt="" loading="lazy" decoding="async">' + badge(k) + '<span>' + (shelf === 'people' ? person.name(k) : v.name.replace(/^PoolLab (?!Club)/, '')) + '</span></button>').join('');
      for (const b of $('galleryList').querySelectorAll('button')) b.onclick = () => look(b.dataset.item);
      const scene = Object.keys(peek).length; if (scene && was !== at) { peek = {}; redraw(true); }
      look(shelf === 'people' ? person.mine() : using(shelf), true);
    }
    // Take another thing off the shelf.
    function look(k, start = false) {
      id = k; eye = start ? fresh() : {...fresh(), yaw: kindOf() === 'cue' ? 0 : eye.yaw}; eye.roll = list()[k]?.face || 0; // the side with the head of the dragon first touched = performance.now() - 1500;
      for (const b of $('galleryList').children) b.classList.toggle('selected', b.dataset.item === id);
      $('galleryList').querySelector('.selected')?.scrollIntoView({block: 'nearest'});
      if (['table', 'arena', 'balls'].includes(shelf) && using(shelf) !== id) { peek = {[shelf]: id}; redraw(true); }
      card(); redraw();
    }
    function card() {
      const v = list()[id], people = shelf === 'people'; $('galleryCoins').innerHTML = coins();
      const price = cost(shelf, id), dear = price > own.coins, buy = '<button class="primary" data-do="buy"' + (dear ? ' disabled' : '') + '>' + ico('coin') + price.toLocaleString('vi-VN') + '</button>';
      let keys;
      if (shut(shelf, id)) keys = '<button class="secondary" disabled>' + ico('lock') + 'Chưa mở</button>';
      else if (people && !has(shelf, id)) keys = buy;
      else if (people) keys = '<button class="' + (person.mine() === id ? 'secondary" disabled>Đang là bạn' : 'primary" data-do="mine">Làm nhân vật của tôi') + '</button><button class="secondary" data-do="foe"' + (person.foe() === id ? ' disabled>Đang là đối thủ' : '>Chọn làm đối thủ') + '</button>';
      else {
        const mine = has(shelf, id), chosen = !trial[shelf] && (shelves[shelf][own.use[shelf]] && has(shelf, own.use[shelf]) ? own.use[shelf] : first(shelf)) === id;
        keys = chosen && mine ? '<button class="secondary" disabled>Đang dùng</button>' : mine ? '<button class="primary" data-do="use">Dùng</button>' :
          buy + '<button class="secondary" data-do="try">Dùng thử</button>';
      }
      $('galleryCard').innerHTML = '<h2>' + (people ? person.name(id) : v.name) + '</h2><small>' + (people ? Catalog.groups[v.group] : v.type || names[shelf]) + '</small><p>' + (shut(shelf, id) ? (people ? 'Cơ thủ này' : 'Món này') + ' chưa mở. Gửi mã máy <b class="mark">' + Locks.code + '</b> cho chủ game để xin mở.' : v.info) + '</p><div class="stats">' + stats(shelf, v) + '</div><div class="wact">' + keys + '</div>' +
        '<p class="fine">' + (open ? people ? '' : 'Bản dùng thử: mọi món đều đã mở.' : shut(shelf, id) || has(shelf, id) ? '' : dearText(price)) + '</p>';
      for (const b of $('galleryCard').querySelectorAll('[data-do]')) b.onclick = () => act(b, v);
    }
    const dearText = price => price > own.coins ? 'Còn thiếu ' + (price - own.coins).toLocaleString('vi-VN') + ' xu. Thắng ván đấu và học bài để có thêm.' : '';
    function act(b, v) {
      const what = b.dataset.do;
      if (what === 'mine' || what === 'foe') { person.set(what, id); card(); return; }
      if (what === 'try') { const s = shelf, k = id; after = null; leave(); trial = {[s]: k}; tryOut(s, v); return; }
      if (what === 'buy') {
        // The second tap pays, so nobody spends coins by accident.
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lại để mua'; return; }
        const price = cost(shelf, id); if (price > own.coins || has(shelf, id) || shut(shelf, id)) return;
        own.coins -= price; own.items[shelf + ':' + id] = 1; bell('win', 720); $('galleryList').querySelector('.selected .lock')?.remove();
        if (shelf === 'people') { save(); card(); return; }
      }
      delete trial[shelf]; own.use[shelf] = id; save(); if (peek[shelf] === id) peek = {}; changed(shelf); card();
    }
    function leave() {
      if (!open3d) return false;
      open3d = false; hall.hidden = true; document.body.classList.remove('shopping'); held.clear(); span = null;
      peek = {}; redraw(true, true); const f = after; after = null; f?.(); return true;
    }
    $('galleryClose').onclick = leave;
    pad.onpointerdown = e => { if (held.size > 1) return; pad.setPointerCapture(e.pointerId); held.set(e.pointerId, {x: e.clientX, y: e.clientY}); touched = performance.now(); if (held.size === 2) { const [a, b] = held.values(); span = {d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), zoom: eye.zoom}; } };
    pad.onpointermove = e => {
      const at = held.get(e.pointerId); if (!at) return; const dx = e.clientX - at.x, dy = e.clientY - at.y; at.x = e.clientX; at.y = e.clientY; touched = performance.now();
      const v = createStage.views[kindOf()], cue = kindOf() === 'cue';
      if (held.size === 2 && span) { const [a, b] = held.values(); eye.zoom = Math.min(v.far / v.min, Math.max(v.far / v.max, span.zoom * Math.hypot(a.x - b.x, a.y - b.y) / span.d)); }
      // A finger rolls the cue; once it is close, it also moves along it.
      else if (cue) { eye.roll += dy * .014; if (eye.zoom > 1.25) eye.slide = Math.min(165, Math.max(-165, eye.slide + dx * .42 / eye.zoom)); else eye.yaw = Math.min(1.9, Math.max(-.9, eye.yaw + dx * .006)); }
      else { eye.yaw += dx * .0075 / Math.max(1, eye.zoom * .7); eye.pitch = Math.min(v.high - v.pitch, Math.max(v.low - v.pitch, eye.pitch + dy * .005)); }
      if (eye.zoom <= 1.25) eye.slide *= .9; redraw();
    };
    pad.onpointerup = pad.onpointercancel = e => { held.delete(e.pointerId); span = null; };
    pad.ondblclick = () => { const z = eye.zoom; eye = fresh(); eye.zoom = z > 1.2 ? 1 : 2.4; redraw(); };
    pad.onwheel = e => { const v = createStage.views[kindOf()]; eye.zoom = Math.min(v.far / v.min, Math.max(v.far / v.max, eye.zoom * Math.exp(-e.deltaY * .0012))); touched = performance.now(); redraw(); };
    // What the table shows while the shop is open.
    const rack = {mode: '8', balls: [], cueId: 0, turn: 0}, none = {mode: '8', balls: [], cueId: 0}, spread = {mode: '8', balls: [], cueId: 0};
    function view(dt, now) {
      if (!open3d) return null;
      if (!rack.balls.length) {
        rack.balls = Rules.rack('8'); let i = 0; const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
        for (let row = 0; row < 5; row++) for (let j = 0; j <= row; j++) spread.balls.push({id: order[i++], x: 455 + row * 25, y: 250 + (j - row / 2) * 29, out: false}); spread.balls.push({id: 0, x: 418, y: 250, out: false});
      }
      // Left alone, it turns by itself.
      const idle = now - touched, turning = !held.size && idle > 1600 && idle < 45000, kind = kindOf(), k = Math.min(1, (idle - 1600) / 900);
      if (turning) { if (kind === 'cue') eye.roll += dt * .42 * k; else eye.yaw += dt * (kind === 'arena' ? .07 : kind === 'people' ? -.35 : .16) * k; }
      const v = list()[id], stage = {kind, id: shelf + id, item: v, ...eye, lift: kind === 'people' ? 222 : 0, long: shelf === 'jump' ? PoolStick.kinds.jump.long : 1, shift: eye.zoom > 0 ? shiftOf() : 0};
      return {state: kind === 'cue' ? none : kind === 'balls' ? spread : rack, moving: turning, opts: {dt, stage, shot: {angle: 0, power: 0, sx: 0, sy: 0, kind: 'play'}, gap: 10, cueShow: 0, armShow: 0, align: 1, people: kind === 'people' ? [{who: id, name: person.name(id), turn: true, aims: false, at: [500, 640, Math.PI / 2], look: {x: 520, y: 1400}, club: shelves.play[using('play')]}] : []}};
    }
    // The middle of the free part of the screen, left of the card.
    // Measured when the card changes, not in every picture: asking makes the page lay itself out.
    let shiftAt = '', shiftIs = 0;
    const shiftOf = () => { const key = [id, innerWidth, innerHeight].join(); if (key !== shiftAt) { shiftAt = key; shiftIs = measure(); } return shiftIs; };
    const measure = () => { const w = innerWidth || 1, a = $('galleryList').getBoundingClientRect().right, b = $('galleryCard').getBoundingClientRect().left; return -((a + b) / w - 1); };
    // The owner's list was changed while the game is running.
    Locks.changed(() => { if (open3d) { const k = id; stand(shelf); if (k in list()) look(k); } changed('list'); });
    return {earn, coins, shop, leave, view, badge(s, k) { const was = shelf; shelf = s; const b = badge(k); shelf = was; return b; }, shut, get showing() { return open3d; }, using, item, has, own,
      reward: (what, mode) => Math.round(pay[what] * (weight[mode] || 1) / 5) * 5,
      get trying() { return Object.keys(trial).length > 0; },
      endTrial() { const was = Object.keys(trial); trial = {}; return was; }};
  };
})();

/* The door of the web edition. The owner decides on his own page (server/, /quan-ly) which
   phones may play, for how long, and what is opened for them. Every phone has a code, which
   it shows, and a secret key, which it does not: an approved code is tied to the first phone
   that comes with it, so neither the link nor the code opens anything for somebody else.
   The game itself is loaded only after the door has opened.
   data-game: the scripts of the game in their order, written by build.py. */
(() => {
  'use strict';
  if (!document.getElementById('oldWeb').hidden) return;
  const scripts = document.currentScript.dataset.game.split(' '), hall = (globalThis.PoolBuild || {}).hall || '', home = (globalThis.PoolBuild || {}).home || 'gioi-thieu.html';
  const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', SIZE = 6, DAY = 86400e3, AWAY = 3 * DAY;
  const clean = s => s.toUpperCase().replace(/O/g, '0').replace(/[^0-9A-Z]/g, '').replace(/0/g, 'Q').replace(/[1I]/g, 'L');
  let deaf = false, tel = '', odd = false;
  const get = k => { try { return JSON.parse(localStorage.getItem('poollab.' + k)); } catch { return null; } };
  const put = (k, v) => { try { if (v === null) localStorage.removeItem('poollab.' + k); else localStorage.setItem('poollab.' + k, JSON.stringify(v)); } catch { deaf = true; } };
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const alone = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true;
  // Browsers inside chat apps keep their own store, and so does the iPhone's home screen.
  const inside = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(ua) || ios && !alone && !/Safari\//.test(ua);
  // One phone, one code: a phone only shows it when started from the home screen. In Safari
  // and Chrome stands how to get there, everywhere else how to get to Safari or Chrome.
  const phone = ios || /Android/.test(ua), browse = phone && !alone; globalThis.hideCode = browse;
  const other = inside || !alone && (ios ? /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\/|coc_coc/i.test(ua) : /Android/.test(ua) && /SamsungBrowser|Firefox|EdgA|OPR\/|UCBrowser|MiuiBrowser|HuaweiBrowser|HeyTapBrowser|VivoBrowser|DuckDuckGo|coc_coc/i.test(ua));
  let anyway = false, offer = null;
  addEventListener('beforeinstallprompt', e => { if (playing) return; e.preventDefault(); offer = e; if (shown === 'code') show('code'); });
  addEventListener('appinstalled', () => { offer = null; say('Đã thêm xong. Đóng trang này rồi mở PoolLab 3 từ màn hình chính để lấy mã.'); });
  // From the old address of the game: first unpack what this phone had there, then start anew with it.
  const nha = new URLSearchParams(location.search).get('nha');
  if (Doi.good(nha) && get('nha') !== nha && !(get('door') && !browse)) {
    const box = document.createElement('section'); box.id = 'door'; box.innerHTML = '<div class="card"><img src="icon/icon-192.png" alt="" width="76" height="76"><div><h1>PoolLab 3</h1><p>Đang chuyển mã máy và đồ của bạn sang địa chỉ mới…</p></div></div>'; document.body.append(box);
    const go = async () => {
      const r = await Doi.arrive(hall, nha); if (r === 'net') { box.querySelector('p').textContent = 'Chưa nối được máy chủ. Kiểm tra mạng, game tự thử lại.'; setTimeout(go, 5000); return; }
      put('nha', nha); location.reload();
    }; go(); return;
  }
  // The same code as in locks.js, and the same key as in ranks.js. Both stay as they are for
  // as long as the phone keeps them, whatever the owner does. The home screen of an iPhone
  // has a store of its own: the address brings it the code ("may"), and body, what this
  // phone looks like, sees to it that it does not count on another one.
  const valid = c => typeof c === 'string' && c.length === SIZE && clean(c) === c, asked0 = new URLSearchParams(location.search);
  const body = (() => { let h = 7; for (const c of [Math.min(screen.width, screen.height), (devicePixelRatio || 1).toFixed(2), navigator.hardwareConcurrency, new Date().getTimezoneOffset()].join('/')) h = Math.imul(h, 31) + c.charCodeAt(0) >>> 0; return h.toString(36); })();
  const cookie = k => (new RegExp('(?:^|; )' + k + '=(\\w+)').exec(document.cookie) || [])[1];
  const [may, mays] = (asked0.get('may') || '').split('.'), isKey = k => typeof k === 'string' && /^[0-9a-f]{32}$/.test(k);
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(SIZE)), v => ABC[v & 31]).join('');
  let code = get('device'), secret = get('rankkey');
  if (!isKey(secret)) { secret = cookie('poollab_khoa'); if (!isKey(secret)) secret = Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join(''); put('rankkey', secret); }
  if (!valid(code)) { code = alone && valid(may) && (!mays || mays === body) ? may : valid(cookie('poollab_ma')) ? cookie('poollab_ma') : random(); put('device', code); }
  // Who invited: the link of the presenting page brings it. In Chrome the icon starts without it, so it is kept.
  const gt = clean(asked0.get('gt') || ''); if (valid(gt) && gt !== code && !get('ref')) put('ref', gt);
  const note = () => { try { for (const [k, v] of [['poollab_ma', code], ['poollab_khoa', secret]]) document.cookie = k + '=' + v + ';max-age=34000000;path=' + location.pathname.replace(/[^/]*$/, '') + ';samesite=strict' + (location.protocol === 'https:' ? ';secure' : ''); } catch {} };
  note();
  function dress() {
    const q = new URLSearchParams(location.search); q.delete('may'); if (alone || !ios) q.delete('nha');
    if (ios && !alone) q.set('may', code + '.' + body);
    const to = location.pathname + (String(q) ? '?' + q : '') + location.hash;
    if (to !== location.pathname + location.search + location.hash) try { history.replaceState(history.state, '', to); } catch {}
  }
  dress();
  // Without a start address of its own the home screen of an iPhone keeps the one shown now.
  if (ios) document.querySelector('link[rel=manifest]')?.remove();

  /* What the hall says: 'ok' (until: milliseconds that are left, items: opened for this
     phone alone), 'wait', 'over' the trial has ended, 'off' shut by the owner; null when it
     could not be asked. A browser in which nobody plays only looks and is not written down. */
  const known = () => get('door')?.code === code;
  async function ask(path, more) {
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 9000);
    try { const r = await fetch(hall + path, {method: 'POST', cache: 'no-store', signal: stop.signal, body: JSON.stringify({code, key: secret, ...more})}); return r.ok ? await r.json() : null; }
    catch { return null; } finally { clearTimeout(late); }
  }
  async function verdict(again) {
    const look = browse && !anyway && !known(), v = await ask('/cua', {look: look || undefined, ua, body, ref: get('ref') || undefined});
    if (!v || !['ok', 'wait', 'over', 'off', 'other'].includes(v.state)) return null;
    // This code belongs to another phone: take a new one.
    if (v.state === 'other') { put('door', null); if (again || look) return {state: 'wait'}; code = random(); put('device', code); note(); dress(); return verdict(true); }
    tel = v.tel || ''; odd = !!v.sus;
    if (v.state === 'ok') {
      put('door', {code, t: Date.now(), until: v.until ? Date.now() + v.until : 0});
      const items = String(v.items || ''); if (items !== (get('items') || '')) { put('items', items || null); globalThis.Locks?.own(items); }
    } else put('door', null);
    return v;
  }
  // Without a net the last answer counts for three days, a trial only until its end.
  const still = () => { const d = get('door'), now = Date.now(); return !!d && d.code === code && now - d.t < AWAY && now > d.t - DAY && !(d.until && now > d.until); };

  const page = document.createElement('section'); page.id = 'door'; page.setAttribute('aria-live', 'polite');
  let playing = false;
  // Reading and paying upright, playing lengthwise. Only an installed app may turn the screen; elsewhere this does nothing.
  const turn_ = way => { try { screen.orientation.lock(way).catch(() => {}); } catch {} };
  function play() {
    turn_('landscape');
    if (playing) return; playing = true;
    navigator.storage?.persist?.().catch(() => {});
    for (const src of scripts) { const s = document.createElement('script'); s.src = src; s.async = false; document.body.append(s); }
    globalThis.Quay?.close(); globalThis.Quay?.home();
    if (page.isConnected) { page.classList.add('gone'); setTimeout(() => page.remove(), 500); }
    // The owner may shut a phone at any time, and a trial comes to its end: then the door
    // closes at once, whatever is on the table.
    let last = 0, busy = false;
    const look = async () => {
      if (busy || document.hidden || Date.now() - last < 20e3) return; last = Date.now(); busy = true;
      try { const v = await verdict(); if (v ? v.state !== 'ok' : !still()) location.reload(); } finally { busy = false; }
    };
    globalThis.askDoor = () => { last = 0; look(); };
    look(); setInterval(look, 120e3); document.addEventListener('visibilitychange', look);
  }

  const shareIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/></svg>';
  const wrap = (body, keys, hint) => '<div class="card"><img src="icon/icon-192.png" alt="" width="76" height="76"><div><h1>PoolLab 3</h1>' + body + '<div class="keys">' + keys + '</div>' + (hint ? '<p class="hint">' + hint + '</p>' : '') + '</div></div>';
  const key = (id, text, main) => '<button id="' + id + '" class="' + (main ? 'primary' : 'secondary') + '">' + text + '</button>';
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
  const say = t => { const p = document.getElementById('doorSays'); if (p) p.textContent = t; };
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; page.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok;
  }
  // Out of a chat app, straight into Chrome.
  const leap = () => { const q = new URLSearchParams(location.search); const to = location.origin + location.pathname + '?' + q; location.href = 'intent://' + to.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(to) + ';end'; };
  // Who comes with an invitation to a room and has the game already.
  let shown = '';
  function show(what) {
    shown = what; if (what === 'code') turn_('portrait'); if (!page.isConnected) document.body.append(page);
    if (what === 'wait') page.innerHTML = wrap('<p id="doorSays">Đang mở…</p>', '');
    if (what === 'code' && other && !anyway) {
      const to = ios ? 'Safari' : 'Chrome';
      page.innerHTML = wrap('<p>' + (inside ? 'Bạn đang mở trong ứng dụng nhắn tin. ' : '') + 'Hãy mở game bằng <b>' + to + '</b> để cài và chơi.</p>' + '<p id="doorSays">' + (ios ? (inside ? 'Bấm <b>⋯</b> hoặc nút chia sẻ ở góc màn hình, chọn <b>Mở bằng Safari</b>. Không thấy thì chép link rồi dán vào Safari.' : 'Chép link rồi dán vào Safari.') : '') + '</p>',
        (ios ? '' : key('doorOut', 'Mở bằng Chrome', true)) + key('doorLink', 'Chép link', ios), !ios && !inside ? '<a id="doorHere">Máy không có Chrome</a>' : '');
      on('doorOut', leap);
      on('doorLink', async () => { const q = new URLSearchParams(location.search); q.delete('may'); const link = location.origin + location.pathname + (String(q) ? '?' + q : ''); say(await copy(link) ? 'Đã chép link. Mở ' + to + ' rồi dán vào ô địa chỉ.' : link); });
      on('doorHere', () => { anyway = true; show('code'); });
      return;
    }
    if (what === 'code' && browse && !anyway) {
      page.innerHTML = wrap('<p>Thêm game vào màn hình chính, rồi mở từ <b>biểu tượng PoolLab 3</b> để lấy mã máy và chơi.</p>' + (ios ? '<ol><li>Bấm Chia sẻ ' + shareIcon + '. Không thấy thì bấm <b>⋯</b> trước.</li><li>Chọn <b>Thêm vào Màn hình chính</b>.</li><li>Bấm <b>Thêm</b>, rồi mở game từ biểu tượng.</li></ol>' : offer ? '' : '<ol><li>Bấm <b>⋮</b> ở góc trên.</li><li>Chọn <b>Thêm vào màn hình chính</b>, rồi <b>Cài đặt</b>.</li><li>Mở game từ biểu tượng.</li></ol>') + '<p id="doorSays"></p>',
        (offer ? key('doorAdd', 'Thêm vào màn hình chính', true) : '') + key('doorInfo', 'Xem hướng dẫn và bảng giá', !offer), ios ? '' : '<a id="doorHere">Mở từ biểu tượng vẫn thấy trang này</a>');
      on('doorInfo', () => { const by = get('ref'); location.href = home + (by ? '?gt=' + by : ''); });
      on('doorAdd', async () => { const o = offer; offer = null; o.prompt(); const c = await o.userChoice.catch(() => null); if (c?.outcome === 'accepted') say('Đang thêm… Xong thì mở PoolLab 3 từ màn hình chính để lấy mã.'); else show('code'); });
      on('doorHere', () => { anyway = true; show('code'); check(true); });
      return;
    }
    if (what === 'code') {
      page.innerHTML = wrap('<p>' + (why === 'over' ? 'Đã hết giờ dùng thử. Bấm <b>Mua</b> để chơi tiếp trên máy này.' : why === 'net' ? 'Chưa kiểm tra được máy này. Có mạng là game tự kiểm tra lại.' : why === 'off' ? 'Máy này đang bị khóa. Muốn chơi tiếp, gửi mã này cho người đã đưa link cho bạn.' : odd ? 'Máy này cần chủ game duyệt. Bấm <b>Nhắn chủ game</b> để gửi mã máy. Được duyệt xong, game tự mở.' : 'Máy này chưa được mở. Gửi mã cho người đã đưa link cho bạn. Được duyệt xong, game tự mở.') + '</p><small>Mã máy</small><strong id="doorMark">' + code.slice(0, 3) + ' ' + code.slice(3) + '</strong><p id="doorSays"></p>', (why === 'over' ? key('doorBuy', 'Mua', true) + key('doorInvite', 'Mời bạn') : '') + (odd ? key('doorTel', 'Nhắn chủ game', true) : '') + key('doorSend', 'Gửi mã', why !== 'over' && !odd) + (why === 'wait' ? key('doorBuy', 'Mua') : '') + key('doorTry', 'Kiểm tra lại'),
        '');
      on('doorBuy', () => Quay.open('mua')); on('doorInvite', () => Quay.open('moi'));
      on('doorTel', () => { location.href = home + '?ma=' + code + '#lienhe'; });
      if (deaf) say('Trình duyệt đang chặn lưu dữ liệu, hoặc đang ở tab ẩn danh. Hãy mở bằng tab thường rồi mới gửi mã.');
      on('doorSend', async () => {
        const text = 'Cho mình vào PoolLab 3 nhé. Mã máy: ' + code;
        if (navigator.share) try { await navigator.share({text}); return; } catch (e) { if (e.name === 'AbortError') return; }
        say(await copy(text) ? 'Đã chép mã. Dán vào tin nhắn để gửi.' : 'Chưa chép được, hãy gõ lại mã ở trên.');
      });
      on('doorTry', () => { say('Đang kiểm tra…'); check(true); });
    }
  }
  const clock = () => new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'});
  let busy = false, why = '', said = '', turn = 0;
  async function check(asking) {
    if (playing || busy || moving && !anyway) return; busy = true;
    const v = await verdict(); busy = false;
    if (v?.state === 'ok') { say('Đã được duyệt, đang mở…'); play(); return; }
    const now = v ? v.state : why || 'net'; if (shown === '' || shown === 'wait' || now !== why || said !== tel + odd) { why = now; said = tel + odd; show('code'); }
    if (shown === 'code' && !deaf && document.getElementById('doorTry')) say(v === null ? 'Chưa nối được máy chủ. Hãy kiểm tra mạng.' : asking ? 'Chưa được mở, kiểm tra lúc ' + clock() + '.' : document.getElementById('doorSays').textContent);
  }
  // Let in before: straight to the table, also without a net. The hall is asked afterwards.
  // Just come from the old address in a browser: first onto the home screen.
  const moving = browse && Doi.good(nha);
  if (moving) show('code'); else if (still()) { play(); return; }
  setTimeout(() => { if (!playing && !shown) show('wait'); }, 250);
  check(true);
  // Every ten seconds at first, while the owner has the code before him; later less often.
  setInterval(() => { if (!document.hidden && (turn++ < 30 || turn % 4 === 0)) check(false); }, 10e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { turn = 0; check(true); } });
})();

/* The door of the web edition. The owner writes down in tu-do.txt, under [Ai được vào],
   which phones may play; every other phone only sees its own code, to send to the owner.
   A link that is passed on opens this page on the next phone too, and that phone has
   another code. The game itself is loaded only after the door has opened.
   data-game: the scripts of the game in their order, written by build.py. */
(() => {
  'use strict';
  if (!document.getElementById('oldWeb').hidden) return;
  const scripts = document.currentScript.dataset.game.split(' '), source = (globalThis.PoolBuild || {}).source || '';
  const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', SIZE = 6, FRESH = 20 * 60e3;
  const plain = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
  const clean = s => s.toUpperCase().replace(/O/g, '0').replace(/[^0-9A-Z]/g, '').replace(/0/g, 'Q').replace(/[1I]/g, 'L');
  let deaf = false;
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
  // The same code as in locks.js: it stands in the settings of the game as well.
  // The address carries it over to the next store of the same phone. "may" only counts when
  // started from the home screen, "tu" only for a few minutes, so a link that is passed on
  // never brings the code to somebody else's phone.
  // The code of a store never changes once it is there, whatever the owner does with it.
  // body: what this phone looks like from every browser on it, so that an address that is
  // sent on within those minutes does not count on another phone.
  const valid = c => typeof c === 'string' && c.length === SIZE && clean(c) === c, asked0 = new URLSearchParams(location.search);
  const body = (() => { let h = 7; for (const c of [Math.min(screen.width, screen.height), (devicePixelRatio || 1).toFixed(2), navigator.hardwareConcurrency, new Date().getTimezoneOffset()].join('/')) h = Math.imul(h, 31) + c.charCodeAt(0) >>> 0; return h.toString(36); })();
  const cookie = (/(?:^|; )poollab_ma=(\w+)/.exec(document.cookie) || [])[1];
  const [from, when, whose] = (asked0.get('tu') || '').split('.'), [may, mays] = (asked0.get('may') || '').split('.');
  const brought = valid(from) && whose === body && Math.abs(Date.now() - parseInt(when, 36)) < 2 * 60e3 ? from : alone && valid(may) && (!mays || mays === body) ? may : null;
  let code = get('device');
  if (!valid(code)) { code = brought || (valid(cookie) ? cookie : Array.from(crypto.getRandomValues(new Uint8Array(SIZE)), v => ABC[v & 31]).join('')); put('device', code); }
  // Another code of this same phone: used only if the owner wrote down that one instead.
  else if (brought && brought !== code) put('kin', brought);
  const note = () => { try { document.cookie = 'poollab_ma=' + code + ';max-age=34000000;path=' + location.pathname.replace(/[^/]*$/, '') + ';samesite=strict' + (location.protocol === 'https:' ? ';secure' : ''); } catch {} };
  note();
  const pass = () => code + '.' + Date.now().toString(36) + '.' + body;
  function dress() {
    const q = new URLSearchParams(location.search); q.delete('may'); q.delete('tu');
    if (other && get('door')?.code === code) q.set('tu', pass()); else if (ios && !alone) q.set('may', code + '.' + body);
    const to = location.pathname + (String(q) ? '?' + q : '') + location.hash;
    if (to !== location.pathname + location.search + location.hash) try { history.replaceState(history.state, '', to); } catch {}
  }
  dress();
  if (other || ios && !alone) { setInterval(() => { if (!document.hidden) dress(); }, 60e3); setTimeout(dress, 12e3); }
  // Without a start address of its own the home screen of an iPhone keeps the one shown now.
  if (ios) document.querySelector('link[rel=manifest]')?.remove();

  // {lock, who}. A list without the section, or with "Khóa = tắt", lets everybody in.
  // Whoever got something opened under [Riêng từng máy] may of course come in too.
  function read(text) {
    let at = '', lock = false, off = false; const who = new Set();
    for (const raw of String(text).split(/\r?\n/)) {
      const line = raw.replace(/(^|\s)#.*$/, '').trim(); if (!line) continue;
      const head = /^\[(.+)\]$/.exec(line);
      if (head) { const p = plain(head[1]); at = /duocvao$/.test(p) ? 'door' : /^rieng/.test(p) ? 'own' : ''; if (at === 'door') lock = true; continue; }
      if (!at) continue;
      const cut = line.indexOf('='), name = cut < 0 ? line : line.slice(0, cut);
      if (at === 'door' && plain(name) === 'khoa') { if (/^(tat|khong|mo)$/.test(plain(line.slice(cut + 1)))) off = true; continue; }
      const c = clean(name); if (c.length === SIZE) who.add(c);
    }
    return {lock: lock && !off, who};
  }
  const opens = text => {
    const l = read(text); if (!l.lock || l.who.has(code)) return true;
    const kin = get('kin'); if (!valid(kin) || !l.who.has(kin)) return false;
    code = kin; put('device', code); put('kin', null); note(); return true;
  };

  // The copy beside the game may be some minutes old; the one from GitHub is the newest,
  // but may only be asked for now and then.
  async function ask(address, options) {
    const stop = globalThis.AbortController ? new AbortController() : null, late = setTimeout(() => stop && stop.abort(), 9000);
    try { const r = await fetch(address, {cache: 'no-store', signal: stop ? stop.signal : undefined, ...options}); if (!r.ok) return null; const t = await r.text(); return t.length < 200000 && /^\s*\[/m.test(t) ? t : null; }
    catch { return null; } finally { clearTimeout(late); }
  }
  const near = () => ask('tu-do.txt?t=' + Date.now());
  let asked = -1e9;
  const far = () => { if (!source || Date.now() - asked < 15e3) return Promise.resolve(null); asked = Date.now(); return ask(source, {headers: {Accept: 'application/vnd.github.raw'}}); };
  // true, false, or null when no list could be read.
  async function verdict(both) {
    const a = await near(); if (a !== null && opens(a)) return true;
    const b = both ? await far() : null; if (b !== null) return opens(b);
    return a === null ? null : false;
  }

  const page = document.createElement('section'); page.id = 'door'; page.setAttribute('aria-live', 'polite');
  let playing = false;
  function play() {
    if (playing) return; playing = true;
    if (get('door')?.code !== code) put('door', {code, t: Date.now()});
    navigator.storage?.persist?.().catch(() => {});
    for (const src of scripts) { const s = document.createElement('script'); s.src = src; s.async = false; document.body.append(s); }
    if (page.isConnected) { page.classList.add('gone'); setTimeout(() => page.remove(), 500); }
    // Taken off the list: shut again at once, whatever is on the table. The copy beside
    // the game is asked twice a minute; GitHub at a start, and before anybody is sent out,
    // because right after a phone was let in that copy may not know it yet.
    let out = false, last = 0, busy = false;
    const look = async () => {
      if (out || busy || document.hidden || Date.now() - last < 20e3) return; last = Date.now(); busy = true;
      try {
        let b = null; if (Date.now() - (get('far') || 0) > 3 * 60e3) { put('far', Date.now()); b = await far(); }
        if (b === null) { const a = await near(); if (a === null || opens(a)) return; b = await far(); if (b === null) { if (Date.now() - (get('door')?.t || 0) < FRESH) return; b = a; } }
        if (!opens(b)) { put('door', null); out = true; location.reload(); }
      } finally { busy = false; }
    };
    look(); setInterval(look, 30e3); document.addEventListener('visibilitychange', look);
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
  const roomWords = () => { const c = clean(asked0.get('phong') || asked0.get('xem') || ''); return valid(c) ? '<p>Đã có game? Mở từ biểu tượng, chọn <b>Online</b>, nhập mã phòng <b>' + c.slice(0, 3) + ' ' + c.slice(3) + '</b>.</p>' : ''; };
  let shown = '';
  function show(what) {
    shown = what; if (!page.isConnected) document.body.append(page);
    if (what === 'wait') page.innerHTML = wrap('<p id="doorSays">Đang mở…</p>', '');
    if (what === 'code' && other && !anyway) {
      const to = ios ? 'Safari' : 'Chrome', room = roomWords();
      page.innerHTML = wrap('<p>' + (inside ? 'Bạn đang mở trong ứng dụng nhắn tin. ' : '') + 'Hãy mở game bằng <b>' + to + '</b> để cài và chơi.</p>' + room + '<p id="doorSays">' + (ios ? (inside ? 'Bấm <b>⋯</b> hoặc nút chia sẻ ở góc màn hình, chọn <b>Mở bằng Safari</b>. Không thấy thì chép link rồi dán vào Safari.' : 'Chép link rồi dán vào Safari.') : '') + '</p>',
        (ios ? '' : key('doorOut', 'Mở bằng Chrome', true)) + key('doorLink', 'Chép link', ios), !ios && !inside ? '<a id="doorHere">Máy không có Chrome</a>' : '');
      on('doorOut', leap);
      on('doorLink', async () => { const q = new URLSearchParams(location.search); q.delete('tu'); q.delete('may'); const link = location.origin + location.pathname + (String(q) ? '?' + q : ''); say(await copy(link) ? 'Đã chép link. Mở ' + to + ' rồi dán vào ô địa chỉ.' : link); });
      on('doorHere', () => { anyway = true; show('code'); });
      return;
    }
    if (what === 'code' && browse && !anyway) {
      page.innerHTML = wrap('<p>Thêm game vào màn hình chính, rồi mở từ <b>biểu tượng PoolLab 3</b> để lấy mã máy và chơi.</p>' + roomWords() + (ios ? '<ol><li>Bấm Chia sẻ ' + shareIcon + '. Không thấy thì bấm <b>⋯</b> trước.</li><li>Chọn <b>Thêm vào Màn hình chính</b>.</li><li>Bấm <b>Thêm</b>, rồi mở game từ biểu tượng.</li></ol>' : offer ? '' : '<ol><li>Bấm <b>⋮</b> ở góc trên.</li><li>Chọn <b>Thêm vào màn hình chính</b>, rồi <b>Cài đặt</b>.</li><li>Mở game từ biểu tượng.</li></ol>') + '<p id="doorSays"></p>',
        offer ? key('doorAdd', 'Thêm vào màn hình chính', true) : '', ios ? '' : '<a id="doorHere">Mở từ biểu tượng vẫn thấy trang này</a>');
      on('doorAdd', async () => { const o = offer; offer = null; o.prompt(); const c = await o.userChoice.catch(() => null); if (c?.outcome === 'accepted') say('Đang thêm… Xong thì mở PoolLab 3 từ màn hình chính để lấy mã.'); else show('code'); });
      on('doorHere', () => { anyway = true; show('code'); });
      return;
    }
    if (what === 'code') {
      page.innerHTML = wrap('<p>Máy này chưa được mời. Gửi mã cho người đã đưa link cho bạn. Được duyệt xong, game tự mở.</p><small>Mã máy</small><strong id="doorMark">' + code.slice(0, 3) + ' ' + code.slice(3) + '</strong><p id="doorSays"></p>', key('doorSend', 'Gửi mã', true) + key('doorTry', 'Kiểm tra lại'),
        '');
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
  let busy = false, turn = 0;
  async function check(asking) {
    if (playing || busy) return; busy = true;
    const v = await verdict(asking || turn++ % 5 === 0); busy = false;
    if (v) { say('Đã được duyệt, đang mở…'); play(); return; }
    if (shown === '' || shown === 'wait') show('code');
    if (shown === 'code' && !deaf && document.getElementById('doorTry')) say(v === null ? 'Chưa có mạng nên chưa kiểm tra được.' : asking ? 'Chưa được duyệt, kiểm tra lúc ' + clock() + '.' : document.getElementById('doorSays').textContent);
  }
  // Let in before: straight to the table, also without a net. The list is looked at afterwards.
  if (get('door')?.code === code) { play(); return; }
  setTimeout(() => { if (!playing && !shown) show('wait'); }, 250);
  check(true);
  setInterval(() => { if (!document.hidden) check(false); }, 15e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(true); });
})();

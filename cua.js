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
  const inside = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(ua);
  // The same code as in locks.js: it stands in the settings of the game as well.
  // The address carries it over to the next store of the same phone. "may" only counts when
  // started from the home screen, "tu" only for a few minutes, so a link that is passed on
  // never brings the code to somebody else's phone.
  const valid = c => typeof c === 'string' && c.length === SIZE && clean(c) === c, asked0 = new URLSearchParams(location.search);
  let code = get('device'); const mine = valid(code), [from, when] = (asked0.get('tu') || '').split('.');
  if (!mine && alone && valid(asked0.get('may'))) { code = asked0.get('may'); put('device', code); }
  else if (valid(from) && Math.abs(Date.now() - parseInt(when, 36)) < 4 * 60e3 && !(mine && get('door')?.code === code)) { code = from; put('device', code); }
  else if (!mine) { code = Array.from(crypto.getRandomValues(new Uint8Array(SIZE)), v => ABC[v & 31]).join(''); put('device', code); }
  const pass = () => code + '.' + Date.now().toString(36);
  function dress() {
    const q = new URLSearchParams(location.search); q.delete('may'); q.delete('tu');
    if (inside) q.set('tu', pass()); else if (ios && !alone) q.set('may', code);
    const to = location.pathname + (String(q) ? '?' + q : '') + location.hash;
    if (to !== location.pathname + location.search + location.hash) try { history.replaceState(history.state, '', to); } catch {}
  }
  dress();
  if (inside || ios && !alone) { setInterval(() => { if (!document.hidden) dress(); }, 60e3); setTimeout(dress, 12e3); }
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
  const opens = text => { const l = read(text); return !l.lock || l.who.has(code); };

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
    // Taken off the list: shut again, but never in the middle of a match.
    let out = false, last = 0;
    const look = async () => {
      if (out || document.hidden || Date.now() - last < 60e3) return; last = Date.now();
      if (Date.now() - (get('door')?.t || 0) < FRESH) return;
      if (await verdict(true) === false) { put('door', null); out = true; }
    };
    setTimeout(look, 5000); document.addEventListener('visibilitychange', look);
    setInterval(() => { if (out && document.body.classList.contains('home') && document.getElementById('shade').hidden && document.getElementById('gallery').hidden) location.reload(); }, 1500);
  }

  const shareIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/></svg>';
  const wrap = (body, keys, hint) => '<div class="card"><img src="icon/icon-192.png" alt="" width="76" height="76"><div><h1>PoolLab 3</h1>' + body + '<div class="keys">' + keys + '</div>' + (hint ? '<p class="hint">' + hint + '</p>' : '') + '</div></div>';
  const key = (id, text, main) => '<button id="' + id + '" class="' + (main ? 'primary' : id === 'doorOut' ? 'quiet' : 'secondary') + '">' + text + '</button>';
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
  const say = t => { const p = document.getElementById('doorSays'); if (p) p.textContent = t; };
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; page.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok;
  }
  let shown = '';
  function show(what) {
    shown = what; if (!page.isConnected) document.body.append(page);
    if (what === 'wait') page.innerHTML = wrap('<p id="doorSays">Đang mở…</p>', '');
    if (what === 'code') {
      page.innerHTML = wrap('<p>Máy này chưa được mời. Gửi mã cho người đã đưa link cho bạn. Được duyệt xong, game tự mở.</p><small>Mã máy</small><strong id="doorMark">' + code.slice(0, 3) + ' ' + code.slice(3) + '</strong><p id="doorSays"></p>', key('doorSend', 'Gửi mã', true) + key('doorTry', 'Kiểm tra lại') + (inside && !ios ? key('doorOut', 'Mở bằng Chrome') : ''),
        inside ? (ios ? 'Để giữ được dữ liệu, nên bấm <b>⋯</b> rồi chọn mở bằng Safari.' : 'Để giữ được dữ liệu, nên chơi bằng Chrome.') : ios && !alone ? 'Muốn chơi toàn màn hình: bấm Chia sẻ ' + shareIcon + ' rồi chọn <b>Thêm vào Màn hình chính</b>.' : '');
      if (deaf) say('Trình duyệt đang chặn lưu dữ liệu, hoặc đang ở tab ẩn danh. Hãy mở bằng tab thường rồi mới gửi mã.');
      on('doorSend', async () => {
        const text = 'Cho mình vào PoolLab 3 nhé. Mã máy: ' + code;
        if (navigator.share) try { await navigator.share({text}); return; } catch (e) { if (e.name === 'AbortError') return; }
        say(await copy(text) ? 'Đã chép mã. Dán vào tin nhắn để gửi.' : 'Chưa chép được, hãy gõ lại mã ở trên.');
      });
      on('doorOut', () => { const q = new URLSearchParams(location.search); q.set('tu', pass()); const to = location.origin + location.pathname + '?' + q; location.href = 'intent://' + to.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(to) + ';end'; });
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
    if (shown === 'code' && !deaf) say(v === null ? 'Chưa có mạng nên chưa kiểm tra được.' : asking ? 'Chưa được duyệt, kiểm tra lúc ' + clock() + '.' : document.getElementById('doorSays').textContent);
  }
  // Let in before: straight to the table, also without a net. The list is looked at afterwards.
  if (get('door')?.code === code) { play(); return; }
  setTimeout(() => { if (!playing && !shown) show('wait'); }, 250);
  check(true);
  setInterval(() => { if (!document.hidden) check(false); }, 15e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(true); });
})();

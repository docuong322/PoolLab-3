/* Playing against strangers, and the ranking. The hall (server/) only brings two phones
   together and keeps the points; the match itself goes over the relays of net.js.
   Without an address in build.js there is no hall, and nothing of this is shown. */
(() => {
  'use strict';
  const site = globalThis.PoolBuild?.hall || '', get = (k, v) => { try { return JSON.parse(localStorage.getItem('poollab.' + k)) ?? v; } catch { return v; } };
  const put = (k, v) => { try { localStorage.setItem('poollab.' + k, JSON.stringify(v)); } catch {} };
  const Ranks = globalThis.Ranks = {on: !!site && !!globalThis.WebSocket && !!globalThis.crypto?.subtle};
  // Who I am in the ranking: a secret of this phone. The others never see it.
  const key = () => { let k = get('rankkey', ''); if (!/^[0-9a-f]{32}$/.test(k)) { k = Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join(''); put('rankkey', k); } return k; };
  // The app on Android hands no web page to the game, not even an answer like this one,
  // but sockets get through (MainActivity, shouldInterceptRequest).
  const line = (path, d) => new Promise(done => {
    let w; const end = r => { clearTimeout(t); if (w) { w.onclose = w.onmessage = null; try { w.close(); } catch {} } done(r); }, t = setTimeout(() => end({code: 0, why: 'net'}), 9000);
    try { w = new WebSocket(site.replace(/^http/, 'ws') + '/wait'); } catch { end({code: 0, why: 'net'}); return; }
    w.onopen = () => w.send(JSON.stringify({path, key: key(), ...d}));
    w.onmessage = e => { try { end(JSON.parse(e.data)); } catch { end({code: 0, why: 'net'}); } };
    w.onclose = () => end({code: 0, why: 'net'});
  });
  async function ask(path, d) {
    if (!/^http/.test(location.protocol)) return line(path, d);
    const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
    try { const r = await fetch(site + path, {method: 'POST', body: JSON.stringify({key: key(), ...d}), signal: c.signal, cache: 'no-store'}); return {code: r.status, ...await r.json()}; }
    catch { return {code: 0, why: 'net'}; } finally { clearTimeout(t); }
  }
  Ranks.me = (nick, avatar) => ask('/me', {nick, avatar});
  Ranks.top = () => ask('/top', {});
  Ranks.beat = match => ask('/beat', {match});
  Ranks.why = r => ({short: 'Tên cần có ít nhất 2 chữ.', rude: 'Tên này không dùng được. Hãy chọn tên khác.', taken: 'Tên này đã có người dùng. Hãy chọn tên khác.', busy: 'Máy chủ đang quá tải. Hãy thử lại sau ít phút.'})[r.why] || 'Chưa nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.';

  /* How a match ended. It is written down first: a phone that loses its connection at
     that moment tells it later. on(answer) is called again when the points are known. */
  const owed = () => get('rankowed', []).filter(o => Date.now() - o.at < 864e5), settle = m => put('rankowed', owed().filter(o => o.match !== m));
  async function tell(o, on, tries = 0) {
    const r = await ask('/done', {match: o.match, won: o.won, gone: o.gone});
    if (r.code === 200 || r.code === 404 || r.code === 400) settle(o.match);
    on?.(r);
    if (r.code !== 200 ? r.code !== 404 && r.code !== 400 && tries < 8 : r.state === 'wait' && on && tries < 8) setTimeout(() => tell(o, on, tries + 1), 1500 + tries * 1500);
  }
  Ranks.done = (match, won, gone, on) => { const o = {match, won: won ? 1 : 0, gone: gone ? 1 : 0, at: Date.now()}; put('rankowed', [...owed().filter(x => x.match !== match), o].slice(-20)); tell(o, on); };
  const debts = () => { if (Ranks.on) for (const o of owed()) tell(o, null, 6); };
  setTimeout(debts, 4000); window.addEventListener('online', debts);

  /* Waiting for somebody. on(what, data): 'wait' in the queue, 'off' no connection yet,
     'pair' found, 'who' no name chosen. Returns {mode(m), stop()}. */
  Ranks.find = (mode, v, on) => {
    let ws, over = false, beat = 0, again = 0, wait = 1000;
    const drop = () => { clearInterval(beat); clearTimeout(again); const w = ws; ws = null; if (w) { w.onclose = w.onmessage = w.onopen = null; try { w.close(); } catch {} } };
    const dial = () => {
      drop(); if (over) return;
      const w = ws = new WebSocket(site.replace(/^http/, 'ws') + '/wait'); let heard = Date.now();
      w.onopen = () => { w.send(JSON.stringify({key: key(), mode, v})); beat = setInterval(() => { if (Date.now() - heard > 25000) { lost(); return; } w.send('ping'); }, 8000); };
      w.onmessage = e => {
        heard = Date.now(); if (e.data === 'pong') return;
        let d; try { d = JSON.parse(e.data); } catch { return; }
        wait = 1000; if (d.t === 'pair' || d.t === 'who') { stop(); on(d.t, d); } else if (d.t === 'wait') on('wait');
      };
      w.onclose = lost;
    };
    const lost = () => { drop(); if (over) return; on('off'); again = setTimeout(dial, wait); wait = Math.min(12000, wait * 1.8); };
    // Back from another app: the old line may be dead without saying so.
    const wake = () => { if (!document.hidden) { wait = 1000; dial(); } };
    const stop = () => { over = true; document.removeEventListener('visibilitychange', wake); drop(); };
    document.addEventListener('visibilitychange', wake); dial();
    return {mode(m) { mode = m; if (ws?.readyState === 1) ws.send(JSON.stringify({key: key(), mode, v})); else dial(); }, stop};
  };
})();

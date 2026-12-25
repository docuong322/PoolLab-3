/* Two phones, one room code. Messages travel through a relay that speaks MQTT over
   WebSocket. Everything is encrypted with a key made from the room code, so the
   relay sees neither names nor shots, and it stores nothing.
   To use a relay of your own, change the addresses in Relay.servers. */
(() => {
  'use strict';
  const Relay = globalThis.Relay = {
    // Public test relays. Both are used at once: one may be slow or down.
    servers: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt',
      // The usual port of the web: also gets through where a guest network shuts the others.
      'wss://mqtt.eclipseprojects.io:443/mqtt'],
    open: mqtt
  };
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = 6;
  const bytes = n => crypto.getRandomValues(new Uint8Array(n));
  const hex = a => Array.from(a, v => v.toString(16).padStart(2, '0')).join('');

  /* The few packets of MQTT 3.1.1 a game needs. Calls back up(), down() and
     data(payload); returns {send, close}. */
  function mqtt(url, listen, talk, {up, down, data}) {
    const text = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
    const packet = (head, body) => {
      const size = [];
      let n = body.length;
      do { const v = n % 128; n = Math.floor(n / 128); size.push(n ? v | 128 : v); } while (n);
      const out = new Uint8Array(1 + size.length + body.length);
      out[0] = head; out.set(size, 1); out.set(body, 1 + size.length);
      return out;
    };
    let ws, rest = new Uint8Array(0), beat = 0, ready = false, closed = false, heard = Date.now(), test = 0;
    try { ws = new WebSocket(url, 'mqtt'); } catch { setTimeout(down, 0); return {send() {}, close() {}}; }
    ws.binaryType = 'arraybuffer';
    const slow = setTimeout(() => ws.close(), 9000);
    ws.onopen = () => ws.send(packet(0x10, [...text('MQTT'), 4, 2, 0, 40, ...text('pl' + hex(bytes(9)))]));
    ws.onmessage = e => {
      heard = Date.now(); clearTimeout(test); test = 0;
      const more = new Uint8Array(e.data), all = new Uint8Array(rest.length + more.length);
      all.set(rest); all.set(more, rest.length);
      let at = 0;
      for (;;) {
        let size = 0, k = 1, i = at + 1, v;
        do { if (i >= all.length) { rest = all.slice(at); return; } v = all[i++]; size += (v & 127) * k; k *= 128; } while (v & 128);
        if (i + size > all.length) { rest = all.slice(at); return; }
        const type = all[at] >> 4, body = all.subarray(i, i + size);
        at = i + size;
        if (type === 2) {
          if (body[1]) { ws.close(); return; }
          ws.send(packet(0x82, [0, 1, ...text(listen), 0]));
        } else if (type === 9) {
          if (body[2] > 2) { ws.close(); return; }
          clearTimeout(slow); ready = true;
          beat = setInterval(() => check(8000), 25000);
          up();
        } else if (type === 3) data(body.slice(2 + body[0] * 256 + body[1]));
      }
    };
    // A phone that slept wakes up with a socket that looks open and leads nowhere, and may
    // take a minute to notice. So the line is given up by us, not by the browser.
    const lose = () => { clearTimeout(slow); clearTimeout(test); clearInterval(beat); ready = false; if (!closed) { closed = true; try { ws.close(); } catch {} down(); } };
    // Ask the relay for a sign of life within so many milliseconds.
    const check = ms => { if (closed || !ready || test) return; if (ws.readyState !== 1) { lose(); return; } ws.send(packet(0xc0, [])); test = setTimeout(lose, ms); };
    ws.onclose = lose;
    ws.onerror = () => {};
    return {
      send(payload) { if (!ready || ws.readyState !== 1) return; const t = text(talk), b = new Uint8Array(t.length + payload.length); b.set(t); b.set(payload, t.length); ws.send(packet(0x30, b)); },
      check, get heard() { return heard; },
      close() { closed = true; clearTimeout(slow); clearTimeout(test); clearInterval(beat); ws.close(); }
    };
  }

  // The code opens the room: a slow hash gives the key and the hidden address.
  async function unlock(code) {
    const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('PoolLab room 1'), iterations: 60000}, base, 384));
    return {topic: 'poollab/1/' + hex(bits.subarray(32)), key: await crypto.subtle.importKey('raw', bits.subarray(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt'])};
  }

  /* A link delivers messages in order and exactly once, across lost connections.
     on.message(type, data), on.peer(fresh) when somebody (new) is there,
     on.state('off' | 'open' | 'live' | 'quiet'). */
  // me: a name of this phone that stays the same when the page is opened again, so that
  // the other side lets a player who comes back in at once.
  Relay.link = (code, host, on, me = '') => {
    const id = hex(bytes(5)), born = Date.now(), lines = [], seen = new Set();
    let line = Promise.resolve(); // opened one after the other, so that none overtakes
    let peer = null, who = '', since = 0, asleep = 0, asked = 0, room = null, over = false, state = 'off', heard = 0, sent = 0;
    let outbox = [], next = 1, got = 0, stamp = 0, lastLive = 0;
    const tell = s => { if (s !== state) { state = s; on.state(s); } };
    async function post(type, data, n = 0) {
      if (over || !room) return;
      const u = ++stamp;
      sent = Date.now();
      const iv = bytes(12), body = enc.encode(JSON.stringify({f: id, p: me, s: born, u, n, a: got, w: peer, t: type, d: data}));
      const sealed = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, room.key, body));
      const out = new Uint8Array(12 + sealed.length);
      out.set(iv); out.set(sealed, 12);
      for (const l of lines) l.pipe?.send(out);
    }
    async function take(raw) {
      let m;
      try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: raw.subarray(0, 12)}, room.key, raw.subarray(12)))); } catch { return; }
      if (over || seen.has(m.f + m.u)) return;
      seen.add(m.f + m.u);
      if (seen.size > 400) for (const k of seen) { seen.delete(k); if (seen.size <= 300) break; }
      if (m.t === 'full') { if (m.d === id) on.message('full'); return; }
      if (m.f !== peer) {
        // Somebody new. While the player of this room is still there, it is full.
        const again = !!peer && !!who && m.p === who;
        // The same phone with the page opened twice: the later one counts.
        if (again && m.s < since) return;
        if (peer && !again && Date.now() - heard < 12000 && m.t !== 'here') return;
        if (peer && !again && Date.now() - heard < 12000) { post('full', m.f); return; }
        peer = m.f; who = typeof m.p === 'string' ? m.p : ''; since = +m.s || 0; got = 0; outbox = []; next = 1; lastLive = 0; heard = Date.now();
        tell('live'); post('here'); on.peer();
      }
      heard = Date.now(); tell('live');
      // What the other side knows about an earlier visit of mine does not count.
      if (m.w && m.w !== id) return;
      if (m.w === id) outbox = outbox.filter(o => o.n > m.a);
      if (m.t === 'here' || m.t === 'ack') return;
      if (!m.n) { if (m.u > lastLive) { lastLive = m.u; on.message(m.t, m.d); } return; }
      if (m.n === got + 1) { got++; post('ack'); on.message(m.t, m.d); }
      else if (m.n <= got) post('ack');
    }
    function dial(relay) {
      if (over) return;
      relay.pipe = Relay.open(relay.url, room.topic + (host ? '/g' : '/h'), room.topic + (host ? '/h' : '/g'), {
        up() { relay.wait = 900; relay.up = true; if (state === 'off') tell(peer ? 'quiet' : 'open'); post('here'); again(); },
        down() {
          relay.pipe = null; relay.up = false;
          if (!lines.some(l => l.up)) tell('off');
          relay.wait = Math.min(15000, (relay.wait || 900) * 1.7);
          relay.timer = setTimeout(() => dial(relay), relay.wait);
        },
        data(raw) { line = line.then(() => take(raw)); }
      });
    }
    const again = () => { for (const o of outbox) post(o.t, o.d, o.n); };
    // Repeat what was not confirmed, show that we are here, notice silence.
    const redial = () => { for (const l of lines) { clearTimeout(l.timer); const p = l.pipe; l.pipe = null; l.up = false; l.wait = 900; p?.close(); dial(l); } };
    let last = Date.now();
    const pulse = setInterval(() => {
      const now = Date.now(), slept = now - last > 6000; last = now;
      // The clock jumped: the phone was locked. Do not trust any old line.
      if (slept && !document.hidden) { heard = Math.max(heard, now - 11500); redial(); return; }
      if (outbox.length && now - outbox[0].at > 1600) { outbox[0].at = now; again(); }
      if (now - sent > (peer ? 3500 : 2500)) post('here');
      if (peer && lines.some(l => l.up)) tell(now - heard > 11000 ? 'quiet' : 'live');
      // Silence may also be our own fault.
      if (state === 'quiet' && now - asked > 9000) { asked = now; for (const l of lines) l.pipe?.check?.(6000); }
    }, 800);
    const wake = () => {
      if (document.hidden) { asleep = Date.now(); return; }
      const long = asleep && Date.now() - asleep > 5000; asleep = 0; last = Date.now();
      if (long) { redial(); return; }
      for (const l of lines) if (!l.pipe) { clearTimeout(l.timer); l.wait = 900; dial(l); }
    };
    document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('online', wake);
    unlock(code).then(r => { if (over) return; room = r; for (const url of Relay.servers) { const l = {url}; lines.push(l); dial(l); } }, () => on.message('broken'));
    return {
      code, host, id,
      get state() { return state; }, get waiting() { return outbox.length; },
      // For everything that decides the game.
      send(type, data) { const o = {n: next++, t: type, d: data, at: Date.now()}; outbox.push(o); post(type, data, o.n); },
      // For the picture of the cue; a lost one does not matter.
      flash(type, data) { if (state === 'live') post(type, data); },
      close() {
        if (over) return;
        on = {message() {}, peer() {}, state() {}};
        document.removeEventListener('visibilitychange', wake); window.removeEventListener('pageshow', wake); window.removeEventListener('online', wake);
        clearInterval(pulse);
        // Give a last message the time to leave.
        setTimeout(() => { over = true; for (const l of lines) { clearTimeout(l.timer); l.pipe?.close(); } }, 700);
      }
    };
  };
  Relay.newCode = () => Array.from(bytes(CODE), v => ALPHABET[v & 31]).join('');
  // Letters that look like digits are never used, so a mistyped code can be mended.
  Relay.clean = s => s.toUpperCase().replace(/O/g, '0').replace(/[^0-9A-Z]/g, '').replace(/0/g, 'Q').replace(/[1I]/g, 'L').slice(0, CODE);
  Relay.size = CODE;
  Relay.able = () => !!(globalThis.crypto?.subtle && globalThis.WebSocket);
})();

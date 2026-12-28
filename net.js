/* Two phones, one room code, and any number of others who look on. Messages travel through a relay that speaks MQTT over
   WebSocket. Everything is encrypted with a key made from the room code, so the
   relay sees neither names nor shots, and it stores nothing.
   To use a relay of your own, change the addresses in Relay.servers. */
(() => {
  'use strict';
  const Relay = globalThis.Relay = {
    // Public test relays. Both are used at once: one may be slow or down.
    servers: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'],
    open: mqtt
  };
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = 6;
  const bytes = n => crypto.getRandomValues(new Uint8Array(n));
  const hex = a => Array.from(a, v => v.toString(16).padStart(2, '0')).join('');

  /* The few packets of MQTT 3.1.1 a game needs. Calls back up(), down() and
     data(payload, topic); returns {send, close}. listen: the topics to hear. */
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
          ws.send(packet(0x82, [0, 1, ...listen.flatMap(t => [...text(t), 0])]));
        } else if (type === 9) {
          if (body[2] > 2) { ws.close(); return; }
          clearTimeout(slow); ready = true;
          beat = setInterval(() => check(8000), 25000);
          up();
        } else if (type === 3) { const n = 2 + body[0] * 256 + body[1]; data(body.slice(n), dec.decode(body.subarray(2, n))); }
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
      send(payload, to = talk) { if (!ready || ws.readyState !== 1) return; const t = text(to || talk), b = new Uint8Array(t.length + payload.length); b.set(t); b.set(payload, t.length); ws.send(packet(0x30, b)); },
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

  const seal = async (room, m) => {
    const iv = bytes(12), body = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, room.key, enc.encode(JSON.stringify(m)))), out = new Uint8Array(12 + body.length);
    out.set(iv); out.set(body, 12); return out;
  };
  const unseal = async (room, raw) => { try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: raw.subarray(0, 12)}, room.key, raw.subarray(12)))); } catch { return null; } };
  // Every message comes over all relays; only the first copy counts.
  const once = () => { const seen = new Set(); return m => { const k = m.f + m.u; if (seen.has(k)) return false; seen.add(k); if (seen.size > 400) for (const o of seen) { seen.delete(o); if (seen.size <= 300) break; } return true; }; };

  /* The hidden address has three ends. The host talks on /h and the guest on /g. Whoever
     only looks on hears both, and asks on /w for the state of the table; the answer comes
     on /w too. So the players have nothing to send twice, however many look on.
     trunk: the lines to all relays, opened again whenever they break.
     on.up(), on.down() when the last one is gone, on.data(message, end), on.beat(now, slept). */
  function trunk(code, ears, talk, on) {
    const lines = [];
    let room = null, over = false, asleep = 0, last = Date.now(), line = Promise.resolve(); // opened one after the other, so that none overtakes
    function dial(l) {
      if (over) return;
      l.pipe = Relay.open(l.url, ears.map(e => room.topic + e), room.topic + talk, {
        up() { l.wait = 900; l.up = true; on.up(); },
        down() {
          l.pipe = null; l.up = false;
          if (!lines.some(o => o.up)) on.down();
          l.wait = Math.min(15000, (l.wait || 900) * 1.7);
          l.timer = setTimeout(() => dial(l), l.wait);
        },
        data(raw, topic) { line = line.then(async () => { const m = await unseal(room, raw); if (m && !over) on.data(m, topic.slice(-2)); }).catch(e => console.warn('net', e)); }
      });
    }
    const redial = () => { for (const l of lines) { clearTimeout(l.timer); const p = l.pipe; l.pipe = null; l.up = false; l.wait = 900; p?.close(); dial(l); } };
    const pulse = setInterval(() => {
      const now = Date.now(), slept = now - last > 6000 && !document.hidden; last = now;
      // The clock jumped: the phone was locked. Do not trust any old line.
      on.beat(now, slept); if (slept) redial();
    }, 800);
    const wake = () => {
      if (document.hidden) { asleep = Date.now(); return; }
      const long = asleep && Date.now() - asleep > 5000; asleep = 0; last = Date.now();
      if (long) { redial(); return; }
      for (const l of lines) if (!l.pipe) { clearTimeout(l.timer); l.wait = 900; dial(l); }
    };
    document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('online', wake);
    unlock(code).then(r => { if (over) return; room = r; for (const url of Relay.servers) { const l = {url}; lines.push(l); dial(l); } }, () => on.broken());
    return {
      get up() { return lines.some(l => l.up); },
      async post(m, end) { if (over || !room) return; const out = await seal(room, m); for (const l of lines) l.pipe?.send(out, end && room.topic + end); },
      check(ms) { for (const l of lines) l.pipe?.check?.(ms); },
      close() {
        document.removeEventListener('visibilitychange', wake); window.removeEventListener('pageshow', wake); window.removeEventListener('online', wake);
        clearInterval(pulse);
        // Give a last message the time to leave.
        setTimeout(() => { over = true; for (const l of lines) { clearTimeout(l.timer); l.pipe?.close(); } }, 700);
      }
    };
  }

  /* A link delivers messages in order and exactly once, across lost connections.
     on.message(type, data), on.peer(fresh) when somebody (new) is there,
     on.state('off' | 'open' | 'live' | 'quiet'), on.crowd(type, data, who) from those who look on. */
  // me: a name of this phone that stays the same when the page is opened again, so that
  // the other side lets a player who comes back in at once.
  Relay.link = (code, host, on, me = '') => {
    const id = hex(bytes(5)), born = Date.now(), first = once();
    let peer = null, who = '', since = 0, asked = 0, over = false, state = 'off', heard = 0, sent = 0;
    let outbox = [], next = 1, got = 0, stamp = 0, lastLive = 0;
    const tell = s => { if (s !== state) { state = s; on.state(s); } };
    const post = (type, data, n = 0) => { sent = Date.now(); return wires.post({f: id, p: me, s: born, u: ++stamp, n, l: next - 1, a: got, w: peer, t: type, d: data}); }; // l: the number of my last word that counts
    const again = () => { for (const o of outbox) post(o.t, o.d, o.n); };
    function take(m, end) {
      if (over || m.f === id || !first(m)) return;
      if (end === '/w') { on.crowd?.(m.t, m.d, m.f); return; }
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
    const wires = trunk(code, [host ? '/g' : '/h', '/w'], host ? '/h' : '/g', {
      up() { if (state === 'off') tell(peer ? 'quiet' : 'open'); post('here'); again(); },
      down() { tell('off'); },
      data: take, broken() { on.message('broken'); },
      // Repeat what was not confirmed, show that we are here, notice silence.
      beat(now, slept) {
        if (slept) { heard = Math.max(heard, now - 11500); return; }
        if (outbox.length && now - outbox[0].at > 1600) { outbox[0].at = now; again(); }
        if (now - sent > (peer ? 3500 : 2500)) post('here');
        if (peer && wires.up) tell(now - heard > 11000 ? 'quiet' : 'live');
        // Silence may also be our own fault.
        if (state === 'quiet' && now - asked > 9000) { asked = now; wires.check(6000); }
      }
    });
    return {
      code, host, id,
      get state() { return state; }, get waiting() { return outbox.length; },
      // For everything that decides the game.
      send(type, data) { const o = {n: next++, t: type, d: data, at: Date.now()}; outbox.push(o); post(type, data, o.n); },
      // For the picture of the cue; a lost one does not matter.
      flash(type, data) { if (state === 'live') post(type, data); },
      // For those who look on: the whole table, and who the two players are.
      show(data) { wires.post({f: id, s: born, u: ++stamp, h: host ? id : peer, g: host ? peer : id, t: 'scene', d: data}, '/w'); },
      close() { if (over) return; over = true; on = {message() {}, peer() {}, state() {}}; wires.close(); }
    };
  };

  /* Looking on. on.message(type, data, seat) gives everything the two players tell each
     other, seat 0 being the host; 'gap' says that something was missed; 'scene' is the
     answer to ask(). The players' own words are taken from the two who play and from
     nobody else who knows the code. */
  Relay.watch = (code, name, on) => {
    const id = hex(bytes(5)), born = Date.now(), first = once(), got = new Map(), late = new Map();
    let host = '', since = 0, guest = '', over = false, state = 'off', heard = 0, stamp = 0, sent = 0, asked = 0;
    const behind = new Map();
    const tell = s => { if (s !== state) { state = s; on.state(s); } };
    const post = t => { sent = Date.now(); wires.post({f: id, s: born, u: ++stamp, t, d: {name}}); };
    function take(m, end) {
      if (over || m.f === id || !first(m)) return;
      if (end === '/w') {
        if (m.t !== 'scene' || !m.d) return;
        if (m.h) { host = m.h; since = Math.max(since, m.h === m.f ? +m.s || 0 : 0); } if (m.g) guest = m.g;
        heard = Date.now(); tell('live'); on.message('scene', m.d, m.f === host ? 0 : 1); return;
      }
      const seat = end === '/g' ? 1 : 0;
      if (seat) { if (m.f !== guest) return; }
      else { if (m.f !== host) { if (host && !(m.s > since)) return; host = m.f; since = +m.s || 0; } if (m.w) guest = m.w; }
      heard = Date.now(); tell('live');
      // Words that count were said and never came here: do not wait for the next one to find out.
      if (!got.has(m.f) && !m.n && m.l !== undefined) got.set(m.f, m.l);
      const have = got.get(m.f);
      if (!m.n && have !== undefined && m.l > have) { const t = behind.get(m.f); if (!t) behind.set(m.f, Date.now()); else if (Date.now() - t > 2500) { behind.delete(m.f); got.set(m.f, m.l); on.message('gap'); } }
      else behind.delete(m.f);
      if (m.t === 'here' || m.t === 'ack' || m.t === 'full') return;
      if (!m.n) { if (m.u > (late.get(m.f) || 0)) { late.set(m.f, m.u); on.message(m.t, m.d, seat); } return; }
      const g = got.get(m.f);
      if (g !== undefined && m.n <= g) return;
      got.set(m.f, m.n);
      if (g !== undefined && m.n > g + 1) on.message('gap');
      on.message(m.t, m.d, seat);
    }
    const wires = trunk(code, ['/h', '/g', '/w'], '/w', {
      up() { if (state === 'off') tell(host ? 'quiet' : 'open'); post('look'); },
      down() { tell('off'); },
      data: take, broken() { on.message('broken'); },
      beat(now, slept) {
        if (slept) { heard = Math.max(heard, now - 11500); return; }
        if (now - sent > (on.needs() ? 2500 : 8000)) post(on.needs() ? 'look' : 'seen');
        if (host && wires.up) tell(now - heard > 11000 ? 'quiet' : 'live');
        if (state === 'quiet' && now - asked > 9000) { asked = now; wires.check(6000); }
      }
    });
    return {code, host: false, id, get state() { return state; }, waiting: 0, send() {}, flash() {}, show() {}, ask() { post('look'); }, close() { if (over) return; post('gone'); over = true; on = {message() {}, state() {}}; wires.close(); }};
  };
  Relay.newCode = () => Array.from(bytes(CODE), v => ALPHABET[v & 31]).join('');
  // Letters that look like digits are never used, so a mistyped code can be mended.
  Relay.clean = s => s.toUpperCase().replace(/O/g, '0').replace(/[^0-9A-Z]/g, '').replace(/0/g, 'Q').replace(/[1I]/g, 'L').slice(0, CODE);
  Relay.size = CODE;
  Relay.able = () => !!(globalThis.crypto?.subtle && globalThis.WebSocket);
})();

/* Two phones in one Wi-Fi, tied to each other without any server. Each shows what the
   other needs to find it as a QR code, and from then on they talk straight to each other
   (WebRTC, encrypted by the browser). No address outside the own network is ever asked for
   or taken, so a phone somewhere else cannot be reached, whoever is sent a picture of it. */
(() => {
  'use strict';
  const Relay = globalThis.Relay = {};
  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = 6;
  const bytes = n => crypto.getRandomValues(new Uint8Array(n));
  const hex = a => Array.from(a, v => v.toString(16).padStart(2, '0')).join('');
  const raw = h => Uint8Array.from(h.match(/../g) || [], v => parseInt(v, 16));

  /* ---- What stands in the QR code ----
     'PLW1', o(ffer) or a(nswer), then in base64: the two words of ICE, the fingerprint of
     the certificate and the addresses inside this network. */
  const HEAD = 'PLW1', UUID = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.local$/i;
  const home4 = ip => /^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) && ip.split('.').length === 4 && ip.split('.').every(v => /^\d{1,3}$/.test(v) && +v < 256);
  function pack(kind, sdp) {
    const one = r => (sdp.match(r) || [])[1] || '', ufrag = one(/a=ice-ufrag:(\S+)/), pwd = one(/a=ice-pwd:(\S+)/), print = raw(one(/a=fingerprint:sha-256 (\S+)/i).replace(/:/g, ''));
    const spots = [];
    for (const m of sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)) {
      const port = [m[2] >> 8, m[2] & 255], u = m[1].match(UUID);
      if (home4(m[1])) spots.unshift([4, ...m[1].split('.').map(Number), ...port]); else if (u) spots.push([16, ...raw(u[1].replace(/-/g, '')), ...port]);
    }
    if (!spots.length || print.length !== 32 || !ufrag || !pwd) return null;
    const text = s => [s.length, ...Array.from(s, c => c.charCodeAt(0))], all = [...text(ufrag), ...text(pwd), ...print, ...spots.slice(0, 4).flat()];
    return HEAD + kind + btoa(String.fromCharCode(...all));
  }
  function unpack(word) {
    const m = /^PLW1([oa])([A-Za-z0-9+/=]{60,600})$/.exec(String(word).trim()); if (!m) return null;
    try {
      const b = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)); let at = 0;
      const text = () => { const n = b[at++], s = String.fromCharCode(...b.slice(at, at + n)); at += n; if (!/^[A-Za-z0-9+/_-]{3,256}$/.test(s)) throw 0; return s; };
      const ufrag = text(), pwd = text(), print = b.slice(at, at += 32); if (print.length !== 32) throw 0;
      const spots = [];
      while (at < b.length) {
        const n = b[at++], a = b.slice(at, at += n), port = b[at] << 8 | b[at + 1]; at += 2; if (at > b.length || n !== 4 && n !== 16) throw 0;
        const name = n === 4 ? [...a].join('.') : hex(a).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') + '.local'; if (n === 4 && !home4(name)) continue;
        spots.push(name + ' ' + port);
      }
      if (!spots.length) return null;
      const offer = m[1] === 'o';
      return {type: offer ? 'offer' : 'answer', sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
        ...spots.map((s, i) => 'a=candidate:' + (i + 1) + ' 1 udp ' + (2113937151 - i) + ' ' + s + ' typ host'), 'a=end-of-candidates',
        'a=ice-ufrag:' + ufrag, 'a=ice-pwd:' + pwd, 'a=fingerprint:sha-256 ' + hex(print).toUpperCase().match(/../g).join(':'), 'a=setup:' + (offer ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n')};
    } catch { return null; }
  }

  /* One try to find each other. host: word() gives the code to show, take(answer) the one
     read from the other. Guest: take(offer) gives the code to show. channel: the line. */
  Relay.meet = host => {
    const pc = new RTCPeerConnection({iceServers: []}), ends = {pc, channel: null, open: null, close() { ends.open = null; pc.close(); }};
    const hold = c => { ends.channel = c; c.binaryType = 'arraybuffer'; if (c.readyState === 'open') ends.open?.(ends); else c.onopen = () => ends.open?.(ends); };
    if (host) hold(pc.createDataChannel('poollab')); else pc.ondatachannel = e => hold(e.channel);
    const found = () => new Promise(done => { if (pc.iceGatheringState === 'complete') { done(); return; } const t = setTimeout(done, 3000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); done(); } }); });
    const mine = async kind => { await found(); return pack(kind, pc.localDescription.sdp); };
    // Null from word() or 'net' from take(): this phone is in no local network.
    ends.word = async () => { await pc.setLocalDescription(await pc.createOffer()); return mine('o'); };
    ends.take = async text => {
      const d = unpack(text); if (!d) return ''; if (d.type !== (host ? 'answer' : 'offer')) return 'kind';
      await pc.setRemoteDescription(d); if (host) return 'ok';
      await pc.setLocalDescription(await pc.createAnswer()); return await mine('a') || 'net';
    };
    return ends;
  };

  /* A link delivers messages in order and exactly once, also when the line broke and the
     two phones found each other anew: plug() puts in another line.
     on.message(type, data), on.peer() when somebody (new) is there,
     on.state('off' | 'open' | 'live' | 'quiet'). me: a name of this phone that stays the
     same when the page is opened again. */
  Relay.link = (code, host, on, me = '') => {
    const id = hex(bytes(5)), born = Date.now();
    let peer = null, over = false, state = 'off', heard = 0, sent = 0, line = null, last = Date.now();
    let outbox = [], next = 1, got = 0, stamp = 0, lastLive = 0;
    const tell = s => { if (s !== state) { state = s; on.state(s); } };
    const up = () => line?.channel?.readyState === 'open';
    const post = (type, data, n = 0) => { sent = Date.now(); if (up()) try { line.channel.send(JSON.stringify({f: id, p: me, s: born, u: ++stamp, n, a: got, w: peer, t: type, d: data})); } catch {} };
    const again = () => { for (const o of outbox) post(o.t, o.d, o.n); };
    function take(m) {
      if (over || !m || m.f === id) return; heard = Date.now();
      if (m.f !== peer) { if (peer && m.s < born - 864e5) return; peer = String(m.f); got = 0; outbox = []; next = 1; lastLive = 0; tell('live'); post('here'); on.peer(); }
      tell('live');
      // What the other side knows about an earlier visit of mine does not count.
      if (m.w && m.w !== id) return;
      if (m.w === id) outbox = outbox.filter(o => o.n > m.a);
      if (m.t === 'here' || m.t === 'ack') return;
      if (!m.n) { if (m.u > lastLive) { lastLive = m.u; on.message(m.t, m.d); } return; }
      if (m.n === got + 1) { got++; post('ack'); on.message(m.t, m.d); } else if (m.n <= got) post('ack');
    }
    const drop = () => { const l = line; line = null; if (l) { l.close(); tell('off'); } };
    const pulse = setInterval(() => {
      const now = Date.now(), slept = now - last > 6000; last = now; if (slept) { heard = Math.max(heard, now - 9000); return; }
      if (!line) return;
      if (['failed', 'closed'].includes(line.pc.connectionState) || line.channel.readyState === 'closed') { drop(); return; }
      if (outbox.length && now - outbox[0].at > 1600) { outbox[0].at = now; again(); }
      if (now - sent > 2500) post('here');
      if (peer) tell(now - heard > 9000 ? 'quiet' : 'live');
    }, 800);
    return {
      code, host, id,
      get state() { return state; }, get waiting() { return outbox.length; },
      plug(ends) { drop(); line = ends; heard = Date.now(); ends.channel.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (line === ends) take(m); }; ends.channel.onclose = () => { if (line === ends) drop(); }; tell('open'); post('here'); again(); },
      // For everything that decides the game.
      send(type, data) { const o = {n: next++, t: type, d: data, at: Date.now()}; outbox.push(o); post(type, data, o.n); },
      // For the picture of the cue; a lost one does not matter.
      flash(type, data) { if (state === 'live' && !(line.channel.bufferedAmount > 60000)) post(type, data); },
      close() { if (over) return; over = true; on = {message() {}, peer() {}, state() {}}; clearInterval(pulse); const l = line; setTimeout(() => l?.close(), 500); }
    };
  };
  Relay.newCode = () => Array.from(bytes(CODE), v => ALPHABET[v & 31]).join('');
  // Letters that look like digits are never used, so a mistyped code can be mended.
  Relay.clean = s => s.toUpperCase().replace(/O/g, '0').replace(/[^0-9A-Z]/g, '').replace(/0/g, 'Q').replace(/[1I]/g, 'L').slice(0, CODE);
  Relay.size = CODE;
  Relay.able = () => !!(globalThis.RTCPeerConnection && globalThis.PoolBuild?.hall !== undefined && globalThis.crypto?.getRandomValues);
})();

/* Taking everything a phone has kept from the old address of the game to the new one.
   Doi.leave() on the old page gives the link, Doi.arrive() on the new page unpacks it.
   What lies on the server in between is encrypted; the key stands only in the link. */
globalThis.Doi = (() => {
  'use strict';
  const PRE = 'poollab.', hex = b => Array.from(b, v => v.toString(16).padStart(2, '0')).join(''), raw = h => Uint8Array.from(h.match(/../g), v => parseInt(v, 16));
  const body = () => { let h = 7; for (const c of [Math.min(screen.width, screen.height), (devicePixelRatio || 1).toFixed(2), navigator.hardwareConcurrency, new Date().getTimezoneOffset()].join('/')) h = Math.imul(h, 31) + c.charCodeAt(0) >>> 0; return h.toString(36); };
  const lock = k => crypto.subtle.importKey('raw', raw(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const post = async (hall, path, o) => { const stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000); try { const r = await fetch(hall + path, {method: 'POST', cache: 'no-store', signal: stop.signal, body: JSON.stringify(o)}); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(late); } };
  const read = k => { try { return JSON.parse(localStorage.getItem(PRE + k)); } catch { return null; } };
  // The small things first; a long recording of old matches may stay behind.
  function pack() {
    const all = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE) && k !== PRE + 'nha') all.push([k, localStorage.getItem(k)]); }
    all.sort((a, b) => a[1].length - b[1].length); let n = 0; return all.filter(([k, v]) => (n += k.length + v.length) < 200000);
  }
  async function leave(hall) {
    const code = read('device'), key = read('rankkey'); if (!code || !key) return null;
    const id = hex(crypto.getRandomValues(new Uint8Array(8))), k = hex(crypto.getRandomValues(new Uint8Array(16))), iv = crypto.getRandomValues(new Uint8Array(12));
    const box = hex(iv) + hex(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await lock(k), new TextEncoder().encode(JSON.stringify(pack())))));
    const a = await post(hall, '/doi', {code, key, id, body: body(), box}); return a?.ok ? id + k : null;
  }
  // 'ok', 'gone' the link is used up, or 'net'.
  async function arrive(hall, word) {
    const a = await post(hall, '/nhan', {id: word.slice(0, 16), body: body()}); if (!a) return 'net'; if (!a.box) return 'gone';
    try { const d = raw(a.box), t = await crypto.subtle.decrypt({name: 'AES-GCM', iv: d.slice(0, 12)}, await lock(word.slice(16)), d.slice(12)); for (const [k, v] of JSON.parse(new TextDecoder().decode(t))) if (k.startsWith(PRE)) localStorage.setItem(k, v); return 'ok'; } catch { return 'gone'; }
  }
  return {leave, arrive, read, good: w => /^[0-9a-f]{48}$/.test(w || '')};
})();

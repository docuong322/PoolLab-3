/* Two things that keep the pictures coming in time.
   Helper: work that takes long (the computer's thinking, painting a cue, computing the
   sounds) is done by a worker beside the game. A worker may not read files from the page,
   so it is built from the text of the functions it needs.
   Load: whatever comes out of a file is unpacked in small bites between two pictures. */
(() => {
  'use strict';
  // parts: gives the functions the worker runs first. answer: turns a question into
  // [value, things to hand over]. Where workers are not allowed, ask fails and the caller
  // does the work itself, a little at a time.
  globalThis.Helper = (parts, answer) => {
    let worker = null, dead = typeof Worker === 'undefined' || typeof Blob === 'undefined', awake = false, count = 0;
    const jobs = new Map();
    const fail = () => { dead = true; try { worker?.terminate(); } catch {} worker = null; const all = [...jobs.values()]; jobs.clear(); for (const j of all) j.no(new Error('worker')); };
    function start() {
      if (worker || dead) return;
      try {
        const text = parts().map(f => '(' + f + ')();').join('\n') + '\nconst answer = ' + answer + ';\nonmessage = e => { const {n, data} = e.data; try { const r = n ? answer(data) : [0]; postMessage({n, value: r[0]}, r[1] || []); } catch (x) { postMessage({n, error: String(x)}); } };';
        const url = URL.createObjectURL(new Blob([text], {type: 'text/javascript'}));
        worker = new Worker(url);
        worker.onmessage = e => { awake = true; const {n, value, error} = e.data, j = jobs.get(n); if (!j) return; jobs.delete(n); if (error) j.no(new Error(error)); else j.yes(value); };
        worker.onerror = fail;
        worker.postMessage({n: 0});
        // Somewhere a worker may be made and yet never speak.
        setTimeout(() => { if (!awake) fail(); }, 4000);
      } catch { fail(); }
    }
    return {start, get dead() { return dead; }, ask(data) {
      start();
      return dead ? Promise.reject(new Error('worker')) : new Promise((yes, no) => { const n = ++count; jobs.set(n, {yes, no}); try { worker.postMessage({n, data}); } catch (x) { jobs.delete(n); no(x); } });
    }};
  };

  const bytes = s => { const b = atob(s), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  // A picture that is already unpacked when it goes to the graphics chip.
  async function picture(data) {
    if (globalThis.createImageBitmap) try { return await createImageBitmap(new Blob([bytes(data)], {type: 'image/webp'}), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}); } catch {}
    const i = new Image(); i.src = 'data:image/webp;base64,' + data;
    await new Promise((done, fail) => { i.onload = done; i.onerror = fail; });
    try { await i.decode(); } catch {}
    return i;
  }
  // The next picture on the screen, or soon if the page is not shown.
  const next = () => new Promise(done => { let k = 0; const go = () => { if (!k++) done(); }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 70); });
  // await step(): goes on at once as long as few milliseconds were used since the last picture.
  const bites = (ms = 5) => { let t = performance.now(); return async () => { if (performance.now() - t > ms) { await next(); t = performance.now(); } }; };
  globalThis.Load = {bytes, picture, next, bites};
})();

/* Sets of balls: how the numbers, stripes and patterns of catalog.js are painted,
   once on the skin of a ball in the game and once as a row for the shop. */
(() => {
  'use strict';
  const PI = Math.PI;
  const colorOf = (set, id) => set.colors[id > 8 ? id - 8 : id];
  const random = seed => () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  // A pattern in the resin, drawn over the plain colour.
  function pattern(c, set, id, w, h) {
    const rand = random(id * 7919 + 31), kind = set.pattern;
    if (!kind) return;
    c.save();
    if (kind === 'marble') {
      for (let j = 0; j < 26; j++) {
        c.beginPath(); c.lineWidth = .5 + rand() * (j % 5 ? 1.6 : 6); c.strokeStyle = j % 3 ? 'rgba(255,255,255,' + (.10 + rand() * .28) + ')' : 'rgba(0,0,0,' + (.10 + rand() * .22) + ')';
        let x = rand() * w, y = rand() * h, a = rand() * 6.3; c.moveTo(x, y);
        for (let i = 0; i < 16; i++) { a += (rand() - .5) * 1.5; x += Math.cos(a) * 26; y += Math.sin(a) * 15; c.lineTo(x, y); }
        c.stroke();
      }
    } else if (kind === 'stars') {
      for (let j = 0; j < 9; j++) {
        const x = rand() * w, y = rand() * h, r = 40 + rand() * 80, g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, j % 2 ? 'rgba(255,255,255,.26)' : 'rgba(10,8,40,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      for (let j = 0; j < 260; j++) { c.fillStyle = 'rgba(255,255,255,' + (.25 + rand() * .7) + ')'; const s = rand() < .1 ? 2.2 : 1; c.fillRect(rand() * w, rand() * h, s, s); }
    } else if (kind === 'swirl') {
      for (let j = 0; j < 9; j++) { c.beginPath(); c.lineWidth = 9 + rand() * 9; c.strokeStyle = j % 2 ? 'rgba(255,255,255,.30)' : 'rgba(0,0,0,.16)'; for (let x = -10; x <= w + 10; x += 12) { const y = j * h / 8 + Math.sin(x / w * 2 * PI * 2 + j) * 16; x < 0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    } else if (kind === 'flakes') {
      for (let j = 0; j < 1500; j++) { const v = rand(); c.fillStyle = v < .5 ? 'rgba(255,240,205,' + (.12 + rand() * .5) + ')' : 'rgba(0,0,0,.18)'; c.fillRect(rand() * w, rand() * h, 1 + rand() * 1.6, 1 + rand() * 1.2); }
    } else if (kind === 'ember') {
      for (let j = 0; j < 34; j++) { c.beginPath(); c.lineWidth = 1 + rand() * 2.4; c.strokeStyle = 'rgba(255,' + (110 + rand() * 110 | 0) + ',40,' + (.35 + rand() * .5) + ')'; let x = rand() * w, y = rand() * h; c.moveTo(x, y); for (let i = 0; i < 6; i++) { x += (rand() - .5) * 60; y += (rand() - .5) * 40; c.lineTo(x, y); } c.stroke(); }
    }
    c.restore();
  }
  // The number on its plate, 49 units around the middle.
  function badge(c, set, id) {
    const R = 47;
    c.beginPath();
    if (set.badge === 'shield') {
      // A rounded shield, readable at any angle of roll.
      const m = (a, b, t) => a + (b - a) * t;
      for (let i = 0; i < 3; i++) {
        const a = -PI / 2 + i * PI * 2 / 3, b = a + PI * 2 / 3;
        const px = Math.cos(a) * 49, py = Math.sin(a) * 49 + 4, qx = Math.cos(b) * 49, qy = Math.sin(b) * 49 + 4;
        const mx = Math.cos((a + b) / 2) * 34, my = Math.sin((a + b) / 2) * 34 + 4;
        if (!i) c.moveTo(m(px, mx, .22), m(py, my, .22));
        c.quadraticCurveTo(mx, my, m(qx, mx, .22), m(qy, my, .22));
        c.quadraticCurveTo(qx, qy, m(qx, Math.cos(b + PI / 3) * 34, .22), m(qy, Math.sin(b + PI / 3) * 34 + 4, .22));
      }
    } else if (set.badge === 'hex') for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; i ? c.lineTo(Math.cos(a) * R, Math.sin(a) * R) : c.moveTo(Math.cos(a) * R, Math.sin(a) * R); }
    else c.arc(0, 0, set.badge === 'ring' ? 43 : 41, 0, 2 * PI);
    c.closePath();
    c.fillStyle = set.plate; c.fill();
    c.lineWidth = set.badge === 'ring' ? 5 : 2.5; c.strokeStyle = set.badge === 'ring' ? set.rim || set.ink : set.rim || '#15161a';
    if (set.badge !== 'circle' || set.rim) c.stroke();
    if (set.badge === 'ring') { c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 36, 0, 2 * PI); c.stroke(); }
    c.fillStyle = set.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 ' + (id > 9 ? 36 : 45) + 'px ' + (set.serif ? 'Georgia,"Noto Serif",serif' : '"Arial Narrow",Arial,sans-serif');
    c.fillText(String(id), 0, set.badge === 'shield' ? 6 : 3);
    if (id === 6 || id === 9) c.fillRect(-10, set.badge === 'shield' ? 26 : 23, 20, 3.5);
  }
  // The skin of a ball on 512 by 256 units.
  function skin(c, set, id) {
    const strip = id > 8;
    c.fillStyle = strip ? set.cap : colorOf(set, id); c.fillRect(0, 0, 512, 256);
    if (strip) { c.fillStyle = colorOf(set, id); c.fillRect(0, 70, 512, 116); }
    if (id) pattern(c, set, id, 512, 256);
    if (strip && set.pattern) { c.fillStyle = set.cap; c.fillRect(0, 0, 512, 70); c.fillRect(0, 186, 512, 70); }
    if (id) for (const x of [128, 384]) { c.save(); c.translate(x, 128); badge(c, set, id); c.restore(); }
  }
  // Marks that show how the cue ball spins.
  function cueSkin(c, set) {
    c.fillStyle = set.colors[0]; c.fillRect(0, 0, 512, 256);
    c.fillStyle = set.dot || '#17171a';
    for (const x of [64, 192, 320, 448]) {
      c.beginPath();
      if (set.badge === 'hex') { for (let i = 0; i < 3; i++) { const a = -PI / 2 + i * 2 * PI / 3; i ? c.lineTo(x + Math.cos(a) * 12, 128 + Math.sin(a) * 12) : c.moveTo(x + Math.cos(a) * 12, 128 + Math.sin(a) * 12); } }
      else c.arc(x, 128, 8.5, 0, 2 * PI);
      c.fill();
    }
    c.fillRect(0, 0, 512, 9); c.fillRect(0, 247, 512, 9);
  }
  // A row of balls under the lamps, for the shop.
  function row(el, set) {
    const c = el.getContext('2d'), w = el.width, h = el.height, r = h * .40, ids = [1, 2, 3, 4, 8, 9, 10, 0], step = (w - 2 * r - 20) / (ids.length - 1);
    c.clearRect(0, 0, w, h);
    ids.forEach((id, i) => {
      const x = 10 + r + i * step, y = h * .47;
      const s = c.createRadialGradient(x, y + r * .92, 0, x, y + r * .92, r * 1.05); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = s; c.save(); c.translate(0, (y + r * .92) * .72); c.scale(1, .28); c.fillRect(x - r * 1.2, y + r * .92 - r * 1.2, r * 2.4, r * 2.4); c.restore();
      c.save(); c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.clip();
      c.translate(x, y); c.rotate(((i * 37) % 50 - 25) / 100); const k = r / 74; c.scale(k, k); c.translate(-128, -128);
      if (id) skin(c, set, id); else cueSkin(c, set);
      c.restore();
      c.save(); c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.clip();
      const g = c.createRadialGradient(x - r * .1, y - r * .45, r * .1, x, y, r * 1.08); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.45, 'rgba(0,0,0,0)'); g.addColorStop(.86, 'rgba(0,0,0,.52)'); g.addColorStop(1, 'rgba(0,0,0,.80)');
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      c.fillStyle = 'rgba(255,255,255,.92)'; for (const q of [-.30, -.02, .26]) { c.beginPath(); c.ellipse(x + q * r, y - r * .60 - (Math.abs(q) < .1 ? r * .04 : 0), r * .115, r * .075, q * .5, 0, 7); c.fill(); }
      c.restore();
    });
  }
  globalThis.BallArt = {skin, cueSkin, row, colorOf};
})();

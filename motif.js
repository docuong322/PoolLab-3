/* The figures on PoolLab's own cues: dragon, phoenix, carp, lotus, bronze drum, neon lines.
   All of them are drawn here, line by line, for a cue: a is the place around the cue (0 to
   31.4), m the place along it, both in the same unit, so that a circle is a circle on the
   finished cue. What is gold goes into a second picture as well, which tells the lacquer to
   shine there like metal. The file runs in the worker that paints the cues (cue.js). */
(part => { globalThis.MotifPart = part; part(); })(() => {
  'use strict';
  const ROUND = 31.4, PI = Math.PI, TAU = 2 * PI;
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rgb = h => { if (h[0] === 'r') return h.slice(4, -1).split(',').map(Number); const v = parseInt(h.slice(1, 7), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  const blend = (a, b, t) => { const p = rgb(a), q = rgb(b); return 'rgb(' + p.map((v, i) => Math.round(mix(v, q[i], clamp(t, 0, 1)))) + ')'; };

  /* The pen. c: colours, m: the strip for the lacquer; both see the same places. A figure that
     crosses the seam is drawn on both sides of it. */
  // On the cue the picture is seen from behind, so everything is drawn the other way round.
  function pen(c, m, long, r) {
    const views = [[c, c.canvas.width / ROUND, c.canvas.height / long, c.canvas.width], [m, m.canvas.width / ROUND, m.canvas.height / long, m.canvas.width]];
    // at: where around the cue the middle of the shape is, wide: how far it reaches from there.
    function each(at, wide, f, both = true) {
      const home = -Math.floor(at / ROUND), x = at + home * ROUND, list = [home]; for (let k = 1; k <= Math.ceil(wide / ROUND) + 1; k++) { if (x - wide < ROUND * (1 - k)) list.push(home + k); if (x + wide > ROUND * k) list.push(home - k); }
      for (const [g, sx, sy, w] of both ? views : views.slice(0, 1)) { for (const k of list) { g.setTransform(-sx, 0, 0, sy, w - k * w, 0); f(g, g === m); } g.setTransform(1, 0, 0, 1, 0, 0); }
    }
    const mask = (metal, rough) => 'rgb(' + Math.round(metal * 255) + ',' + Math.round(rough * 255) + ',0)';
    const api = {r, each,
      fill(path, at, wide, color, metal = 0, rough = metal ? .3 : .16) { each(at, wide, (g, k) => { g.fillStyle = k ? mask(metal, rough) : color; g.fill(path); }); },
      line(path, at, wide, color, width, metal = 0, rough = metal ? .3 : .16) { each(at, wide, (g, k) => { g.strokeStyle = k ? mask(metal, rough) : color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(path); }, metal > 0); },
      dot(a, y, k, color, metal = 0) { const p = new Path2D(); p.arc(a, y, k, 0, TAU); api.fill(p, a, k, color, metal); },
      ring(a, y, k, color, width, metal = 0) { const p = new Path2D(); p.arc(a, y, k, 0, TAU); api.line(p, a, k + width, color, width, metal); },
      band(y0, y1, color, metal = 0, rough = metal ? .3 : .16) { const p = new Path2D(); p.rect(0, y0, ROUND, y1 - y0); for (const [g, sx, sy] of views) { g.setTransform(sx, 0, 0, sy, 0, 0); g.fillStyle = g === m ? mask(metal, rough) : color; g.fill(p); g.setTransform(1, 0, 0, 1, 0, 0); } }
    };
    return api;
  }
  const poly = (pts, close = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (close) p.closePath(); return p; };
  // Points of a smooth curve through a few given ones.
  const curve = (pts, n = 8) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3))); } } out.push(pts[pts.length - 1]); return out; };
  // A leaf, flame or feather from p to q, w wide, bent to one side.
  const leaf = ([x0, y0], [x1, y1], w, bend = 0, fat = .4) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = x0 + dx * fat + nx * bend, my = y0 + dy * fat + ny * bend, p = new Path2D(); p.moveTo(x0, y0); p.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); p.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0); p.closePath(); return p; };
  // A tapering ribbon along points; w(t) is half its width.
  const ribbon = (pts, w) => { const l = [], r = [], n = pts.length - 1; pts.forEach(([x, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, k = w(i / n); l.push([x + nx * k, y + ny * k]); r.push([x - nx * k, y - ny * k]); }); return poly([...l, ...r.reverse()]); };
  // Places in a frame of their own: o the origin, f forward, u to the side of the back.
  const frame = (o, f, u, k = 1) => (x, y) => [o[0] + (f[0] * x + u[0] * y) * k, o[1] + (f[1] * x + u[1] * y) * k];
  const path = (at, pts) => { const p = new Path2D(); for (const q of pts) { const v = []; for (let i = 1; i < q.length; i += 2) v.push(...at(q[i], q[i + 1])); p[{M: 'moveTo', L: 'lineTo', Q: 'quadraticCurveTo', C: 'bezierCurveTo'}[q[0]]](...v); } return p; };

  // A curled cloud, trailing off along the cue.
  function cloud(p, a, y, k, dark, light, flip = 1) {
    const b = new Path2D(); for (const [x, z, s] of [[0, 0, 2.1], [2.3, .8, 1.6], [-2.2, .9, 1.5], [.5, 2, 1.7]]) { b.moveTo(a + (x + s) * k, y + z * k * flip); b.arc(a + x * k, y + z * k * flip, s * k, 0, TAU); }
    p.fill(b, a, 5 * k, dark);
    const spiral = (cx, cy, s, turn) => { const q = []; for (let i = 0; i <= 22; i++) { const t = i / 22, w = turn * (t * 4.6 + .6), l = s * (1 - t * .82); q.push([a + (cx + Math.cos(w) * l) * k, y + (cy + Math.sin(w) * l) * k * flip]); } return poly(q, false); };
    for (const [x, z, s, t] of [[0, 0, 1.75, 1], [2.35, .8, 1.3, 1], [-2.25, .9, 1.2, -1]]) p.line(spiral(x, z, s, t), a, 5 * k, light, .34 * k, .7);
    for (const [x, l] of [[-1.7, 6.5], [.2, 9], [1.9, 5.4]]) p.line(path((u, v) => [a + u * k, y + v * k * flip], [['M', x, 2.6], ['C', x - .5, 2.6 + l * .35, x + .7, 2.6 + l * .6, x, 2.6 + l]]), a, 5 * k, light, .28 * k, .7);
  }

  /* ---- The dragon winds around the cue from the end of the butt to the joint ---- */
  function* dragon(p, m0, m1, o) {
    const {r} = p, [deep, mid, light] = o.gold, N = 460, far = m1 - 8, near = m0 + 30, P = [];
    for (let i = 0; i <= N; i++) { const u = i / N; P.push([ROUND * (o.turns * u + .1) + 2.6 * Math.sin(u * TAU * 5.2), mix(far, near, u) + 5 * Math.sin(u * TAU * 5.2 + 1.2)]); }
    const S = [0]; for (let i = 1; i <= N; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = S[N]; let hint = 0;
    const at = s => { s = clamp(s, 0, L); while (hint > 0 && S[hint] > s) hint--; while (hint < N - 1 && S[hint + 1] < s) hint++; const t = (s - S[hint]) / (S[hint + 1] - S[hint]), a = P[hint], b = P[hint + 1], d = S[hint + 1] - S[hint], f = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; return {o: [mix(a[0], b[0], t), mix(a[1], b[1], t)], f, u: [f[1], -f[0]]}; };
    const W = s => { const u = s / L; return .35 + 3.7 * Math.pow(soft(-.04, .42, u), .8) * (1 - .24 * soft(.86, 1, u)); };
    // Clouds first, where the body leaves room.
    for (let i = 0, y = m0 + 8; y < m1 - 12 && i < 60; i++, y += 9.5) { let best = 0, where = 0; for (let k = 0; k < 24; k++) { const a = ROUND * k / 24; let d = 1e9; for (let j = 0; j <= N; j += 3) { const x = ((P[j][0] - a) % ROUND + ROUND * 1.5) % ROUND - ROUND / 2; d = Math.min(d, Math.hypot(x, P[j][1] - y) - 3.6); } if (d > best) { best = d; where = a; } } if (best > 2.4) cloud(p, where, y, clamp(best / 4.6, .5, 1), o.cloud[0], o.cloud[1], i % 2 ? 1 : -1); }
    yield;
    const side = (s, k) => { const q = at(s), w = W(s) * k; return [q.o[0] + q.u[0] * w, q.o[1] + q.u[1] * w]; };
    const strip = (k0, k1, s0 = 0, s1 = L, step = 1) => { const a = [], b = []; for (let s = s0; s <= s1; s += step) { a.push(side(s, k0)); b.push(side(s, k1)); } return poly([...a, ...b.reverse()]); };
    const parts = f => { for (let s = 0; s < L; s += 12) f(s, Math.min(L, s + 12.6), at(s + 6).o[0]); };
    const flame = (q, k, x, y, tx, ty, w, bend, color, metal = 0) => { const g = frame(q.o, q.f, q.u, k), a = g(x, y), b = g(tx, ty); p.fill(leaf(a, b, w * k, bend * k), a[0], 14, color, metal); };
    // Legs reach out from under the body.
    for (const [u, sign] of [[.30, -1], [.43, 1], [.66, -1], [.79, 1]]) {
      const q = at(u * L), w = W(u * L), k = .92, g = frame(q.o, q.f, [q.u[0] * sign, q.u[1] * sign], k), A = q.o[0];
      const limb = [[-1.5, w * .4], [-3.6, w + 2.2], [-.6, w + 4.6]].map(v => g(...v));
      for (const t of [0, 1, 2]) p.fill(leaf(g(-3.4, w + 2), g(-7.6 - t, w + .6 + t * 1.6), .8, .5), A, 14, t % 2 ? o.fin[0] : o.fin[1]);
      p.fill(ribbon(curve(limb), t => mix(1.9, .9, t) + .35), A, 14, '#120a04');
      p.fill(ribbon(curve(limb), t => mix(1.7, .75, t)), A, 14, mid, .8);
      p.line(poly(curve(limb), false), A, 14, light, .4, .8);
      for (const w1 of [-1.0, -.35, .3, .95]) { const e = [-.6 + Math.cos(w1) * 3.1, w + 4.6 + Math.sin(w1) * 3.1 + .5]; p.fill(leaf(g(-.8, w + 4.5), g(...e), .75, .35 * Math.sign(w1), .45), A, 14, '#120a04'); p.fill(leaf(g(-.7, w + 4.5), g(...e), .55, .35 * Math.sign(w1), .45), A, 14, light, .85); }
    }
    yield;
    // Back fin, then the body with its belly, scales and outline.
    for (let s = 6; s < L - 4; s += 2.7) { const q = at(s), w = W(s), h = .9 + w * .62; const a = side(s + 1.5, .9), b = side(s - 1.5, .9), t = [q.o[0] + q.u[0] * (w + h) - q.f[0] * 1.9, q.o[1] + q.u[1] * (w + h) - q.f[1] * 1.9]; p.fill(poly([a, t, b]), q.o[0], 9, '#140903'); const c = [q.o[0] + q.u[0] * (w + h * .8) - q.f[0] * 1.6, q.o[1] + q.u[1] * (w + h * .8) - q.f[1] * 1.6]; p.fill(poly([side(s + 1.1, .95), c, side(s - 1.1, .95)]), q.o[0], 9, blend(o.fin[0], o.fin[1], .5 + .5 * Math.sin(s * .5))); }
    parts((a, b, c) => p.fill(strip(1.12, -1.12, a, b), c, 16, '#140a03')); parts((a, b, c) => p.fill(strip(1, -1, a, b), c, 16, deep, .8));
    yield;
    for (let s = 3; s < L - 1; s += 1.75) { // every row of scales covers the root of the next
      const row = Math.round(s / 1.75) & 1, w = W(s); if (w < .9) continue;
      for (let j = 0; j < 4; j++) {
        const k = 1 - (j + (row ? .5 : 0)) * .40 - .16; if (k < -.44) continue;
        const q = at(s), x = q.o[0] + q.u[0] * w * k, y = q.o[1] + q.u[1] * w * k, h = w * .235, g = frame([x, y], q.f, q.u), z = path(g, [['M', .5, h], ['C', -1.6, h * 1.05, -2.3, h * .4, -2.3, 0], ['C', -2.3, -h * .4, -1.6, -h * 1.05, .5, -h]]);
        p.fill(z, x, 5, blend(mid, light, .15 + .75 * soft(-.5, .9, k)), .85); p.line(z, x, 5, deep, .22);
      }
    }
    yield;
    parts((a, b, c) => p.fill(strip(-.44, -.98, a, b), c, 16, o.belly, .15));
    for (let s = 4; s < L; s += 1.5) { const q = at(s); p.line(poly([side(s + .5, -.46), side(s, -.97)], false), q.o[0], 6, deep, .26); }
    parts((a, b, c) => { const e = k => { const l = []; for (let s = a; s <= b; s += 1.2) l.push(side(s, k)); return poly(l, false); }; p.line(e(-.44), c, 16, deep, .3); p.line(e(1.02), c, 16, light, .26, .85); p.line(e(-1.02), c, 16, light, .26, .85); });
    // Tail tuft.
    { const q = at(1); for (const [x, y, w] of [[-9, 0, 1.1], [-7.4, 3, .9], [-7.4, -3, .9], [-5, 4.6, .7], [-5, -4.6, .7]]) flame(q, 1, 1, 0, x, y, w, y * .2, y % 2 ? o.fin[0] : o.fin[1]); }
    yield;
    // Head.
    const q = at(L), K = 1.0, g = frame(q.o, q.f, q.u, K), A = q.o[0];
    for (let i = 0; i < 11; i++) { const t = i / 10, y = mix(5.6, -5.2, t), l = 9.5 + 3 * Math.sin(i * 2.1); flame(q, K, 1.2, y * .62, 1 - l, y * 1.32 + Math.sin(i * 1.7) * 1.4, 1.25, (i % 2 ? 1 : -1) * 1.1, i % 2 ? o.fin[0] : o.fin[1]); }
    for (const [dy, tone] of [[-.9, deep], [.3, light]]) { const h = curve([[2.6, 4 + dy], [-.6, 6.6 + dy], [-4.6, 7.4 + dy], [-8.4, 9.6 + dy]].map(v => g(...v))), b = curve([[-3.2, 7 + dy], [-4.6, 9.4 + dy], [-7, 10.6 + dy]].map(v => g(...v))); for (const [z, w] of [[h, .95], [b, .6]]) { p.fill(ribbon(z, t => w * (1 - t * .86) + .22), A, 16, '#120a04'); p.fill(ribbon(z, t => w * (1 - t * .86)), A, 16, tone, .8); } }
    p.fill(leaf(g(.8, 3.6), g(-4.2, 6.2), 1.2, .4), A, 16, '#120a04'); p.fill(leaf(g(.8, 3.6), g(-3.8, 6), .9, .4), A, 16, mid, .8);
    const skull = [['M', -2.2, -3.1], ['C', -2.6, -1, -2.6, 1.6, -2, 3.4], ['C', -.4, 4.6, 1.6, 5.3, 3.4, 4.8], ['C', 5, 4.5, 5.6, 3.5, 7, 3.1], ['C', 8.4, 2.8, 9.4, 4.4, 11, 4], ['C', 12.6, 3.6, 13, 2.2, 12.4, 1.2], ['C', 11, .5, 8.6, 1.3, 7, .7], ['C', 5.4, .1, 4.4, -.4, 3.2, -.7], ['C', 5, -1.6, 7.4, -1.7, 9.6, -2.7], ['C', 10.4, -3.1, 10.8, -4.2, 9.8, -4.6], ['C', 7.4, -5.2, 3.8, -5.0, 1.4, -4.5], ['C', -.2, -4.2, -1.4, -3.9, -2.2, -3.1]];
    p.fill(path(g, [['M', 3, -.8], ['C', 6, .6, 9.4, .4, 11.8, .9], ['L', 9.4, -2.9], ['C', 7, -2, 5, -1.7, 3, -.8]]), A, 20, '#7c0f12');
    p.fill(leaf(g(4.4, -1.1), g(12.6, -.6), .55, -.7), A, 20, '#e2453a');
    p.line(path(g, skull), A, 20, '#120a04', 1.0); p.fill(path(g, skull), A, 20, mid, .8); p.line(path(g, skull), A, 20, light, .3, .85);
    p.fill(path(g, [['M', -1.4, 2.6], ['C', 1, 4.4, 3, 4.6, 4.6, 3.9], ['C', 6.6, 2.8, 8, 2.6, 10.6, 3.2], ['C', 8, 1.9, 5, 1.9, 3, 1.6], ['C', 1, 1.4, -.6, 1.6, -1.4, 2.6]]), A, 20, light, .85);
    for (const [x, y, l] of [[11.6, .95, -1.7], [10, .85, -1.1], [8.6, .95, -1.0], [7.2, .7, -.9], [9.3, -2.6, 1.5], [7.8, -2.05, .9], [6.4, -1.8, .8]]) p.fill(poly([g(x - .42, y), g(x + .05, y + l), g(x + .42, y)]), A, 20, '#fbf6e6');
    for (const [x, y, tx, ty, w] of [[1.8, -4.4, -2.4, -8.4, .9], [3.6, -4.7, .4, -9.6, .9], [5.4, -4.9, 3.2, -9, .8], [7.4, -4.9, 6.4, -8, .7]]) flame(q, K, x, y, tx, ty, w, .7, o.fin[1]);
    { const e = g(4.5, 2.95); p.dot(e[0], e[1], 1.35, '#120a04'); p.dot(e[0], e[1], 1.08, '#fdf7e2'); p.dot(...g(4.75, 2.9), .66, o.eye); p.dot(...g(4.85, 2.88), .34, '#0a0605'); p.dot(...g(4.65, 3.2), .17, '#ffffff'); const n = g(11.2, 2.9); p.dot(n[0], n[1], .48, '#3a1406'); p.fill(leaf(g(2.6, 3.7), g(7.2, 4.7), .55, .5), A, 20, light, .85); }
    for (const [y, b] of [[1.7, 1], [1.2, -1]]) p.line(poly(curve([[11.4, y], [13.4, y + 3.4 * b], [10.4, y + 6.8 * b], [5.2, y + 7.4 * b], [1, y + 9.8 * b]].map(v => g(...v))), false), A, 24, light, .4, .85);
    // The burning pearl before it.
    const s = g(19.5, .6); for (let i = 0; i < 9; i++) { const w = i / 9 * TAU, l = 3.6 + 1.3 * (i % 2); p.fill(leaf([s[0] + Math.cos(w) * 1.6, s[1] + Math.sin(w) * 1.6], [s[0] + Math.cos(w + .5) * l, s[1] + Math.sin(w + .5) * l], .8, .5), s[0], 7, i % 2 ? o.fin[0] : o.fin[1]); }
    p.dot(s[0], s[1], 2.2, '#120a04'); p.dot(s[0], s[1], 1.95, o.pearl); p.dot(s[0] - .6, s[1] - .6, .7, '#ffffff');
  }

  /* ---- The phoenix: wings around the cue below the joint, tail down to the end ---- */
  function* phoenix(p, m0, m1, o) {
    const A = ROUND / 2, B = m0 + 62, [deep, mid, light] = o.gold;
    // Small curls of fire in the ground.
    for (let y = m0 + 6, i = 0; y < m1 - 6; y += 6.4, i++) { const a = (i * 11.7) % ROUND, s = .75 + .35 * p.r(); p.line(poly(curve([[0, 0], [2.2, 1.1], [2.4, 3.2], [.8, 3.9], [.1, 2.7], [1.1, 2.1]].map(([x, z]) => [a + x * s * (i % 2 ? 1 : -1), y + z * s])), false), a, 5, o.curl, .32, .6); }
    yield;
    // Tail: five plumes that swing around each other.
    const plumes = [-2, -1, 0, 1, 2].map(k => { const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120; pts.push([A + k * mix(1.0, 6.28, soft(0, .5, t)) + 4.2 * Math.sin(t * 7.4 + k * .55) * soft(0, .35, t), mix(B + 6, m1 - 12 - Math.abs(k) * 14, t)]); } return {k, pts}; });
    for (const {k, pts} of plumes) {
      const n = pts.length - 1;
      for (let i = 4; i <= n - 3; i++) { const t = i / n, [x, y] = pts[i], [x2, y2] = pts[i + 1], d = Math.hypot(x2 - x, y2 - y), f = [(x2 - x) / d, (y2 - y) / d], len = mix(2.0, 4.6, Math.sin(PI * clamp(t * 1.05, 0, 1))) * (.86 + .14 * Math.sin(i * 1.9)), col = blend(blend(o.tail[0], o.tail[1], t * 1.6), o.tail[2], (t - .55) * 2.1); for (const s of [-1, 1]) { const a = [x, y], b = [x + (-f[1] * s * .8 + f[0] * .95) * len, y + (f[0] * s * .8 + f[1] * .95) * len]; p.fill(leaf(a, b, .8, .4 * s), x, 7, i & 1 ? col : blend(col, '#2a0508', .28)); } }
      p.line(poly(pts, false), A + k * 4, 24, light, .42, .85);
      const [ex, ey] = pts[n], eye = (x, y, s) => { const drop = (h, w) => { const q = new Path2D(); q.moveTo(x, y - h * 1.25); q.bezierCurveTo(x + w, y - h * .4, x + w, y + h, x, y + h); q.bezierCurveTo(x - w, y + h, x - w, y - h * .4, x, y - h * 1.25); return q; }; for (let i = -4; i <= 4; i++) { const w = i * .3 + PI / 2; p.fill(leaf([x, y], [x + Math.cos(w) * 6.6 * s, y + Math.sin(w) * 6.6 * s], .8 * s, 0), x, 9, blend(o.tail[1], o.tail[2], Math.abs(i) / 4)); } p.fill(drop(4.1 * s, 3.9 * s), x, 9, deep, .8); p.fill(drop(3.6 * s, 3.3 * s), x, 9, light, .85); p.fill(drop(2.7 * s, 2.5 * s), x, 9, o.eyes[0]); p.fill(drop(1.7 * s, 1.6 * s), x, 9, o.eyes[1]); p.dot(x, y + .3 * s, .62 * s, light, .85); };
      eye(ex, ey, 1); const mid1 = pts[Math.round(n * (.50 + .07 * k))]; eye(mid1[0], mid1[1], .66);
      yield;
    }
    // Wings: three rows of feathers each.
    for (const s of [-1, 1]) {
      const S = [A + s * 2.2, B - 6];
      const row = (n, from, to, long, w, tone, tip, out) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), a = mix(from, to, t), l = long * (.80 + .20 * Math.sin(PI * (t * .8 + .15))), x0 = S[0] + s * out * (1 - t * .75), y0 = S[1] - 3.4 + t * 11, x1 = x0 + s * Math.cos(a) * l * .92, y1 = y0 + Math.sin(a) * l * (a > 0 ? 2.9 : 1.75); p.fill(leaf([x0, y0], [x1, y1], w + .28, -s * .8, .62), x0 + s * 5, 14, '#1c0503'); p.fill(leaf([x0, y0], [x1, y1], w, -s * .8, .62), x0 + s * 5, 14, blend(tone, tip, t * .5)); p.fill(leaf([mix(x0, x1, .58), mix(y0, y1, .58)], [x1, y1], w * .72, -s * .2, .5), x0 + s * 5, 14, tip); p.line(poly([[x0, y0], [mix(x0, x1, .94), mix(y0, y1, .94)]], false), x0 + s * 5, 14, light, .2, .85); } };
      row(15, -1.2, 1.28, 13.4, 1.7, o.wing[0], o.wing[1], 3.4); row(12, -1.05, 1.24, 9.0, 1.55, o.wing[1], o.wing[2], 2.4); row(9, -.9, 1.15, 5.4, 1.35, o.wing[3], light, 1.4);
      const edge = curve([[S[0] - s * .6, S[1] + 1], [S[0] + s * 2.6, S[1] - 7.6], [S[0] + s * 6.0, S[1] - 14.4], [S[0] + s * 8.6, S[1] - 21.5]]); p.fill(ribbon(edge, t => 1.15 * (1 - t * .8) + .2), S[0] + s * 5, 14, '#1c0503'); p.fill(ribbon(edge, t => 1.0 * (1 - t * .8)), S[0] + s * 5, 14, light, .85);
      yield;
    }
    // Body, neck in a bow, head with its crest.
    const spine = curve([[A, B + 14], [A, B], [A + .4, B - 11], [A + 3.0, B - 21], [A + 1.4, B - 30], [A - 2.4, B - 36]]), wide = t => t < .3 ? mix(.6, 4.1, Math.sin(t / .3 * PI / 2)) : mix(4.1, 1.5, soft(.3, .8, t));
    p.fill(ribbon(spine, t => wide(t) + .4), A, 14, '#1c0503'); p.fill(ribbon(spine, wide), A, 14, o.body[0]);
    for (let i = 3; i < spine.length - 1; i++) { const t = i / (spine.length - 1), [x, y] = spine[i], q = spine[i + 1], d = Math.hypot(q[0] - x, q[1] - y), f = [(q[0] - x) / d, (q[1] - y) / d], w = wide(t); for (const j of i & 1 ? [-.62, 0, .62] : [-.32, .32, .9, -.9]) { const c = [x - f[1] * w * j, y + f[0] * w * j]; p.fill(leaf([c[0] + f[0] * .8, c[1] + f[1] * .8], [c[0] - f[0] * 2.1, c[1] - f[1] * 2.1], w * .3, 0, .6), x, 6, blend(o.body[0], light, .25 + .5 * (1 - Math.abs(j)) + .2 * t), j === 0 ? .7 : .35); } }
    const H = [A - 3.5, B - 38.2], g = frame(H, [-.26, -.966], [-.966, .26], 1.3);
    for (const [i, w] of [[-2, -.9], [-1, -.4], [0, .1], [1, .6], [2, 1.1]]) { const tip = g(-4.6 - Math.abs(i) * .4, 2.6 + (i + 2) * 1.7), b = curve([g(-.6, 1), g(-2.6, 2.4 + (i + 2) * .9), tip]); p.line(poly(b, false), H[0], 10, light, .34, .85); p.dot(...tip, 1.1, deep, .8); p.dot(...tip, .7, o.eyes[0]); }
    p.fill(path(g, [['M', 1.2, 1.1], ['C', 2.8, 1.3, 4.6, .8, 5, -.9], ['C', 3.8, -.4, 2.4, -.7, 1.4, -.8]]), H[0], 10, light, .85); p.line(path(g, [['M', 1.4, .15], ['C', 2.6, .3, 3.6, .2, 4.7, -.6]]), H[0], 10, deep, .2);
    p.dot(...H, 2.75, '#1c0503'); p.dot(...H, 2.4, o.body[1]); p.fill(leaf(g(-1.4, -.4), g(1.6, 1.4), .6, .5), H[0], 6, light, .85); p.dot(...g(.55, .35), .8, '#fff8e6'); p.dot(...g(.62, .35), .46, '#160402');
    p.fill(leaf(g(.9, -.9), g(1.1, -3.4), .75, .2, .7), H[0], 6, '#e2252b');
  }

  /* ---- Carp that swim up through the waves ---- */
  function* carp(p, m0, m1, o) {
    const R = ROUND / 8;
    let i = 0; for (let y = m0 - R; y < m1 + R; y += R * .5, i++) {
      const t = clamp((y - m0) / (m1 - m0), 0, 1), foam = soft(.82, 1, t) + soft(.14, 0, t);
      for (let k = 0; k < 4; k++) { const a = (k * 2 + (i & 1)) * R + R; for (const [s, f] of [[1, 0], [.76, 1], [.52, 2], [.28, 3]]) { const d = new Path2D(); d.arc(a, y, R * s, PI, TAU); d.closePath(); p.fill(d, a, R, f & 1 ? blend(o.sea[0], o.sea[1], t) : blend(blend(o.sea[2], o.sea[3], t), '#eef6f8', foam * .55), 0, .2); } p.line((() => { const d = new Path2D(); d.arc(a, y, R * .985, PI, TAU); return d; })(), a, R + .4, o.rim, .24, .85); }
      if (!(i & 15)) yield;
    }
    const n = 7;
    for (let f = 0; f < n; f++) {
      const y = mix(m0 + 18, m1 - 26, f / (n - 1)), a = ROUND * ((f * .382 + .2) % 1), dir = f % 2 ? 1 : -1, k = 1.08, look = o.fish[f % o.fish.length];
      // The body bends as it swims, head towards the joint.
      const pts = curve([[0, -9.5], [1.6 * dir, -5.4], [1.1 * dir, 0], [-1.7 * dir, 5], [-.7 * dir, 9.6]].map(([x, z]) => [a + x * k, y + z * k]), 10), w = t => k * (t < .32 ? 3.1 * Math.sqrt(Math.sin(t / .32 * PI / 2)) : mix(3.1, .85, soft(.32, .96, t))), at = t => { const i = clamp(Math.round(t * (pts.length - 1)), 1, pts.length - 2), q = pts[i], b = pts[i - 1], c = pts[i + 1], d = Math.hypot(c[0] - b[0], c[1] - b[1]); return {o: q, f: [(b[0] - c[0]) / d, (b[1] - c[1]) / d], w: w(t)}; };
      const fin = (t, s, l, spread, col) => { const q = at(t), u = [-q.f[1] * s, q.f[0] * s], g = frame(q.o, q.f, u); for (let i = 0; i < 5; i++) { const z = i / 4; p.fill(leaf(g(.2 - z * .8, q.w * .7), g(-l * mix(.25, 1, z), q.w * .7 + l * mix(1, .5, z) * spread), .72, .3), a, 12, i % 2 ? col : blend('#ffffff', look[1], .35)); } };
      p.fill(ribbon(pts, t => w(t) + .7), a, 14, 'rgba(3,14,28,.55)');
      fin(.27, 1, 5.4, .95, look[1]); fin(.27, -1, 5.4, .95, look[1]); fin(.62, 1, 3, .8, look[1]); fin(.62, -1, 3, .8, look[1]);
      { const q = at(1), g = frame(q.o, q.f, [-q.f[1], q.f[0]]); for (let i = 0; i < 9; i++) { const z = i / 4 - 1; p.fill(leaf(g(1, z * .5), g(-7.4 + 2.4 * (1 - Math.abs(z)), z * 4.6), .85, z * .8), a, 14, i % 2 ? look[1] : '#fdf6ea'); } }
      const body = ribbon(pts, w); p.fill(body, a, 14, look[0]);
      p.each(a, 14, g => { g.save(); g.clip(body); for (const [t, z, r1, r2] of look[2]) { const q = at(t); g.fillStyle = look[1]; g.beginPath(); g.ellipse(q.o[0] + q.f[1] * z, q.o[1] - q.f[0] * z, r1 * k, r2 * k, .4 * dir, 0, TAU); g.fill(); }
        g.lineWidth = .16; for (let i = 6; i < pts.length - 6; i += 1) for (let j = -3; j <= 3; j++) { const t = i / (pts.length - 1), q = at(t), z = (j + (i & 1) * .5) * .95; g.strokeStyle = 'rgba(60,20,8,.34)'; g.beginPath(); g.arc(q.o[0] + q.f[1] * z, q.o[1] - q.f[0] * z, .62, 0, PI); g.stroke(); } g.restore(); }, false);
      p.line(body, a, 14, o.rim, .26, .85);
      { const q = at(.10), g = frame(q.o, q.f, [-q.f[1], q.f[0]]); for (const s of [-1, 1]) { p.dot(...g(-.2, 1.55 * s), .52, '#0c0a0a'); p.dot(...g(0, 1.7 * s), .16, '#ffffff'); p.line(path(g, [['M', 1.4, .8 * s], ['Q', 3.2, 1.5 * s, 3.4, 3 * s]]), a, 14, '#fdf6ea', .26); } }
      { const t0 = curve([.3, .42, .55, .68].map(t => at(t).o)); p.fill(ribbon(t0, t => .62 * Math.sin(PI * clamp(t + .08, 0, 1))), a, 12, blend(look[1], '#5a1206', .3)); }
      yield;
    }
  }

  /* ---- Lotus in mother-of-pearl on black lacquer ---- */
  function* lotus(p, m0, m1, o) {
    const tints = ['#fbf6ec', '#cfe9e4', '#f7dbe6', '#d8e4f6', '#f8efd2', '#c8efe0'], pearl = () => tints[p.r() * tints.length | 0];
    // Gold dust and crushed eggshell.
    for (let i = 0; i < 1300; i++) { const a = p.r() * ROUND, y = mix(m0, m1, p.r()), k = .05 + p.r() * p.r() * .16; p.dot(a, y, k, o.gold[1 + (i & 1)], .8); } yield;
    const leafOf = (a, y, k, turn) => { const n = 26, g = frame([a, y], [Math.cos(turn), Math.sin(turn)], [-Math.sin(turn), Math.cos(turn)], k), rim = [], notch = w => 1 - .55 * Math.exp(-((w - PI) ** 2) * 9); for (let i = 0; i <= n; i++) { const w = i / n * TAU, l = notch(w) * (1 + .05 * Math.sin(w * 7)); rim.push(g(Math.cos(w) * 4.6 * l, Math.sin(w) * 3.7 * l)); } p.fill(poly(rim), a, 8, o.leaf[0], .1, .2); for (let i = 0; i < 15; i++) { const w = i / 15 * TAU + .2, l = notch(w) * .93, c = g(0, 0), e = g(Math.cos(w) * 4.6 * l, Math.sin(w) * 3.7 * l), e2 = g(Math.cos(w + .3) * 4.6 * l, Math.sin(w + .3) * 3.7 * l); p.fill(poly([c, e, e2]), a, 8, i % 2 ? o.leaf[1] : blend(o.leaf[0], '#7fd8c0', .28 + .2 * p.r()), .15, .2); p.line(poly([c, e], false), a, 8, o.gold[1], .16, .85); } p.line(poly(rim), a, 8, o.gold[2], .28, .85); };
    const petal = (a, b, w, tone, bend) => { p.fill(leaf(a, b, w + .22, bend, .52), a[0], 12, '#0a0506'); p.fill(leaf(a, b, w, bend, .52), a[0], 12, tone, .22, .12); p.fill(leaf([mix(a[0], b[0], .45), mix(a[1], b[1], .45)], b, w * .62, bend * .3, .5), a[0], 12, o.blush, .15, .12); for (const s of [-.45, 0, .45]) p.line(poly([a, [mix(a[0], b[0], .8) + s * w, mix(a[1], b[1], .8)]], false), a[0], 12, '#ffffff88', .12); p.line(leaf(a, b, w, bend, .52), a[0], 12, o.gold[2], .2, .85); };
    const flower = (a, y, k, up) => { const c = [a, y]; for (const [n, spread, long, w] of [[7, 1.5, 7.4, 1.75], [6, 1.12, 7.0, 1.7], [5, .72, 6.4, 1.65], [3, .3, 5.6, 1.7]]) for (let i = 0; i < n; i++) { const j = i % 2 ? (i + 1) / 2 : -i / 2, t = n > 1 ? j / ((n - 1) / 2) : 0, z = -spread * t; petal(c, [a + Math.sin(z) * long * k * 1.05, y - up * Math.cos(z) * long * k], w * k, pearl(), -t * .7 * k); } p.fill(leaf([a - 1.6 * k, y - up * 1.2 * k], [a + 1.6 * k, y - up * 1.2 * k], .7 * k, 0, .5), a, 5, o.gold[2], .85); };
    const spots = []; for (let y = m0 + 17, i = 0; y < m1 - 8; y += 21.5, i++) spots.push([ROUND * ((i * .39 + .15) % 1), y, i]);
    for (const [a, y, i] of spots) { const s = curve([[a, y], [a + 2.4, y + 8], [a - 2, y + 17], [a + 1.4, y + 27]]).filter(q => q[1] < m1); if (s.length > 2) { p.line(poly(s, false), a, 8, '#0a0506', .9); p.line(poly(s, false), a, 8, o.gold[1], .5, .85); } } yield;
    for (const [a, y, i] of spots) { leafOf(a + 11.5, y - 3 + (i % 2) * 4, .9, i * 1.3); yield; }
    for (const [a, y, i] of spots) { flower(a, y + 2, 1.02, 1); if (i % 2) petal([a + 19.5, y + 9], [a + 19.5, y + 2.6], 1.5, pearl(), .2), petal([a + 19.5, y + 9], [a + 18.4, y + 3.4], 1.1, pearl(), .4); yield; }
  }

  /* ---- Bands of a bronze drum: sun, birds, circles, teeth ---- */
  function* drum(p, m0, m1, o) {
    const [deep, mid, light] = o.gold, line = (y, w = .35, c = light) => p.band(y - w / 2, y + w / 2, c, .9);
    const teeth = (y, h, n, up) => { for (let i = 0; i < n; i++) { const a = ROUND * (i + .5) / n, w = ROUND / n / 2; p.fill(poly([[a - w, y], [a, y + h * up], [a + w, y]]), a, w, light, .9); } };
    const circles = (y, k, n) => { for (let i = 0; i < n; i++) { const a = ROUND * (i + .5) / n; p.ring(a, y, k, light, .28, .9); p.dot(a, y, k * .32, light, .9); p.line(poly([[a - k * .7, y + k * .75], [a - ROUND / n + k * .7, y - k * .75]], false), a, ROUND / n + 2, light, .24, .9); } };
    const waves = (y, h, n) => { for (let i = 0; i < n; i++) { const a = ROUND * i / n, w = ROUND / n; p.line(poly(curve([[a, y + h], [a, y], [a + w * .55, y], [a + w * .55, y + h * .7], [a + w * .28, y + h * .7]], 5), false), a + w / 2, w, light, .3, .9); } };
    const sun = (a, y, k) => { p.dot(a, y, k * 1.02, '#0d1512'); p.ring(a, y, k, light, .4, .9); p.ring(a, y, k * .86, light, .2, .9); const n = 14; for (let i = 0; i < n; i++) { const w = i / n * TAU, c = k * .80, b = k * .30, z = PI / n; p.fill(poly([[a + Math.cos(w - z) * b, y + Math.sin(w - z) * b], [a + Math.cos(w) * c, y + Math.sin(w) * c], [a + Math.cos(w + z) * b, y + Math.sin(w + z) * b]]), a, k, light, .9); const q = w + z; p.line(poly([[a + Math.cos(q) * k * .5, y + Math.sin(q) * k * .5], [a + Math.cos(q) * k * .7, y + Math.sin(q) * k * .7]], false), a, k, mid, .22, .9); } p.dot(a, y, k * .32, light, .9); };
    // The bird: long beak, crest swept back, wings half open, long tail.
    const bird = (a, y, k, s) => { const g = (x, z) => [a + x * k * s, y + z * k], draw = pts => p.fill(path(g, pts), a, 9 * k, light, .9);
      draw([['M', 9, -.2], ['L', 4.6, -1.3], ['C', 3.6, -2.2, 2.4, -1.9, 1.9, -1], ['C', .4, -.6, -1.4, -.5, -3.4, .1], ['L', -9.4, .2], ['L', -9.0, 1.2], ['L', -3.6, 1.5], ['C', -1.2, 2.1, 1.2, 1.7, 2.5, .5], ['C', 3.2, .1, 3.9, 0, 4.5, -.1]]);
      draw([['M', 3.6, -1.9], ['C', 1.6, -3.9, -1, -3.6, -3, -2.8], ['C', -1, -2.8, .8, -2.5, 2, -1.2]]); draw([['M', 1.4, -.2], ['L', -2.4, -5.4], ['L', -3.4, -4.2], ['L', -4.6, -4.2], ['L', -1.8, .2]]); draw([['M', .9, 1], ['L', -2.6, 5], ['L', -3.8, 3.6], ['L', -4.8, 3.6], ['L', -2, .9]]);
      p.dot(...g(3.6, -1), .3 * k, deep); for (const x of [-4.6, -6, -7.4]) p.line(path(g, [['M', x, .3], ['L', x, 1.3]]), a, 9 * k, deep, .2); };
    const motifs = [
      y => { sun(ROUND * .25, y + 8, 7.1); sun(ROUND * .75, y + 8, 7.1); for (const s of [0, .5]) for (const z of [2.2, 13.8]) p.ring(ROUND * s, y + z, 1.2, light, .28, .9), p.dot(ROUND * s, y + z, .45, light, .9); return 16; },
      y => { teeth(y + .4, 2.2, 22, 1); return 3; }, y => { circles(y + 2, 1.35, 9); return 4; }, y => { bird(ROUND * .27, y + 6.4, .82, 1); bird(ROUND * .77, y + 6.4, .82, 1); return 12.4; }, y => { waves(y + .7, 2.6, 12); return 4; }, y => { teeth(y + 2.7, 2.2, 22, -1); return 3; }];
    let y = m0 + 1.2; for (let i = 0; i < 80; i++) { const h = [16, 3, 4, 12.4, 4, 3][i % 6]; if (y + h + 1 > m1) break; line(y); motifs[i % 6](y + .3); y += h + .6; yield; } line(y);
    // Green of old bronze in the hollows.
    for (let i = 0; i < 420; i++) { const a = p.r() * ROUND, q = mix(m0, m1, p.r()), k = .3 + p.r() * 1.3, d = new Path2D(); d.arc(a, q, k, 0, TAU); p.each(a, k, g => { g.fillStyle = 'rgba(64,150,120,' + (.05 + p.r() * .10).toFixed(3) + ')'; g.fill(d); }, false); }
  }

  /* ---- Lines of light on carbon ---- */
  function* neon(p, m0, m1, o) {
    const G = ROUND / 20, used = new Set();
    for (let n = 0; n < 150; n++) {
      let x = p.r() * 20 | 0, y = Math.round(mix(m0 / G + 1, m1 / G - 2, p.r())), d = p.r() < .8 ? [0, p.r() < .5 ? 1 : -1] : [p.r() < .5 ? 1 : -1, 0]; const pts = [[x, y]], col = o.lines[n % o.lines.length]; let steps = 8 + (p.r() * 30 | 0);
      const key = (a, b) => ((a % 20 + 20) % 20) + ':' + b; if (used.has(key(x, y))) continue; used.add(key(x, y));
      while (steps--) { if (p.r() < .16) d = d[0] ? [p.r() < .5 ? d[0] : 0, p.r() < .5 ? 1 : -1] : [p.r() < .5 ? 1 : -1, d[1]]; const nx = x + d[0], ny = y + d[1]; if (used.has(key(nx, ny)) || ny * G < m0 + 1 || ny * G > m1 - 1) break; used.add(key(nx, ny)); x = nx; y = ny; pts.push([x, y]); }
      if (pts.length < 4) continue; const q = pts.map(([a, b]) => [a * G, b * G]), line = poly(q, false), at = q[0][0], wide = ROUND;
      p.line(line, at, wide, col + '30', 1.5); p.line(line, at, wide, col + '66', .75); p.line(line, at, wide, col, .34); p.line(line, at, wide, '#ffffffaa', .11);
      for (const e of [q[0], q[q.length - 1]]) { p.dot(e[0], e[1], .62, col); p.dot(e[0], e[1], .3, '#0a0c12'); }
      if (!(n & 15)) yield;
    }
  }

  /* ---- The sign of the club: the eight ball with its crown, and the name along the cue ---- */
  function* club(p, m0, m1, o) {
    const [deep, mid, light] = o.gold;
    const sign = (a, y, k) => { p.dot(a, y, 4.5 * k, light, .9); p.dot(a, y, 4.0 * k, '#0b0b0d'); p.dot(a, y, 2.05 * k, '#f7f1df'); p.ring(a, y - .72 * k, .66 * k, '#0b0b0d', .42 * k); p.ring(a, y + .74 * k, .80 * k, '#0b0b0d', .46 * k); const c = poly([[-3.3, -4.3], [-4.0, -8.4], [-1.9, -6.5], [0, -9.6], [1.9, -6.5], [4.0, -8.4], [3.3, -4.3], [0, -5.0]].map(([x, z]) => [a + x * k, y + z * k])); p.line(c, a, 6 * k, '#0b0b0d', .7 * k); p.fill(c, a, 6 * k, light, .9); for (const [x, z] of [[-4, -8.8], [0, -10.2], [4, -8.8]]) p.dot(a + x * k, y + z * k, .62 * k, light, .9); for (const x of [-1.7, 0, 1.7]) p.dot(a + x * k, y - 5.6 * k, .42 * k, '#c9201c'); };
    for (const s of [.25, .75]) { sign(ROUND * s, m0 + 15, .92); yield; }
    // The name runs along the cue, on both sides.
    for (const s of [.25, .75]) p.each(ROUND * s, 4, (g, mask) => { g.save(); g.translate(ROUND * s, (m0 + 25 + m1) / 2); g.rotate(-PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 8px "sans-serif-condensed","Arial Narrow",Arial,sans-serif'; g.fillStyle = mask ? 'rgb(230,76,0)' : light; g.fillText('POOLLAB', 0, .4, m1 - m0 - 34); g.restore(); });
    for (const s of [0, .5]) for (let i = 0; i < 9; i++) { const y = mix(m0 + 5, m1 - 5, i / 8), k = i % 2 ? .55 : .95; p.fill(poly([[ROUND * s, y - 2.6 * k], [ROUND * s + 1.2 * k, y], [ROUND * s, y + 2.6 * k], [ROUND * s - 1.2 * k, y]]), ROUND * s, 2, i % 2 ? mid : light, .9); }
  }
  globalThis.Motif = {pen, dragon, phoenix, carp, lotus, drum, neon, club};
});

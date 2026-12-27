/* The look of a cue: its woods, splices, inlays, rings and wrap, painted from the
   few colours in catalog.js, and the lacquer that mirrors the lamps.
   A cue is painted along its length, s: 0 at the tip, 564 at the bumper, joint in
   the middle. In the game the shaft is drawn shorter than in life, so the painted
   part stays in the picture; PoolStick.joint says where the halves meet there. */
(() => {
  'use strict';
  const {length, joint} = PoolStick, W = 512, H = 4096, HALF = length / 2, ROUND = 31.4;
  const {mix, clamp} = Ease;
  // Row of the picture for a place s, and back.
  const across = s => s < HALF ? s / HALF * joint : joint + (s - HALF) / HALF * (length - joint);
  const rgb = h => { const v = parseInt(h.slice(1, 7), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  const random = seed => () => (seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0, ((seed ^ seed >>> 13) >>> 0) / 4294967296);
  const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  // Smooth noise that meets itself around the cue.
  function noise(seed, nx, ny) {
    const r = random(seed), g = Float32Array.from({length: nx * ny}, r);
    return (x, y) => { x = (x % 1 + 1) % 1 * nx; y = clamp(y, 0, .9999) * (ny - 1); const i = x | 0, j = y | 0, u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), k = (i + 1) % nx, n = j + 1; return (g[j * nx + i] * (1 - a) + g[j * nx + k] * a) * (1 - b) + (g[n * nx + i] * (1 - a) + g[n * nx + k] * a) * b; };
  }
  // Which wood a cue is made of, and how it is decorated.
  const plans = {
    ngocmy: ['rose', 'veneer', 4], fury: ['ebony', 'modern', 4], peri: ['curl', 'veneer', 6], omin: ['burl', 'spear', 4], joss: ['rose', 'window', 4], mcdermott: ['curl', 'veneer', 6],
    viking: ['curl', 'spear', 5], pechauer: ['ebony', 'veneer', 4], meucci: ['curl', 'dots', 5], schon: ['rose', 'window', 6], jacoby: ['burl', 'spear', 6], longoni: ['curl', 'modern', 6],
    rest: ['curl', 'none', 4], p314: ['ebony', 'veneer', 4], z3: ['curl', 'spear', 4], katana: ['rose', 'blade', 4], cynergy: ['weave', 'modern', 4], ignite: ['burl', 'spear', 5], revo: ['weave', 'blade', 4]
  };
  const ART = ['veneer', 'spear', 'modern', 'window', 'blade'], WOOD = ['curl', 'rose', 'burl'];
  function plan(item) {
    const l = item.look, h = hash(item.name), dark = rgb(l.wood[0]).reduce((a, b) => a + b) < 130, plain = rgb(l.wood[0]).reduce((a, b) => a + b) > 600;
    const own = plans[item.id] || [plain ? 'weave' : dark ? 'ebony' : WOOD[h % 3], ART[(h >> 4) % 5], 4 + (h >> 8) % 2 * 2];
    return {wood: own[0], art: own[1], count: own[2], seed: h};
  }
  // A stretch of wood, pixel by pixel. figure: rose, ebony, curl, burl or weave.
  function wood(c, y0, y1, colors, figure, seed, light = 1) {
    const w = W / 2, h = Math.max(1, y1 - y0 >> 1), img = c.createImageData(w, h), d = img.data;
    const [a, b, e] = colors.map(rgb), big = noise(seed, 5, 14), mid = noise(seed + 1, 11, 60), fine = noise(seed + 2, 128, 40), knot = noise(seed + 3, 9, 36), tiny = noise(seed + 4, 64, 700);
    for (let j = 0, k = 0; j < h; j++) {
      const v = j / h;
      for (let i = 0; i < w; i++, k += 4) {
        const u = i / w; let t, f = 0;
        if (figure === 'weave') {
          const p = i >> 2, q = j >> 2, over = (p + q >> 1) & 1; t = .45 + (over ? .16 : -.16) + .08 * Math.sin((over ? i : j) * 1.57); f = 0;
        } else {
          const bend = big(u, v), lines = figure === 'burl' ? 6 : 9, ring = Math.sin((bend * lines + mid(u, v) * (figure === 'burl' ? 3.2 : .8)) * 6.283);
          t = .42 + .22 * ring * (figure === 'ebony' ? .35 : 1) + .34 * (fine(u, v) - .5) + .20 * (tiny(u, v) - .5);
          if (figure === 'curl') f = .26 * Math.sin((v * h * .115 + mid(u, v) * 3.4 + 1.3 * Math.sin(u * 12.566 + bend * 5)) * 1.0) * (.5 + big(u + .3, v));
          if (figure === 'burl') { const n = knot(u, v); f = -.55 * Math.max(0, n - .66) * 2.4 + .16 * Math.sin(n * 34); }
          if (figure === 'rose') f = -.36 * Math.max(0, Math.sin(bend * 40 + fine(u, v) * 2.5) - .45);
        }
        t = clamp(t - f, 0, 1); const s = t < .5 ? t * 2 : (t - .5) * 2, p = t < .5 ? a : b, q = t < .5 ? b : e, g = light * 1.18;
        d[k] = mix(p[0], q[0], s) * g; d[k + 1] = mix(p[1], q[1], s) * g; d[k + 2] = mix(p[2], q[2], s) * g; d[k + 3] = 255;
      }
    }
    const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true; c.drawImage(t, 0, y0, W, y1 - y0);
  }
  /* c: the picture, m: a narrow strip that tells the lacquer what it covers:
     red metal, green rough, blue thread. */
  function paint(el, strip, item) {
    const l = item.look, p = plan(item), c = el.getContext('2d'), m = strip.getContext('2d'), r = random(p.seed + 5), carbon = l.shaft === '#101114';
    el.width = W; el.height = H; strip.width = 4; strip.height = H / 2;
    const Y = s => across(s) / length * H, X = a => a / ROUND * W;
    const mark = (a, b, metal, rough, thread = 0) => { m.fillStyle = 'rgb(' + [metal, rough, thread].map(v => Math.round(v * 255)) + ')'; m.fillRect(0, Y(a) / 2, 4, (Y(b) - Y(a)) / 2 + .6); };
    const band = (a, b, f) => { c.fillStyle = f; c.fillRect(0, Y(a), W, Y(b) - Y(a) + .5); };
    mark(0, length, 0, .16);
    // Shaft.
    if (carbon) { wood(c, 0, Y(HALF) | 0, ['#26282d', '#17181c', '#0b0c0e'], 'weave', p.seed, 1); mark(0, HALF, 0, .34); }
    else { wood(c, 0, Y(HALF) | 0, ['#efd3a0', '#e2bf86', '#cfa467'], 'straight', p.seed, 1); mark(0, HALF, 0, .30); }
    band(0, 2.6, '#2f6d94'); band(1.9, 2.9, '#5a3a24'); mark(0, 2.9, 0, 1);
    band(2.9, carbon ? 6.5 : 12.6, l.ferrule); mark(2.9, 12.6, 0, .2); band(carbon ? 6.5 : 12.6, carbon ? 6.9 : 12.9, '#0007');
    const silver = l.ring, metal = (a, b, f = silver) => { const g = c.createLinearGradient(0, Y(a), 0, Y(b)); g.addColorStop(0, '#fff8'); g.addColorStop(.3, '#fff0'); g.addColorStop(1, '#0006'); band(a, b, f); band(a, b, g); mark(a, b, .85, .22); };
    // A band with small stitches between two fine metal rings.
    const ring = (s, h = 4.6, k = 24) => {
      band(s, s + h, '#0b0b0d'); metal(s, s + .75); metal(s + h - .75, s + h);
      for (let i = 0; i < k; i++) { c.fillStyle = i % 2 ? l.points[0] : silver; c.fillRect(X(ROUND * (i + .22) / k), Y(s + 1.25), X(ROUND * .56 / k), Y(s + h - 1.25) - Y(s + 1.25)); }
    };
    if (!carbon) { metal(HALF - 7.4, HALF - 6.7); metal(HALF - 5.6, HALF - 4.9); }
    band(HALF - 4.4, HALF - .1, carbon ? '#1d1e22' : '#f1ede0'); metal(HALF - 1.6, HALF - .1, '#cfd2d6');
    // Butt.
    const end = 547, w0 = 372, w1 = 462, wrap = l.wrap !== 'none';
    wood(c, Y(HALF) | 0, Y(end) + 2 | 0, l.wood, p.wood, p.seed + 40, p.wood === 'ebony' ? 1.35 : 1.5);
    metal(HALF, HALF + 7.2, l.joint); band(HALF + 2.2, HALF + 2.6, '#0008'); band(HALF + 4.6, HALF + 5, '#0008');
    const inside = p.wood === 'ebony' || p.wood === 'weave' && rgb(l.wood[0])[0] < 90 ? ['#c98a48', '#a5672e', '#6d3d17'] : ['#2b211c', '#17110e', '#0a0706'];
    // Something set into the wood: a hair of glue around it keeps it apart.
    const set = (path, fill, edge = '#0009', w = 1.6) => { c.beginPath(); path(); c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = w; c.strokeStyle = edge; c.stroke(); };
    const pearl = (x, y, k) => { const g = c.createLinearGradient(x - k, y - k, x + k, y + k), o = r() * .2; for (const [t, f] of [[0, '#fbf6ec'], [.22, '#cfe6e2'], [.42, '#f6dfe6'], [.6, '#fdfaf2'], [.8, '#c9dcee'], [1, '#f1ead9']]) g.addColorStop(clamp(t + o * (t && t < 1), 0, 1), f); return g; };
    const poly = pts => () => pts.forEach(([a, s], i) => i ? c.lineTo(X(a), Y(s)) : c.moveTo(X(a), Y(s)));
    const gem = (a, s, wa, ws, f) => set(poly([[a - wa, s], [a, s - ws], [a + wa, s], [a, s + ws]]), f || pearl(X(a), Y(s), 40));
    const dot = (a, s, k, f) => set(() => c.ellipse(X(a), Y(s), X(k), Y(s + k) - Y(s), 0, 0, 6.2832), f || pearl(X(a), Y(s), 26));
    const turn = f => { for (let i = -1; i <= p.count; i++) f(ROUND * (i + .5) / p.count, i & 1); };
    const cover = document.createElement('canvas'); cover.width = W; cover.height = 1400; wood(cover.getContext('2d'), 0, 1400, inside, p.wood === 'ebony' ? 'curl' : 'rose', p.seed + 9, 1.2);
    const other = c.createPattern(cover, 'repeat');
    // One decorated stretch: from the ring at its foot (a) to where the points end (b).
    function dress(a, b) {
      if (p.art === 'none') return; // a plain house cue
      const long = b - a, pitch = ROUND / p.count, tones = [...l.points];
      // Spliced points: thin veneers, one inside the other, around a different wood.
      const point = (x, tip, half) => { const n = tones.length; for (let i = 0; i <= n; i++) { const k = 1 - i * .15, q = tip - (tip - a) * i * .075; c.beginPath(); poly([[x - half * k, a], [x, q], [x + half * k, a]])(); c.closePath(); c.fillStyle = i < n ? tones[i] : other; c.fill(); } };
      if (p.art === 'veneer') {
        turn((x, odd) => point(x, a + long * (odd ? .70 : .94), pitch * .47));
        turn((x, odd) => { if (!odd) gem(x, a + long * .30, pitch * .13, Math.abs(long) * .075); else dot(x, a + long * .22, .62); });
        turn((x, odd) => { const y = a + long * (odd ? .80 : .97); gem(x + pitch / 2, a + long * .60, pitch * .10, Math.abs(long) * .05, silver); if (odd) dot(x, y, .42, silver); });
      } else if (p.art === 'spear') {
        turn((x, odd) => { const t = a + long * (odd ? .72 : .92), h = pitch * .34;
          set(() => { c.moveTo(X(x), Y(t)); c.bezierCurveTo(X(x + h), Y(a + long * .52), X(x + h * .4), Y(a + long * .34), X(x + h), Y(a)); c.lineTo(X(x - h), Y(a)); c.bezierCurveTo(X(x - h * .4), Y(a + long * .34), X(x - h), Y(a + long * .52), X(x), Y(t)); }, tones[0], '#0b0b0d', 2.4);
          set(() => { const q = .62; c.moveTo(X(x), Y(a + (t - a) * .90)); c.bezierCurveTo(X(x + h * q), Y(a + long * .50), X(x + h * .15), Y(a + long * .33), X(x + h * q), Y(a)); c.lineTo(X(x - h * q), Y(a)); c.bezierCurveTo(X(x - h * .15), Y(a + long * .33), X(x - h * q), Y(a + long * .50), X(x), Y(a + (t - a) * .90)); }, other, tones[1] || silver, 2); });
        turn((x, odd) => { gem(x, a + long * (odd ? .43 : .53), pitch * .10, Math.abs(long) * .055); dot(x + pitch / 2, a + long * .20, .75); gem(x + pitch / 2, a + long * .36, pitch * .07, Math.abs(long) * .045, silver); });
      } else if (p.art === 'window') {
        turn(x => { const h = pitch * .33, s0 = a + long * .12, s1 = a + long * .62, k = long * .07;
          set(poly([[x - h, s0 + k], [x, s0], [x + h, s0 + k], [x + h, s1 - k], [x, s1], [x - h, s1 - k]]), tones[0], '#0b0b0d', 2.6);
          set(poly([[x - h * .72, s0 + k * 1.3], [x, s0 + k * .6], [x + h * .72, s0 + k * 1.3], [x + h * .72, s1 - k * 1.3], [x, s1 - k * .6], [x - h * .72, s1 - k * 1.3]]), other, tones[1] || silver, 2.4);
          gem(x, a + long * .37, h * .42, Math.abs(long) * .10); dot(x, a + long * .22, .5, silver); dot(x, a + long * .52, .5, silver); });
        turn((x, odd) => { gem(x + pitch / 2, a + long * .37, pitch * .055, Math.abs(long) * .16, silver); gem(x, a + long * (odd ? .74 : .80), pitch * .12, Math.abs(long) * .07); });
      } else if (p.art === 'dots') {
        turn((x, odd) => { point(x, a + long * (odd ? .60 : .88), pitch * .40); });
        turn((x, odd) => { for (let i = 0; i < 6; i++) dot(x + pitch / 2, a + long * (.10 + i * .125), .95 - i * .12, i % 2 ? tones[1] || silver : null); if (!odd) dot(x, a + long * .28, .9); });
      } else if (p.art === 'blade') {
        // Long narrow blades, one side bright and one side dark, as if bent out of metal.
        turn((x, odd) => { const t = a + long * (odd ? .66 : .97), h = pitch * .30; set(poly([[x, t], [x + h, a + long * .22], [x + h * .55, a], [x, a]]), tones[0], '#0000', .1); set(poly([[x, t], [x - h, a + long * .22], [x - h * .55, a], [x, a]]), tones[1] || '#6a6d73', '#0000', .1);
          set(poly([[x, a + (t - a) * .78], [x + h * .42, a + long * .22], [x, a + long * .06], [x - h * .42, a + long * .22]]), '#0c0c0e', '#0000', .1); });
        turn((x, odd) => { if (odd) gem(x, a + long * .80, pitch * .04, Math.abs(long) * .10, tones[0]); });
      } else {
        // Clean lines: chevrons and one bright edge.
        turn((x, odd) => { for (let i = 0; i < 5; i++) { const s = a + long * (.06 + i * .13), h = pitch * .5, k = long * .13, t = long * (.052 - i * .007); set(poly([[x - h, s], [x, s + k], [x + h, s], [x + h, s + t], [x, s + k + t], [x - h, s + t]]), i % 2 ? tones[1] || silver : tones[0], '#0000', .1); } if (odd) gem(x, a + long * .86, pitch * .07, Math.abs(long) * .07, silver); });
      }
    }
    dress(wrap ? w0 : 392, HALF + 12); dress(wrap ? 470 : 456, 538);
    ring(HALF + 8.2, 4.2, 20); if (wrap) { ring(w0 - 5, 4.6); ring(w1 + .4, 4.6); } else { ring(394, 4.6); ring(450, 4.6); }
    if (wrap) {
      const sport = l.wrap === 'sport'; band(w0 - .4, w1 + .4, sport ? '#121214' : '#1b1c20'); mark(w0 - .4, w1 + .4, 0, sport ? .8 : .95, sport ? .45 : 1);
      if (sport) for (let y = Y(w0), i = 0; y < Y(w1); y += 9, i++) for (let x = (i & 1) * 9; x < W; x += 18) { c.fillStyle = '#ffffff14'; c.fillRect(x, y, 9, 4.5); }
      else {
        // Irish linen: a thread of two colours, wound tight.
        const tone = rgb(l.points[0]).map(v => mix(v, 215, .5) | 0);
        for (let y = Y(w0); y < Y(w1); y += 3) { c.fillStyle = r() < .5 ? '#ffffff0c' : '#00000038'; c.fillRect(0, y, W, 1.3); for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(' + tone + ',' + (.10 + r() * r() * .6).toFixed(2) + ')'; c.fillRect(r() * W, y, 3 + r() * 7, 1.9); } }
      }
    }
    ring(end - 6.6, 5, 20); metal(end - 1.4, end + .2);
    band(end, 557.4, '#0c0c0e'); band(end + 1.4, end + 2.1, silver); mark(end, 557.4, 0, .15); band(557.4, length, '#17171a'); mark(557.4, length, 0, .9);
    // The name, small, on the sleeve and beside the joint.
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 34px "sans-serif-condensed","Arial Narrow",Arial,sans-serif';
    const word = item.name.replace(/^(Predator|Cuetec|Mezz) /, m => m).toUpperCase(), s = 552.5; c.font = '800 25px "sans-serif-condensed","Arial Narrow",Arial,sans-serif'; c.fillStyle = silver;
    for (const x of [W * .25, W * .75]) { c.save(); c.translate(x, Y(s)); c.scale(1, -1.05); c.fillText(word, 0, 0, W * .45); c.restore(); }
    c.restore();
  }

  // What the lacquer does with the light of the three lamps and of the room.
  const fragment = `
    uniform sampler2D map, strip, probe; uniform float opacity, haze, range, cut, clear; uniform vec4 lamp; uniform vec2 lampY;
    varying vec3 n, p; varying vec2 t;
    vec3 around(vec3 d, float blur){ vec2 q = vec2(atan(d.z,d.x)*.15915494+.5, acos(clamp(d.y,-1.,1.))*.31830989); vec3 m = textureLod(probe,q,blur).rgb*range; return m*m; }
    void main(){
      vec3 N = normalize(n), V = normalize(cameraPosition-p), T = normalize(cross(N,cross(normalize(dFdx(p)*dFdy(t.y)-dFdy(p)*dFdx(t.y)+1e-6),N)));
      vec3 kind = texture2D(strip,vec2(.5,t.y)).rgb; float metal = kind.r, rough = kind.g;
      // The thread of the wrap: fine ridges around the cue, gone where they cannot be seen.
      float w = t.y*3780., tiny = 1.-smoothstep(.5,2.2,fwidth(w)); N = normalize(N+T*sin(w)*.34*kind.b*tiny);
      vec3 base = texture2D(map,t).rgb; base *= 1.-.18*kind.b*tiny*(.5+.5*cos(w));
      vec3 R = reflect(-V,N); float up = N.y*.5+.5, face = max(dot(N,V),0.), edge = pow(1.-face,4.);
      float wide = mix(8.,190.,rough*rough), key = 0., shine = 0.;
      for (int i = -1; i < 2; i++) {
        vec3 L = vec3(lamp.x+float(i)*lampY.y,lampY.x,lamp.y)-p; float d2 = dot(L,L);
        key += max(0.,dot(N,L)/sqrt(d2)*.8+.2)*lampY.x*lampY.x/(d2+30000.);
        if (R.y > .02) { vec2 q = abs(p.xz+R.xz/R.y*(lampY.x-p.y)-vec2(lamp.x+float(i)*lampY.y,lamp.y)), b = lamp.zw*.5; float far = length(vec2(lampY.x-p.y,length(R.xz/R.y*(lampY.x-p.y)))); float s = wide*far/400.; vec2 k = smoothstep(b+s,b-min(s,b.x*.9),q); shine += k.x*k.y*mix(1.,.16,smoothstep(.1,.8,rough)); }
      }
      vec3 room = around(R,1.+rough*6.), soft = around(N,6.);
      vec3 c = base*(key*.60+soft*.75+.03)*(1.-metal*.75);
      float coat = mix(.045+.6*edge,.5+.5*edge,metal)*(1.-.8*smoothstep(.5,1.,rough));
      vec3 tint = mix(vec3(1.),base*1.25,metal);
      c += tint*coat*(room*1.15+shine*mix(7.,2.4,metal));
      c = c/(1.+max(c-vec3(.62),vec3(0.))*.75);
      // Only the part right at the eyes melts away; the rest of the cue stays in sight.
      float shown = opacity*mix(1.,smoothstep(6.,22.,distance(cameraPosition,p)),haze);
      // Held steeply it rises in front of the eyes: from the bridge up one can look through it.
      shown *= 1.-.84*clear*smoothstep(.20,.42,t.y);
      if (shown < .012) discard;
      gl_FragColor = vec4(c,shown);
      #include <colorspace_fragment>
    }`;
  globalThis.CueArt = {
    across, HALF, paint, fragment,
    // Picture and strip of one cue as textures.
    dress(T, item) {
      const el = document.createElement('canvas'), st = document.createElement('canvas'); paint(el, st, item);
      const map = new T.CanvasTexture(el), strip = new T.CanvasTexture(st);
      for (const x of [map, strip]) { x.flipY = false; x.anisotropy = 8; x.wrapS = T.RepeatWrapping; } map.colorSpace = T.SRGBColorSpace; strip.generateMipmaps = false; strip.minFilter = T.LinearFilter;
      return {map, strip};
    }
  };
})();

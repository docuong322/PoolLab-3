/* The renderer: builds the table, owns the scene and the drawing resolution.
   One unit in X/Z is one unit of the simulation. */
(() => {
  'use strict';
  const T = globalThis.THREE, flat = globalThis.Table;
  const surface = document.getElementById('surface'), world = document.getElementById('world');
  const PI = Math.PI, HALF = PI / 2, OUT = 49, BACK = 17, TOP = 19.6;
  const kit = createKit(T), rig = createRig(T);
  const cloths = {grey: '#8a8a8c', teal: '#17a091', blue: '#1f8fc4', pine: '#23894e', wine: '#a83a52'};
  let renderer, scene, stage = null, gear, guides, hall, figures = [], seats = null, hints, layer, key = '', failed = false;

  // Contour of the hole in the rails: straight edges and a round bay per pocket.
  function opening(edge, grow, inward) {
    const p = [], bays = Physics.holes.map(h => ({x: h.x, z: h.y, r: h.r + grow, d: h.d}));
    const arc = (h, a, b) => { for (let i = 0; i <= 20; i++) { const w = a + (b - a) * i / 20; p.push([h.x + h.r * Math.cos(w), h.z + h.r * Math.sin(w)]); } };
    if (!bays.length) return [[-edge, -edge], [1000 + edge, -edge], [1000 + edge, 500 + edge], [-edge, 500 + edge]];
    const order = [0, 1, 2, 5, 4, 3];
    for (const i of order) {
      const h = bays[i], face = [-3 * PI / 4, -HALF, -PI / 4, 3 * PI / 4, HALF, PI / 4][i];
      const gap = edge - h.d;
      const open = Math.acos(Math.min(1, gap / h.r));
      // Half angle covered by the bay on the outside, measured from its axis.
      const span = i % 3 === 1 ? open : HALF / 2 + open;
      if (inward) arc(h, face - span, face + span - 2 * PI); else arc(h, face - span, face + span);
    }
    return p;
  }
  const outline = pts => pts.map(([x, z]) => new T.Vector2(x, -z));
  function rounded(o, r) {
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const x = [1000 + o - r, 1000 + o - r, -o + r, -o + r][i], z = [-o + r, 500 + o - r, 500 + o - r, -o + r][i];
      for (let j = 0; j <= 10; j++) pts.push([x + r * Math.cos((i - 1 + j / 10) * HALF), z + r * Math.sin((i - 1 + j / 10) * HALF)]);
    }
    return pts;
  }
  // Rubber cushion with a real nose. Ends are cut along the physical jaws.
  function cushion(a, b, da, db) {
    const profile = [[-BACK - 1, TOP - .5], [-1.6, 16.9], [-.3, 15.6], [0, 14.3], [-1.4, 12.6], [-8, 0]];
    const P = [], N = [];
    const at = ([d, y], end) => new T.Vector3(end ? b + db * d / 14 : a + da * d / -14, y, d);
    const tri = (...v) => {
      const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
      for (const q of v) { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); }
    };
    for (let i = 1; i < profile.length; i++) {
      const p = at(profile[i - 1], 0), q = at(profile[i - 1], 1), s = at(profile[i], 0), t = at(profile[i], 1);
      tri(p, s, q); tri(q, s, t);
    }
    for (const end of [0, 1]) for (let i = 1; i < profile.length; i++) {
      const o = at([-BACK - 1, 0], end), p = at(profile[i - 1], end), q = at(profile[i], end);
      if (end) tri(o, p, q); else tri(o, q, p);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    return g;
  }
  function weave() {
    return kit.paint(128, 128, c => {
      const img = c.createImageData(128, 128);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
        const twill = Math.sin((x + y) * PI / 4) * 9 + Math.sin((x - y) * PI / 2) * 5;
        const v = 128 + twill + (Math.random() - .5) * 34, i = (y * 128 + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }, {repeat: true, aniso: 8});
  }
  function marks(mode) {
    return kit.paint(2048, 1024, c => {
      c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 1024);
      c.scale(2, 2); c.translate(12, 6);
      c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 1.5;
      const line = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.stroke(); };
      if (mode === 'snooker') {
        line(207, 0, 207, 500);
        c.beginPath(); c.arc(207, 250, 81, HALF, PI * 1.5); c.stroke();
      } else if (Physics.corner) { line(250, 0, 250, 500); line(0, 250, 250, 250); }
      const dots = !Physics.corner ? [[250, 250], [250, 184], [250, 316], [500, 250], [750, 250]] :
        mode === 'snooker' ? [[207, 250], [500, 250], [750, 250], [911, 250]] : [[750, 250]];
      for (const [x, y] of dots) { c.beginPath(); c.arc(x, y, 2.4, 0, 2 * PI); c.fill(); }
    }, {aniso: 8});
  }
  // look: colours of the maker's table, name: the plain name on its apron.
  function buildTable(mode, cloth, {look, name}) {
    const base = new T.Group(), color = new T.Color(cloths[cloth] || cloths.grey);
    scene.add(base);
    const hole = Physics.corner;
    // Playing bed. Light falls off softly towards the rails.
    const bed = hole ? opening(BACK + 1, 0, true) : rounded(BACK + 1, 2);
    const cover = new T.ShapeGeometry(new T.Shape(outline(bed))).rotateX(-HALF);
    const felt = new T.ShaderMaterial({
      uniforms: {weave: {value: weave()}, marks: {value: marks(mode)}, color: {value: color}},
      vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
        uniform sampler2D weave, marks; uniform vec3 color; varying vec3 p;
        void main(){
          vec2 q = abs(p.xz-vec2(500.,250.));
          vec2 e = vec2(500.,250.)-q;
          vec3 V = normalize(cameraPosition-p);
          float pool = 1.-.30*smoothstep(.15,1.,length(q/vec2(640.,400.)));
          float rail = smoothstep(-9.,11.,min(e.x,e.y))*.62+.38;
          rail *= .86+.14*smoothstep(0.,46.,min(e.x,e.y));
          float d = length(cameraPosition-p);
          float thread = texture2D(weave,p.xz/17.).r-.5;
          float cloud = texture2D(weave,p.xz/911.).r-.5;
          float close = 1.-smoothstep(120.,520.,d);
          float nap = 1.+thread*(.12+.34*close)+cloud*.035;
          // Wool scatters more light at a flat angle.
          float graze = pow(1.-max(V.y,0.),5.)*.16;
          vec3 c = color*pool*rail*nap*(1.12+graze);
          float m = texture2D(marks,vec2((p.x+12.)/1024.,1.-(p.z+6.)/512.)).r;
          c = mix(c, c*1.42+.018, m*.62);
          gl_FragColor = vec4(c,1.);
          #include <colorspace_fragment>
        }`
    });
    base.add(new T.Mesh(cover, felt));

    const wood = kit.batch(), rubber = kit.batch(n => .17 + .55 * Math.max(0, n.y) ** 1.5 + .05 * Math.abs(n.x)), sights = kit.batch();
    const top = new T.Shape(outline(rounded(OUT, 34)));
    top.holes.push(new T.Path(outline(hole ? opening(BACK, 1.6, false) : opening(BACK))));
    wood.add(kit.slab(top, -8, TOP, 1.4), look.top);
    // The apron is a hollow frame: one looks past it down into the pockets.
    const apron = new T.Shape(outline(rounded(OUT - 2, 33)));
    apron.holes.push(new T.Path(outline(rounded(OUT - 7, 28))));
    wood.add(kit.slab(apron, -76, -8.2, 1), look.side);
    wood.add(kit.slab(new T.Shape(outline(rounded(-70, 20))), -120, -76, 0), '#070708');
    for (const x of [150, 850]) for (const z of [105, 395]) {
      wood.box(74, 180, 74, look.leg, x, -206, z); wood.box(96, 10, 96, look.leg, x, -293, z);
    }
    if (look.metal && hole) {
      // Castings on the outer corners.
      const cap = new T.CylinderGeometry(35.6, 35.6, 24, 20, 1, true, 0, HALF);
      for (const [x, z, turn] of [[1000 + OUT - 34, 500 + OUT - 34, 0], [1000 + OUT - 34, -OUT + 34, HALF], [-OUT + 34, -OUT + 34, PI], [-OUT + 34, 500 + OUT - 34, -HALF]])
        wood.add(cap, look.metal, x, 5, z, turn);
    }
    const s = Physics.side, cut = 17.9, mid = 4.2; // the facings as they are cut on a real table
    for (const [x, z, turn, len] of [[0, 0, 0, 1000], [1000, 0, -HALF, 500], [1000, 500, PI, 1000], [0, 500, HALF, 500]]) {
      const pieces = !hole ? [[0, len, -14, -14]] : len === 1000 ? [[hole, 500 - s, -cut, -mid], [500 + s, len - hole, -mid, -cut]] : [[hole, len - hole, -cut, -cut]];
      for (const [a, b, da, db] of pieces) rubber.add(cushion(a, b, da, db), cloths[cloth] || cloths.grey, x, 0, z, turn);
      const c = Math.cos(turn), n = Math.sin(turn);
      for (let i = 125; i < len; i += 125) {
        if (i === 500 && hole) continue;
        sights.box(7.4, .5, 3.6, look.sight, x + i * c - 33 * n, TOP + .1, z - i * n - 33 * c, turn);
      }
    }
    const black = new T.MeshPhongMaterial({vertexColors: true, specular: look.gloss ? 0x6a6a70 : 0x2a2a2c, shininess: look.gloss ? 60 : 26});
    if (look.grain) {
      // Fibres that run along each rail, under the lacquer.
      const fibre = kit.paint(1024, 256, c => {
        c.fillStyle = '#b4b4b4'; c.fillRect(0, 0, 1024, 256);
        for (let i = 0; i < 1500; i++) {
          const y = Math.random() * 256, x = Math.random() * 1024, l = 80 + Math.random() * 420, d = Math.random() < .62;
          c.strokeStyle = d ? 'rgba(20,10,4,' + (.05 + Math.random() * .22) + ')' : 'rgba(255,240,220,' + (.04 + Math.random() * .14) + ')'; c.lineWidth = .5 + Math.random() * 1.7;
          for (const o of [0, -1024]) { c.beginPath(); c.moveTo(x + o, y); c.bezierCurveTo(x + o + l * .3, y + 3, x + o + l * .7, y - 3, x + o + l, y + 1); c.stroke(); }
        }
      }, {repeat: true, aniso: 8});
      black.onBeforeCompile = s => {
        s.uniforms.fibre = {value: fibre};
        s.vertexShader = 'varying vec3 spot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nspot = position;');
        s.fragmentShader = 'uniform sampler2D fibre; varying vec3 spot;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          vec2 off = abs(spot.xz-vec2(500.,250.))-vec2(500.,250.);
          vec2 way = off.y > off.x ? vec2(spot.x,spot.z+spot.y) : vec2(spot.z,spot.x+spot.y);
          diffuseColor.rgb *= .42+1.05*texture2D(fibre,way/vec2(760.,120.)).r;`);
      };
      black.userData.fibre = fibre;
    }
    base.add(new T.Mesh(wood.geometry(), black), new T.Mesh(rubber.geometry(), new T.MeshBasicMaterial({vertexColors: true})),
      new T.Mesh(sights.geometry(), new T.MeshBasicMaterial({vertexColors: true})));

    const pit = kit.batch(), lip = kit.batch();
    Physics.holes.forEach((h, i) => {
      pit.add(new T.CylinderGeometry(h.r + .2, h.r - 2.6, 72, 40, 1, true), '#141110', h.x, -36, h.y);
      pit.add(new T.CircleGeometry(h.r + 3, 32).rotateX(-HALF), '#050404', h.x, -70, h.y);
      const a = [-3 * PI / 4, -HALF, -PI / 4, 3 * PI / 4, HALF, PI / 4][i], open = Math.acos(Math.max(-1, Math.min(1, (BACK - h.d) / (h.r + 1.6)))), span = 2 * (h.mid ? open : HALF / 2 + open);
      // The edge of the slate with the cloth pulled over it, on the side of the bed.
      pit.add(new T.CylinderGeometry(h.r, h.r - .4, 6, 40, 1, true, HALF - a + span / 2, 2 * PI - span), '#' + color.clone().multiplyScalar(.34).getHexString(), h.x, -3.05, h.y);
      // Leather wall above the bed, only behind the mouth.
      pit.add(new T.CylinderGeometry(h.r + 1.7, h.r + .2, TOP + .6, 40, 1, true, HALF - a - span / 2, span), '#1d1917', h.x, TOP / 2 - .3, h.y);
      lip.add(new T.RingGeometry(h.r + 1.2, h.r + 3.7, 48, 1, -(a + span / 2), span).rotateX(-HALF), '#2b2523', h.x, TOP + .16, h.y);
    });
    if (hole) {
      base.add(new T.Mesh(pit.geometry(), new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide})));
      base.add(new T.Mesh(lip.geometry(), new T.MeshPhongMaterial({vertexColors: true, specular: 0x333333, shininess: 14})));
    }
    const badge = kit.paint(512, 128, c => {
      c.fillStyle = '#e9e8e2'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 74px "sans-serif-condensed","Arial Narrow",Arial,sans-serif'; c.fillText(name.toUpperCase(), 256, 68, 480);
    });
    const plate = new T.MeshBasicMaterial({map: badge, transparent: true, opacity: .2, depthWrite: false});
    for (const [x, z, turn] of [[500, -OUT - .4, PI], [500, 500 + OUT + .4, 0], [-OUT - .4, 250, -HALF], [1000 + OUT + .4, 250, HALF]]) {
      const m = new T.Mesh(new T.PlaneGeometry(150, 37), plate);
      m.position.set(x, -42, z); m.rotation.y = turn; base.add(m);
    }
    base.updateMatrixWorld(true);
    base.traverse(n => { n.matrixAutoUpdate = false; });
  }

  function start() {
    if (renderer || failed) return !failed;
    try {
      const attr = {alpha: false, antialias: true, stencil: true, powerPreference: 'high-performance'};
      const gl = world.getContext('webgl2', attr) || world.getContext('webgl', attr);
      if (!gl) throw new Error('no WebGL');
      renderer = new T.WebGLRenderer({canvas: world, context: gl, ...attr});
      renderer.setClearColor(0x030304, 1); renderer.debug.checkShaderErrors = !!globalThis.Testing; // asking stops the page until the shader is made
      world.addEventListener('webglcontextlost', e => { e.preventDefault(); clear(); });
      world.addEventListener('webglcontextrestored', () => window.dispatchEvent(new Event('resize')));
    } catch (e) {
      failed = true; console.warn('3D', e);
      document.body.classList.add('noGL');
    }
    return !failed;
  }
  /* The scene is made of parts, each built anew only when something it depends on has
     changed: other balls do not touch the room, another room does not touch the people. */
  const held = {}; let trash = [];
  function part(name, sig, build) {
    const old = held[name]; if (old?.sig === sig) return false;
    if (old) drop(name);
    const before = new Set(scene.children), dispose = build();
    held[name] = {sig, dispose, nodes: scene.children.filter(n => !before.has(n))};
    return true;
  }
  // Taken out of sight at once, given back only after the next picture: shaders that the new
  // part shares with the old one then need not be made again.
  function drop(name) {
    const {nodes, dispose} = held[name]; delete held[name];
    for (const n of nodes) scene.remove(n);
    trash.push(() => { dispose?.(); for (const n of nodes) free(n); });
  }
  let before = null;
  const leave = () => { if (!before) return; held.before = before; before = null; drop('before'); };
  const airNow = () => hall.air || before?.air || null;
  function free(root) {
    root.traverse(n => {
      n.geometry?.dispose();
      for (const m of [].concat(n.material || [])) {
        if (m.map && !m.map.userData?.keep) m.map.dispose(); m.userData.fibre?.dispose();
        for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture && !u.value.userData?.keep) u.value.dispose();
        m.dispose();
      }
    });
  }
  function clear() {
    if (!scene) return;
    leave(); for (const n of Object.keys(held)) drop(n);
    for (const f of trash) f(); trash = [];
    scene = stage = gear = guides = hall = null; figures = []; key = '';
  }
  // Textures and shaders are made ready before their owner comes into sight.
  const asked = new WeakSet();
  const soon = {
    settle: t => renderer.initTexture(t),
    /* Shaders are made in the background where the chip can do that. Asking for one that is not
       ready stops the page, so each is asked for once here, one to a picture, and never in play. */
    async ripe(root, other) {
      for (const turn of other ? [null, other] : [null]) {
        turn?.(); await Load.next(); if (!scene) return;
        await Promise.race([renderer.compileAsync(root, rig.cam, scene), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
        for (const p of [...renderer.info.programs]) if (!asked.has(p)) { asked.add(p); if (p.program) p.getUniforms(); await Load.next(); }
      }
    }
  };
  let quality = 'auto', scale = 1, ratio = 1, width = 1, height = 1, frames = 0, late = 0;
  // Watching has a resolution of its own: there two people stand in the picture and the
  // camera moves. What one's own shot is seen in stays as sharp as the phone can.
  let looks = 0, pace0 = [0, 0], stuck = [0, 0], from0 = [1, 1], bad = 0, sum = 0;
  const scales = [1, .9];
  let stale = true, probes = 0, again = false, forced = null;
  // Changing the size of a canvas wipes it. Do it only when the size really
  // changed and only right before drawing, so no empty picture is ever shown.
  function buffer() {
    stale = false;
    const r = forced ? 1 : ratio * scale;
    if (world.width !== Math.floor(width * r) || world.height !== Math.floor(height * r)) renderer.setDrawingBufferSize(width, height, r);
  }
  // Refresh rate of the screen; the Android host knows it.
  let rate = 0;
  function hz() {
    if (!rate) try { rate = globalThis.Host?.hz() || 60; } catch { rate = 60; }
    return rate;
  }
  // Time one frame on this very phone and pick the resolution it can hold.
  // This runs behind the black curtain or while nothing moves, never in play.
  function probe() {
    const gl = renderer.getContext(), px = new Uint8Array(4);
    let cost = Infinity;
    for (let i = 0; i < 4; i++) {
      const t = performance.now();
      renderer.render(scene, rig.cam);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (i) cost = Math.min(cost, performance.now() - t);
    }
    // About a quarter of the cost does not depend on the number of pixels.
    const full = cost / (.25 + .75 * scale * scale);
    const fit = budget => Math.sqrt(Math.max(.05, (budget / full - .25) / .75));
    let want = fit(620 / hz());
    if (want < .6 && hz() > 70) { try { globalThis.Host?.steady(); } catch {} rate = 60; want = fit(620 / 60); }
    const next = Math.min(probes ? scale : 1, Math.max(.6, Math.round(want * 20) / 20));
    probes++;
    scales[0] = next; scales[1] = Math.min(scales[1], next); if (scales[looks] !== scale) { scale = scales[looks]; stale = true; }
  }
  /* Every forty pictures: did they come in time? If not, and again not, first an even
     60 Hz instead of a ragged 90 or 120, then fewer pixels, at once and not only at the
     next rest. Where fewer pixels do not help it is something else, and they come back. */
  function watch(ms, now) {
    if (quality !== 'auto') { if (scale !== 1) { scale = 1; stale = true; } return; }
    if (now !== looks) { looks = now; frames = late = bad = sum = 0; if (scales[now] !== scale) { scale = scales[now]; stale = true; } return; }
    if (!ms || ms > 250) return;
    if (ms > 1500 / hz()) late++; sum += ms;
    if (++frames < 40) return;
    const share = late / frames, pace = sum / frames; frames = late = sum = 0;
    if (share < .2) { bad = 0; return; }
    if (++bad < 2 && share < .6) return;
    bad = 0;
    if (hz() > 70) { try { globalThis.Host?.steady(); } catch {} rate = 60; return; }
    const least = now ? .6 : .7; if (stuck[now] > 1 || scale <= least) return;
    if (!pace0[now]) from0[now] = scale; else if (pace > pace0[now] * .95) stuck[now]++;
    pace0[now] = pace; scales[now] = stuck[now] > 1 ? from0[now] : Math.max(least, scale * (share > .6 ? .84 : .9)); scale = scales[now]; stale = true;
  }
  function draw(cam) { renderer.render(scene, cam); if (trash.length) { const all = trash; trash = []; setTimeout(() => { for (const f of all) f(); }, 60); } }
  // Called when the picture comes to rest. True if it should be drawn again.
  function calm() {
    if (!again || !scene || looks) return false;
    again = false; probe();
    return stale;
  }
  // Pictures for a film have a size of their own, whatever the screen has. After it, size() again.
  function frame(w, h) { forced = w ? [w, h] : null; stale = true; if (forced) { width = w; height = h; rig.size(w, h); } }
  // A room has arrived: draw it.
  const fresh = () => window.dispatchEvent(new Event('room'));
  function resize({mode, cloth, graphics: detail = quality, table = Catalog.plain, arena = 'club', balls = Catalog.balls.tv}) {
    if (detail !== quality) { quality = detail; scale = 1; scales[0] = 1; scales[1] = .9; pace0 = [0, 0]; stuck = [0, 0]; probes = 0; again = quality === 'auto'; }
    flat.size(mode, cloth); flat.wear(balls);
    [width, height] = forced || [Math.max(1, surface.clientWidth), Math.max(1, surface.clientHeight)];
    rig.size(width, height);
    if (!start()) return;
    stale = true;
    const limit = quality === 'fast' ? 700000 : quality === 'sharp' ? 3700000 : 2700000;
    ratio = Math.min(Math.max(1, devicePixelRatio || 1), quality === 'sharp' ? 3 : quality === 'fast' ? 1.4 : 3, Math.sqrt(limit / (width * height)));
    const next = [mode, cloth, table.name, arena, balls.name].join(':');
    if (next === key) return;
    key = next;
    if (!scene) {
      scene = new T.Scene();
      scene.add(new T.HemisphereLight(0xffffff, 0x2a2a2c, 1.15));
      const lamp = new T.DirectionalLight(0xfff6e6, 2.1);
      lamp.position.set(120, 900, 90);
      scene.add(lamp);
    }
    const tone = cloths[cloth] || cloths.grey, place = Catalog.arenas[arena] || Catalog.arenas.club;
    part('table', [mode, cloth, table.name].join(), () => buildTable(mode, cloth, table));
    // The room before stays around the table until the new one is there as a whole.
    if (held.room && held.room.sig !== arena) { const {room} = held; delete held.room; if (hall.air) { leave(); before = {...room, air: hall.air}; } else { held.room = room; drop('room'); } }
    part('room', arena, () => {
      rig.walls(...({club: [1800, 1370, 620], loft: [1760, 1370, 620], villa: [1600, 1180, 600], terrace: [1700, 1300, 620], saigon: [1720, 1270, 620]}[place.room] || [2650, 2400, 900]));
      hall = createRoom(T, kit, scene, place, () => { leave(); if (quality === 'auto' && probes < 3) again = true; fresh(); }, soon); seats = place.seats; const h = hall; return () => h.dispose();
    });
    if (part('gear', [mode, cloth, balls.name].join(), () => { gear = createGear(T, kit, scene, mode, Physics.r, tone); const g = gear; return () => g.dispose(); }) && stage) drop('stage'), stage = null;
    part('guides', Physics.r, () => { guides = createGuides(T, scene, Physics.r); const g = guides; return () => g.dispose(); });
    part('people', '', () => { figures = [0, 1].map(i => createFigure(T, scene, fresh, i, soon)); const all = figures; return () => { for (const f of all) f.dispose(); }; });
    for (const f of figures) f.cloth(new T.Color(tone));
    part('hints', '', () => {
      hints = kit.canvas(1540, 840);
      const map = new T.CanvasTexture(hints);
      map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
      layer = new T.Mesh(new T.PlaneGeometry(1100, 600).rotateX(-HALF), new T.MeshBasicMaterial({map, transparent: true, depthWrite: false}));
      layer.position.set(500, .3, 250); layer.renderOrder = 2; scene.add(layer);
    });
    layer.userData.sig = ''; clearTimeout(idle); idle = setTimeout(warm, 700);
  }
  // Once the game stands: what only shows up later, the case of the shop above all.
  let idle = 0;
  function warm() {
    if (!scene || !gear) return;
    if (!stage) part('stage', '', () => { stage = createStage(T, scene, gear); stage.make(); });
    soon.ripe(scene);
  }
  // Is a ball in space on the screen?
  const seenBy = new T.Frustum(), sight = new T.Matrix4(), bubble = new T.Sphere();
  const sees = (x, y, z, r) => { bubble.center.set(x, y, z); bubble.radius = r; return seenBy.intersectsSphere(bubble); };
  // The shop shows one thing at a time (stage.js).
  function display(s, o) {
    if (!stage) part('stage', '', () => { stage = createStage(T, scene, gear); });
    const cam = rig.cam, who = o.stage.kind === 'people' ? o.people?.[0] : null; gear.air(airNow());
    let busy = stage.update(o.stage, cam, o.dt);
    figures.forEach((f, i) => { const p = i ? null : who; if (p) { f.set(p.who, p.name); f.room(airNow()); } busy = f.update({...p, show: !!p && f.who === p.who, dt: o.dt, eye: {x: 9e4, y: 0, z: 0}, line: null, ball: p?.look, other: null}) || busy; });
    const held = figures[0].visible && o.stage.zoom < 1.5 ? [{...figures[0].cue, club: who.club}] : [];
    gear.update(s, o, cam, held); guides.update(o, cam); hall.view(cam); layer.visible = false;
    if (stale) buffer();
    draw(cam); return busy;
  }
  // Seen from outside: nothing may hide the table, and nothing stands right before the eye.
  const outside = () => rig.mode === 'view' ? {near: true} : rig.mode === 'walk' ? {near: false} : null;
  // Returns true while something on screen is still easing.
  function render(s, o) {
    if (!scene) return false;
    watch(o.frameMs, outside() ? 1 : 0);
    const cue = s.balls.find(b => b.id === s.cueId);
    if (o.stage) return display(s, o);
    if (stage) { stage.hide(); }
    let busy = rig.update(o.dt, {cue, angle: o.shot.angle, live: o.aiming, slope: o.armShow ? gear.slope : .03, base: o.armShow ? gear.base : 11.4, follow: o.follow, focus: o.focus, hidden: o.hidden, reach: o.reach, jump: o.shot.kind === 'jump'});
    // People at the table walk and swing by themselves; their cues are drawn by the gear.
    const people = o.people || [], cam = rig.cam.position, held = [];
    rig.cam.updateMatrixWorld(); seenBy.setFromProjectionMatrix(sight.multiplyMatrices(rig.cam.projectionMatrix, rig.cam.matrixWorldInverse));
    figures.forEach((f, i) => {
      const p = people[i], line = p?.aims ? gear.line(o.cueAt || cue, s, o) : null;
      if (p) { f.set(p.who, p.name); f.room(airNow()); }
      busy = f.update({pace: o.pace, ...p, show: !!p && f.who === p.who, dt: o.dt, line, goal: line && p.to != null ? gear.line(o.cueAt || cue, s, {...o, shot: {...o.shot, angle: p.to}}) : null, seats: p?.sits ? seats : null, slot: i, sees, eye: cam, clear: !!outside(), aim: rig.yaw, ball: o.follow || cue, other: figures[1 - i]}) || busy;
      if (f.visible) held.push({...f.cue, turn: p.turn, club: p.club, what: p.what});
    });
    gear.air(airNow());
    busy = gear.update(s, o, rig.cam, held) || busy;
    guides.update(o, rig.cam);
    hall.view(rig.cam, outside());
    const need = !!(o.lesson || o.edit || o.called != null);
    layer.visible = need;
    if (need) {
      const sig = [o.lesson?.title, o.show, o.edit, o.called].join();
      if (o.edit || sig !== layer.userData.sig) {
        flat.render(s, {...o, hintsOnly: hints});
        layer.material.map.needsUpdate = true; layer.userData.sig = sig;
      }
    }
    if (!probes && quality === 'auto') { buffer(); probe(); }
    if (stale) buffer();
    draw(rig.cam);
    return busy;
  }
  // Where a sound at (x, y) reaches the player: side and distance.
  const side = new T.Vector3(), way = new T.Vector3();
  function ear(b) {
    if (!b) return {};
    side.setFromMatrixColumn(rig.cam.matrixWorld, 0);
    way.set(b.x, 11, b.y).sub(rig.cam.position);
    const far = way.length();
    return {pan: .75 * way.dot(side) / far, far};
  }
  function local(e) {
    const b = surface.getBoundingClientRect();
    return rig.point(2 * (e.clientX - b.left) / b.width - 1, 1 - 2 * (e.clientY - b.top) / b.height);
  }
  // Where a point on the cloth appears on the screen, or null behind the eye.
  const dot = new T.Vector3();
  function project(x, y) {
    dot.set(x, 11, y).project(rig.cam);
    if (dot.z >= 1) return null;
    // k: how many pixels one unit of the table takes there.
    const far = Math.hypot(x - rig.cam.position.x, 11 - rig.cam.position.y, y - rig.cam.position.z);
    return {x: (dot.x + 1) * width / 2, y: (1 - dot.y) * height / 2, k: height / 2 / Math.tan(rig.cam.fov * Math.PI / 360) / far};
  }
  globalThis.Table = {...flat, rig, project, cloths, local, size: resize, frame, render, calm, ear, persons: () => figures, prepare: ms => !!gear && gear.prepare(ms), spinStep: createGear.spinStep,
    drops: () => gear ? gear.drops : [], info: () => ({scale, ratio, probes, hz: hz(), calls: renderer?.info.render.calls, triangles: renderer?.info.render.triangles})};
})();

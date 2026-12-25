/* Tournament arenas: carpet, a fence of LED boards, rows of spectators, trusses
   with lamps and a stage with screens. One builder, coloured by catalog.js. The
   light is painted into textures and vertex colours, so an arena costs no more
   than the club. */
(() => {
  'use strict';
  const FLOOR = -300, FX = 1190, FZ = 940, HIGH = 270, CEIL = 1500, PI = Math.PI;
  const face = '"sans-serif-condensed","Arial Narrow",Arial,sans-serif';

  // One row of people from the chest up, on transparent ground.
  function people(c, w, h, tint, rows) {
    let seed = 4211;
    const rand = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
    const shirts = ['#d8d8da', '#26272c', '#7c1d24', '#2b3f66', '#3c3c40', '#8d6a3a', '#1c1d22', '#5b5f68', '#a63b2e', '#22463c'];
    const skins = ['#e0a27a', '#d08e62', '#efb894', '#bd7c50'], step = 126, row = h / rows;
    for (let j = 0; j < rows; j++) {
      for (let x = -20 + (j % 2) * 40; x < w + 40; x += step * (.82 + rand() * .3)) {
        if (rand() < .06) continue;
        const y = row * (j + 1), s = row / 128 * (.92 + rand() * .14), top = y - 112 * s, lean = (rand() - .5) * 10;
        const body = shirts[Math.floor(rand() * shirts.length)], skin = skins[Math.floor(rand() * skins.length)];
        c.save(); c.beginPath(); c.rect(0, y - row, w, row); c.clip();
        c.fillStyle = body; c.beginPath();
        c.moveTo(x - 50 * s, y); c.quadraticCurveTo(x - 52 * s, y - 56 * s, x - 14 * s, y - 62 * s);
        c.lineTo(x + 14 * s, y - 62 * s); c.quadraticCurveTo(x + 52 * s, y - 56 * s, x + 50 * s, y); c.fill();
        c.fillStyle = skin; c.fillRect(x - 8 * s, y - 72 * s, 16 * s, 16 * s);
        c.beginPath(); c.ellipse(x + lean * .3, top + 26 * s, 17 * s, 22 * s, 0, 0, 7); c.fill();
        c.fillStyle = rand() < .15 ? '#4b3222' : '#15110f'; c.beginPath();
        c.ellipse(x + lean * .3, top + 17 * s, 19 * s, 16 * s, 0, PI * .96, PI * 2.04); c.fill();
        if (rand() < .3) c.fillRect(x + lean * .3 - 20 * s, top + 12 * s, 40 * s, (18 + rand() * 20) * s);
        c.restore();
      }
    }
    // The light of the hall, stronger from above.
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = tint; c.globalAlpha = .36; c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    for (let j = 0; j < rows; j++) {
      const g = c.createLinearGradient(0, row * j, 0, row * (j + 1));
      g.addColorStop(0, 'rgba(0,0,0,.30)'); g.addColorStop(1, 'rgba(0,0,0,.86)');
      c.fillStyle = g; c.fillRect(0, row * j, w, row);
    }
    c.globalCompositeOperation = 'source-over';
    // Out of focus, as behind any table on television.
    const sharp = document.createElement('canvas');
    sharp.width = w; sharp.height = h; sharp.getContext('2d').drawImage(c.canvas, 0, 0);
    c.clearRect(0, 0, w, h); softly(c, sharp, 2.6);
  }
  function boards(c, w, h, a) {
    const g = c.createLinearGradient(0, 0, w, 0);
    a.boards.forEach((v, i) => g.addColorStop(i / (a.boards.length - 1), v));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // Slanted bands, as on any broadcast graphic.
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 2 ? '#ffffff22' : '#00000012';
      const x = i * w / 14; c.beginPath(); c.moveTo(x, h); c.lineTo(x + 70, 0); c.lineTo(x + 105, 0); c.lineTo(x + 35, h); c.fill();
    }
    c.fillStyle = a.strip; c.fillRect(0, h * .78, w, h * .22);
    c.fillStyle = a.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    const n = 4;
    for (let i = 0; i < n; i++) {
      c.font = '900 ' + h * .44 + 'px ' + face;
      c.fillText(a.texts[i % Math.min(2, a.texts.length)], (i + .5) * w / n, h * .41, w / n - 50);
    }
    c.font = '700 ' + h * .13 + 'px ' + face; c.fillStyle = '#ffffffb0';
    for (let i = 0; i < 8; i++) c.fillText(i % 2 ? 'POOLLAB' : a.texts[0], (i + .5) * w / 8, h * .895);
  }
  function screen(c, w, h, a) {
    const g = c.createLinearGradient(0, 0, w, h);
    a.screen.forEach((v, i) => g.addColorStop(i, v));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = .16; c.strokeStyle = '#fff'; c.lineWidth = 26;
    for (let i = -4; i < 14; i++) { c.beginPath(); c.moveTo(i * 130, h); c.lineTo(i * 130 + h, 0); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#000a'; c.shadowBlur = 18;
    c.font = '900 ' + h * .32 + 'px ' + face; c.fillText(a.texts[0], w / 2, h * .42, w * .86);
    c.font = '700 ' + h * .13 + 'px ' + face;
    c.fillText(a.texts.length > 2 ? a.texts[1] + '  VS  ' + a.texts[2] : a.texts[1], w / 2, h * .72, w * .8);
  }

  globalThis.createArena = (T, kit, scene, a) => {
    const root = new T.Group();
    root.name = 'Arena';
    root.position.set(500, 0, 250);
    scene.add(root);
    const add = (g, m, x = 0, y = 0, z = 0, turn = 0) => {
      const o = new T.Mesh(g, m);
      o.position.set(x, y, z); o.rotation.y = turn;
      o.updateMatrix(); o.matrixAutoUpdate = false;
      root.add(o);
      return o;
    };
    const [left, right = left] = a.floor, glow = new T.Color(a.boards[1]);

    // Carpet. The lamps light the middle, the boards shine on its edge.
    const pile = kit.paint(256, 256, c => {
      const img = c.createImageData(256, 256);
      for (let i = 0; i < 65536; i++) { const v = 118 + Math.random() * 76; img.data.set([v, v, v, 255], i * 4); }
      c.putImageData(img, 0, 0);
    }, {repeat: true, aniso: 8});
    const floor = add(new T.PlaneGeometry(6400, 5600).rotateX(-PI / 2), new T.ShaderMaterial({
      uniforms: {map: {value: pile}, left: {value: new T.Color(left)}, right: {value: new T.Color(right)}, glow: {value: glow}},
      vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
        uniform sampler2D map; uniform vec3 left, right, glow; varying vec2 p;
        void main(){
          vec2 q = abs(p)-vec2(548.,298.);
          float d = length(max(q,0.))+min(max(q.x,q.y),0.);
          float light = .34+.66*exp(-max(d,0.)/620.);
          light *= mix(.2,1.,smoothstep(-90.,210.,d));
          vec2 f = vec2(${FX}.,${FZ}.)-abs(p);
          float in_ = min(f.x,f.y);
          vec3 c = mix(left,right,smoothstep(-3.,3.,p.x))*light*(.72+.5*texture2D(map,p/300.).r);
          c += glow*.16*exp(-max(in_,0.)/70.);
          c *= mix(.12,1.,smoothstep(-2.,2.,in_));
          gl_FragColor = vec4(c,1.);
          #include <colorspace_fragment>
        }`
    }), 0, FLOOR, 0);
    floor.renderOrder = -2;

    // The fence. Its boards face the table, their dark backs the seats.
    const led = new T.MeshBasicMaterial({map: kit.paint(2048, 192, (c, w, h) => boards(c, w, h, a), {blur: .6, aniso: 8}), toneMapped: false, color: 0xb4b4b4});
    for (const [len, x, z, turn] of [[2 * FX, 0, -FZ, 0], [2 * FX, 0, FZ, PI], [2 * FZ, FX, 0, -PI / 2], [2 * FZ, -FX, 0, PI / 2]])
      add(new T.PlaneGeometry(len, HIGH), led, x, FLOOR + HIGH / 2 + 4, z, turn);

    const props = kit.batch(n => .4 + .6 * Math.max(0, n.y) + .2 * Math.abs(n.z));
    // Players' benches and a table with water between them.
    for (const [side, color] of [[-1, a.bench[0]], [1, a.bench[1]]]) {
      const x = side * 560, z = -FZ + 95;
      props.box(430, 58, 88, color, x, FLOOR + 74, z).box(430, 92, 26, color, x, FLOOR + 132, z - 44).box(410, 44, 70, '#0a0a0c', x, FLOOR + 24, z);
      props.box(26, 96, 88, color, x - 222, FLOOR + 92, z).box(26, 96, 88, color, x + 222, FLOOR + 92, z);
    }
    props.box(150, 8, 80, '#1a1b1f', 0, FLOOR + 150, -FZ + 95).box(120, 146, 60, '#0d0d10', 0, FLOOR + 73, -FZ + 95);
    for (const x of [-40, -18, 22, 46]) props.box(11, 34, 11, '#8fb6cf', x, FLOOR + 171, -FZ + 95);

    // Stands: steps of seats, each with its own row of people.
    const rows = a.seats, P = [], U = [];
    const strip = (cx, cz, turn, len, y, row, shift) => {
      const c = Math.cos(turn), s = Math.sin(turn), h = 222, v0 = 1 - (row + .99) / 6, v1 = 1 - (row + .05) / 6, u = len / 3400;
      const at = (l, t) => { P.push(cx + l * c, y + t, cz - l * s); };
      const [l, r] = [-len / 2, len / 2];
      at(l, 0); at(r, 0); at(r, h); at(l, 0); at(r, h); at(l, h);
      U.push(shift, v0, shift + u, v0, shift + u, v1, shift, v0, shift + u, v1, shift, v1);
    };
    for (let i = 0; i < rows; i++) {
      const out = 230 + i * 175, y = FLOOR + 120 + i * 96;
      [[0, -FZ - out, 0, 2 * FX + 900], [FX + out, 0, -PI / 2, 2 * FZ + 500], [0, FZ + out, PI, 2 * FX + 900], [-FX - out, 0, PI / 2, 2 * FZ + 500]].forEach(([x, z, turn, len], k) => {
        strip(x, z, turn, len + i * 200, y, (i + k * 2) % 6, .13 * i + .29 * k);
        props.box(len + i * 200, 96, 175, '#0b0b0e', x + Math.sign(x) * 60, y - 60, z + Math.sign(z) * 60, turn);
      });
    }
    const crowd = new T.BufferGeometry();
    crowd.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    crowd.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    const faces = kit.paint(2048, 768, (c, w, h) => people(c, w, h, a.crowd, 6), {blur: 1.4, aniso: 4});
    faces.wrapS = T.RepeatWrapping;
    add(crowd, new T.MeshBasicMaterial({map: faces, alphaTest: .4, side: T.DoubleSide, toneMapped: false}));

    // Dark hall with the colour of the event low on the walls, and big screens.
    const X = 2900, Z = 2600, wall = kit.paint(256, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#020203'); g.addColorStop(.55, a.wall); g.addColorStop(1, '#040406');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { c.fillStyle = '#0003'; c.fillRect(x, 0, 14, h); }
    }), tall = CEIL - FLOOR, dark = new T.MeshBasicMaterial({map: wall, toneMapped: false});
    for (const [len, x, z, turn] of [[2 * X, 0, -Z, 0], [2 * X, 0, Z, PI], [2 * Z, X, 0, -PI / 2], [2 * Z, -X, 0, PI / 2]])
      add(new T.PlaneGeometry(len, tall), dark, x, FLOOR + tall / 2, z, turn);
    const show = new T.MeshBasicMaterial({map: kit.paint(1024, 384, (c, w, h) => screen(c, w, h, a), {blur: 1.2}), toneMapped: false, color: 0xc4c4c4});
    const top = FLOOR + 120 + rows * 96 + 330;
    for (const [x, z, turn, w] of [[0, -Z + 60, 0, 1500], [0, Z - 60, PI, 1500], [X - 60, 0, -PI / 2, 1150], [-X + 60, 0, PI / 2, 1150]]) {
      add(new T.PlaneGeometry(w, w * .375), show, x, top, z, turn);
      props.box(w + 40, w * .375 + 40, 20, '#08080a', x - Math.sign(x) * -14, top, z + Math.sign(z) * 14, turn);
    }

    // Trusses with moving heads. Lamps and beams add their light to the picture.
    const Y = 980, metal = '#23252b', bulbs = kit.batch(), heads = [];
    const beam = (len, x, z, turn) => {
      for (const [dy, dz] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) {
        props.box(len, 7, 7, metal, x + dz * Math.sin(turn), Y + dy, z + dz * Math.cos(turn), turn);
      }
      const n = Math.round(len / 190), c = Math.cos(turn), s = Math.sin(turn);
      for (let i = 0; i < n; i++) {
        const l = (i + .5) * len / n - len / 2;
        props.box(6, 60, 6, metal, x + l * c, Y, z - l * s, turn).box(34, 40, 34, '#0c0d10', x + l * c, Y - 52, z - l * s, turn);
        bulbs.box(24, 5, 24, i % 3 ? '#fff4dc' : a.haze, x + l * c, Y - 75, z - l * s, turn);
        if (i % 3 === 1) heads.push([x + l * c, z - l * s]);
      }
    };
    beam(3000, 0, -900, 0); beam(3000, 0, 900, 0); beam(2400, -1380, 0, PI / 2); beam(2400, 1380, 0, PI / 2);
    for (const x of [-1380, 1380]) for (const z of [-1150, 1150]) for (const [dx, dz] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) props.box(8, CEIL - FLOOR, 8, metal, x + dx, (CEIL + FLOOR) / 2, z + dz);
    add(props.geometry(), new T.MeshBasicMaterial({vertexColors: true}));
    add(bulbs.geometry(), new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}));
    const ray = kit.paint(64, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, a.haze); g.addColorStop(1, '#000');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const s = c.createLinearGradient(0, 0, w, 0);
      s.addColorStop(0, '#000'); s.addColorStop(.5, 'rgba(0,0,0,0)'); s.addColorStop(1, '#000');
      c.fillStyle = s; c.fillRect(0, 0, w, h);
    });
    const B = [], V = [];
    heads.forEach(([x, z], i) => {
      // Beams lean outward over the seats, never through the player's view of the table.
      const k = 1.45 + .1 * (i % 3), ex = x * k, ez = z * k + (i % 2 ? 130 : -130), y1 = -60, w = 150;
      const l = Math.hypot(ez, ex) || 1, nx = -ez / l, nz = ex / l;
      for (const [px, py, pz, u, v] of [[x - nx * 9, Y - 76, z - nz * 9, 0, 1], [x + nx * 9, Y - 76, z + nz * 9, 1, 1], [ex + nx * w, y1, ez + nz * w, 1, 0],
        [x - nx * 9, Y - 76, z - nz * 9, 0, 1], [ex + nx * w, y1, ez + nz * w, 1, 0], [ex - nx * w, y1, ez - nz * w, 0, 0]]) { B.push(px, py, pz); V.push(u, v); }
    });
    const beams = new T.BufferGeometry();
    beams.setAttribute('position', new T.Float32BufferAttribute(B, 3));
    beams.setAttribute('uv', new T.Float32BufferAttribute(V, 2));
    const haze = add(beams, new T.MeshBasicMaterial({map: ray, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: .30, side: T.DoubleSide, toneMapped: false}));
    haze.renderOrder = 3;

    // The lamps above the table, the ones mirrored in the balls.
    const {LAMP} = createGear, frame = kit.batch();
    for (const s of [-1, 0, 1]) {
      frame.box(LAMP.w * 2, 7, LAMP.d * 2, '#fff8ea', s * LAMP.gap, LAMP.y, 0);
      for (const t of [-1, 1]) frame.box(2.5, Y - LAMP.y, 2.5, '#1b1b1d', s * LAMP.gap + t * LAMP.w * .8, (Y + LAMP.y) / 2, 0);
    }
    const lamp = add(frame.geometry(), new T.MeshBasicMaterial({vertexColors: true}));
    return {root, view(camera) { const low = camera.position.y < LAMP.y - 60; lamp.visible = low; haze.visible = camera.position.y < Y - 80; }};
  };
})();

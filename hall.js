/* The club around the table: dark, slightly out of focus, lit by neon.
   All light is painted into the textures, so the room costs a few draw calls. */
(() => {
  'use strict';
  const FLOOR = -300, CEIL = 800, X = 2350, Z = 1850;
  const gold = '#e2b84e';
  function neon(c, pts, w = 4, color = gold) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    const run = () => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
    c.strokeStyle = color; c.shadowColor = color; c.lineWidth = w;
    c.globalAlpha = .55; c.shadowBlur = w * 9; run();
    c.globalAlpha = 1; c.shadowBlur = w * 3; run();
    c.shadowBlur = 0; c.strokeStyle = '#fff0c0'; c.lineWidth = w * .45; run();
    c.restore();
  }
  const pendant = (c, x, y, w, h) => neon(c, [[x, 0], [x, y], [x + w / 2, y + h], [x + w, y], [x + w, 0]], 3.4);
  function word(c, text, x, y, size, color = '#f1d58a', glow = 12) {
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 ' + size + 'px "sans-serif-condensed","Arial Narrow",Arial,sans-serif';
    c.fillStyle = color; c.shadowColor = color; c.shadowBlur = glow;
    c.fillText(text, x, y); c.restore();
  }
  const fade = (c, x, y, w, h, a, b) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g; c.fillRect(x, y, w, h);
  };
  function slats(c, x, y, w, h, tone = '#6d4a22') {
    for (let i = x; i < x + w; i += 15) {
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, tone); g.addColorStop(.7, '#1d140b'); g.addColorStop(1, '#070605');
      c.fillStyle = g; c.fillRect(i, y, 5, h);
    }
  }
  function sofa(c, x, y, w, h) {
    fade(c, x, y, w, h, '#3c0c09', '#120303');
    c.fillStyle = '#0006';
    for (let i = x + 22; i < x + w; i += 26) c.fillRect(i, y, 3, h * .62);
    c.fillStyle = '#4e130e'; c.fillRect(x, y, w, 5);
    fade(c, x, y + h * .62, w, h * .38, '#2b0806', '#0a0202');
  }
  const base = (c, w, h) => { fade(c, 0, 0, w, h, '#0c0d10', '#040405'); };

  function clubWall(c, w, h) {
    base(c, w, h);
    for (const x of [70, 1560]) {
      fade(c, x, 0, 420, h, '#39435a', '#12151c');
      for (const i of [40, 160, 280]) pendant(c, x + i, 150, 58, 60);
      neon(c, [[x, 0], [x, 400]], 4); neon(c, [[x + 420, 0], [x + 420, 400]], 4);
      fade(c, x + 90, 330, 240, 180, '#0a0a0c', '#040405');
    }
    slats(c, 520, 120, 130, 320);
    fade(c, 690, 120, 100, 392, '#2a3142', '#0e1118');
    fade(c, 820, 0, 660, h, '#08080a', '#030304');
    neon(c, [[880, 0], [930, 210], [880, 420]], 5); neon(c, [[1420, 0], [1370, 210], [1420, 420]], 5);
    neon(c, [[1070, 70], [1150, 118], [1230, 70]], 5); neon(c, [[1070, 38], [1150, 86], [1230, 38]], 3);
    word(c, 'POOLLAB CLUB', 1150, 185, 50);
    neon(c, [[1030, 222], [1270, 222]], 2.5);
    sofa(c, 960, 330, 380, 182);
  }
  function barWall(c, w, h) {
    base(c, w, h);
    fade(c, 120, 0, 980, h, '#343e55', '#0e1117');
    for (const [x, bw] of [[420, 270], [710, 270]]) {
      c.fillStyle = '#07080a'; c.fillRect(x, 28, bw, 236);
      c.strokeStyle = '#4a3a1b'; c.lineWidth = 5; c.strokeRect(x, 28, bw, 236);
      word(c, 'MENU', x + bw / 2, 52, 22, '#d6ab4c', 5);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 13; i++) {
        c.fillStyle = i ? '#8d8a82' : '#c89b3c';
        c.fillRect(x + 18 + k * 84, 78 + i * 13, 26 + (i * 37 + k * 23) % 26, i ? 3 : 5);
        if (i) { c.fillStyle = '#a07a30'; c.fillRect(x + 76 + k * 84, 78 + i * 13, 10, 3); }
      }
    }
    // Drinks fridge.
    fade(c, 210, 96, 150, 330, '#a3121a', '#4d070b');
    word(c, 'POOLLAB', 285, 124, 27, '#fff2ea', 6);
    c.fillStyle = '#dfe9ee'; c.fillRect(224, 150, 122, 240);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
      c.fillStyle = ['#2c9a62', '#d13b2c', '#2a6fc4', '#e39b28', '#7f3fb0'][(i * 2 + r * 3) % 5];
      c.fillRect(229 + i * 13, 158 + r * 47, 9, 31);
      c.fillStyle = '#5a6a70'; c.fillRect(224, 190 + r * 47, 122, 4);
    }
    // Counter.
    fade(c, 380, 338, 900, 174, '#0b0b0d', '#030303');
    neon(c, [[370, 334], [1290, 334]], 6);
    for (const x of [440, 1020]) { neon(c, [[x, 360], [x + 150, 460]], 4); neon(c, [[x + 150, 360], [x, 460]], 4); }
    neon(c, [[760, 356], [830, 356], [862, 408], [830, 460], [760, 460], [728, 408], [760, 356]], 4);
    word(c, 'POOLLAB', 795, 408, 31);
    slats(c, 1340, 60, 170, 330, '#8a5a24');
    fade(c, 1540, 0, 300, h, '#2c3548', '#0d1016');
    for (const i of [30, 150]) pendant(c, 1550 + i, 170, 62, 66);
    neon(c, [[1840, 0], [1840, 430]], 4);
  }
  function cityWall(c, w, h) {
    base(c, w, h);
    let seed = 9127;
    const rand = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
    for (const [x0, ww] of [[90, 760], [1230, 740]]) {
      c.save();
      c.beginPath(); c.rect(x0, 20, ww, 420); c.clip();
      fade(c, x0, 20, ww, 420, '#1a0f07', '#2b1708');
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 420; i++) {
        const low = rand() < .42, x = x0 + rand() * ww, y = low ? 262 + rand() * 170 : 40 + rand() * 215;
        const r = 3 + rand() * 11;
        c.globalAlpha = .1 + rand() * .4;
        c.fillStyle = ['#ffb14d', '#ff8a2a', '#ffd89a', '#ff5a2a', '#ffc873', '#8fb7ff'][Math.floor(rand() * 6)];
        c.beginPath();
        if (low) c.ellipse(x, y, r * .7, r * 2.6, 0, 0, 7); else c.arc(x, y, r, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#080706';
      for (let i = 0; i <= 6; i++) c.fillRect(x0 + i * ww / 6 - 6, 20, i % 2 ? 7 : 13, 420);
      c.fillRect(x0, 236, ww, 9); c.fillRect(x0, 20, ww, 8); c.fillRect(x0, 432, ww, 10);
      c.restore();
    }
    word(c, 'POOLLAB', 1040, 150, 96, '#f7c21c', 8);
    word(c, '8 · 9 · 10 BI', 1040, 230, 34, '#a98a35', 4);
    sofa(c, 890, 350, 300, 162);
  }
  function loungeWall(c, w, h) {
    base(c, w, h);
    slats(c, 60, 40, 330, 400);
    for (const x of [450, 1180]) {
      fade(c, x, 0, 360, h, '#303a50', '#10131a');
      for (const i of [40, 150, 260]) pendant(c, x + i, 160, 56, 58);
      neon(c, [[x, 0], [x, 410]], 4); neon(c, [[x + 360, 0], [x + 360, 410]], 4);
      sofa(c, x + 10, 340, 340, 172);
    }
    slats(c, 850, 60, 290, 360, '#7a5021');
    word(c, 'LUYỆN · THI · VUI', 995, 210, 36);
    slats(c, 1600, 60, 380, 370);
  }

  globalThis.createHall = (T, kit, scene) => {
    const root = new T.Group();
    root.name = 'Club';
    root.position.set(500, 0, 250);
    scene.add(root);
    const add = (g, m, x = 0, y = 0, z = 0, turn = 0) => {
      const o = new T.Mesh(g, m);
      o.position.set(x, y, z); o.rotation.y = turn;
      o.updateMatrix(); o.matrixAutoUpdate = false;
      root.add(o);
      return o;
    };
    const tall = CEIL - FLOOR, mid = (CEIL + FLOOR) / 2;
    for (const [draw, len, x, z, turn] of [[clubWall, 2 * X, 0, -Z, 0], [cityWall, 2 * X, 0, Z, Math.PI],
      [barWall, 2 * Z, X, 0, -Math.PI / 2], [loungeWall, 2 * Z, -X, 0, Math.PI / 2]])
      add(new T.PlaneGeometry(len, tall), new T.MeshBasicMaterial({map: kit.paint(2048, 512, draw, {blur: 1.7}), toneMapped: false}), x, mid, z, turn);

    // Carpet tiles with alternating pile, fading into the dark. The table's
    // own soft shadow is part of the same shader.
    const carpet = kit.paint(512, 512, c => {
      c.fillStyle = '#777'; c.fillRect(0, 0, 512, 512);
      let seed = 771;
      const rand = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
      for (let t = 0; t < 4; t++) {
        c.save();
        c.beginPath(); c.rect((t & 1) * 256, (t >> 1) * 256, 256, 256); c.clip();
        c.translate((t & 1) * 256 + 128, (t >> 1) * 256 + 128);
        if (t === 1 || t === 2) c.rotate(Math.PI / 2);
        for (let i = -128; i < 128; i += 5) {
          const v = 72 + rand() * 108 | 0;
          c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          for (let y = -128; y < 128;) { const l = 30 + rand() * 150; if (rand() > .25) c.fillRect(i, y, 3, l); y += l + 6; }
        }
        c.strokeStyle = '#1114'; c.lineWidth = 3; c.strokeRect(-128, -128, 256, 256);
        c.restore();
      }
    }, {repeat: true, aniso: 8});
    carpet.repeat.set(1, 1);
    const floor = add(new T.PlaneGeometry(2 * X, 2 * Z).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: {map: {value: carpet}},
      vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
        uniform sampler2D map; varying vec2 p;
        void main(){
          float pile = texture2D(map, p/420.).r;
          vec2 q = abs(p)-vec2(548.,298.);
          float d = length(max(q,0.))+min(max(q.x,q.y),0.);
          float light = .16+.84*exp(-max(d,0.)/430.);
          light *= mix(.12,1.,smoothstep(-90.,190.,d));
          gl_FragColor = vec4(vec3(.0235,.0232,.024)*light*(.35+1.5*pile),1.);
          #include <colorspace_fragment>
        }`
    }), 0, FLOOR, 0);
    floor.renderOrder = -2;
    add(new T.PlaneGeometry(2 * X, 2 * Z).rotateX(Math.PI / 2), new T.MeshBasicMaterial({color: 0x040405}), 0, CEIL, 0);

    // Neighbouring tables, stools and lamps share one mesh.
    const props = kit.batch(n => .42 + .58 * Math.max(0, n.y) + .16 * Math.abs(n.z));
    const signs = [];
    for (const [x, z] of [[0, -1190], [-1480, -1190], [1480, -1190], [-1720, 0], [1720, 0], [0, 1190], [-1480, 1190], [1480, 1190]]) {
      props.box(1096, 26, 596, '#101012', x, 6, z);
      props.box(1000, 3, 500, '#2c2c2f', x, 19, z);
      props.box(1070, 84, 566, '#0b0b0d', x, -46, z);
      props.box(760, 212, 330, '#070708', x, -194, z);
      props.box(760, 9, 440, '#17130b', x, 412, z);
      for (const s of [-1, 1]) {
        for (let i = -3; i <= 3; i++) props.box(8, 1.2, 4, '#77756c', x + i * 145, 20, z + s * 274);
        signs.push([x, -44, z + s * 284, s > 0 ? 0 : Math.PI, 170], [x + s * 536, -44, z, s * Math.PI / 2, 150]);
      }
    }
    for (const [x, z] of [[-820, -1010], [-690, -1035], [830, 1005], [700, 1030], [-1100, 420], [1120, -430], [1120, 430]]) {
      const seat = new T.CylinderGeometry(44, 40, 16, 20), pole = new T.CylinderGeometry(5, 6, 150, 8), foot = new T.CylinderGeometry(42, 46, 8, 20);
      props.add(seat, '#331210', x, FLOOR + 170, z).add(pole, '#4a4a50', x, FLOOR + 85, z).add(foot, '#141416', x, FLOOR + 4, z);
    }
    add(props.geometry(), new T.MeshBasicMaterial({vertexColors: true}));
    // Soft and dim: bright small letters would sparkle whenever the view turns.
    const label = kit.paint(256, 64, c => word(c, 'POOLLAB', 128, 34, 40, '#48484b', 0), {blur: 2.6, aniso: 8});
    const board = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: label, transparent: true, depthWrite: false, opacity: .8}), signs.length);
    const o = new T.Object3D();
    signs.forEach(([x, y, z, turn, w], i) => {
      o.position.set(x, y, z); o.rotation.y = turn; o.scale.set(w, w / 4, 1); o.updateMatrix(); board.setMatrixAt(i, o.matrix);
    });
    board.frustumCulled = false;
    root.add(board);

    // The lamps above our own table, seen only from below.
    const {LAMP} = createGear, bars = kit.batch();
    for (const s of [-1, 0, 1]) {
      bars.box(LAMP.w * 2, 7, LAMP.d * 2, '#fff3d6', s * LAMP.gap, LAMP.y, 0);
      for (const t of [-1, 1]) bars.box(2.5, CEIL - LAMP.y, 2.5, '#1b1b1d', s * LAMP.gap + t * LAMP.w * .8, (CEIL + LAMP.y) / 2, 0);
    }
    const lamp = add(bars.geometry(), new T.MeshBasicMaterial({vertexColors: true}));
    return {root, view(camera) { lamp.visible = camera.position.y < LAMP.y - 60; }};
  };
})();

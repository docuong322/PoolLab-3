/* The player's gloved left hand: as a bridge on the cloth, standing on its fingertips
   under a raised cue, and holding the chalk. The shape is a distance field of tapered bones blended like flesh,
   turned into a mesh once.
   Bridge: x right of the cue, y up from the cloth, z back to the player; the
   cue passes over the origin at about y = 16.
   Chalk hand: x right, y up, z towards the eye; the chalk sits at the origin. */
(() => {
  'use strict';
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const length = (x, y, z) => Math.sqrt(x * x + y * y + z * z); // much faster than Math.hypot
  // [ax,ay,az, bx,by,bz, radius a, radius b]
  const bridge = {flesh: [
    [-196, 25, -4, -112, 20, 6, 17, 15.2],
    [-112, 20, 6, -44, 13.4, 16, 15.2, 8.6],
    [-44, 13.4, 16, -31, 13, 15.5, 8.4, 7.8],
    [-31, 12.4, 17, -10, 12.6, 6, 6.8, 6],
    [-31, 12, 12, -22, 12.4, -7, 6.8, 5.6],
    [-29, 13.6, 13, -14, 14.6, -5, 6.6, 5.9],
    [-28, 12.8, 15, -7, 13.8, 0, 6.4, 5.4],
    [-23, 9.4, 16, -7, 9, 8.5, 6.2, 5.2]
  ],
  // Joints of each finger with radii, and the length covered by the glove.
  fingers: [
    {cut: 17, at: [[-11, 9.6, 10, 5.4], [-1, 8, 5.6, 4.9], [6.6, 12.4, .5, 4.3], [10.6, 20.4, -6, 3.4]]},
    {cut: 14, at: [[-6.5, 14, 0, 5.4], [2, 9.4, -7.5, 4.4], [9, 5.4, -10.5, 3.9], [14.6, 3.9, -11.5, 3.3]]},
    {cut: 12.4, at: [[-13, 14.9, -5, 5.7], [-9, 14.4, -18, 4.4], [-4.5, 4.6, -27, 3.7]]},
    {cut: 12, at: [[-19.5, 14, -7, 5.4], [-19, 14.6, -20, 4.3], [-16, 4.6, -30, 3.6]]},
    {cut: 9.5, at: [[-25.5, 12.4, -6, 4.9], [-29.5, 13, -16.5, 3.9], [-30, 4.2, -25.5, 3.2]]}
  ], cuff: [-46, 0, 16, .985, 0, -.17], floor: true, box: [1.85, -190, -2, -36, 115, 26, 36]};
  const pinch = {flesh: [
    [-122, -92, 36, -58, -36, 15, 17, 13.4],
    [-58, -36, 15, -46, -27, 11, 12.6, 9.4],
    [-46, -27, 9, -23, -8, -5, 8.2, 6.2],
    [-46, -29, 9, -24, -13.5, -3.5, 8.2, 6.4],
    [-46, -32, 10, -26, -19, -.5, 8, 6],
    [-46, -35, 12, -29, -25, 3, 7.4, 5.4],
    [-46, -25, 13, -33, -12, 14, 8, 6.6]
  ], fingers: [
    {cut: 17, at: [[-33, -12, 14, 6.4], [-20, -4, 15.5, 5.2], [-9, 0, 11.5, 4.6], [.5, .5, 7.8, 3.9]]},
    {cut: 14, at: [[-23, -8, -5, 5.6], [-12, 2.5, -12, 4.6], [-3.5, 2.2, -11, 4], [2.6, .4, -8, 3.5]]},
    {cut: 14, at: [[-24, -13.5, -3.5, 5.7], [-11, -6.6, -14, 4.7], [-2.5, -6.4, -12, 4], [3.6, -7.4, -8.6, 3.5]]},
    {cut: 13, at: [[-26, -19, -.5, 5.4], [-12.5, -16.5, -10, 4.4], [-7.5, -18.5, -2.5, 3.9], [-11.5, -20.5, 2.6, 3.5]]},
    {cut: 10, at: [[-29, -25, 3, 4.9], [-17.5, -25, -4.5, 4], [-13.5, -26.5, 1.4, 3.5], [-17.5, -28, 5, 3.1]]}
  ], cuff: [-60, -38, 16, .74, .64, -.2], floor: false, box: [1.85, -104, -82, -24, 62, 50, 34]};
  // Under a raised cue: the hand stands on spread fingertips, the wrist high, and the cue
  // runs through the fork of thumb and first finger, 41 above the cloth at the origin.
  const stand = {flesh: [
    [-138, 104, 92, -76, 75, 48, 17.2, 14.6],
    [-76, 75, 48, -43, 57, 25, 14.4, 9],
    [-43, 56, 25, -10, 42.5, 4, 8.6, 6.1],
    [-43, 57, 23, -17, 44.5, -3, 8.4, 6.1],
    [-43, 56, 21, -24.5, 43, -4, 8, 5.8],
    [-43, 53, 20, -31, 39.5, -1, 7.4, 5.2],
    [-40, 50, 27, -16, 38, 15, 7.4, 6]
  ],
  fingers: [
    {cut: 19, at: [[-19, 40, 16, 6.2], [-7, 33.5, 12, 5.2], [3.8, 36.5, 5.5, 4.5], [8.6, 45.5, 1.2, 3.6]]},
    {cut: 13, at: [[-10, 42.5, 4, 5.7], [-9.2, 33, -10.5, 4.6], [-8.2, 17, -15, 4], [-7.2, 3.4, -14.2, 3.3]]},
    {cut: 13, at: [[-17, 44.5, -3, 5.8], [-19, 34.5, -18, 4.6], [-19.4, 17.5, -23.5, 4], [-18.6, 3.5, -22.6, 3.4]]},
    {cut: 12, at: [[-24.5, 43, -4, 5.5], [-29.5, 32.5, -16, 4.4], [-32, 16.5, -20.5, 3.8], [-32, 3.4, -19.6, 3.3]]},
    {cut: 10, at: [[-31, 39.5, -1, 5], [-39.5, 29, -8, 3.9], [-44.5, 14.5, -11, 3.4], [-45.5, 3.1, -11, 3]]}
  ], cuff: [-47, 59.5, 28, .80, -.44, -.41], floor: true, box: [1.85, -118, -2, -32, 74, 60, 62]};
  const out = {d: 0, glove: 0};
  function bone(px, py, pz, b) {
    const dx = b[3] - b[0], dy = b[4] - b[1], dz = b[5] - b[2];
    const x = px - b[0], y = py - b[1], z = pz - b[2];
    const t = Math.min(1, Math.max(0, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz)));
    return length(x - t * dx, y - t * dy, z - t * dz) - lerp(b[6], b[7], t);
  }
  for (const f of [...bridge.fingers, ...pinch.fingers, ...stand.fingers]) {
    f.bones = []; f.base = [];
    let run = 0;
    for (let i = 1; i < f.at.length; i++) {
      const a = f.at[i - 1], b = f.at[i];
      f.bones.push([a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3]]);
      f.base.push(run);
      run += length(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    }
  }
  const step = v => { const t = Math.min(1, Math.max(0, v / .9 + .5)); return t * t * (3 - 2 * t); };
  let form = bridge;
  function field(x, y, z) {
    const {flesh, fingers, cuff} = form;
    let palm = 1e3;
    for (const b of flesh) palm = smin(palm, bone(x, y, z, b), 7);
    const sleeve = (x - cuff[0]) * cuff[3] + (y - cuff[1]) * cuff[4] + (z - cuff[2]) * cuff[5];
    palm -= .7 * step(sleeve * .34);
    let d = palm, glove = sleeve, near = palm;
    for (const f of fingers) {
      let own = 1e3, best = 1e3, run = 0;
      for (let i = 0; i < f.bones.length; i++) {
        const b = f.bones[i], q = bone(x, y, z, b);
        if (q < best) {
          best = q;
          const dx = b[3] - b[0], dy = b[4] - b[1], dz = b[5] - b[2], l = length(dx, dy, dz);
          // Kept within the bone, so the glove ends in one clean line at a bend.
          run = f.base[i] + Math.min(l, Math.max(0, ((x - b[0]) * dx + (y - b[1]) * dy + (z - b[2]) * dz) / l));
        }
        own = smin(own, q, 1.6);
      }
      const g = f.cut - run;
      own -= .55 * step(g);
      d = smin(d, smin(palm, own, 4.2), .7);
      if (own < near) { near = own; glove = g; }
    }
    // Rest on the cloth instead of sinking through it.
    out.d = form.floor ? Math.max(d, .25 - y) : d;
    out.glove = glove;
    return out.d;
  }

  // Surface nets: one vertex per crossed cell, then pulled onto the surface.
  // Pauses between slices, so a hand can also be made while the game runs.
  function* build(T, kind) {
    const [s, x0, y0, z0, nx, ny, nz] = kind.box;
    form = kind;
    const at = (i, j, k) => i + nx * (j + ny * k);
    const F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
    // Most of the box is far from the skin. Probe blocks of 4x4x4 samples first
    // and fill those the surface cannot reach with a single value.
    const far = 1.5 * s * Math.sqrt(3) * 1.6 + 1.3;
    for (let c = 0; c < nz; c += 4) for (let b = 0; b < ny; b += 4) for (let a = 0; a < nx; a += 4) {
      const mid = field(x0 + (a + 1.5) * s, y0 + (b + 1.5) * s, z0 + (c + 1.5) * s), skip = Math.abs(mid) > far;
      for (let k = c; k < Math.min(nz, c + 4); k++) for (let j = b; j < Math.min(ny, b + 4); j++) for (let i = a; i < Math.min(nx, a + 4); i++)
        F[at(i, j, k)] = skip ? mid : field(x0 + i * s, y0 + j * s, z0 + k * s);
      if (b + 4 >= ny && a + 4 >= nx) { yield; form = kind; }
    }
    const P = [], N = [], G = [], I = [];
    const e = .35;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      if (!i && !(j & 7)) { yield; form = kind; }
      const o = at(i, j, k), low = F[o] < 0;
      if (low === F[o + 1] < 0 && low === F[o + nx] < 0 && low === F[o + nx + 1] < 0 && low === F[o + nx * ny] < 0 &&
        low === F[o + nx * ny + 1] < 0 && low === F[o + nx * ny + nx] < 0 && low === F[o + nx * ny + nx + 1] < 0) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (let c = 0; c < 8; c++) for (let axis = 0; axis < 3; axis++) {
        if (c >> axis & 1) continue;
        const a = [c & 1, c >> 1 & 1, c >> 2 & 1], b = a.slice();
        b[axis] = 1;
        const fa = F[at(i + a[0], j + a[1], k + a[2])], fb = F[at(i + b[0], j + b[1], k + b[2])];
        if (fa < 0 === fb < 0) continue;
        const t = fa / (fa - fb);
        sx += lerp(a[0], b[0], t); sy += lerp(a[1], b[1], t); sz += lerp(a[2], b[2], t); n++;
      }
      if (!n) continue;
      let x = x0 + (i + sx / n) * s, y = y0 + (j + sy / n) * s, z = z0 + (k + sz / n) * s, gx, gy, gz;
      for (let pass = 0; pass < 2; pass++) {
        gx = field(x + e, y, z) - field(x - e, y, z);
        gy = field(x, y + e, z) - field(x, y - e, z);
        gz = field(x, y, z + e) - field(x, y, z - e);
        const l = length(gx, gy, gz) || 1;
        gx /= l; gy /= l; gz /= l;
        const d = pass ? 0 : Math.max(-s, Math.min(s, field(x, y, z)));
        x -= gx * d; y -= gy * d; z -= gz * d;
      }
      field(x, y, z);
      id[at(i, j, k)] = P.length / 3;
      P.push(x, y, z); N.push(gx, gy, gz); G.push(Math.max(-9, Math.min(9, out.glove)));
    }
    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d);
    };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const v = F[at(i, j, k)] < 0;
      if (v !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
      if (v !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
      if (v !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('glove', new T.Float32BufferAttribute(G, 1));
    g.setIndex(I);
    return g;
  }

  const shapes = new Map(); // shared by every table, built once
  function shape(T, kind, budget) {
    let s = shapes.get(kind);
    if (!s) shapes.set(kind, s = {steps: build(T, kind), mesh: null});
    const end = performance.now() + budget;
    while (!s.mesh && performance.now() < end) {
      const n = s.steps.next();
      if (n.done) { s.mesh = n.value; s.steps = null; }
    }
    return s.mesh;
  }
  // The chalk hand is built a few milliseconds at a time; null until finished.
  globalThis.createArm = (T, which = 'bridge', budget = Infinity) => {
    const chalk = which === 'chalk', kind = {chalk: pinch, stand}[which] || bridge, body = shape(T, kind, budget);
    if (!body) return null;
    const material = new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: {air: {value: chalk ? 1 : 0}, bend: {value: 0}, press: {value: 1}, raise: {value: 1}, elbow: {value: 0}, veil: {value: 0}, ball: {value: new T.Vector4(0, 0, 0, 0)}}, transparent: !chalk,
      vertexShader: `
        attribute float glove;
        varying vec3 n, p, q; varying float g; uniform float bend, press, raise, elbow;
        void main(){
          // The wrist turns the forearm back towards a player who stands upright.
          float t = smoothstep(40., 96., -position.x) * bend, c = cos(t), s = sin(t);
          vec3 v = position - vec3(-58., 13., 16.);
          v.x *= 1. + .55 * t;
          v = vec3(v.x*c + v.z*s, v.y + max(0., -v.x) * mix(-.07, .22, raise) * t, v.z*c - v.x*s) + vec3(-58., 13., 16.);
          v.y = v.y * press + elbow * smoothstep(48., 104., -position.x);
          vec4 w = modelMatrix * vec4(v,1.);
          p = w.xyz; q = position; g = glove;
          n = mat3(modelMatrix) * vec3(normal.x*c + normal.z*s, normal.y / press, normal.z*c - normal.x*s);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        varying vec3 n, p, q; varying float g; uniform float air, veil; uniform vec4 ball;
        void main(){
          vec3 N = normalize(n), V = normalize(cameraPosition - p);
          if (dot(N,V) < 0. && !gl_FrontFacing) N = -N;
          vec3 L = normalize(vec3((500.-p.x)*.35, 430., (250.-p.z)*.35) + V*150.);
          float key = clamp(dot(N,L)*.62+.38, 0., 1.), edge = 1.-max(dot(N,V),0.);
          float ground = max(air, smoothstep(-1.5, 13., q.y));
          vec3 skin = mix(vec3(.19,.055,.022), vec3(.80,.43,.235), smoothstep(.12,1.,key));
          skin += vec3(.16,.05,.02)*pow(edge,2.5)*key;
          skin += vec3(.10,.085,.07)*pow(max(dot(N,normalize(L+V)),0.),18.);
          float fold = sin(q.x*1.05+q.z*.55+sin(q.y*.6)*1.3)*.5+sin(q.x*.47-q.z*.9)*.5;
          float sheen = pow(max(dot(normalize(N+fold*.045*vec3(.5,0.,1.)),normalize(L+V)),0.),9.);
          vec3 cloth = vec3(.0085,.009,.0105)*(1.+key*1.2) + vec3(.062,.065,.075)*sheen + vec3(.018,.019,.022)*pow(edge,3.);
          float on = smoothstep(-.14,.14,g);
          cloth *= 1.-.55*smoothstep(1.5,.2,g)*step(.45,fract(g*1.4));
          skin *= 1.-.45*smoothstep(-2.2,0.,g);
          // Only the hand is needed to aim. The forearm fades, so it hides no ball.
          float shown = 1.-veil*smoothstep(50.,104.,-q.x);
          // The cue ball shines through the hand that stands in front of it.
          vec3 way = ball.xyz-cameraPosition; float off = length(cross(normalize(way),normalize(p-cameraPosition)))*length(way);
          shown *= 1.-.86*ball.w*smoothstep(17.,11.5,off);
          if (shown < .02) discard;
          gl_FragColor = vec4(mix(skin,cloth,on)*mix(.34,1.,ground), shown);
          #include <colorspace_fragment>
        }`
    });
    const mesh = new T.Mesh(body, material);
    mesh.name = {chalk: 'Chalk hand', stand: 'Standing hand'}[which] || 'Bridge arm';
    mesh.frustumCulled = false;
    return mesh;
  };
})();

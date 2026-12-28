/* Balls, cue and the player's arm. Motion is in the cloth's XZ plane. */
(() => {
  'use strict';
  const PI = Math.PI, {mix, smooth, rate, clamp} = Ease;
  // Three lamps in a row over the length of the table, each 2w by 2d.
  const LAMP = {x: 500, z: 250, y: 400, gap: 262, w: 112, d: 58};
  // Compose the spin at each physical sub-step so the prints keep the correct
  // attitude through cushions, cuts, undo and reload.
  function spinStep(b, dt, r) {
    const ax = b.ry, ay = -b.wz, az = -b.rx, n = Math.hypot(ax, ay, az);
    if (n < 1e-7) return;
    const theta = n * dt / (2 * r), k = Math.sin(theta) / n;
    const x = ax * k, y = ay * k, z = az * k, w = Math.cos(theta);
    const q = b.rotation3d || (b.rotation3d = [0, 0, 0, 1]);
    const [a, c, d, e] = q;
    q[0] = w * a + x * e + y * d - z * c;
    q[1] = w * c + y * e + z * a - x * d;
    q[2] = w * d + z * e + x * c - y * a;
    q[3] = w * e - x * a - y * c - z * d;
  }
  const ballVertex = `
    varying vec3 n, p; varying vec2 t;
    void main(){
      vec4 w = modelMatrix * vec4(position,1.);
      p = w.xyz; n = mat3(modelMatrix) * normal; t = uv;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  /* Polished resin. Light comes from the three lamps; what the ball mirrors is
     traced: the lamps, the balls around it, the cloth with its own shadow, the
     cushions and the dark room. Everything follows as ball and eye move. */
  const NEAR = 5;
  const ballFragment = `
    uniform sampler2D map; uniform vec3 cloth, self; uniform vec4 lamp; uniform vec2 lampY; uniform float size;
    uniform vec4 near[${NEAR}]; uniform vec3 tone[${NEAR}];
    varying vec3 n, p; varying vec2 t;
    // Light of the row of lamps on a surface facing N.
    float lit(vec3 N, vec3 at){
      float sum = 0.;
      for (int i = -1; i < 2; i++) {
        vec3 L = vec3(lamp.x+float(i)*lampY.y-at.x, lampY.x-at.y, lamp.y-at.z);
        float d2 = dot(L,L), k = max(0.,(dot(N,L)/sqrt(d2)+.16)/1.16);
        sum += k*k*(.4+.6*k)*lampY.x*lampY.x/d2;
      }
      return sum;
    }
    void main(){
      vec3 N = normalize(n), V = normalize(cameraPosition-p), R = reflect(-V,N);
      float nv = max(dot(N,V),0.);
      // What the neighbours and the cloth keep away from this point.
      float open = 1., best = 1e4; vec3 mirror = vec3(0.); float seen = 0.;
      for (int i = 0; i < ${NEAR}; i++) {
        if (near[i].w < .5) continue;
        vec3 o = near[i].xyz-p; float d2 = max(dot(o,o),size*size);
        open *= 1.-.85*max(dot(N,o)/sqrt(d2),0.)*size*size/d2;
        float b = dot(o,R), h = size*size-(dot(o,o)-b*b);
        if (b > 0. && h > 0.) {
          float q = b-sqrt(h);
          if (q < best) {
            best = q; vec3 at = p+R*q, M = normalize(at-near[i].xyz);
            mirror = tone[i]*(.06+.62*lit(M,at)+.16*max(-M.y,0.)) + .35*pow(max(M.y,0.),24.);
            seen = smoothstep(0.,size*size*.12,h);
          }
        }
      }
      float under = smoothstep(-1.,.35,N.y);
      vec3 light = vec3(1.,.985,.955)*(.84*lit(N,p)+.085*(.65+.35*N.y));
      light += cloth*mix(.06,.36,under)*smoothstep(.35,-.9,N.y);
      light *= open*mix(.42,1.,smoothstep(-1.,-.1,N.y));
      vec3 c = texture2D(map,t,-.9).rgb;
      // Light that enters the resin comes out again a little richer.
      c = c*light*(1.+.16*(1.-c)*light);
      float f = .042+.958*pow(1.-nv,5.);
      // The room: dark, with a faint glow over the horizon.
      vec3 env = vec3(.085,.07,.052)*exp(-max(R.y,0.)*5.)+vec3(.010,.011,.013);
      vec2 to = (step(0.,R.xz)*vec2(1000.,500.)-p.xz)/(abs(R.xz)+1e-4)*sign(R.xz+1e-6);
      float wall = max(min(to.x,to.y),0.), y = p.y+R.y*wall;
      env = mix(cloth*(.10+.30*smoothstep(0.,19.,y)),env,smoothstep(17.,20.,y));
      vec2 floorAt = p.xz-R.xz*p.y/min(R.y,-.012);
      float gap = distance(floorAt,self.xz)/size;
      env = mix(env,cloth*.80*smoothstep(.35,2.1,gap),smoothstep(-.012,-.03,R.y)*step(0.,floorAt.x)*step(0.,floorAt.y)*step(floorAt.x,1000.)*step(floorAt.y,500.));
      env = mix(env,mirror,seen);
      // Derivatives must not be taken inside a branch: some phones then return
      // noise, seen as sparkling dots on a rolling ball.
      vec2 q = p.xz+R.xz*(lampY.x-p.y)/max(R.y,.03)-lamp.xy;
      vec2 e = vec2(abs(q.x),abs(q.y));
      e.x = min(e.x,abs(e.x-lampY.y));
      e -= lamp.zw-14.;
      float d = length(max(e,0.))+min(max(e.x,e.y),0.)-14.;
      float w = clamp(fwidth(q.x)+fwidth(q.y),1.5,160.);
      float above = smoothstep(.03,.07,R.y)*(1.-seen);
      float glass = 1.-smoothstep(-w*.55-3.,w*.55+3.,d);
      // A lamp smaller than a pixel must not lose its light.
      vec3 shine = vec3(1.,.985,.95)*(19.*glass+.55*exp(-max(d,0.)/70.))*above;
      c += (env+shine)*f;
      // Soft shoulder, so that bright resin keeps its colour.
      c = mix(c,1.-.30*exp(-(c-.7)/.30),step(.7,c));
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }`;

  const {length, joint, radius, kinds} = PoolStick;
  // The painted balls outlive the equipment: another table or game does not paint them again.
  let worn = {key: '', maps: new Map()};
  function skinsOf(set, game) {
    const key = set.name + '|' + game; if (worn.key === key) return worn.maps;
    const old = worn.maps; setTimeout(() => { for (const m of old.values()) m.dispose(); }, 900);
    worn = {key, maps: new Map()}; return worn.maps;
  }
  function createGear(T, kit, root, mode, r, cloth) {
    const holder = new T.Group();
    holder.name = 'Balls and cue';
    root.add(holder);
    const isSnooker = mode === 'snooker', carom = mode === 'carom' || mode === 'three';
    const set = Table.worn().colors ? Table.worn() : Catalog.balls.tv;
    const sphere = new T.SphereGeometry(r, 64, 44), small = new T.SphereGeometry(r, 36, 24);
    const tint = new T.Color(cloth);
    const shared = {cloth: {value: tint}, lamp: {value: new T.Vector4(LAMP.x, LAMP.z, LAMP.w, LAMP.d)}, lampY: {value: new T.Vector2(LAMP.y, LAMP.gap)}, size: {value: r}};
    // Every ball knows the balls next to it: it mirrors them and stands in their shade.
    const resin = map => new T.ShaderMaterial({uniforms: {...shared, map: {value: map}, self: {value: new T.Vector3()},
      near: {value: Array.from({length: NEAR}, () => new T.Vector4())}, tone: {value: Array.from({length: NEAR}, () => new T.Vector3())}},
      vertexShader: ballVertex, fragmentShader: ballFragment, extensions: {derivatives: true}});
    const tones = new Map();
    function toneOf(id) {
      if (!tones.has(id)) tones.set(id, new T.Color(Table.look({id})).multiplyScalar(id > 8 && !isSnooker ? .7 : 1));
      return tones.get(id);
    }
    const pieces = new Map(), materials = new Map(), drops = [];

    const skinMaps = skinsOf(set, isSnooker || carom ? mode : 'pool');
    function ballMaterial(id) {
      const tag = isSnooker && id > 0 && id <= 15 ? 'red' : id;
      if (materials.has(id)) return materials.get(id);
      if (skinMaps.has(tag)) { const m = resin(skinMaps.get(tag)); materials.set(id, m); return m; }
      const color = Table.look({id}), numbered = id > 0 && !carom && !isSnooker;
      const map = kit.paint(1024, 512, c => {
        c.scale(2, 2);
        if (numbered) BallArt.skin(c, set, id);
        else if ((!id || carom && id === 1) && !isSnooker) BallArt.cueSkin(c, id ? {...set, colors: [color]} : set);
        else { c.fillStyle = color; c.fillRect(0, 0, 512, 256); }
      }, {aniso: 8});
      map.userData.keep = true;
      const m = resin(map);
      skinMaps.set(tag, map); materials.set(id, m);
      return m;
    }
    // The training cue ball: a white field that shows how far out the tip may
    // strike, with rings along eight directions, on a red ball. Drawn as seen
    // from the front, so the field has the same scale as the spin panel.
    let drill = null;
    function training() {
      if (drill) return drill;
      const map = kit.paint(512, 512, c => {
        c.fillStyle = '#d3131c'; c.fillRect(0, 0, 512, 512);
        c.translate(256, 256);
        const u = 256;
        c.fillStyle = '#f7efd8'; c.beginPath(); c.arc(0, 0, .71 * u, 0, 2 * PI); c.fill();
        c.strokeStyle = '#1b1a1c'; c.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
          c.save(); c.rotate(i * PI / 4);
          c.beginPath(); c.moveTo(.05 * u, 0); c.lineTo((i & 1 ? .56 : .71) * u, 0); c.stroke();
          for (let k = 1; k <= 5; k++) { c.beginPath(); c.arc(k * .1 * u, 0, .046 * u, 0, 2 * PI); c.fillStyle = '#f7efd8'; c.fill(); c.stroke(); }
          c.restore();
        }
        c.fillStyle = '#d3131c'; c.beginPath(); c.arc(0, 0, .052 * u, 0, 2 * PI); c.fill();
      }, {aniso: 8});
      const front = g => {
        const n = g.clone(), p = n.attributes.position, t = n.attributes.uv;
        for (let i = 0; i < p.count; i++) t.setXY(i, .5 + p.getX(i) / r / 2, .5 + p.getY(i) / r / 2);
        return n;
      };
      return drill = {sphere: front(sphere), small: front(small),
        material: resin(map)};
    }
    // While the player aims, the field faces the cue. From the blow on it rolls.
    const faceM = new T.Matrix4(), faceX = new T.Vector3(), faceY = new T.Vector3(), faceZ = new T.Vector3(), faceQ = new T.Quaternion();
    function faceCue(e, b, s, o) {
      const p = PoolStick.pose(b, s, o.shot, o.gap, r), a = Math.atan(p.slope);
      faceZ.set(-p.ax * Math.cos(a), Math.sin(a), -p.az * Math.cos(a));
      faceX.set(-p.az, 0, p.ax); faceY.crossVectors(faceZ, faceX);
      faceQ.setFromRotationMatrix(faceM.makeBasis(faceX, faceY, faceZ));
      const q = e.body.quaternion, off = q.angleTo(faceQ);
      if (e.faced && off > .002) q.slerp(faceQ, rate(o.dt, .09)); else q.copy(faceQ);
      e.faced = true;
      if (b.rotation3d) e.roll.fromArray(b.rotation3d).normalize(); else e.roll.identity();
      e.initial.copy(e.roll).invert().multiply(q);
      return off > .002;
    }
    const flat = (map, opacity = 1) => new T.MeshBasicMaterial({map, transparent: true, depthWrite: false, opacity, toneMapped: false});
    const blob = kit.paint(128, 128, c => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [s, a] of [[0, .96], [.2, .90], [.31, .66], [.42, .43], [.56, .24], [.76, .08], [1, 0]]) g.addColorStop(s, 'rgba(4,4,6,' + a + ')');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    const patch = new T.PlaneGeometry(4.5 * r, 4.5 * r).rotateX(-PI / 2), dim = flat(blob), faint = flat(blob);
    const axis = new T.Vector3(), turn = new T.Quaternion(), look = new T.Matrix4();
    const up = new T.Vector3(0, 1, 0), forward = new T.Vector3(0, 0, 1), zero = new T.Vector3();
    function piece(id) {
      let e = pieces.get(id);
      if (e) return e;
      const body = new T.Mesh(sphere, ballMaterial(id)), shadow = new T.Mesh(patch, dim);
      body.name = 'Ball ' + id; shadow.renderOrder = 1;
      holder.add(body, shadow);
      e = {body, shadow, roll: new T.Quaternion(), initial: new T.Quaternion()};
      // Balls come to the table at random attitudes, repeatable per number.
      const h = id * 2.399 + .7;
      look.lookAt(axis.set(Math.cos(h), .75 + .5 * Math.sin(h * 3), Math.sin(h)), zero, up);
      e.initial.setFromRotationMatrix(look).multiply(turn.setFromAxisAngle(forward, Math.sin(id * 5.11) * 1.1));
      pieces.set(id, e);
      return e;
    }
    function place(b, y, camera, school = false) {
      const e = piece(b.id), {body, shadow, roll, initial} = e, skin = school ? training() : null;
      const [big, few] = skin ? [skin.sphere, skin.small] : [sphere, small];
      body.material = skin ? skin.material : ballMaterial(b.id);
      body.visible = true;
      body.position.set(b.x, y, b.y);
      const d = camera.position.distanceTo(body.position);
      if (d > 700 || body.geometry === (skin ? skin.small : small) && d > 640) body.geometry = few; else body.geometry = big;
      if (b.rotation3d) roll.fromArray(b.rotation3d).normalize(); else roll.identity();
      body.quaternion.copy(roll).multiply(initial);
      // A jumping ball leaves its shadow behind on the cloth.
      const high = y - r;
      shadow.visible = y > r * .8 && (high < 1 || b.x > 0 && b.x < 1000 && b.y > 0 && b.y < 500);
      shadow.material = high > 1 ? faint : dim;
      shadow.scale.setScalar(1 + Math.max(0, high) / 70);
      if (high > 1) faint.opacity = Math.max(.15, .8 - high / 90);
      // The lamp hangs over the centre, so shadows lean towards the rails.
      shadow.position.set(b.x + (b.x - LAMP.x) * .006, .12, b.y + (b.y - LAMP.z) * .011);
    }

    // The nearest balls of each ball, found once per picture.
    const around = [], reachOf = 13 * r;
    function neighbours() {
      around.length = 0;
      for (const [id, e] of pieces) if (e.body.visible) around.push({id, at: e.body.position, e, d: 0});
      for (const a of around) {
        const {self, near, tone} = a.e.body.material.uniforms;
        self.value.copy(a.at);
        let n = 0;
        for (const b of around) if (b !== a) {
          const d = a.at.distanceToSquared(b.at);
          if (d > reachOf * reachOf || n === NEAR && d >= near.value[NEAR - 1].w) continue;
          // Sorted by distance; w holds it until the end.
          let i = Math.min(n, NEAR - 1);
          while (i > 0 && near.value[i - 1].w > d) { near.value[i].copy(near.value[i - 1]); tone.value[i].copy(tone.value[i - 1]); i--; }
          near.value[i].set(b.at.x, b.at.y, b.at.z, d);
          const c = toneOf(b.id); tone.value[i].set(c.r, c.g, c.b);
          if (n < NEAR) n++;
        }
        for (let i = n; i < NEAR; i++) near.value[i].w = 0;
      }
    }

    const steps = [[0, 0], [1.5, .1], [2.35, .7], [2.45, 1.4]];
    for (let v = 6; v <= 552; v += v < 40 ? 12 : 26) steps.push([radius(v), v]);
    steps.push([5.9, 556], [5.6, 561], [4.4, length], [0, length]);
    const lathe = new T.LatheGeometry(steps.map(([x, y]) => new T.Vector2(x, y)), 36);
    const uv = lathe.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, steps[i % steps.length][1] / length);
    // Each cue is painted when first picked up.
    const skinOf = item => CueArt.skin(T, item), air = {probe: {value: null}, range: {value: 0}};
    const blank = new T.DataTexture(new Uint8Array([70, 62, 54, 255]), 1, 1); blank.needsUpdate = true; air.probe.value = blank; air.range.value = .5;
    const wear = (m, item) => { const k = skinOf(item); m.uniforms.map.value = k.map; m.uniforms.strip.value = k.strip; };
    const skin = skinOf(Catalog.cues.play.ngocmy);
    const lacquer = extra => new T.ShaderMaterial({transparent: true, vertexShader: ballVertex, fragmentShader: CueArt.fragment, extensions: {derivatives: true}, uniforms: {map: {value: skin.map}, strip: {value: skin.strip}, opacity: {value: 1}, haze: {value: 1}, cut: {value: 0}, clear: {value: 0}, ...air, lamp: shared.lamp, lampY: shared.lampY, ...extra}});
    // Lacquer under a long lamp: the highlight is a streak along the shaft.
    const stick = new T.Mesh(lathe, lacquer());
    stick.name = 'Cue';
    stick.frustumCulled = false;
    const rod = kit.paint(64, 128, c => {
      const g = c.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 128);
      c.globalCompositeOperation = 'destination-in';
      const a = c.createLinearGradient(0, 0, 0, 128);
      a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(.6, '#000'); a.addColorStop(1, '#000');
      c.fillStyle = a; c.fillRect(0, 0, 64, 128);
    });
    const line = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, .5, 0).rotateX(-PI / 2), flat(rod));
    const arm = createArm(T); let tall = null; // the hand on its fingertips, made when first needed
    const tip5 = new T.Mesh(new T.PlaneGeometry(76, 60).rotateX(-PI / 2), flat(blob, .6)); tip5.renderOrder = 1; tip5.visible = false; holder.add(tip5);
    const pool = new T.Mesh(new T.PlaneGeometry(230, 96).rotateX(-PI / 2), flat(kit.paint(256, 128, c => {
      const shape = document.createElement('canvas'); shape.width = 256; shape.height = 128; const d = shape.getContext('2d'); d.fillStyle = 'rgba(0,0,0,.72)';
      d.beginPath(); d.moveTo(0, 34); d.lineTo(150, 44); d.lineTo(214, 30); d.lineTo(224, 70); d.lineTo(168, 92); d.lineTo(0, 78); d.closePath(); d.fill();
      softly(c, shape, 9);
    })));
    line.renderOrder = pool.renderOrder = 1; arm.renderOrder = 1.5; stick.renderOrder = 2;
    arm.rotation.order = 'YXZ';

    // Chalking: a blue cube on the tip, the hand that rubs it, and the dust.
    const cube = kit.batch(), D = 9.4;
    cube.box(D, D * .5, D, '#2b8fd0', 0, -D * .25, 0).box(D + .3, D * .62, D + .3, '#173f78', 0, -D * .72, 0);
    const chalk = new T.Mesh(cube.geometry(), new T.MeshLambertMaterial({vertexColors: true}));
    const GRAINS = 36, dust = new Float32Array(GRAINS * 3).fill(-999), drift = Array.from({length: GRAINS}, () => ({x: 0, y: 0, z: 0, life: 0}));
    const cloud = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dust, 3).setUsage(T.DynamicDrawUsage)),
      new T.PointsMaterial({color: 0x7cc4ee, size: 1.5, transparent: true, opacity: .75, depthWrite: false}));
    cloud.frustumCulled = chalk.frustumCulled = false;
    chalk.visible = cloud.visible = false;
    holder.add(chalk, cloud);
    let fist = null, grain = 0;
    holder.add(stick, line, arm, pool);

    let slope = .03, lift = 0, squash = 1, seat = r;
    const hand = {align: 0, show: 0, arm: 0, chalk: 0, thin: 0, back: 40, hold: {flat: 1, stand: 0, rest: 0}};
    const tip = new T.Vector3(), dir = new T.Vector3(), spareTip = new T.Vector3(), spareDir = new T.Vector3();
    const spot = new T.Vector3(), lean = new T.Vector3(), roam = new T.Vector3(), twist = new T.Quaternion();
    // Rubbing the chalk in front of the eyes. Works in camera space.
    function chalking(o, camera) {
      const w = smooth(0, 1, hand.chalk), t = o.chalk || 0, on = hand.chalk > .004, was = chalk.visible;
      chalk.visible = cloud.visible = on && !!fist;
      if (fist) fist.visible = chalk.visible;
      if (!chalk.visible) { if (was) { dust.fill(-999); for (const g of drift) g.life = 0; } return 0; }
      const rub = Math.sin(t * 13) * smooth(.35, .6, t) * (o.chalk ? 1 : 0), q = camera.quaternion;
      lean.set(.30, -.93, .20).applyQuaternion(q).normalize();
      spot.set(15 + rub * 1.1, -2 + Math.cos(t * 13) * .5, -150).applyQuaternion(q).add(camera.position);
      tip.lerp(spot, w); dir.lerp(lean, w).normalize();
      // The hand comes up from the lower left while the cue swings in.
      const away = (1 - w) * (1 - w);
      roam.set(-95 * (1 - w) - 40 * away + rub * 2.6, -95 * (1 - w) + rub * .9, 18 * (1 - w) + rub * 1.6).applyQuaternion(q);
      chalk.position.copy(spot).add(roam);
      chalk.quaternion.setFromUnitVectors(up, lean).multiply(twist.setFromAxisAngle(up, .5 + rub * .42));
      fist.position.copy(chalk.position).addScaledVector(lean, -D * .5);
      fist.quaternion.copy(q).multiply(twist.setFromAxisAngle(forward, rub * .10));
      if (Math.abs(rub) > .5 && (grain += o.dt * 60) > 1) {
        grain = 0;
        const i = Math.floor(Math.random() * GRAINS), g = drift[i];
        spot.addScaledVector(lean, 1);
        dust[i * 3] = spot.x + (Math.random() - .5) * 8; dust[i * 3 + 1] = spot.y - 1; dust[i * 3 + 2] = spot.z + (Math.random() - .5) * 8;
        g.x = (Math.random() - .5) * 18; g.y = 4 - Math.random() * 10; g.z = (Math.random() - .5) * 18; g.life = .9;
      }
      for (let i = 0; i < GRAINS; i++) {
        const g = drift[i];
        if (g.life <= 0) { dust[i * 3 + 1] = -999; continue; }
        g.life -= o.dt; g.y -= 46 * o.dt;
        dust[i * 3] += g.x * o.dt; dust[i * 3 + 1] += g.y * o.dt; dust[i * 3 + 2] += g.z * o.dt;
      }
      cloud.geometry.attributes.position.needsUpdate = true;
      return w;
    }
    function tools(c, s, o, camera) {
      const k = rate(o.dt, .1);
      // A picture that says nothing about a value leaves it alone. One missing number here
      // would spread to the place of the cue and hide it, and the hand, until the next start.
      const toward = (key, to, by) => { if (!Number.isFinite(hand[key])) hand[key] = 0; if (Number.isFinite(to)) hand[key] += (to - hand[key]) * by; return Number.isFinite(to) ? Math.abs(to - hand[key]) : 0; };
      const unsettled = toward('show', o.cueShow, k) + toward('arm', o.armShow, k) + toward('align', o.align, rate(o.dt, .06));
      const rubbing = o.chalk && o.chalk < 1.75 ? 1 : 0;
      hand.chalk += (rubbing - hand.chalk) * rate(o.dt, rubbing ? .16 : .11);
      if (!rubbing && hand.chalk < .004) hand.chalk = 0;
      let busy = hand.chalk > 0 || unsettled > .004;
      const visible = c && hand.show > .015;
      stick.visible = line.visible = visible; arm.visible = pool.visible = c && hand.arm > .015;
      if (!c) { if (tall) tall.visible = tip5.visible = false; if (mine) mine.group.visible = false; chalk.visible = cloud.visible = false; if (fist) fist.visible = false; return busy; }
      const kind = clubOf(o.shot);
      const item = o.club || Catalog.cues[kind][Catalog.first(kind)];
      if (visible && stick.userData.item !== item) {
        stick.userData.item = item;
        wear(stick.material, item); stick.scale.y = kinds[kind].long;
      }
      const want = o.cueAt ? {slope} : PoolStick.pose(c, s, o.shot, o.gap, r);
      slope = Number.isFinite(slope) ? Math.tan(Math.atan(slope) + (Math.atan(want.slope) - Math.atan(slope)) * k) : want.slope || .03;
      if (Math.abs(want.slope - slope) > .0005) busy = true;
      const p = PoolStick.pose(c, s, o.shot, o.gap, r, slope), {ax, az} = p;
      seat = p.base;
      // While standing the cue is carried low at the right side of the body, where it
      // covers next to nothing. Places in the picture, whatever its angle of view.
      const away = 1 - hand.show, half = Math.tan(camera.fov * PI / 360), q0 = camera.quaternion;
      spareTip.set(.47 * half * camera.aspect * 175, (-.56 - 1.4 * away) * half * 175, -175).applyQuaternion(q0).add(camera.position);
      spareDir.set(.07, -.50, .84).applyQuaternion(q0).normalize();
      const a = smooth(0, 1, hand.align);
      tip.set(p.x, p.y, p.z).lerp(spareTip, 1 - a);
      dir.set(p.ux, p.uy, p.uz).lerp(spareDir, 1 - a).normalize();
      if (a > .5 && away > 0) tip.addScaledVector(dir, away * 330);
      // A ball behind the carried cue shines through it.
      let hides = 0;
      if (a < .5) for (const b of s.balls) if (!b.out) {
        spot.set(b.x, r, b.y).project(camera);
        for (let i = 0; i <= 45; i += 5) {
          lean.copy(tip).addScaledVector(dir, i).project(camera);
          if (Math.hypot((lean.x - spot.x) * camera.aspect, lean.y - spot.y) < .13) hides = 1;
        }
      }
      if (Math.abs(hides - hand.thin) > .01) busy = true;
      hand.thin += (hides - hand.thin) * rate(o.dt, .09);
      const w = chalking(o, camera);
      stick.material.uniforms.haze.value = 1 - w;
      stick.material.uniforms.clear.value = a * smooth(.55, 1.15, slope);
      stick.position.copy(tip);
      stick.quaternion.setFromUnitVectors(up, dir);
      stick.material.uniforms.opacity.value = (o.armShow || hand.arm > .3 ? 1 : smooth(0, .5, hand.show)) * (1 - .8 * hand.thin * (1 - a));
      line.visible = visible && a > .6 && w < .1 && slope < .5 && p.reach > 2;
      line.position.set(p.x, .16, p.z);
      line.rotation.y = PI / 2 - o.shot.angle;
      line.scale.set(16, 1, p.reach);
      line.material.opacity = a * smooth(.55, 1, hand.show) * (1 - .8 * smooth(110, 45, camera.position.y));
      // One support goes before the next one comes.
      const h = support(c, p, o.shot), hold = hand.hold;
      for (const n of ['flat', 'stand', 'rest']) {
        const to = h.kind === n && ['flat', 'stand', 'rest'].every(q => q === n || hold[q] < .06) ? 1 : 0;
        hold[n] = Math.abs(to - hold[n]) < .004 ? to : hold[n] + (to - hold[n]) * rate(o.dt, to ? .10 : .06); if (hold[n] !== to || !hold[h.kind]) busy = true;
      }
      const flatShow = hand.arm * hold.flat, tallShow = hand.arm * hold.stand, restShow = hand.arm * hold.rest * a;
      arm.visible = pool.visible = c && flatShow > .015;
      if (h.kind === 'stand' && !tall && (tall = createArm(T, 'stand', 7))) { tall.renderOrder = 1.5; tall.rotation.order = 'YXZ'; tall.visible = false; holder.add(tall); tip5.visible = false; }
      if (h.kind === 'stand' && !tall) busy = true;
      if (tall) {
        tall.visible = tip5.visible = tallShow > .015;
        if (tall.visible) {
          const q = h.kind === 'stand' ? h : hand.last || h; hand.last = q; hand.back += (q.back - hand.back) * k; if (Math.abs(q.back - hand.back) > .2) busy = true;
          const gone = (1 - tallShow) * 170 + (1 - a) * 90, x = c.x - ax * hand.back - az * p.side, z = c.y - az * hand.back + ax * p.side;
          tall.position.set(x - ax * gone * .6 + az * gone * .8, q.floor + gone * .35, z - az * gone * .6 - ax * gone * .8); tall.rotation.y = -o.shot.angle - PI / 2;
          const u = tall.material.uniforms, high = Math.max(.72, Math.min(1.32, (p.base + hand.back * slope - q.floor - 3.4) / 41)); u.press.value += (high - u.press.value) * k; u.bend.value = u.elbow.value = 0; u.veil.value = 1; u.ball.value.set(c.x, r, c.y, 1);
          tip5.position.set(tall.position.x - ax * -14 + az * 20, q.floor + .2, tall.position.z - az * -14 - ax * 20); tip5.material.opacity = .62 * tallShow * tallShow;
        }
      }
      if (h.kind === 'rest' && !mine) mine = makeRest();
      if (mine) {
        const q = h.kind === 'rest' ? h : hand.lastRest || h; hand.lastRest = q; const gone = (1 - restShow) * 260, w = o.shot.angle + .13, d = [-Math.cos(w), .035, -Math.sin(w)];
        mine.group.visible = hand.arm * hold.rest > .015;
        if (mine.group.visible) setRest(mine, [q.x + d[0] * gone, 0, q.z + d[2] * gone], d, q.tall, 1);
      }
      if (arm.visible) {
        // The bridge sits 86 units behind the ball, on the rail if need be.
        const steep = 0, back = 86 + 20 * (1 - smooth(50, 95, p.edge)), hx = c.x - ax * back - az * p.side, hz = c.y - az * back + ax * p.side;
        const over = Math.max(-hx, hx - 1000, -hz, hz - 500) + 26;
        // Under a level cue the hand lies flatter, on the rail nearly as flat as
        // a palm, so that no finger ever sinks into the wood.
        const floor = 19.8 * smooth(0, 30, over), low = smooth(170, 80, camera.position.y);
        const high = Math.min(p.base + back * slope - .8, mix(99, floor + 9.5, low * (1 - steep)));
        squash += (Math.max(.3, Math.min(1, (high - floor) / 16)) - squash) * k;
        const rest = Math.max(floor, high - 16);
        lift += (rest - lift) * k;
        if (Math.abs(rest - lift) > .05 || Math.abs(Math.max(.3, Math.min(1, (high - floor) / 16)) - squash) > .004) busy = true;
        const gone = 1 - flatShow, slip = (1 - a) * (100 + 14 * steep) + gone * 190, off = (1 - a) * 10;
        arm.position.set(hx - ax * slip + az * off, lift - gone * 26, hz - az * slip - ax * off);
        arm.rotation.y = -o.shot.angle - PI / 2; arm.rotation.x = -.5 * steep;
        const bend = Math.max(mix(.75, 1.05, low), steep), turnBy = .8 * bend;
        arm.material.uniforms.bend.value = bend; arm.material.uniforms.raise.value = 1 - low * (1 - steep); arm.material.uniforms.press.value = squash;
        arm.material.uniforms.veil.value = Math.max(steep, smooth(170, 90, camera.position.y));
        // The shadow turns at the wrist like the forearm.
        // Where the forearm crosses the rail it rests on the wood.
        let out = -99;
        for (const l of [60, 100, 145]) {
          const q = l * (1 + .5 * bend), m = -58 - q * Math.cos(bend), n = 16 + q * Math.sin(bend);
          const x = arm.position.x - az * m - ax * n, z = arm.position.z + ax * m - az * n;
          out = Math.max(out, Math.max(-x, x - 1000, -z, z - 500));
        }
        const prop = .65 * Math.max(0, 19.8 - lift) * smooth(-26, 4, out), elbow = arm.material.uniforms.elbow;
        elbow.value += (prop - elbow.value) * k;
        if (Math.abs(prop - elbow.value) > .1) busy = true;
        pool.rotation.y = arm.rotation.y + turnBy; pool.scale.x = 1 + .3 * bend;
        const m = -50 - 28 * pool.scale.x * Math.cos(turnBy), n = 13 + 28 * pool.scale.x * Math.sin(turnBy);
        pool.position.set(arm.position.x - az * m - ax * n, .2 + 19.6 * smooth(0, 30, over), arm.position.z + ax * m - az * n);
        pool.material.opacity = flatShow * (1 - .85 * arm.material.uniforms.veil.value) * (1 - .8 * steep) * Math.max(0, 1 - Math.abs(lift - 20 * smooth(0, 30, over)) / 30);
      }
      return busy;
    }
    // A pocketed ball runs over the edge, drops and rattles in the leather.
    function fall(dt) {
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i], hole = Physics.holes[d.pocket]; // none: it left the table
        const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
        for (let j = 0; j < n; j++) {
          if (hole && !d.over) {
            // Still on the cloth of the shelf: it rolls on until its middle is past the slate.
            const dx = hole.x - d.x, dy = hole.y - d.y, l = Math.hypot(dx, dy) || 1, v = Math.max(110, Math.hypot(d.vx, d.vy));
            // The faster it comes the harder it turns to the hole: with too little of that a fast ball
            // circled round the mouth of the pocket.
            if (l > hole.r && (d.lip = (d.lip || 0) + h) < .3) {
              const k = Math.min(1, h * Math.max(26, 3 * v / l)), ux = d.vx / v * (1 - k) + dx / l * k, uy = d.vy / v * (1 - k) + dy / l * k, w = v / (Math.hypot(ux, uy) || 1);
              d.vx = ux * w; d.vy = uy * w; d.rx = d.vx; d.ry = d.vy; d.x += d.vx * h; d.y += d.vy * h; spinStep(d, h, r); continue;
            }
            d.over = true;
          }
          d.vz -= 3862 * h;
          d.x += d.vx * h; d.y += d.vy * h; d.z += d.vz * h;
          if (!hole) { spinStep(d, h, r); continue; }
          const dx = d.x - hole.x, dy = d.y - hole.y, l = Math.hypot(dx, dy), room = Math.max(3, hole.r + 3 - r);
          if (l > room) {
            const nx = dx / l, ny = dy / l, v = d.vx * nx + d.vy * ny;
            d.x = hole.x + nx * room; d.y = hole.y + ny * room;
            if (v > 0) { d.vx -= 1.35 * v * nx; d.vy -= 1.35 * v * ny; }
          }
          spinStep(d, h, r);
        }
        d.age += dt;
        if (d.z < (hole ? -70 : -290) || d.age > 1.2) drops.splice(i, 1);
      }
    }
    // Cues of the people at the table, and the mechanical bridge for far balls.
    const lent = [], twirl = new T.Quaternion(); let bridge = null, mine = null; // lết of the others, and one's own
    const clubOf = shot => kinds[shot.kind] && Catalog.cues[shot.kind] ? shot.kind : 'play';
    function lend(held, o) {
      while (lent.length < held.length) {
        const m = new T.Mesh(lathe, lacquer({haze: {value: 0}})); m.frustumCulled = false; m.renderOrder = 1.9; lent.push(m); holder.add(m);
      }
      let rest = null;
      lent.forEach((m, i) => {
        const h = held[i]; m.visible = !!h?.on; if (!m.visible) return;
        const kind = h.what || (h.turn ? clubOf(o.shot) : 'play'), item = h.club || Catalog.cues[kind][Catalog.first(kind)];
        if (m.userData.item !== item) { m.userData.item = item; wear(m.material, item); }
        m.scale.y = kinds[kind].long; m.position.set(...h.tip); m.quaternion.setFromUnitVectors(up, dir.set(...h.dir)); if (h.roll) m.quaternion.multiply(twirl.setFromAxisAngle(up, h.roll)); rest = rest || h.rest;
      });
      if (rest) { bridge ||= makeRest(); setRest(bridge, rest.a, rest.dir, rest.tall, 1); }
      if (bridge) bridge.group.visible = !!rest;
    }
    /* The mechanical bridge: a brass head with notches for the cue on the end of an old house
       cue. Flat it carries a level cue; stood on its side it carries a steep one. */
    const TALL = 38; // height of the notch when the head stands on its side
    function makeRest() {
      const shape = new T.Shape(), top = 15.4, dip = 5.2, half = 21;
      shape.moveTo(-half, 0); shape.lineTo(-half + 7, 0); shape.quadraticCurveTo(-8, 6.4, 0, 6.4); shape.quadraticCurveTo(8, 6.4, half - 7, 0); shape.lineTo(half, 0);
      // The side has a notch of its own, for the cue of a raised shot.
      shape.quadraticCurveTo(half + 1.2, 2.6, half, 4.4); shape.quadraticCurveTo(half - 5.6, 7.6, half, 10.8); shape.quadraticCurveTo(half + .9, 13, half - 1.2, top);
      for (const x of [13.2, 0, -13.2]) { shape.lineTo(x + 4.3, top); shape.bezierCurveTo(x + 3.2, top - dip * 1.25, x - 3.2, top - dip * 1.25, x - 4.3, top); }
      shape.lineTo(-half + 1.2, top); shape.quadraticCurveTo(-half - .9, 13, -half, 10.8); shape.quadraticCurveTo(-half + 5.6, 7.6, -half, 4.4); shape.quadraticCurveTo(-half - 1.2, 2.6, -half, 0);
      const plate = new T.ExtrudeGeometry(shape, {depth: 1.5, curveSegments: 14, bevelEnabled: true, bevelSize: .55, bevelThickness: .55, bevelSegments: 3, bevelOffset: -.55}).translate(0, 0, -.75);
      const brass = new T.MeshPhongMaterial({color: 0xd8a34a, specular: 0xffe7b0, shininess: 60, emissive: 0x3a2408, side: T.DoubleSide});
      const head = new T.Group(), turned = new T.Group();
      turned.add(new T.Mesh(plate, brass));
      const collar = new T.Mesh(new T.LatheGeometry([[0, -3], [3.1, -3], [3.4, -1.5], [3.4, 1.2], [4.2, 2.2], [4.2, 5], [3.5, 6.2], [3.5, 17], [3.9, 17.6], [3.9, 20.4], [3.2, 21]].map(([x, y]) => new T.Vector2(x, y)), 22), brass);
      const rod2 = new T.Mesh(lathe, lacquer({haze: {value: 0}}));
      wear(rod2.material, {id: 'rest', name: 'Lết', look: {wood: ['#3a2113', '#5a351d', '#7a4b28'], points: ['#c9a24a'], ring: '#c9a24a', joint: '#b8923f', ferrule: '#c9a24a', shaft: '#d9b47c', wrap: 'none', wrapColor: '#222'}});
      const dark = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, .5, 0).rotateX(-PI / 2), flat(rod, .7));
      const spread = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), flat(blob, .5));
      dark.renderOrder = spread.renderOrder = 1; rod2.renderOrder = 1.8;
      head.add(turned, collar, rod2); const group = new T.Group(); group.add(head, dark, spread);
      group.traverse(m => { m.frustumCulled = false; }); holder.add(group);
      return {group, head, turned, collar, rod: rod2, dark, spread, brass};
    }
    // a: where the cue lies on it, d: along its own cue towards the hand that holds it.
    function setRest(m, a, d, tall, show) {
      const w = Math.atan2(d[0], d[2]), high = tall ? 21 : 8.4, rise = Math.max(.02, d[1] / Math.hypot(d[0], d[2]));
      m.group.position.set(a[0], .3, a[2]); m.group.rotation.y = w;
      m.turned.rotation.z = tall ? PI / 2 : 0; m.turned.position.set(tall ? 8 : 0, tall ? 21.4 : 0, 0);
      spot.set(0, rise, 1).normalize();
      m.collar.position.set(0, high, 0); m.collar.quaternion.setFromUnitVectors(up, spot);
      m.rod.position.set(0, high, 0).addScaledVector(spot, 14); m.rod.quaternion.copy(m.collar.quaternion); m.rod.scale.set(1.06, .94, 1.06);
      m.dark.position.set(0, -.12, 2); m.dark.rotation.y = PI; m.dark.scale.set(15, 1, 230); m.spread.position.set(0, -.1, 0); m.spread.scale.set(58, 1, 16);
      m.group.visible = show > .01;
    }
    /* What carries the front of the cue: a hand flat on the cloth or the rail, under a raised
       cue a hand that stands on its fingertips, or the mechanical bridge where no hand gets to.
       back: how far behind the ball that is, floor: what it stands on. */
    const STAND = 44;
    function support(c, p, shot) {
      const held = !shot.flat && PoolStick.range(c, shot.angle, shot.kind), raised = p.slope > .42;
      const at = back => { const x = c.x - p.ax * back - p.az * p.side, z = c.y - p.az * back + p.ax * p.side; return {x, z, out: Math.max(-x, x - 1000, -z, z - 500), y: p.base + back * p.slope}; };
      if (held && held.rest) {
        const tall = p.slope > .3, back = tall ? clamp((TALL + 3 - p.base) / p.slope, 22, 120) : 78, h = at(back);
        return {kind: 'rest', tall, back, ...h, floor: 0};
      }
      if (!raised) { const back = 86 + 20 * (1 - smooth(50, 95, p.edge)), h = at(back); return {kind: 'flat', back, ...h, floor: 19.8 * smooth(0, 30, h.out + 26)}; }
      let best = null;
      for (let back = 23; back <= 124; back += 1.5) {
        const h = at(back), floor = h.out > 9 ? 19.8 : 0, off = Math.abs(h.y - floor - STAND) + (h.out > -9 && h.out < 14 ? 7 : 0) + back * .04;
        if (!best || off < best.off) best = {kind: 'stand', back, ...h, floor, off};
      }
      return best;
    }
    // The cue lying on the line of the shot, and where the hand below it goes.
    function lineOf(c, s, o) {
      if (!c) return null;
      const p = PoolStick.pose(c, s, o.shot, o.gap, r), h = support(c, p, o.shot);
      return {angle: o.shot.angle, ball: [c.x, r, c.y], tip: [p.x, p.y, p.z], dir: [p.ux, p.uy, p.uz], long: length * (kinds[o.shot.kind] || kinds.play).long, back: h.back, under: [h.x, h.y, h.z], floor: h.floor, hold: h.kind, tall: !!h.tall};
    }
    function update(s, o, camera, held = []) {
      lend(held, o);
      for (const p of pieces.values()) p.body.visible = p.shadow.visible = false;
      let white = null;
      // New balls come two in a picture, the cue ball first: painting a whole rack at once would show.
      let made = 0, more = false;
      for (const b of s.balls) if (!b.out) {
        if (b.id === s.cueId) white = b; else if (!materials.has(b.id) && ++made > 2) { more = true; continue; }
        place(b, r + (b.z || 0), camera, o.training && b === white);
      }
      const turning = white && o.training && !o.rolling && faceCue(piece(white.id), white, s, o);
      fall(o.dt);
      for (const d of drops) if (s.balls.some(b => b.id === d.id && b.out)) place(d, d.z, camera, o.training && d.id === s.cueId);
      neighbours();
      if (held.some(h => h.turn)) o = {...o, cueShow: 0, armShow: 0};
      return tools(o.cueAt || white, s, o, camera) || drops.length > 0 || turning || more;
    }
    // Makes the chalk hand in small steps between frames. True when ready.
    function prepare(ms) {
      if (fist) {
        if (!tall && (tall = createArm(T, 'stand', ms))) { tall.renderOrder = 1.5; tall.rotation.order = 'YXZ'; tall.visible = false; holder.add(tall); }
        return !!tall;
      }
      fist = createArm(T, 'chalk', ms);
      if (fist) { fist.visible = false; holder.add(fist); }
      return false;
    }
    return {update, line: lineOf, air(a) { air.probe.value = a?.probe || blank; air.range.value = a?.probe ? a.range : .5; }, lacquer, wear, prepare, drops, get slope() { return slope; }, get base() { return seat; },
      dispose() {
        root.remove(holder);
        if (drill) { drill.sphere.dispose(); drill.small.dispose(); drill.material.uniforms.map.value.dispose(); drill.material.dispose(); }
        for (const g of [sphere, small, patch, lathe, line.geometry, pool.geometry, arm.geometry, chalk.geometry, cloud.geometry]) g.dispose();
        for (const m of materials.values()) m.dispose();
        blank.dispose();
        fist?.material.dispose(); for (const m of lent) m.material.dispose(); for (const m of [bridge, mine]) if (m) m.group.traverse(n => { if (n.geometry && n.geometry !== lathe) n.geometry.dispose(); n.material?.dispose(); }); tall?.material.dispose(); tip5.geometry.dispose(); tip5.material.dispose();
        for (const m of [dim, faint, chalk.material, cloud.material, stick.material, line.material, pool.material, arm.material]) { m.map?.dispose(); m.dispose(); }
      }};
  }
  createGear.spinStep = spinStep;
  createGear.LAMP = LAMP;
  globalThis.createGear = createGear;
})();

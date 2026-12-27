/* Rooms with real light. Shapes, light map and a small mirror picture of each room
   were computed beforehand by tools/rooms; a room is one file that is
   read when it is first entered. Materials are photographs or patterns that repeat,
   so walls and floors stay sharp from any distance. */
(() => {
  'use strict';
  const files = {}, waiting = {};
  // Pictures come inside scripts: a page read from the phone's own files may not
  // hand other pictures to the graphics chip.
  globalThis.Rooms = {give(name, data) { files[name] = data; for (const f of waiting[name] || []) f(data); delete waiting[name]; }};
  const load = name => files[name] ? Promise.resolve(files[name]) : new Promise((done, fail) => {
    if (waiting[name]) { waiting[name].push(done); return; }
    waiting[name] = [done];
    const s = document.createElement('script');
    s.src = 'rooms/' + name + '.js'; s.onload = () => s.remove();
    s.onerror = () => { delete waiting[name]; fail(new Error('room ' + name)); };
    document.head.append(s);
  });
  const {bytes, picture} = Load;

  const vertex = `
    attribute vec2 wrap, chart; varying vec2 u, l; varying vec3 n, p; uniform float um;
    void main(){ u = wrap*um; l = chart; vec4 w = modelMatrix*vec4(position*.25,1.); p = w.xyz; n = normal; gl_Position = projectionMatrix*viewMatrix*w; }`;
  /* Whoever watches from outside must see the table: what stands between it and the eye,
     a lamp, a plant, a row of people, thins out. OPEN is only in the shaders used then,
     because on phones a shader that can drop pixels costs more. */
  const fragment = `
    #ifdef OPEN
      uniform vec2 thin; uniform vec3 hall;
      float inTheWay(vec3 p){
        vec3 o = (cameraPosition-vec3(500.,-20.,250.))/vec3(930.,340.,680.), d = (p-cameraPosition)/vec3(930.,340.,680.);
        float t = -dot(o,d)/dot(d,d), miss = length(o+d*t), far = distance(p,cameraPosition);
        // On this side of the table all that hangs in the room goes: lamps, beams, strings of light.
        vec2 q = abs(p.xz-vec2(500.,250.));
        bool inside = p.y < hall.y && q.x < hall.x && q.y < hall.z;
        // Chimneys and shelves on the walls do not hang.
        float hung = p.y > 430. && p.y < hall.y && q.x < hall.x-135. && q.y < hall.z-135. ? smoothstep(1.04,.94,far/distance(cameraPosition,vec3(500.,p.y*.5,250.))) : 0.;
        return p.y < -290. ? 0. : max(thin.x*smoothstep(1.10,.94,miss)*smoothstep(1.03,1.12,t), thin.y*max(hung,inside ? smoothstep(500.,390.,far) : 0.));
      }
    #endif
    uniform sampler2D map, light, probe; uniform vec3 color, eye; uniform float range, gloss, rough, low, high;
    varying vec2 u, l; varying vec3 n, p;
    vec3 film(vec3 c){ c = mix(vec3(dot(c,vec3(.25,.6,.15))),c,.86)*.95; return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.); }
    void main(){
      #ifdef OPEN
        if (fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))) < inTheWay(p)*1.02) discard;
      #endif
      vec3 a = color;
      #ifdef PICTURE
        a *= texture2D(map,u).rgb;
      #endif
      #ifdef GLOW
        gl_FragColor = vec4(a,1.);
      #else
        vec3 e = texture2D(light,l).rgb*range; e *= e;
        e *= 1.2/(1.+.34*max(e.r,max(e.g,e.b))); // the eye gets used to a bright window
        vec3 c = a*e;
        #ifdef SHINE
          vec3 N = normalize(n), V = normalize(cameraPosition-p);
          if (dot(N,V) < 0.) N = -N;
          vec3 R = reflect(-V,N);
          // The mirror picture was taken in the middle of the room: find the wall,
          // ceiling or floor this ray meets and look at it from there.
          float t = R.y > .02 ? (high-p.y)/R.y : R.y < -.02 ? (low-p.y)/R.y : 4000.;
          vec3 d = normalize(p+R*clamp(t,0.,2600.)-eye);
          vec2 q = vec2(atan(d.z,d.x)*.15915494+.5, acos(clamp(d.y,-1.,1.))*.31830989);
          vec3 m = textureLod(probe,q,rough*6.).rgb*range; m *= m;
          float f = gloss*(.05+.30*gloss*gloss+(1.-rough)*.80*pow(1.-max(dot(N,V),0.),4.));
          c = mix(c,c*(1.-f),step(.6,gloss))+min(m,vec3(6.))*f;
        #endif
        gl_FragColor = vec4(film(c),1.);
      #endif
      #include <colorspace_fragment>
    }`;

  // settle and ripe: see people.js. The room comes into sight as a whole, when all of it is ready.
  globalThis.createRoom = (T, kit, scene, place, changed, {settle, ripe} = {}) => {
    const root = new T.Group();
    root.name = 'Room'; root.position.set(500, 0, 250);
    scene.add(root);
    let gone = false, above = false, air = null;
    const parts = [], thin = {value: new T.Vector2(1, 1)}, bounds = {value: new T.Vector3()}; let ceil = 0; let open = false;
    const textures = [];
    const texture = (image, {repeat = true, plain = false, aniso = 8} = {}) => {
      const t = new T.Texture(image);
      t.flipY = false; t.colorSpace = plain ? T.NoColorSpace : T.SRGBColorSpace;
      if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = aniso; t.needsUpdate = true; t.userData.keep = true; textures.push(t); t.onUpdate = () => { image.close?.(); t.onUpdate = null; };
      return t;
    };
    const wait = load(place.room).then(async data => {
      // Halls of one shape differ only in colours, pictures and light.
      const shape = data.base ? (await load(data.base)).parts : [];
      const names = [...data.shared, ...(data.sky ? ['sea0', 'sea1'] : [])];
      const shared = await Promise.all(names.map(n => load('t-' + n))), maps = {};
      const light = await picture(data.light), probe = await picture(data.probe);
      for (const [n, v] of [...names.map((n, i) => [n, shared[i].webp]), ...Object.entries(data.tex)]) { if (gone) return; maps[n] = await picture(v); }
      if (gone) return;
      const lit = texture(light, {repeat: false, plain: true, aniso: 2}), mirror = texture(probe, {plain: true, aniso: 1});
      lit.generateMipmaps = false; lit.minFilter = T.LinearFilter; // charts must not run into each other
      const light1 = {probe: mirror, range: data.range, power: place.power, sky: place.sky};
      const drawn = {}, size = bounds.value.set(0, 0, 0), made = [], step = Load.bites(4);
      for (const p of data.parts.map((p, i) => ({...shape[i], ...p}))) {
        await step(); if (gone) return;
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Int16Array(bytes(p.p)), 3));
        g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(p.nr)), 3, true));
        g.setAttribute('wrap', new T.BufferAttribute(new Int16Array(bytes(p.u)), 2, true));
        g.setAttribute('chart', new T.BufferAttribute(new Uint16Array(bytes(p.l)), 2, true));
        // Whatever hangs above the table and higher than its lamps comes last, so that the
        // view from the ceiling can leave it out.
        const all = p.wide ? new Uint32Array(bytes(p.i)) : new Uint16Array(bytes(p.i)), y = g.attributes.position.array;
        const low = [], high = []; await step(); if (gone) return;
        for (let i = 0; i < y.length; i += 3) { size.x = Math.max(size.x, Math.abs(y[i]) / 4); size.y = Math.max(size.y, y[i + 1] / 4); size.z = Math.max(size.z, Math.abs(y[i + 2]) / 4); }
        for (let i = 0; i < all.length; i += 3) {
          const a = all[i] * 3, b = all[i + 1] * 3, c = all[i + 2] * 3;
          const up = y[a + 1] > 1040 && y[b + 1] > 1040 && y[c + 1] > 1040 && Math.max(y[a], y[b], y[c]) > -4400 && Math.min(y[a], y[b], y[c]) < 4400 && Math.max(y[a + 2], y[b + 2], y[c + 2]) > -3400 && Math.min(y[a + 2], y[b + 2], y[c + 2]) < 3400;
          (up ? high : low).push(all[i], all[i + 1], all[i + 2]);
        }
        all.set(low); all.set(high, low.length);
        g.setIndex(new T.BufferAttribute(all, 1)); parts.push({g, low: low.length});
        const defines = {};
        if (p.tex) defines.PICTURE = 1;
        if (p.emit) defines.GLOW = 1; else if (p.gloss > .05) defines.SHINE = 1;
        const uniforms = {thin, hall: bounds, 
          map: {value: p.tex ? drawn[p.tex] ||= texture(maps[p.tex]) : null}, light: {value: lit}, probe: {value: mirror}, color: {value: new T.Color().setRGB(...p.color)},
          eye: {value: new T.Vector3(data.eye[0] + 500, data.eye[1], data.eye[2] + 250)}, um: {value: p.um}, range: {value: data.range}, gloss: {value: p.gloss}, rough: {value: p.rough}, low: {value: -300}, high: {value: 780}};
        const looks = [defines, {...defines, OPEN: 1}].map(defines => new T.ShaderMaterial({vertexShader: vertex, fragmentShader: fragment, defines, side: T.DoubleSide, uniforms}));
        const o = new T.Mesh(g, looks[+open]); o.userData.looks = looks; o.visible = false; made.push(o);
        o.matrixAutoUpdate = false; o.frustumCulled = false; o.name = p.n;
        root.add(o);
      }
      // Walls themselves stay, and the ceiling as long as one is well below it.
      size.x -= 90; size.z -= 90; ceil = data.sky ? 1e5 : size.y - 14;
      if (data.sky) {
        // The evening all around, in two halves; above it the colour of its upper edge.
        const halves = [texture(maps.sea0, {repeat: false}), texture(maps.sea1, {repeat: false})];
        const dome = new T.Mesh(new T.SphereGeometry(6200, 48, 32), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, uniforms: {a: {value: halves[0]}, b: {value: halves[1]}},
          vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: `uniform sampler2D a, b; varying vec3 d;
            void main(){
              vec3 D = normalize(d); float x = fract(atan(D.z,D.x)*.15915494+.5+.41), e = degrees(asin(D.y)), y = (34.-e)/51.;
              float k = x < .5 ? x*2. : x*2.-1.; k = clamp(k,.0004,.9996); float w = clamp(y,.002,.998);
              vec3 c = x < .5 ? textureLod(a,vec2(k,w),0.).rgb : textureLod(b,vec2(k,w),0.).rgb;
              vec3 up = vec3(.30,.27,.42);
              c = mix(c,up,smoothstep(26.,60.,e)); c = mix(c,vec3(.02,.02,.025),smoothstep(-9.,-17.,e));
              gl_FragColor = vec4(c*1.05,1.);
              #include <colorspace_fragment>
            }`}));
        dome.renderOrder = -5; dome.matrixAutoUpdate = false; root.add(dome);
      }
      for (const t of textures) { await Load.next(); if (gone) return; settle?.(t); }
      await ripe?.(root, () => { for (const o of made) o.material = o.userData.looks[+!o.userData.looks.indexOf(o.material)]; }); if (gone) return;
      air = light1;
      for (const o of made) { o.visible = true; o.material = o.userData.looks[+open]; }
      changed?.();
    }).catch(e => { console.warn(String(e)); if (!gone) globalThis.Rooms.failed?.(place); });
    // The lamps above the table, seen only from below.
    const {LAMP} = createGear, bars = kit.batch();
    for (const s of [-1, 0, 1]) {
      bars.box(LAMP.w * 2, 7, LAMP.d * 2, '#fff3d6', s * LAMP.gap, LAMP.y, 0).box(LAMP.w * 2 + 8, 9, LAMP.d * 2 + 8, '#101012', s * LAMP.gap, LAMP.y + 8, 0);
      for (const t of [-1, 1]) bars.box(2.5, 900, 2.5, '#1b1b1d', s * LAMP.gap + t * LAMP.w * .8, LAMP.y + 450, 0);
    }
    const lamp = new T.Mesh(bars.geometry(), new T.MeshBasicMaterial({vertexColors: true}));
    root.add(lamp);
    return {root, ready: wait, get air() { return air; }, view(camera, see = null) {
      above = camera.position.y > LAMP.y - 60; lamp.visible = !above;
      if (see) { thin.value.set(1, see.near ? 1 : 0); bounds.value.y = above ? 1e5 : ceil; }
      if (open !== !!see) { open = !!see; for (const o of root.children) if (o.userData.looks) o.material = o.userData.looks[+open]; }
      for (const p of parts) p.g.setDrawRange(0, above ? p.low : Infinity);
    }, dispose() { gone = true; for (const o of root.children) o.userData.looks?.forEach(m => m.dispose()); for (const t of textures) t.dispose(); }};
  };
})();

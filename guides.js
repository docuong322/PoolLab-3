/* Aiming aids: thin ribbons lying on the cloth and a glass ghost ball. Only the
   simulation supplies the points, so spin and cushions are part of the line. */
(() => {
  'use strict';
  const MAX = 900;
  globalThis.createGuides = (T, scene, r) => {
    const root = new T.Group();
    scene.add(root);
    const pos = new Float32Array(MAX * 12), col = new Float32Array(MAX * 16), index = [];
    for (let i = 0; i < MAX; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('color', new T.BufferAttribute(col, 4).setUsage(T.DynamicDrawUsage));
    geo.setIndex(index);
    const ribbon = new T.Mesh(geo, new T.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false}));
    ribbon.frustumCulled = false; ribbon.renderOrder = 3;
    const glass = new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: {tint: {value: new T.Color(1, 1, 1)}, alpha: {value: 1}},
      vertexShader: 'varying vec3 n,e; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; e=-p.xyz; gl_Position=projectionMatrix*p; }',
      fragmentShader: `varying vec3 n,e; uniform vec3 tint; uniform float alpha;
        void main(){ float k=1.-max(dot(normalize(n),normalize(e)),0.);
          gl_FragColor=vec4(tint,alpha*(.05+.62*smoothstep(.45,.97,k)));
          #include <colorspace_fragment>
        }`
    });
    const ghost = new T.Mesh(new T.SphereGeometry(r, 36, 24), glass);
    ghost.renderOrder = 4;
    // Bent low, the cue ball hides a ball straight behind it. Its outline shows
    // through, as does the ghost ball.
    const veil = glass.clone(); veil.depthTest = false;
    const hidden = new T.Mesh(ghost.geometry, veil), clear = glass.clone(); clear.depthTest = false;
    hidden.renderOrder = 5;
    root.add(ribbon, ghost, hidden);
    const seen = new T.Vector3(), front = new T.Vector3();
    let n = 0, eye;
    const WHITE = [1, 1, 1], CYAN = [.18, .87, 1], GOLD = [1, .6, .06], RED = [1, .1, .08], GREEN = [.25, 1, .3];
    // Written in place: arrays made every frame would sooner or later stall it.
    function quad(ax, az, bx, bz, wa, wb, c, a0, a1, ya = 0, yb = 0) {
      if (n >= MAX) return;
      const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l, i = n * 12, j = n * 16;
      pos[i] = ax + nx * wa; pos[i + 2] = az + nz * wa; pos[i + 3] = ax - nx * wa; pos[i + 5] = az - nz * wa;
      pos[i + 6] = bx + nx * wb; pos[i + 8] = bz + nz * wb; pos[i + 9] = bx - nx * wb; pos[i + 11] = bz - nz * wb;
      pos[i + 1] = pos[i + 4] = .42 + ya; pos[i + 7] = pos[i + 10] = .42 + yb;
      for (let k = 0; k < 4; k++) { const q = j + k * 4; col[q] = c[0]; col[q + 1] = c[1]; col[q + 2] = c[2]; col[q + 3] = k < 2 ? a0 : a1; }
      n++;
    }
    // Constant thickness on screen, never thicker than a real chalk line.
    const width = (x, z) => Math.min(1.5, Math.max(.1, Math.hypot(eye.x - x, eye.y, eye.z - z) * .00135));
    function path(points, c, {skip = 0, trim = 0, limit = Infinity, alpha = .8, dash = 0, high = 0}) {
      if (!points || points.length < 2) return;
      let total = 0, run = 0;
      for (let i = 1; i < points.length; i++) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      const end = Math.min(limit, total - trim), tail = end < total - trim - 1 ? Math.min(90, end * .5) : 0;
      const at = d => alpha * (tail ? Math.min(1, (end - d) / tail) : 1);
      for (let i = 1; i < points.length && run < end; i++) {
        const a = points[i - 1], b = points[i], l = Math.hypot(b.x - a.x, b.y - a.y);
        if (l < .001) continue;
        const ux = (b.x - a.x) / l, uz = (b.y - a.y) / l;
        let s = Math.max(skip, run);
        const stop = Math.min(end, run + l), piece = dash || 60;
        while (s < stop - .01) {
          const cell = Math.floor(s / piece + 1e-6), e = Math.min(stop, (cell + 1) * piece);
          if (!dash || cell % 2 === 0) {
            const x0 = a.x + ux * (s - run), z0 = a.y + uz * (s - run), x1 = a.x + ux * (e - run), z1 = a.y + uz * (e - run);
            // A jump shows as an arc through the air.
            const za = (a.z || 0) + high, zb = (b.z || 0) + high;
            quad(x0, z0, x1, z1, width(x0, z0), width(x1, z1), c, at(s), at(e), za + (zb - za) * (s - run) / l, za + (zb - za) * (e - run) / l);
          }
          s = e;
        }
        run += l;
      }
    }
    function ring(x, z, radius, c, alpha) {
      const w = width(x, z);
      for (let i = 0; i < 40; i++) {
        const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
        quad(x + radius * Math.cos(a), z + radius * Math.sin(a), x + radius * Math.cos(b), z + radius * Math.sin(b), w, w, c, alpha, alpha);
      }
    }
    function update(o, camera) {
      n = 0; eye = camera.position;
      const pr = o.aiming && o.prediction, study = !!(o.training || o.lesson);
      const over = o.shot?.kind === 'jump' && o.aiming;
      // A ball to be jumped must not hide where the cue ball comes down.
      ribbon.material.depthTest = !over;
      if (o.trail && o.trail.length > 1 && study && !over) path(o.trail, CYAN, {alpha: o.aiming ? .3 : .6, dash: 9});
      ghost.visible = !!pr?.ghost; hidden.visible = false;
      // From just above the cloth the line would vanish behind the cue ball, so
      // it rises to the top of the balls while the player bends down.
      const low = 1 - Math.min(1, Math.max(0, (eye.y - 45) / 45)), high = low * 1.96 * r;
      if (pr?.cue?.length) {
        let hit = pr.ghost ? pr.cue.indexOf(pr.ghost) : -1;
        // Where both balls go afterwards is shown for practice only.
        const way = hit < 0 ? pr.cue : pr.cue.slice(0, hit + 1), c = o.illegal ? RED : WHITE, end = hit >= 0 ? r : 0;
        // Only the leg up to the first cushion is raised; the rest lies on the cloth.
        let turn = 0;
        for (let i = 1; i < way.length - 1 && !turn; i++) {
          const ax = way[i].x - way[i - 1].x, az = way[i].y - way[i - 1].y, bx = way[i + 1].x - way[i].x, bz = way[i + 1].y - way[i].y;
          if (ax * bx + az * bz < .96 * Math.hypot(ax, az) * Math.hypot(bx, bz)) turn = i;
        }
        if (!turn) path(way, c, {skip: r + 1, trim: end, limit: hit < 0 && !study ? 900 : Infinity, alpha: .62 + .2 * low, high});
        else {
          path(way.slice(0, turn + 1), c, {skip: r + 1, alpha: .62 + .2 * low, high});
          path(way.slice(turn), c, {trim: end, limit: hit < 0 && !study ? 500 : Infinity, alpha: .62});
        }
        if (hit >= 0) {
          const g = pr.ghost;
          ghost.position.set(g.x, r + (g.z || 0), g.y);
          ghost.material = low > .02 ? clear : glass;
          clear.uniforms.tint.value.setRGB(...(o.illegal ? RED : WHITE));
          if (o.target && (low > .02 || over)) {
            hidden.position.set(o.target.x, r, o.target.y);
            seen.copy(hidden.position).sub(eye); front.set(pr.cue[0].x, r, pr.cue[0].y).sub(eye);
            const apart = seen.angleTo(front) / (r / front.length());
            veil.uniforms.alpha.value = Math.max(over ? .9 : 0, low * Math.min(1, Math.max(0, (1.35 - apart) / .5)));
            veil.uniforms.tint.value.setRGB(...GOLD);
            hidden.visible = veil.uniforms.alpha.value > .01;
          }
          glass.uniforms.tint.value.setRGB(...(o.illegal ? RED : WHITE));
          ring(g.x, g.y, r * .97, o.illegal ? RED : WHITE, .55);
          if (study) {
            path(pr.object, GOLD, {skip: r + 1, alpha: .9});
            path(pr.cue.slice(hit), CYAN, {skip: r + 1, alpha: .75});
          }
        }
        if (study && pr.land) {
          // A target on the cloth where the jumping ball comes down.
          const {x, y} = pr.land, w = width(x, y) * 1.3;
          ring(x, y, r, GREEN, .95); ring(x, y, r * .5, GREEN, .8);
          quad(x - r * 1.5, y, x + r * 1.5, y, w, w, GREEN, .8, .8); quad(x, y - r * 1.5, x, y + r * 1.5, w, w, GREEN, .8, .8);
        }
      }
      if (o.place) {
        // The ball that may be moved, and where it may go.
        const {x, y, zone} = o.place;
        ring(x, y, r + 6, GOLD, .95);
        if (zone === 'line') {
          const p = (a, b, c, d) => quad(a, b, c, d, width((a + c) / 2, (b + d) / 2) * 1.5, width((a + c) / 2, (b + d) / 2) * 1.5, GOLD, .7, .7);
          p(250, 2, 250, 498); p(2, 2, 250, 2); p(2, 498, 250, 498); p(2, 2, 2, 498);
        } else if (zone === 'box') {
          const p = (a, b, c, d) => quad(a, b, c, d, width((a + c) / 2, (b + d) / 2) * 1.5, width((a + c) / 2, (b + d) / 2) * 1.5, GOLD, .7, .7);
          p(250, 160, 250, 340); p(2, 160, 250, 160); p(2, 340, 250, 340); p(2, 160, 2, 340);
        } else if (zone === 'D') {
          for (let i = 0; i < 24; i++) {
            const a = Math.PI / 2 + i * Math.PI / 24, b = a + Math.PI / 24;
            quad(207 + 81 * Math.cos(a), 250 + 81 * Math.sin(a), 207 + 81 * Math.cos(b), 250 + 81 * Math.sin(b), 1, 1, GOLD, .7, .7);
          }
          quad(207, 169, 207, 331, 1, 1, GOLD, .7, .7);
        }
      }
      ribbon.visible = n > 0;
      geo.setDrawRange(0, n * 6);
      for (const [a, k] of [[geo.attributes.position, 12], [geo.attributes.color, 16]]) if (n) {
        a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true;
      }
    }
    return {update, dispose() { scene.remove(root); for (const m of [ribbon, ghost]) m.geometry.dispose(); for (const m of [ribbon.material, glass, veil, clear]) m.dispose(); }};
  };
})();

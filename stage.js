/* The display of the shop: one thing at a time, seen from any side. Cues hang over
   the table in two halves, as in a dealer's case; tables, rooms, balls and players
   are the ones of the game itself. */
(() => {
  'use strict';
  const {clamp, mix, rate} = Ease, {length, radius} = PoolStick, {HALF, across} = CueArt;
  // What each shelf looks at: the middle, near and far limits of the eye, height of the view, opening.
  const views = {
    cue: {at: [500, 78, 250], far: 435, min: 60, max: 480, pitch: .42, low: -.2, high: 1.45, yaw: 1.02, fov: 30},
    table: {at: [500, -70, 250], far: 1010, min: 330, max: 1200, pitch: .34, low: -.02, high: 1.2, yaw: 1.0, fov: 42},
    arena: {at: [500, 10, 250], far: 860, min: 420, max: 1000, pitch: .16, low: .0, high: .55, yaw: 1.25, fov: 58},
    balls: {at: [500, 8, 250], far: 250, min: 70, max: 460, pitch: .55, low: .06, high: 1.45, yaw: 1.35, fov: 32},
    people: {at: [500, 160, 640], far: 620, min: 120, max: 820, pitch: .03, low: -.25, high: .8, yaw: 1.75, fov: 40}
  };
  globalThis.createStage = (T, scene, gear) => {
    const shape = (a, b) => {
      const p = []; if (a === 0) p.push([0, 0], [1.5, .1], [2.35, .7], [2.45, 1.4]); else p.push([0, a], [radius(a) - .7, a], [radius(a), a + .4]);
      for (let v = Math.max(a + 3, 6); v < Math.min(b, 555) - 2; v += v < 40 ? 10 : 14) p.push([radius(v), v]);
      if (b === length) p.push([radius(556), 556.8], [5.55, 557.6], [5.5, 561.5], [4.6, 563.4], [3.4, length], [0, length]); else p.push([radius(b), b - .4], [radius(b) - .5, b], [0, b]);
      const g = new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), 72), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, across(p[i % p.length][1]) / length);
      return g.translate(0, -(a + b) / 2, 0);
    };
    const half = [], group = new T.Group(); group.visible = false; group.name = 'Display'; scene.add(group);
    function build() {
      for (const [a, b] of [[HALF, length], [0, HALF]]) { const m = new T.Mesh(shape(a, b), gear.lacquer({haze: {value: 0}})); m.material.transparent = false; m.frustumCulled = false; half.push(m); group.add(m); }
      // The brass pin that joins the halves.
      const g = new T.CylinderGeometry(1.25, 1.25, 15, 20, 30), at = g.attributes.position; for (let i = 0; i < at.count; i++) { const y = at.getY(i), k = 1 + .10 * Math.sin(y * 5 + Math.atan2(at.getZ(i), at.getX(i))); at.setX(i, at.getX(i) * k); at.setZ(i, at.getZ(i) * k); }
      g.computeVertexNormals(); const pin = new T.Mesh(g, half[0].material.clone()); const c = document.createElement('canvas'), d = c.getContext('2d'); c.width = c.height = 4; d.fillStyle = '#d9b566'; d.fillRect(0, 0, 4, 4); const e = document.createElement('canvas'), f = e.getContext('2d'); e.width = e.height = 4; f.fillStyle = 'rgb(235,60,0)'; f.fillRect(0, 0, 4, 4);
      const map = new T.CanvasTexture(c), strip = new T.CanvasTexture(e); map.colorSpace = T.SRGBColorSpace; pin.material.uniforms = {...half[0].material.uniforms, map: {value: map}, strip: {value: strip}}; half.push(pin); group.add(pin);
    }
    const now = {yaw: 0, pitch: 0, far: 0, roll: 0, slide: 0}; let shown = '', worn = '';
    // s: {kind, item, id, yaw, pitch, zoom, roll, slide, shift, idle, cam}. Returns true while it still moves.
    function update(s, cam, dt) {
      const v = views[s.kind], sig = s.kind + ':' + s.id, first = !shown.startsWith(s.kind + ':'); let busy = false;
      if (s.kind === 'cue') {
        if (!half.length) build();
        // The cue before stays in the case until the next one is painted.
        if (sig !== worn && (CueArt.skin(T, s.item).ready || !worn)) { worn = sig; for (const m of half.slice(0, 2)) { gear.wear(m.material, s.item); m.scale.set(1, s.long || 1, 1); } }
        if (sig !== worn) busy = true;
      }
      group.visible = s.kind === 'cue'; if (sig !== shown) busy = true; shown = sig;
      const goal = {yaw: v.yaw + s.yaw, pitch: clamp(v.pitch + s.pitch, v.low, v.high), far: clamp(v.far / s.zoom, v.min, v.max), roll: s.roll, slide: s.slide};
      for (const k in goal) { const d = goal[k] - now[k]; if (first) now[k] = goal[k]; else { now[k] += d * rate(dt, .09); if (Math.abs(d) > (k === 'far' ? .2 : .0008)) busy = true; else now[k] = goal[k]; } }
      if (s.kind === 'cue') {
        const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), along = new T.Vector3(-1, 0, 0), roll = new T.Quaternion(), gap = 15, L = s.long || 1;
        half.forEach((m, i) => { q.setFromUnitVectors(up, along); roll.setFromAxisAngle(up, now.roll + (i === 1 ? .6 : 0)); m.quaternion.copy(q).multiply(roll); });
        half[0].position.set(500, v.at[1], v.at[2] + gap / 2); half[1].position.set(500, v.at[1] + 1, v.at[2] - gap); half[2].position.set(500 + HALF / 2 * L + 6, v.at[1], v.at[2] + gap / 2);
      }
      const c = Math.cos(now.yaw), t = Math.sin(now.yaw), cp = Math.cos(now.pitch), sp = Math.sin(now.pitch), [ax, ay, az] = s.at || v.at, x = ax + now.slide, close = clamp((v.far - now.far) / v.far, 0, 1), y = ay + (s.lift || 0) * close;
      cam.position.set(x + c * cp * now.far, y + sp * now.far, az + t * cp * now.far); cam.up.set(0, 1, 0); cam.lookAt(x, y, az);
      cam.fov = v.fov; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = s.shift || 0; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
      return busy;
    }
    return {update, make() { if (!half.length) build(); }, hide() { group.visible = false; shown = ''; }, limits: views};
  };
  globalThis.createStage.views = views;
})();

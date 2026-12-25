/* Small helpers shared by the table, the hall and the equipment. */
/* Draws a picture out of focus. Safari has no filter for canvases; there the picture is
   made small and large again a few times, slightly moved, which looks the same. */
globalThis.softly = (c, img, px) => {
  const w = c.canvas.width, h = c.canvas.height;
  if ('filter' in CanvasRenderingContext2D.prototype) { c.filter = 'blur(' + px + 'px)'; c.drawImage(img, 0, 0); c.filter = 'none'; return; }
  const k = 1 / Math.max(1, px * .8), a = document.createElement('canvas'); a.width = Math.max(1, Math.round(w * k)); a.height = Math.max(1, Math.round(h * k));
  const b = a.getContext('2d'); b.imageSmoothingQuality = 'high'; b.drawImage(img, 0, 0, a.width, a.height);
  // The average of n layers: each new one covers with 1/n.
  const soft = document.createElement('canvas'); soft.width = w; soft.height = h; const s = soft.getContext('2d'); s.imageSmoothingEnabled = true; s.imageSmoothingQuality = 'high';
  const at = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
  s.globalCompositeOperation = 'lighter';
  for (const [x, y] of at) { s.globalAlpha = 1 / at.length; s.drawImage(a, x * px, y * px, w, h); }
  c.drawImage(soft, 0, 0);
};

(() => {
  'use strict';
  globalThis.createKit = T => {
    const canvas = (w, h) => {
      const el = document.createElement('canvas');
      el.width = w; el.height = h;
      return el;
    };
    function paint(w, h, draw, {blur = 0, repeat = false, aniso = 4} = {}) {
      let el = canvas(w, h);
      draw(el.getContext('2d'), w, h);
      if (blur) {
        // The hall is out of focus, as it is for a player looking at the cloth.
        const soft = canvas(w, h), c = soft.getContext('2d');
        c.drawImage(el, 0, 0);
        softly(c, el, blur);
        el = soft;
      }
      const t = new T.CanvasTexture(el);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = aniso;
      if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    }
    // Bake many coloured parts into one draw call.
    function batch(shade) {
      const P = [], N = [], C = [];
      const m = new T.Matrix4(), nm = new T.Matrix3(), q = new T.Quaternion();
      const up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
      const v = new T.Vector3(), c = new T.Color();
      const api = {
        add(geo, color, x = 0, y = 0, z = 0, turn = 0) {
          const g = geo.index ? geo.toNonIndexed() : geo;
          m.compose(v.set(x, y, z), q.setFromAxisAngle(up, turn), one);
          nm.getNormalMatrix(m);
          c.set(color);
          const {position, normal} = g.attributes;
          for (let i = 0; i < position.count; i++) {
            v.fromBufferAttribute(position, i).applyMatrix4(m);
            P.push(v.x, v.y, v.z);
            v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize();
            N.push(v.x, v.y, v.z);
            const k = shade ? shade(v) : 1;
            C.push(c.r * k, c.g * k, c.b * k);
          }
          return api;
        },
        box(w, h, d, color, x, y, z, turn) {
          return api.add(new T.BoxGeometry(w, h, d), color, x, y, z, turn);
        },
        geometry() {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
          g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
          g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
          return g;
        }
      };
      return api;
    }
    // Flat polygon in cloth coordinates, extruded upward.
    function slab(shape, y0, y1, bevel = 0) {
      const g = new T.ExtrudeGeometry(shape, {depth: y1 - y0 - 2 * bevel, curveSegments: 24,
        bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, bevelOffset: -bevel});
      return g.rotateX(-Math.PI / 2).translate(0, y0 + bevel, 0);
    }
    return {canvas, paint, batch, slab};
  };
  globalThis.Ease = {
    clamp: (v, a, b) => v < a ? a : v > b ? b : v,
    mix: (a, b, t) => a + (b - a) * t,
    smooth: (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); },
    // Frame-rate independent approach: tau is the time constant in seconds.
    rate: (dt, tau) => 1 - Math.exp(-dt / tau),
    wrap: a => Math.atan2(Math.sin(a), Math.cos(a))
  };
})();

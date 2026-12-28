/* First-person camera. The player is either behind the cue ("aim", from bent
   down over the cue to standing upright), walking around the table ("walk"),
   watching the whole table ("view") or looking straight down ("top"). Everything is eased, and every change of
   mode travels through space instead of cutting. */
(() => {
  'use strict';
  const {clamp, mix, smooth, rate, wrap} = Ease;
  const PI = Math.PI, RAD = PI / 180, EYE = 268, CX = 500, CZ = 250;
  const KEEP = 92, LANE = {x0: -560, x1: 1560, z0: -520, z1: 1020};

  globalThis.createRig = T => {
    // Nothing ever comes closer than the cue under the chin. A far near plane
    // keeps thin layers on the cloth from fighting for the same depth.
    const cam = new T.PerspectiveCamera(44, 2, 8, 24000);
    let aspect = 2, mode = 'aim', hold = false, touched = false, bob = 0, low = 3;
    let head = 1, headTo = 1, headV = 0, zoom = 1, zoomTo = 1, tilt = .03, seat = 11.4, peek = 0, reach = 420, reachTo = 420, hop = 0;
    const anchor = {x: 240, z: 250};
    const walk = {x: -250, z: 250, yaw: 0, pitch: .5, yawTo: 0, pitchTo: .5, vx: 0, vz: 0, jx: 0, jy: 0, zoom: .84, zoomTo: .84};
    // How wide the picture is for somebody who only watches, and how far the walls let them step back.
    const WIDE = .84; let walls = {x: 1780, z: 1370, y: 620};
    const view = {az: PI / 2, el: .72, zoom: 1, azTo: PI / 2, elTo: .72, zoomTo: 1, own: false, turned: false, x: CX, z: CZ, foot: .93};
    let guestTo = null; const guest = {x: 500, y: 0, z: 250, w: 0};
    let above = -PI / 2; // which way is up when looking straight down
    let pose = null, from = null, clock = 0, span = 1, arc = false, orbit = 0, turn = 0;
    const quat = new T.Quaternion(), lookM = new T.Matrix4();
    const eye = new T.Vector3(), target = new T.Vector3(), up = new T.Vector3();

    const fov = () => {
      const side = Math.atan(Math.tan(25 * RAD) / aspect) * 2 / RAD;
      return clamp(Math.max(43, side), 43, 78);
    };
    function make(x, y, z, yaw, pitch, f = fov()) {
      const cp = Math.cos(pitch), dx = Math.cos(yaw) * cp, dy = -Math.sin(pitch), dz = Math.sin(yaw) * cp;
      // The up vector stays valid even when looking straight down.
      up.set(Math.cos(yaw) * Math.sin(pitch), cp, Math.sin(yaw) * Math.sin(pitch));
      lookM.lookAt(eye.set(0, 0, 0), target.set(dx, dy, dz), up);
      return {x, y, z, yaw, pitch, f, q: quat.setFromRotationMatrix(lookM).toArray()};
    }
    // Bent over the cue and standing behind it are worked out each for itself. On the way from
    // one to the other nothing is worked out anew: every limit that sets in there is a jerk.
    function aimPose(angle) {
      if (head <= 0 || head >= 1) return stance(angle, head <= 0 ? 0 : 1);
      const e = head * head * (3 - 2 * head), a = stance(angle, 0), b = stance(angle, 1), v = n => mix(a[n], b[n], e);
      return make(v('x'), v('y'), v('z'), a.yaw + wrap(b.yaw - a.yaw) * e, v('pitch'), v('f'));
    }
    function stance(angle, head) {
      const e = head * head * (3 - 2 * head), c = Math.cos(angle), s = Math.sin(angle);
      // A far object ball is looked at more closely, as through half-closed eyes.
      let f = fov() * mix(mix(.75, .585, smooth(300, 820, reach)), 1, Math.max(e, smooth(.2, .66, tilt)));
      // With the jump cue raised the player looks down along it from just above.
      const jump = smooth(.2, .66, tilt);
      // Bent down, the eyes are just above the cue and see a narrow, larger picture. A raised butt must never come
      // up through them, and a rail behind the cue ball must not hide the ball.
      const kx = 1 / Math.max(1e-4, Math.abs(c)), kz = 1 / Math.max(1e-4, Math.abs(s));
      const bx = (c > 0 ? anchor.x : 1000 - anchor.x) * kx, bz = (s > 0 ? anchor.z : 500 - anchor.z) * kz;
      const wood = Math.min(bx + 17 * kx, bz + 17 * kz), want = mix(mix(low + 4.5 * hop + 3.2 * (1 - smooth(40, 210, wood)), 42, jump), 47, head) * RAD;
      // With a rail close behind, the player leans over it.
      const d = mix(mix(clamp(wood + 235, 290, 350), 385, jump), 378, e) / zoom, near = d * Math.cos(want);
      const over = Math.max((seat - 11.4 + near * tilt + 10) * (1 - jump) + (near * .80 + 14) * jump, wood < near ? 5.6 + 3.6 * near / wood : 0,
        Math.min(peek, near * .096));
      let half = Math.tan(f * RAD / 2);
      const foot = Math.atan(half * mix(.66, .62, e)), brow = Math.atan(half * mix(.40, .48, e));
      // Cue ball and object ball both stay clear of the panels at the edges. A
      // player who stands leans down a little when the object ball is far away.
      const floor = Math.atan(over / near);
      let el = Math.max(want, floor);
      // Solved without steps: any step here is seen as a jerk of the whole picture.
      const spread = a => a - Math.atan(d * Math.sin(a) / (d * Math.cos(a) + reach));
      if (el > floor && spread(el) > foot + brow) {
        let lo = floor, hi = el; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (spread(m) > foot + brow) hi = m; else lo = m; }
        el = lo;
      }
      const flat = d * Math.cos(el), rise = d * Math.sin(el);
      // Look up far enough to see the cloth ahead all the way to the cushion,
      // so the object ball never hides above the frame. The cue ball stays in.
      const ahead = Math.min((c > 0 ? 1000 - anchor.x : anchor.x) / Math.max(1e-4, Math.abs(c)),
        (s > 0 ? 500 - anchor.z : anchor.z) / Math.max(1e-4, Math.abs(s)));
      let least = el - foot;
      if (e > .01) {
        // Standing is for the overview: the picture grows wide enough to show all of
        // the table between the scoreboard above and the cue ball below.
        const ex = anchor.x - c * flat, ez = anchor.z - s * flat, w = half * aspect * .5;
        // How deep the table lies in this direction. The largest of many rays, taken softly,
        // so that a corner coming into the picture widens it gradually.
        let sum = 0, top = 0; const rays = [];
        for (let i = -12; i <= 12; i++) {
          const q = w * i / 12, dx = c - s * q, dz = s + c * q;
          const v = Math.max(flat, Math.min(dx > 0 ? (1020 - ex) / dx : dx < 0 ? (-20 - ex) / dx : 1e4, dz > 0 ? (520 - ez) / dz : dz < 0 ? (-20 - ez) / dz : 1e4));
          rays.push(v); top = Math.max(top, v);
        }
        for (const v of rays) sum += Math.pow(v / top, 14);
        const deep = Math.max(flat + Math.max(0, ahead) * .96, top * Math.pow(sum / rays.length, 1 / 14) * 1.03), span = Math.max(.02, el - Math.atan(rise / deep));
        // atan(.62 t) + atan(.69 t) = span
        const tn = Math.tan(Math.min(1.35, span)), wide = (-1.31 + Math.sqrt(1.31 * 1.31 + 4 * .4278 * tn * tn)) / (2 * .4278 * tn);
        const t = mix(half, clamp(wide, half, .66), e); f = 2 * Math.atan(t) / RAD; half = t; least = el - Math.atan(half * mix(.66, .62, e));
      }
      const most = Math.min(Math.atan(rise / (flat + Math.max(0, ahead))) + Math.atan(half * .70), Math.atan(rise / (flat + reach)) + Math.atan(half * mix(.40, .48, e)));
      // A cue held steeply would stand between the eyes and the balls: the head goes to its left.
      const aside = 54 * smooth(.62, 1.35, tilt) * (1 - e);
      return make(anchor.x - c * flat + s * aside, 11.4 + rise, anchor.z - s * flat - c * aside, angle + .55 * Math.atan2(aside, flat),
        Math.max(Math.min(el + mix(mix(-1.4, -6, jump), -2.6, head) * RAD, mix(most, least, e)), least), f);
    }
    // The whole table from any side: as close as it fits below the scoreboard.
    function viewPose() {
      const c = Math.cos(view.az), s = Math.sin(view.az), ce = Math.cos(view.el), se = Math.sin(view.el);
      const half = Math.tan(fov() * RAD / 2), wide = half * aspect * .95, up = Math.atan(half * .70), down = Math.atan(half * view.foot);
      const A = 549 * Math.abs(c) + 299 * Math.abs(s);
      const look = (h, y) => {
        const b = Math.atan2(y, h - A); let a = Math.atan2(y, h + A);
        const deep = (guest.x - CX) * c + (guest.z - CZ) * s;
        if (guest.w > .001 && deep > 0) a = mix(a, Math.min(a, Math.atan2(y - guest.y, h + deep)), guest.w * smooth(0, 220, deep));
        return {h, y, a, b, pitch: (a + up + b - down) / 2};
      };
      // Whoever is at the table belongs in the picture too, clear of the keys at its edges:
      // the middle moves half of what sticks out towards the player, then the eye steps back.
      const who = Math.min(1, guest.w / .62), wing = (guest.z - CZ) * c - (guest.x - CX) * s, lies = (guest.x - CX) * c + (guest.z - CZ) * s;
      const slide = who * Math.sign(wing) * .5 * Math.max(0, Math.abs(wing) + 150 - 549 * Math.abs(s) - 299 * Math.abs(c));
      let near = 400, far = 2200;
      for (let i = 0; i < 16; i++) {
        const D = (near + far) / 2, v = look(D * ce, D * se);
        let fits = v.b - v.a <= up + down;
        for (const x of [-549, 549]) for (const z of [-299, 299]) {
          const depth = (v.h + x * c + z * s) * Math.cos(v.pitch) + v.y * Math.sin(v.pitch);
          if (Math.abs(z * c - x * s - slide) > depth * wide) fits = false;
        }
        if (who > .001 && Math.abs(wing - slide) + 105 * who > ((v.h + lies) * Math.cos(v.pitch) + v.y * Math.sin(v.pitch)) * wide * mix(1.6, .86, who)) fits = false;
        if (fits) far = D; else near = D;
      }
      // Further back: as far as the room goes, then with a wider lens.
      const out = far / view.zoom, room = Math.min(walls.x / Math.max(1e-3, Math.abs(c)), walls.z / Math.max(1e-3, Math.abs(s))), h = Math.max(Math.min(out * ce, room), Math.min(far * ce, out * ce)), y = Math.max(Math.min(out * se, walls.y), Math.min(far, out) * se);
      const v = look(h, y), short = Math.hypot(out * ce, out * se) / Math.hypot(h, y), wider = view.zoom < 1 ? clamp(short, 1, 1.5) : 1;
      return make(view.x - c * v.h - s * slide, 19 + v.y, view.z - s * v.h + c * slide, view.az, clamp(mix(v.pitch, Math.atan2(v.y, v.h), smooth(1, 1.7, view.zoom)), .1, 1.5), wider > 1 ? 2 * Math.atan(Math.tan(fov() * RAD / 2) * wider) / RAD : fov());
    }
    function topPose() {
      const half = Math.tan(fov() * RAD / 2);
      const tall = aspect < 1;
      const [w, h] = tall ? [640, 1140] : [1330, 762];
      const y = Math.max(h / 2 / half, w / 2 / (half * aspect)) + 19, yaw = tall ? (Math.cos(above) < -.01 ? PI : 0) : above;
      // A little lower on the screen: the scoreboard hides no pocket.
      const down = tall ? 0 : .052 * 2 * half * (y - 19);
      return make(CX + Math.cos(yaw) * down, y, CZ + Math.sin(yaw) * down, yaw, Math.PI / 2 - .0005);
    }
    /* Somebody else is playing: the picture a person across the table has of them. seen says
       what there is to see: head and place of the player, the cue ball, where the shot goes,
       the balls still on the table, and what is going on (walk, aim, roll, show). The player and
       the whole layout share the picture at all times; for the shot it only comes a little closer. From that follow a direction, which way
       the camera stands from the table, and a set of points that have to be in the picture,
       each as much as it matters just now. Everything glides; nothing is ever switched. */
    let seen = null; const cine = {on: 0, az: null, azTo: 0, azV: 0, el: .3, elV: 0, f: 42, key: '', at: null, w: {body: 1, legs: 1, far: 0, table: 0, ball: 1}, head: [500, 0, 250], elbow: [500, 0, 250], feet: [500, 250], ball: [500, 250], aim: [500, 250], box: null, tall: 250};
    const spread = s => { let o = null; for (const b of s.balls || []) o = o ? [Math.min(o[0], b.x), Math.max(o[1], b.x), Math.min(o[2], b.y), Math.max(o[3], b.y)] : [b.x, b.x, b.y, b.y]; return o || [s.ball[0], s.ball[0], s.ball[1], s.ball[1]]; };
    // From where: across from the player, a little to one side of the line of the shot, on the shortest way.
    function cross() {
      const p = seen.dest || seen.place, a = seen.angle, now = cine.az ?? view.az; let best = now, low = 1e9;
      for (let i = 0; i < 48; i++) {
        const w = i * PI / 24, c = Math.cos(w), s = Math.sin(w), x = p[0] - 500, z = (p[1] - 250) * 1.7, near = (c * x + s * z) / (Math.hypot(x, z) || 1); let v = .22 * Math.abs(wrap(w - now));
        v += 1.5 * smooth(-.25, .55, near);
        if (a != null) { const off = wrap(w - a), k = Math.abs(off); v += .9 * smooth(.95, 2.1, k) + .55 * smooth(.42, .10, k) + (off < 0 ? .06 : 0); }
        // Along the table there is more room and a calmer picture than from its corners.
        const room = Math.min(walls.x / Math.max(.05, Math.abs(c)), walls.z / Math.max(.05, Math.abs(s))); v += .4 * smooth(1250, 800, room);
        if (v < low) { low = v; best = w; }
      }
      return best;
    }
    function follow3(dt) {
      const want = seen && !view.turned ? 1 : 0, s = seen;
      if (want && !cine.on) { // starts from where the eyes are
        cine.az = pose ? Math.atan2(pose.z - CZ, pose.x - CX) : view.az; cine.azV = cine.elV = 0; cine.el = clamp(pose ? pose.pitch : .4, .2, .6); cine.key = ''; cine.head = s.head.slice(); cine.elbow = s.head.slice(); cine.feet = s.place.slice(); cine.ball = s.ball.slice(); cine.aim = (s.aim || s.ball).slice(); cine.off = null; cine.v = {}; cine.box = spread(s); cine.w = {body: 1, legs: 0, far: 0, table: 1, ball: 1};
      }
      cine.on = clamp(cine.on + (want ? dt / 1.1 : -dt / .45), 0, 1); if (!cine.on || !s) return !!cine.on;
      const key = s.stage === 'roll' ? cine.key : [s.stage === 'aim' || s.angle != null ? Math.round(s.angle * 12) : 'x', Math.round((s.dest || s.place)[0] / 90), Math.round((s.dest || s.place)[1] / 90)].join();
      if (key !== cine.key) { cine.key = key; cine.azTo = cross(); }
      const spring = (n, to, w) => { const q = cine[n] - to, v = cine[n + 'V'], b = v + w * q, x = Math.exp(-w * dt); cine[n] = to + (q + b * dt) * x; cine[n + 'V'] = (v - w * b * dt) * x; };
      spring('az', cine.az + wrap(cine.azTo - cine.az), s.stage === 'aim' ? 2.3 : 1.7);
      spring('el', {walk: .43, aim: .38, roll: .47, show: .36}[s.stage], s.stage === 'roll' ? 2.4 : 1.6);
      // Eased at both ends: nothing the picture hangs on may start or stop with a jerk.
      const go = (n, to, tau) => {
        const o = cine[n], v = cine.v[n] ||= {}, w = 1.7 / tau, x = Math.exp(-w * dt);
        for (const k in to) { const q = o[k] - to[k], b = (v[k] || 0) + w * q; o[k] = to[k] + (q + b * dt) * x; v[k] = ((v[k] || 0) - w * b * dt) * x; }
      };
      // After the shot the player gets up: the picture leaves room for that at once.
      if (s.stage === 'walk') cine.tall = Math.max(s.head[1], 200);
      go('head', [s.head[0], Math.max(s.head[1], {roll: cine.tall, aim: cine.tall * .62}[s.stage] || 0), s.head[2]], .34); go('elbow', s.elbow || s.head, .4); go('feet', s.place, .34); go('ball', s.ball, .5); go('aim', s.aim || s.ball, .5); go('box', spread(s), s.stage === 'roll' ? 1.1 : .6);
      go('w', {walk: {body: 1, legs: .2, far: .5, table: .92, ball: 1}, aim: {body: 1, legs: 0, far: 1, table: .9, ball: 1}, roll: {body: 1, legs: 0, far: 0, table: 1, ball: 1}, show: {body: 1, legs: 0, far: 0, table: .85, ball: 1}}[s.stage], s.stage === 'roll' ? .38 : .7);
      cine.lens = [cine.f]; go('lens', [{walk: 43, aim: 42, roll: 43, show: 42}[s.stage]], .6); cine.f = cine.lens[0];
      // Where the camera stands, seen from the table: eased once more, for the points that hold
      // the picture change from one to the next.
      const to = framed(); if (cine.off) go('off', to, .3); else cine.off = to;
      return true;
    }
    function framed() {
      const {az, el, w, head: H, feet: F, ball: B, aim: A} = cine, ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
      const f = [-ca * ce, -se, -sa * ce], r = [sa, 0, -ca], u = [-ca * se, ce, -sa * se]; // forward, right, up
      // A player on the camera's own side of the table would fill the picture: until it has come
      // round, the table is what it looks at.
      const same = smooth(.05, .75, ((H[0] - 500) * ca + (H[2] - 250) * sa) / 620), seenBody = w.body * (1 - same);
      const mid = [mix(H[0], 500, same), mix(Math.min(H[1] - 60, 60), 0, same), mix(H[2], 250, same)], lens = Math.tan(clamp(cine.f * (aspect < 1.5 ? 1.35 : 1), 30, 70) * RAD / 2), pts = [];
      const put = (x, y, z, k) => { if (k > .004) pts.push([mix(mid[0], x, k), mix(mid[1], y, k), mix(mid[2], z, k)]); };
      for (const q of [-62, 62]) { put(H[0] + r[0] * q, H[1] + 34, H[2] + r[2] * q, seenBody); put(mix(H[0], F[0], .5) + r[0] * q, 0, mix(H[2], F[1], .5) + r[2] * q, seenBody); put(F[0] + r[0] * q * .8, -150, F[1] + r[2] * q * .8, w.legs * (1 - same)); }
      for (const q of [-26, 26]) put(cine.elbow[0] + r[0] * q, cine.elbow[1] + 12, cine.elbow[2] + r[2] * q, seenBody);
      put(B[0], -8, B[1], w.ball); put(A[0], 0, A[1], w.far * w.ball); for (const x of [-52, 1052]) for (const z of [-52, 552]) put(x, 6, z, w.table);
      for (const x of [cine.box[0] - 30, cine.box[1] + 30]) for (const z of [cine.box[2] - 30, cine.box[3] + 30]) put(x, 0, z, w.ball);
      // The room for them on the screen: free of the scoreboard and of the keys below.
      const frame = half => {
        const T1 = half * mix(.60, .66, w.table), B1 = -half * .80, R1 = half * aspect * .86, L1 = -R1; let a = 1e9, b = -1e9, c = 1e9, d = -1e9, front = 1e9;
        for (const p of pts) { const x = dot3(p, r), y = dot3(p, u), z = dot3(p, f); a = Math.min(a, x - L1 * z); b = Math.max(b, x - R1 * z); c = Math.min(c, y - B1 * z); d = Math.max(d, y - T1 * z); front = Math.min(front, z); }
        const pz = Math.min((a - b) / (R1 - L1), (c - d) / (T1 - B1), front - 160), px = (a + L1 * pz + b + R1 * pz) / 2, py = (c + B1 * pz + d + T1 * pz) / 2;
        return [0, 1, 2].map(i => px * r[i] + py * u[i] + pz * f[i]);
      };
      // Never through a wall: a room too small for the picture gets a wider lens, just as wide as it takes.
      const inside = P => Math.abs(P[0] - 500) <= walls.x && Math.abs(P[2] - 250) <= walls.z && P[1] <= walls.y;
      let half = lens, P = frame(half);
      if (!inside(P)) { let lo = 1, hi = 1.6; for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; if (inside(frame(lens * k))) hi = k; else lo = k; } half = lens * hi; P = frame(half); }
      P = [clamp(P[0], 500 - walls.x, 500 + walls.x) - 500, clamp(P[1], 74, walls.y), clamp(P[2], 250 - walls.z, 250 + walls.z) - 250];
      return [dot3(P, r), dot3(P, u), dot3(P, f), half];
    }
    function cinePose() {
      const {az, el, off: [x, y, z, half]} = cine, ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
      return make(clamp(500 + x * sa - y * ca * se - z * ca * ce, 470 - walls.x, 530 + walls.x), Math.max(74, y * ce - z * se), clamp(250 - x * ca - y * sa * se - z * sa * ce, 220 - walls.z, 280 + walls.z), az + PI, el, 2 * Math.atan(half) / RAD);
    }
    const dot3 = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    function watchPose() {
      if (!cine.on || cine.az == null) return viewPose();
      const b = cinePose(); if (cine.on >= 1) return b;
      const a = viewPose(), k = cine.on * cine.on * cine.on * (cine.on * (6 * cine.on - 15) + 10); return make(mix(a.x, b.x, k), mix(a.y, b.y, k), mix(a.z, b.z, k), a.yaw + wrap(b.yaw - a.yaw) * k, mix(a.pitch, b.pitch, k), mix(a.f, b.f, k));
    }
    // One's own eyes on the cue in one's hands.
    let palm = null;
    const goal = angle => mode === 'hold' ? palm ? make(palm.x, palm.y, palm.z, palm.yaw, palm.pitch, palm.f) : pose || aimPose(angle) : mode === 'aim' ? aimPose(angle) : mode === 'top' ? topPose() : mode === 'view' ? watchPose() :
      make(walk.x, EYE + Math.sin(bob) * 1.7, walk.z, walk.yaw, walk.pitch, 2 * Math.atan(Math.tan(fov() * RAD / 2) / walk.zoom) / RAD);

    // Nobody walks through the table: slide along its edge.
    function keepOut(p) {
      p.x = clamp(p.x, LANE.x0, LANE.x1);
      p.z = clamp(p.z, LANE.z0, LANE.z1);
      const l = p.x + KEEP, r = 1000 + KEEP - p.x, t = p.z + KEEP, b = 500 + KEEP - p.z;
      if (Math.min(l, r, t, b) <= 0) return;
      const m = Math.min(l, r, t, b);
      if (m === l) p.x = -KEEP; else if (m === r) p.x = 1000 + KEEP;
      else if (m === t) p.z = -KEEP; else p.z = 500 + KEEP;
    }
    function lookAt(x, z) {
      const dx = x - walk.x, dz = z - walk.z;
      walk.yawTo = walk.yaw + wrap(Math.atan2(dz, dx) - walk.yaw);
      walk.pitchTo = clamp(Math.atan2(EYE - 10, Math.hypot(dx, dz)), .12, .95);
    }
    function go(next, {angle = 0, headAt, time, from: side, instant = false} = {}) {
      if (headAt != null) { headTo = headAt; if (next !== mode || instant) { head = headAt; headV = 0; } }
      if (next === 'walk' && mode !== 'walk') {
        // Stand up where the player already is, stepping back off the table.
        const p = pose || aimPose(angle), c = Math.cos(p.yaw), s = Math.sin(p.yaw);
        walk.x = mode === 'top' ? -260 : p.x;
        walk.z = mode === 'top' ? 250 : p.z;
        for (let i = 0; i < 60 && mode !== 'top'; i++) {
          if (walk.x < -KEEP || walk.x > 1000 + KEEP || walk.z < -KEEP || walk.z > 500 + KEEP) break;
          walk.x -= c * 20; walk.z -= s * 20;
        }
        keepOut(walk);
        walk.vx = walk.vz = walk.jx = walk.jy = 0;
        lookAt(mix(anchor.x, CX, .5), mix(anchor.z, CZ, .5));
        walk.yaw = walk.yawTo; walk.pitch = walk.pitchTo;
        touched = false;
      }
      if (next === 'view' && (mode !== 'view' || side != null)) {
        // From behind the shot just played, or from the long side the player is on
        // unless they chose a side before.
        const p = pose || aimPose(angle);
        view.turned = false;
        if (side != null) {
          view.own = false;
          // Seen along its length, the table fills the screen from lower down.
          view.azTo = side; view.elTo = mix(.72, .45, Math.abs(Math.cos(side)));
        }
        else if (!view.own) view.azTo = Math.atan2(p.z < CZ ? .95 : -.95, p.x < CX ? .32 : -.32);
        view.az = view.azTo; view.el = view.elTo; view.zoom = view.zoomTo = WIDE;
      }
      if (next === 'top' && mode !== 'top') {
        // Of the two ways the table fits the screen, the one with less turning.
        const now = pose ? pose.yaw : angle, a = aspect < 1 ? 0 : -PI / 2;
        above = Math.abs(wrap(now - a)) <= PI / 2 + .02 ? a : a + PI;
      }
      mode = next;
      if (instant || !pose) { from = null; pose = null; return; }
      const g = goal(angle);
      from = pose; clock = 0;
      const r0 = Math.hypot(from.x - CX, from.z - CZ), r1 = Math.hypot(g.x - CX, g.z - CZ);
      orbit = wrap(bearing(g) - bearing(from));
      arc = mode !== 'top' && from.pitch < 1.4 && Math.min(r0, r1) > 180 && Math.abs(orbit) > .35;
      if (!arc) orbit = 0;
      turn = wrap(g.yaw - from.yaw - orbit);
      const path = arc ? Math.abs(orbit) * (r0 + r1) / 2 : Math.hypot(g.x - from.x, g.y - from.y, g.z - from.z);
      // Nobody spins round in an instant: the time grows with the way and the angle.
      // Looking down from above is a quick check and must not keep anybody waiting.
      span = time || (next === 'top' || from.pitch > 1.4 ? clamp(.3 + Math.abs(orbit + turn) * .13, .3, .6) :
        clamp(Math.max(.32 + path / 1900, .3 + Math.abs(orbit + turn) * .34), .36, 1.35));
    }
    const bearing = p => Math.atan2(p.z - CZ, p.x - CX);
    function apply(p) {
      cam.position.set(p.x, p.y, p.z);
      cam.quaternion.fromArray(p.q);
      if (Math.abs(cam.fov - p.f) > .001) { cam.fov = p.f; cam.updateProjectionMatrix(); }
      cam.updateMatrixWorld();
    }
    // The goal may still move while the player is on the way, so both angles
    // are followed continuously and can never flip to the other way round.
    function travel(a, g, k) {
      let {x, y, z} = {x: mix(a.x, g.x, k), y: mix(a.y, g.y, k), z: mix(a.z, g.z, k)};
      if (arc) {
        // Walk around the table with the eyes on it.
        orbit += wrap(bearing(g) - bearing(a) - orbit);
        const r = mix(Math.hypot(a.x - CX, a.z - CZ), Math.hypot(g.x - CX, g.z - CZ), k), w = bearing(a) + orbit * k;
        x = CX + r * Math.cos(w); z = CZ + r * Math.sin(w);
        y += Math.sin(k * Math.PI) * Math.max(0, EYE - Math.max(a.y, g.y)) * .8;
      }
      turn += wrap(g.yaw - a.yaw - orbit - turn);
      return make(x, y, z, a.yaw + (orbit + turn) * k, mix(a.pitch, g.pitch, k), mix(a.f, g.f, k));
    }
    function update(dt, {cue, angle, live, slope = .03, base = 11.4, follow = null, focus = null, hidden = null, reach: want = 0, jump = false}) {
      let busy = false;
      if (!hold && live && cue && !cue.out) {
        const k = pose ? rate(dt, .07) : 1;
        anchor.x += (cue.x - anchor.x) * k; anchor.z += (cue.y - anchor.z) * k;
        busy = Math.abs(cue.x - anchor.x) + Math.abs(cue.y - anchor.z) > .02;
      }
      const ease = (v, to, tau, eps) => {
        if (Math.abs(to - v) < eps) return to;
        busy = true;
        return v + (to - v) * rate(dt, tau);
      };
      // The head sets off and stops gently, whatever the finger or the key asks for.
      if (Math.abs(headTo - head) < .0004 && Math.abs(headV) < .004) { head = headTo; headV = 0; }
      else { busy = true; const w = 13, q = head - headTo, b = headV + w * q, x = Math.exp(-w * dt); head = headTo + (q + b * dt) * x; headV = (headV - w * b * dt) * x; head = clamp(head, 0, 1); }
      zoom = ease(zoom, zoomTo, .08, .0005);
      tilt = ease(tilt, slope, .12, .0004); seat = ease(seat, base, .12, .01);
      // A ball straight behind the cue ball: the eyes come up a degree or two,
      // just enough to see the top third of it.
      const shown = hidden ? 1 - smooth(.6, 1.5, hidden.side * 320 / (320 + hidden.far) / 11.4) : 0;
      // The framing follows the object ball slowly, and not while a finger aims.
      if (want) reachTo = clamp(want, 120, 1100);
      if (pose) reach = ease(reach, reachTo, .28, .3); else reach = reachTo;
      hop = ease(hop, jump ? 1 : 0, .15, .002);
      peek = ease(peek, shown ? shown * (11.4 + 2500 / Math.max(60, hidden.far)) : 0, .2, .02);

      if (mode === 'view') {
        if (follow3(dt)) busy = true;
        const g = guestTo;
        guest.w = ease(guest.w, g ? .62 : 0, .35, .002);
        if (g) { guest.x = ease(guest.x, g.x, .4, .5); guest.y = ease(guest.y, g.y, .4, .5); guest.z = ease(guest.z, g.z, .4, .5); }
        view.az = ease(view.az, view.azTo, .07, .00005);
        view.el = ease(view.el, view.elTo, .07, .00005);
        view.zoom = ease(view.zoom, view.zoomTo, .08, .0005);
        // Zoomed in, the picture keeps to the cue ball instead of the middle.
        const w = focus ? .85 * smooth(1, 1.7, view.zoom) : 0;
        view.x = ease(view.x, w ? mix(CX, focus.x, w) : CX, .3, .05);
        view.z = ease(view.z, w ? mix(CZ, focus.y, w) : CZ, .3, .05);
      }
      if (mode === 'walk') {
        walk.zoom = ease(walk.zoom, walk.zoomTo, .08, .0005);
        if (follow && !touched) lookAt(mix(CX, follow.x, .62), mix(CZ, follow.y, .62));
        // Side steps circle the table: the eyes drift back to it on their own.
        const side = Math.min(1, Math.abs(walk.jx));
        if (side > .05) walk.yawTo += wrap(Math.atan2(CZ - walk.z, CX - walk.x) - walk.yawTo) * rate(dt, .42) * side;
        const tau = follow && !touched ? .42 : .045;
        walk.yaw = ease(walk.yaw, walk.yawTo, tau, .00005);
        walk.pitch = ease(walk.pitch, walk.pitchTo, tau, .00005);
        const c = Math.cos(walk.yaw), s = Math.sin(walk.yaw), k = rate(dt, .1);
        walk.vx += ((c * walk.jy - s * walk.jx) * 610 - walk.vx) * k;
        walk.vz += ((s * walk.jy + c * walk.jx) * 610 - walk.vz) * k;
        const speed = Math.hypot(walk.vx, walk.vz);
        if (speed > .6) {
          walk.x += walk.vx * dt; walk.z += walk.vz * dt; keepOut(walk);
          bob += dt * 9.5 * Math.min(1, speed / 500);
          busy = true;
        } else walk.vx = walk.vz = 0;
      }
      const g = goal(angle);
      if (from) {
        clock += dt / span;
        const t = Math.min(1, clock);
        pose = travel(from, g, t * t * t * (t * (6 * t - 15) + 10));
        if (t >= 1) { from = null; pose = g; }
        busy = true;
      } else pose = g;
      apply(pose);
      return busy;
    }
    const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -11.4), hit = new T.Vector3();
    return {
      cam, go, update,
      size(w, h) {
        aspect = w / Math.max(1, h);
        cam.aspect = aspect; cam.fov = 0; if (pose) pose.f = fov();
      },
      point(x, y) {
        ray.setFromCamera({x, y}, cam);
        return ray.ray.intersectPlane(plane, hit) ? {x: hit.x, y: hit.z} : null;
      },
      look(dx, dy) {
        touched = true;
        walk.yawTo += dx; walk.pitchTo = clamp(walk.pitchTo + dy, -.35, 1.25);
      },
      // Turn the table under the finger while somebody else is playing.
      // The slow walk around the table behind the front page.
      drift(a) { view.azTo += a; view.elTo = .5; },
      orbit(dx, dy) {
        // Taken over by hand the picture first stays where it is.
        if (cine.on > .5 && !view.turned && pose) { view.az = view.azTo = Math.atan2(pose.z - CZ, pose.x - CX); view.el = view.elTo = clamp(pose.pitch, .42, 1.32); view.zoom = view.zoomTo = WIDE; }
        view.own = view.turned = true;
        view.azTo += dx; view.elTo = clamp(view.elTo + dy, .42, 1.32);
      },
      stick(x, y) { if (x || y) touched = true; walk.jx = x; walk.jy = y; },
      nod(v) { headTo = clamp(v, 0, 1); },
      pinch(v) { if (mode === 'view') { view.zoomTo = clamp(v, .42, 2.4); view.turned = true; } else if (mode === 'walk') walk.zoomTo = clamp(v, .55, 1.8); else zoomTo = clamp(v, .72, 1.7); },
      crouch(v) { low = v; },
      walls(x, z, y) { walls = {x, z, y}; },
      // How much of the lower half of the screen the whole table may fill.
      foot(v) { view.foot = v; },
      freeze(v) { hold = v; },
      heading: c => Math.atan2(c.y - pose.z, c.x - pose.x),
      get mode() { return mode; }, get spot() { return [Math.round(walk.x), Math.round(walk.z)]; }, get yaw() { return pose ? pose.yaw : 0; }, get side() { return view.azTo; },
      // Somebody stands or bends at (x, z), y high: the picture leaves room for them.
      guest(p) { guestTo = p; }, watch(s) { seen = s; if (!s && mode !== 'view') cine.on = 0; }, again() { view.turned = view.own = false; }, palm(p) { palm = p; }, get head() { return head; }, get headTo() { return headTo; },
      get zoom() { return mode === 'view' ? view.zoomTo : mode === 'walk' ? walk.zoomTo : zoomTo; }, get moving() { return !!from; }, get arrived() { return !from || clock > .7; }, get strolled() { return touched; }, get turned() { return view.turned; }
    };
  };
})();

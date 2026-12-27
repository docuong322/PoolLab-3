/* Geometry of the cue. Coordinates are XZ on the cloth, Y points up. */
(part => { (globalThis.Parts ||= []).push(part); part(); })(() => {
  'use strict';
  const length = 564, joint = 138;
  // The jump cue is short and held steeply. While the player still takes aim
  // (shot.flat) it lies level like any other cue. el: how steep at first, in degrees.
  const kinds = {play: {long: 1}, break: {long: 1}, jump: {long: .71, el: 38, least: 30, most: 70}, masse: {long: 1, el: 55, least: 20, most: 74}};
  const radius = t => 2.45 + 3.45 * Math.pow(Math.max(0, t) / length, .82);
  const DEG = Math.PI / 180, R = 3; // R: half the shaft over a ball, with a little air
  // Along the cue from the ball to the rubber and to the wood behind it.
  function behind(cue, angle) {
    const kx = 1 / Math.max(1e-4, Math.abs(Math.cos(angle))), kz = 1 / Math.max(1e-4, Math.abs(Math.sin(angle)));
    const ex = (Math.cos(angle) > 0 ? cue.x : 1000 - cue.x) * kx, ez = (Math.sin(angle) > 0 ? cue.y : 500 - cue.y) * kz;
    return {edge: Math.min(ex, ez), wood: Math.min(ex + 17 * kx, ez + 17 * kz)};
  }
  /* How steeply a cue can be held. Close to a rail the player stands right over the ball
     and can point the cue almost straight down. Farther in, the arms have to reach over
     the bed and the butt comes down with them; past an arm's length the bridge hand no
     longer gets there and the shaft lies on the mechanical bridge, which allows less still.
     far: how far in the ball lies for somebody who may also stand at the side of the shot. */
  function range(cue, angle, kind = 'jump') {
    const k = kinds[kind] || kinds.play, near = Math.min(cue.x, 1000 - cue.x, cue.y, 500 - cue.y);
    const far = Math.min(behind(cue, angle).edge, near * 1.35), rest = far > 300;
    if (!k.el) return {far, rest, least: 0, most: 0};
    const top = rest ? 38 : far <= 130 ? k.most : k.most - (k.most - 45) * (far - 130) / 170;
    return {far, rest, least: k.least, most: Math.max(k.least + 2, Math.round(top))};
  }
  // The slope of a shot in radians, 0 for a level stroke.
  const steep = (cue, shot) => {
    const k = kinds[shot.kind];
    if (!k?.el || shot.flat) return 0;
    const a = range(cue, shot.angle, shot.kind);
    return Math.max(a.least, Math.min(a.most, shot.el || k.el)) * DEG;
  };
  // Balls the shaft has to pass over: how far back each one lies and how high it reaches there.
  function* under(balls, id, x, z, ax, az, r) {
    if (balls) for (const b of balls) if (!b.out && b.id !== id) {
      const depth = (x - b.x) * ax + (z - b.y) * az, lateral = (x - b.x) * az - (z - b.y) * ax, w = (r + R) * (r + R) - lateral * lateral;
      if (depth > r && depth < length * .9 && w > 0) yield [depth, Math.sqrt(w)];
    }
  }
  // How low the tip can meet the ball: the shaft has to pass over the rubber and the wood
  // behind it, and over any ball in its way, while the butt can only be raised so far for a
  // normal stroke. In the unit of sy, half a radius. Frozen to the rail, or with a ball
  // right behind the cue ball, only the top of the ball is left.
  // out.ball tells which of the two it was.
  function lowest(cue, shot, balls = null, r = Physics.r, out = null) {
    const {angle, sx = 0} = shot, {edge, wood} = behind(cue, angle), el = steep(cue, shot), slope = Math.tan(el);
    const over = Math.max(.20, slope), lean = Math.max(.34, slope), ax = Math.cos(angle), az = Math.sin(angle), side = sx * r * .5;
    let need = Math.max(19.6 - over * edge, 25.2 - over * wood), ball = 0;
    for (const [depth, w] of under(balls, cue.id, cue.x - az * side, cue.y + ax * side, ax, az, r)) ball = Math.max(ball, r + w * Math.sqrt(1 + lean * lean) - lean * depth);
    if (out) out.ball = ball > need;
    return Math.min(.9, (Math.max(need, ball) / r - 1) / .5 * Math.cos(el));
  }
  // Tip position and direction towards the butt for a shot. The butt rises just
  // enough to clear the rail and any ball lying under the cue.
  function pose(cue, state, shot, gap = 10, r = Physics.r, slopeNow) {
    const {angle, sx = 0} = shot, el = steep(cue, shot), sy = Math.max(shot.sy || 0, lowest(cue, shot, state.balls, r));
    const ax = Math.cos(angle), az = Math.sin(angle), side = sx * r * .5;
    const x = cue.x - az * side, z = cue.y + ax * side, {edge, wood} = behind({x, y: z}, angle);
    // Height of the shaft above the middle of the ball. The tip of a steep cue meets the
    // ball sy above the line through the middle, measured across the cue.
    const base = r * (1 + .5 * sy / Math.cos(el));
    // Over the rubber nose first, then over the wooden rail behind it.
    let slope = Math.max(.024, Math.min(.36, Math.max((17 - base) / Math.max(3, edge), (22.6 - base) / wood)));
    for (const [d, w] of under(state.balls, cue.id, x, z, ax, az, r)) {
      const h = base - r;
      if (d > w) slope = Math.max(slope, Math.min(.61, (w * Math.sqrt(Math.max(0, d * d + h * h - w * w)) - h * d) / (d * d - w * w)));
    }
    slope = Math.max(slope, Math.tan(el));
    // Where the line of the cue enters the ball, and gap farther back along it.
    const used = slopeNow ?? slope, k = 1 / Math.hypot(1, used), off = (base - r) * k;
    const face = Math.sqrt(Math.max(.2 * r * r, r * r - side * side - off * off)), t = face - off * used + gap, d = t * k;
    return {x: x - d * ax, y: base + d * used, z: z - d * az, ux: -ax * k, uy: used * k, uz: -az * k,
      slope, edge, wood, side, ax, az, base, reach: Math.max(0, Math.min(length, edge - d))};
  }
  globalThis.PoolStick = {length, joint, radius, kinds, pose, lowest, range, steep};
});

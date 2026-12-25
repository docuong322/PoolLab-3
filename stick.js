/* Geometry of the cue. Coordinates are XZ on the cloth, Y points up. */
(() => {
  'use strict';
  const length = 564, joint = 138;
  // The jump cue is short and held steeply. While the player still takes aim
  // (shot.flat) it lies level like any other cue.
  const kinds = {play: {long: 1, slope: 0}, break: {long: 1, slope: 0}, jump: {long: .71, slope: .68}};
  const radius = t => 2.45 + 3.45 * Math.pow(Math.max(0, t) / length, .82);
  // How low the tip can meet the ball: the shaft has to pass over the rubber and the wood
  // behind it, and the butt can only be raised so far for a normal stroke. In the unit of
  // sy, half a radius. Frozen to the rail only the top of the ball is left.
  function lowest(cue, angle, kind = 'play', r = Physics.r) {
    const kx = 1 / Math.max(1e-4, Math.abs(Math.cos(angle))), kz = 1 / Math.max(1e-4, Math.abs(Math.sin(angle)));
    const ex = (Math.cos(angle) > 0 ? cue.x : 1000 - cue.x) * kx, ez = (Math.sin(angle) > 0 ? cue.y : 500 - cue.y) * kz, raise = kind === 'jump' ? .68 : .20;
    const need = Math.max(19.6 - raise * Math.min(ex, ez), 25.2 - raise * Math.min(ex + 17 * kx, ez + 17 * kz));
    return Math.min(.9, (need / r - 1) / .5);
  }
  // Tip position and direction towards the butt for a shot. The butt rises just
  // enough to clear the rail and any ball lying under the cue.
  function pose(cue, state, shot, gap = 10, r = Physics.r, slopeNow) {
    const {angle, sx = 0} = shot, sy = Math.max(shot.sy || 0, lowest(cue, angle, shot.flat ? 'play' : shot.kind, r));
    const ax = Math.cos(angle), az = Math.sin(angle), side = sx * r * .5;
    const x = cue.x - az * side, z = cue.y + ax * side;
    const kx = 1 / Math.max(1e-4, Math.abs(ax)), kz = 1 / Math.max(1e-4, Math.abs(az));
    const ex = (ax > 0 ? x : 1000 - x) * kx, ez = (az > 0 ? z : 500 - z) * kz, edge = Math.min(ex, ez);
    const wood = Math.min(ex + 17 * kx, ez + 17 * kz);
    const base = r * (1 + .5 * sy);
    // Over the rubber nose first, then over the wooden rail behind it.
    let slope = Math.max(.024, Math.min(.36, Math.max((17 - base) / Math.max(3, edge), (22.6 - base) / wood)));
    for (const b of state.balls) if (!b.out && b.id !== cue.id) {
      const depth = (x - b.x) * ax + (z - b.y) * az, lateral = (x - b.x) * az - (z - b.y) * ax;
      if (depth > r && depth < length && Math.abs(lateral) < r + 4)
        slope = Math.max(slope, (r + Math.sqrt((r + 4) ** 2 - lateral * lateral) - base) / depth);
    }
    slope = Math.max(Math.min(.61, slope), (!shot.flat && kinds[shot.kind] || kinds.play).slope);
    const face = Math.sqrt(Math.max(.2 * r * r, r * r - side * side - (base - r) ** 2));
    const used = slopeNow ?? slope, d = face + gap, k = 1 / Math.hypot(1, used);
    return {x: x - d * ax, y: base + d * used, z: z - d * az, ux: -ax * k, uy: used * k, uz: -az * k,
      slope, edge, wood, side, ax, az, base, reach: Math.max(0, Math.min(length, edge - d))};
  }
  globalThis.PoolStick = {length, joint, radius, kinds, pose, lowest};
})();

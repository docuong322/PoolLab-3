/* PoolLab physics. 1 unit = 2.54 mm (a 9 ft bed is 1000 x 500), time in seconds.
   Angular velocity is stored as rim speed, so every impulse shares one unit:
   a rolling ball has (rx,ry) = (vx,vy), wz is side spin about the vertical.
   z is the height of the underside above the bed; it stays 0 except for jumps. */
(part => { (globalThis.Parts ||= []).push(part); part(); })(() => {
  'use strict';
  const W = 1000, H = 500, DT = 1 / 240;
  const METRE = 393.7;
  const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
  // r: ball radius. corner, side: cuts in the cushions (the mouth of a corner is
  // 1.41 times the cut). rc, rs: pocket radii. dc, ds: how far a pocket centre
  // lies behind the nose. slide, roll: deceleration on the cloth. rebound and
  // grip: how lively the rubber is and how firmly it takes hold of spin.
  // jaw, facing: slant of a pocket's sides and how much of the bounce they give.
  // A make of table from catalog.js replaces some of these numbers.
  const profiles = {
    pool:    {r: 11.4, corner: 32, side: 26, rc: 22.5, rs: 24, dc: 4, ds: 9, slide: 780, roll: 45, rebound: .90, grip: .17, jaw: 9, facing: .78},
    chinese: {r: 11.4, corner: 28, side: 23, rc: 20, rs: 21, dc: 4, ds: 9, slide: 790, roll: 43, rebound: .90, grip: .17, jaw: 9, facing: .78},
    snooker: {r: 9.3, corner: 24, side: 20, rc: 17.5, rs: 18, dc: 4, ds: 9, slide: 740, roll: 38, rebound: .90, grip: .17, jaw: 9, facing: .78},
    carom:   {r: 10.85, corner: 0, side: 0, rc: 0, rs: 0, dc: 0, ds: 0, slide: 720, roll: 30, rebound: .93, grip: .17, jaw: 9, facing: .78},
    three:   {r: 10.85, corner: 0, side: 0, rc: 0, rs: 0, dc: 0, ds: 0, slide: 690, roll: 27, rebound: .93, grip: .17, jaw: 9, facing: .78}
  };
  // The rubber nose touches the ball at 63.5% of its height.
  const NOSE_SIN = .27, NOSE_COS = Math.sqrt(1 - NOSE_SIN*NOSE_SIN);
  const AIR = .000016;
  // Gravity in table units, rebound from the slate, height that clears a cushion.
  const G = 3862, BED = .5, CLEAR = 13;
  // How hard and how cleanly each cue strikes.
  const cues = {play: {force: 1.06, spin: 1}, break: {force: 1.16, spin: .55}, jump: {force: 1, spin: .5}, masse: {force: 1, spin: 1}};
  // Two phones must compute the same shot to the last bit. Browsers may round
  // Math.sin and Math.exp differently, so these use only + - * / which never do.
  // x ** 2 is a call of pow, which engines round in different ways; a product is not.
  const sq = x => x * x, pow15 = x => x * Math.sqrt(x);
  function heading(a) {
    const k = Math.round(a / 1.5707963267948966), x = a - k * 1.5707963267948966, z = x * x;
    const s = x * (1 + z * (-1/6 + z * (1/120 + z * (-1/5040 + z * (1/362880 + z * (-1/39916800 + z / 6227020800))))));
    const c = 1 + z * (-.5 + z * (1/24 + z * (-1/720 + z * (1/40320 + z * (-1/3628800 + z / 479001600)))));
    return [[c, s], [-s, c], [-c, -s], [s, -c]][((k % 4) + 4) % 4];
  }
  function decay(x) {
    const y = x / 256;
    let p = 1 + y * (1 + y * (.5 + y * (1/6 + y / 24)));
    for (let i = 0; i < 8; i++) p *= p;
    return 1 / p;
  }
  let r, diameter, diameter2, corner, side, slide, roll, pockets, holes, jaws, rebound, grip, jawCut, facing;
  function configure(mode = '8', make = null) {
    let rc, rs, dc, ds;
    ({r, corner, side, rc, rs, dc, ds, slide, roll, rebound, grip, jaw: jawCut, facing} = {...(profiles[mode] || profiles.pool), ...make});
    // Worsted cloth as it lies in a hall, not fresh out of the box: a touch slower than new.
    roll *= corner ? 1.5 : 1.3;
    diameter = r * 2;
    diameter2 = diameter * diameter;
    pockets = [];
    jaws = [];
    function jaw(ax, ay, bx, by, rail) {
      const dx = bx - ax, dy = by - ay;
      jaws.push({ax, ay, dx, dy, inv: 1 / (dx*dx + dy*dy), rail});
    }
    if (corner) {
      for (const y of [0, H]) {
        const s = y ? -1 : 1;
        pockets.push({x:-dc,y:y-dc*s,r:rc,d:dc}, {x:500,y:y-ds*s,r:rs,d:ds}, {x:W+dc,y:y-dc*s,r:rc,d:dc});
        for (const x of [0, W]) {
          const t = x ? -1 : 1;
          jaw(x + t*corner, y, x + t*(corner-jawCut), y - s*14, y ? 2 : 0);
          jaw(x, y + s*corner, x - t*14, y + s*(corner-jawCut), x ? 1 : 3);
          jaw(500 + t*side, y, 500 + t*(side-4), y - s*14, y ? 2 : 0);
        }
      }
    }
    // What is seen of them. On a real table the slate ends behind the points of the
    // cushions: some 38 mm at a corner, right at the points in the middle. The solver
    // lets a ball go a little earlier; gear.js rolls it on to this edge.
    holes = pockets.map((p, i) => {
      const mid = i % 3 === 1, t = p.x > 500 ? -1 : 1, s = p.y > 250 ? -1 : 1;
      if (mid) return {mid, x: 500, y: (s < 0 ? H : 0) - s*(side*.79), r: side*.8, d: side*.79, cut: 4.2};
      // Round bay through the ends of both facings (142 degrees) and the edge of the shelf.
      const shelf = corner*.47, e = corner - 21.8, a = corner*Math.SQRT1_2 - shelf;
      const k = (e*e + 289 - a*a) / (34 - 2*e + 2*Math.SQRT2*a);
      return {mid, x: (t < 0 ? W : 0) - t*k, y: (s < 0 ? H : 0) - s*k, r: a + k*Math.SQRT2, d: k, cut: 17.9};
    });
    return Object.assign(api, {r, pockets, holes, corner, side, jaw: jawCut});
  }
  // Every ball the solver touches has these fields in this order. Balls of the game,
  // of saves and of the aiming line grow differently; mixing them made each step
  // several times slower on the engine's side.
  const body = b => ({id:b.id, x:b.x, y:b.y, z:b.z||0, vx:b.vx||0, vy:b.vy||0, vz:b.vz||0, rx:b.rx||0, ry:b.ry||0, wz:b.wz||0,
    rollX:b.rollX||0, rollY:b.rollY||0, twist:b.twist||0, lastRail:b.lastRail??-1, railTime:b.railTime??-1, out:!!b.out, rotation3d:b.rotation3d||null});
  function store(b, s) {
    b.x=s.x; b.y=s.y; b.z=s.z; b.vx=s.vx; b.vy=s.vy; b.vz=s.vz; b.rx=s.rx; b.ry=s.ry; b.wz=s.wz;
    b.rollX=s.rollX; b.rollY=s.rollY; b.twist=s.twist; b.lastRail=s.lastRail; b.railTime=s.railTime; b.out=s.out;
    if (s.rotation3d) b.rotation3d=s.rotation3d;
  }
  /* A blow from above: el is how steeply the cue is held. Seen along the cue the tip
     sits sy above and sx beside the middle, so
     - the part of the blow along the bed drives the ball, cos el of it;
     - the part into the slate throws it up again. The light jump cue is out of the way
       at once; a playing cue stays on top and keeps the ball down (massé);
     - height gives follow or draw whatever the slope, and side turns the ball about
       the line of the shot (sin el), which bends its path, besides plain side spin.
     The path ends parallel to the line from the resting point of the ball to the point
     of the cloth the cue points at, as Coriolis found. While the ball is squeezed the
     cloth takes a first small bite. Later bounces add their own follow in fly(). */
  function steep(kind, blow, el, sx, sy) {
    const [ce, se] = heading(el), jump = kind === 'jump', held = blow*.845*(1 - .14*(sx*sx+sy*sy));
    let go = held*ce, turn = 0, top = 1.21*sy*blow*.845, bend = 1.21*sx*blow*.845*se;
    const slipX = go - top, slipY = -bend, slip = Math.sqrt(slipX*slipX + slipY*slipY);
    if (slip > 1e-6) {
      const k = Math.min(.05*blow*se, slip*2/7)/slip;
      go -= slipX*k; turn -= slipY*k; top += 2.5*slipX*k; bend += 2.5*slipY*k;
    }
    return {go, turn, top, bend, wz: -1.26*sx*blow*.845*ce, lift: blow*se*(jump ? .617 : .1)};
  }
  // club: how the player's own cue passes on force and spin.
  function shoot(balls, cueId, angle, power, sx=0, sy=0, kind='play', club=null, scoop=0, el=0) {
    const p = clamp(power || 0, 0, 1);
    const normal = 1 / Math.max(1, Math.sqrt(sx*sx + sy*sy));
    sx *= normal;
    sy *= normal;
    const cue = cues[kind] || cues.play;
    const force = club?.force || 1, twist = cue.spin * (club?.spin || 1);
    let speed = force*cue.force*1800*p*(1+p)*(1 - .14*(sx*sx+sy*sy)), lift = Math.min(430, scoop*force*cue.force*1800*p*(1+p));
    let s = null;
    if (el > 0 && (kind === 'jump' || kind === 'masse')) {
      const hold = club?.spin || 1;
      s = steep(kind, (kind === 'jump' ? 620 + 1500*p : 240 + 1500*p)*force, el, sx*hold, sy*hold);
      speed = s.go; lift = s.lift;
    } else if (kind === 'jump') {
      // Films of older matches: a fixed slope. A steep blow squeezes the ball against the slate, which throws it up.
      const blow = (620 + 1500*p)*force;
      speed = blow*.70; lift = blow*.345 + .5*lift;
    }
    sx *= twist; sy *= twist;
    const [ux, uy] = heading(angle);
    for (const b of balls) {
      b.vx = b.vy = b.rx = b.ry = b.wz = b.z = b.vz = 0;
      b.rollX = b.rollX || 0;
      b.rollY = b.rollY || 0;
      b.twist = b.twist || 0;
      b.lastRail = -1;
      b.railTime = -1;
      if (b.id !== cueId || b.out) continue;
      b.vx = speed * ux;
      b.vy = speed * uy;
      b.rx = speed * ux * sy * 1.21;
      b.ry = speed * uy * sy * 1.21;
      b.wz = -speed * sx * 1.26;
      b.vz = lift;
      if (!s) continue;
      b.vx = s.go*ux - s.turn*uy; b.vy = s.go*uy + s.turn*ux;
      b.rx = s.top*ux - s.bend*uy; b.ry = s.top*uy + s.bend*ux;
      b.wz = s.wz;
    }
    return {cueId, first:null, potted:[], pots:[], railsAfter:0, railBalls:[],
      cueRails:0, hits:[], flown:[], elapsed:0, remainder:0, speed, lastHitTime:-1,
      trace:null, spinStep:null, visual:false, drops:null, home:[]};
  }

  // The sliding patch closes 3.5 times faster than the centre slows because
  // the inertia of a solid sphere about its centre is 2 m r² / 5.
  function integrate(b, dt, spinStep) {
    const slipX = b.vx - b.rx, slipY = b.vy - b.ry;
    const slip2 = slipX*slipX + slipY*slipY;
    const oldX = b.vx, oldY = b.vy;
    let rolling = dt;
    if (slip2 > .00001) {
      const slip = Math.sqrt(slip2);
      const t = Math.min(dt, slip / (3.5 * slide));
      const k = slide*t/slip;
      b.vx -= slipX*k;
      b.vy -= slipY*k;
      b.rx += 2.5*slipX*k;
      b.ry += 2.5*slipY*k;
      rolling -= t;
    }
    if (rolling > 0) {
      const speed2 = b.vx*b.vx + b.vy*b.vy;
      const speed1 = Math.sqrt(speed2), slow = speed1 < 60 ? 18*(1-speed1/60) : 0; // a ball about to stop settles into the nap
      const scale = speed2 < 2 ? 0 : Math.max(0, 1 - (roll+slow+AIR*speed2)*rolling/speed1);
      b.rx = b.vx *= scale;
      b.ry = b.vy *= scale;
    }
    b.x += (oldX + b.vx) * dt * .5;
    b.y += (oldY + b.vy) * dt * .5;
    b.rollX += b.rx*dt/r;
    b.rollY += b.ry*dt/r;
    b.twist += b.wz*dt/r;
    if (spinStep) spinStep(b,dt,r);
    b.wz = Math.sign(b.wz)*Math.max(0, Math.abs(b.wz) - dt*(105 + .04*Math.abs(b.wz)));
  }

  // Free flight, ending with a bounce on the bed where the cloth grips the ball.
  function fly(b, dt, rep, notify) {
    b.x += b.vx*dt;
    b.y += b.vy*dt;
    b.z += b.vz*dt - .5*G*dt*dt;
    b.vz -= G*dt;
    b.rollX += b.rx*dt/r;
    b.rollY += b.ry*dt/r;
    b.twist += b.wz*dt/r;
    if (rep.spinStep) rep.spinStep(b,dt,r);
    if (b.z > 0 || b.vz >= 0) return;
    const hit = -b.vz;
    b.z = 0;
    b.vz = hit > 90 ? hit*BED : 0;
    const slipX = b.vx-b.rx, slipY = b.vy-b.ry, slip = Math.sqrt(slipX*slipX+slipY*slipY);
    if (slip > 1e-6) {
      const k = Math.min(.2*(1+BED)*hit, slip*2/7)/slip;
      b.vx -= slipX*k; b.vy -= slipY*k;
      b.rx += 2.5*slipX*k; b.ry += 2.5*slipY*k;
    }
    if (rep.trace) rep.trace('bed',b);
    if (notify && hit > 60) notify('bed',hit,b);
  }
  // Over the cushion and gone.
  function leave(b, rep, notify) {
    const speed = Math.sqrt(b.vx*b.vx+b.vy*b.vy);
    if (rep.drops) rep.drops.push({id:b.id,pocket:-1,x:b.x,y:b.y,z:b.z+r,vx:b.vx,vy:b.vy,vz:Math.max(150,b.vz),
      rx:b.rx,ry:b.ry,wz:b.wz,rotation3d:(b.rotation3d || identity).slice(),age:0});
    b.out = true;
    b.vx=b.vy=b.rx=b.ry=b.wz=b.z=b.vz=0;
    rep.potted.push(b.id);
    rep.flown.push(b.id);
    if (rep.trace) rep.trace('pocket',b);
    if (notify) notify('floor',speed,b);
  }

  function bounce(b, nx, ny, depth, rail, rep, notify, bevel=false) {
    b.x += nx*depth;
    b.y += ny*depth;
    const normal = -(b.vx*nx + b.vy*ny);
    if (normal <= .001) return;
    // Impulse at the nose, in 3D. N leans down because the nose is above the
    // equator, so running spin, side spin and top spin all act on the rebound.
    const Nx = nx*NOSE_COS, Ny = -NOSE_SIN, Nz = ny*NOSE_COS;
    const Wx = b.ry, Wy = -b.wz, Wz = -b.rx;
    const e = (bevel ? facing : 1) * (rebound - Math.min(.2, normal*.00006));
    const press = (1 + e) * normal * NOSE_COS;
    let ux = b.vx - (Wy*Nz - Wz*Ny), uy = -(Wz*Nx - Wx*Nz), uz = b.vy - (Wx*Ny - Wy*Nx);
    const un = ux*Nx + uy*Ny + uz*Nz;
    ux -= un*Nx; uy -= un*Ny; uz -= un*Nz;
    const slip = Math.sqrt(ux*ux + uy*uy + uz*uz);
    const drag = slip > 1e-6 ? -Math.min(grip*press, slip*2/7)/slip : 0;
    const Px = ux*drag, Py = uy*drag, Pz = uz*drag;
    b.vx += press*Nx + Px;
    b.vy += press*Nz + Pz;
    b.ry -= 2.5*(Ny*Pz - Nz*Py);
    b.wz += 2.5*(Nz*Px - Nx*Pz);
    b.rx += 2.5*(Nx*Py - Ny*Px);
    if (b.lastRail === rail && rep.elapsed - b.railTime < .035) return;
    b.lastRail = rail;
    b.railTime = rep.elapsed;
    if (rep.first !== null) {
      rep.railsAfter++;
      if (!rep.railBalls.includes(b.id)) rep.railBalls.push(b.id);
    }
    if (b.id === rep.cueId) rep.cueRails++;
    if (rep.trace) rep.trace('rail',b);
    if (notify && normal > 15) notify('rail',normal,b);
  }

  function boundaries(b, rep, notify) {
    const {x,y} = b;
    const ex = Math.min(x,W-x), ey = Math.min(y,H-y);
    if (ex > r+3 && ey > r+3) return;
    if (b.z > CLEAR) {
      if (ex < 0 || ey < 0) leave(b,rep,notify);
      return;
    }
    const mid = Math.abs(x-500);
    if (corner && (ex < corner+r && ey < corner+r || mid < side+r && ey < r+3)) {
      const index = (y > 250 ? 3 : 0) + (mid < 100 ? 1 : x > 500 ? 2 : 0);
      const hole = pockets[index], dx = x-hole.x, dy = y-hole.y;
      const fall = hole.r*(mid < 100 ? .765 : .9);
      if (dx*dx + dy*dy <= fall*fall || ey < -9 || ex < -9) {
        const speed = Math.sqrt(b.vx*b.vx+b.vy*b.vy);
        // What the renderer needs to let the ball drop instead of vanishing.
        if (rep.drops) rep.drops.push({id:b.id,pocket:index,x,y,z:r,vx:b.vx,vy:b.vy,vz:0,
          rx:b.rx,ry:b.ry,wz:b.wz,rotation3d:(b.rotation3d || identity).slice(),age:0});
        b.out = true;
        b.vx=b.vy=b.rx=b.ry=b.wz=b.z=b.vz=0;
        rep.potted.push(b.id);
        rep.pots.push({id:b.id,pocket:index});
        if (rep.trace) rep.trace('pocket',b);
        if (notify) notify('pocket',speed,b);
        return;
      }
      for (const j of jaws) {
        if (Math.abs(j.ax-x)>r+15 || Math.abs(j.ay-y)>r+15) continue;
        const t = clamp(((b.x-j.ax)*j.dx + (b.y-j.ay)*j.dy)*j.inv,0,1);
        const qx=b.x-j.ax-t*j.dx, qy=b.y-j.ay-t*j.dy;
        const d2 = qx*qx+qy*qy;
        if (d2 >= r*r || d2 < 1e-12) continue;
        const d = Math.sqrt(d2);
        bounce(b,qx/d,qy/d,r-d,j.rail,rep,notify,true);
      }
    }
    if (ex >= corner && mid >= side) {
      if (b.y < r) bounce(b,0,1,r-b.y,0,rep,notify);
      if (b.y > H-r) bounce(b,0,-1,b.y-H+r,2,rep,notify);
    }
    if (ey >= corner) {
      if (b.x < r) bounce(b,1,0,r-b.x,3,rep,notify);
      if (b.x > W-r) bounce(b,-1,0,b.x-W+r,1,rep,notify);
    }
  }

  const friction = slip => .01+.108*decay(1.088*slip/METRE);
  // Angle by which friction bends the object ball off the line of centres.
  function throwAngle(normal,tangent) {
    const t=Math.abs(tangent);
    return Math.sign(tangent)*Math.atan(Math.min(friction(t),t/(6.8*Math.max(1,normal))));
  }

  // Bookkeeping for the rules and the aiming line. Returns the cue ball if hit.
  function meet(a,b,rep,lag) {
    const cue=a.id===rep.cueId?a:b.id===rep.cueId?b:null;
    const firstContact = cue && rep.first===null;
    if (cue) {
      const other=cue===a?b:a;
      if (rep.first===null) rep.first=other.id;
      const previous=rep.hits[rep.hits.length-1];
      if (!previous || previous.id!==other.id || rep.elapsed - rep.lastHitTime > .025) {
        rep.hits.push({id:other.id,rails:rep.cueRails});
        rep.lastHitTime=rep.elapsed;
      }
    }
    if (rep.trace && firstContact) {
      rep.trace('first',cue,lag,cue===a?b:a);
    } else if (rep.trace) {
      rep.trace('ball',a,lag);
      rep.trace('ball',b,lag);
    }
  }
  // At least one ball is in the air: a plain impulse along the line of centres.
  function collide(a,b,dt,rep,notify) {
    let dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z;
    const d2=dx*dx+dy*dy+dz*dz;
    if (d2 > diameter2) return;
    const ux=a.vx-b.vx, uy=a.vy-b.vy, uz=a.vz-b.vz, dot=dx*ux+dy*uy+dz*uz;
    let lag=0;
    if (dot > .00001) {
      const v2=ux*ux+uy*uy+uz*uz;
      lag=Math.min(dt,(diameter2-d2)/(dot+Math.sqrt(dot*dot+v2*(diameter2-d2))));
      dx+=ux*lag; dy+=uy*lag; dz+=uz*lag;
    }
    const dist=Math.sqrt(dx*dx+dy*dy+dz*dz) || 1, nx=dx/dist, ny=dy/dist, nz=dz/dist;
    const shift=Math.max(0,(diameter-dist)*.5);
    a.x-=nx*shift; a.y-=ny*shift; a.z=Math.max(0,a.z-nz*shift);
    b.x+=nx*shift; b.y+=ny*shift; b.z=Math.max(0,b.z+nz*shift);
    const speed=nx*ux+ny*uy+nz*uz;
    if (speed < .001) return;
    meet(a,b,rep,lag);
    const j=speed*(.975-Math.min(.02,speed*.000006));
    a.vx-=nx*j; a.vy-=ny*j; a.vz-=nz*j;
    b.vx+=nx*j; b.vy+=ny*j; b.vz+=nz*j;
    if (notify && speed>15) notify('ball',speed,b);
  }

  function contact(a,b,dt,rep,notify) {
    let dx=b.x-a.x;
    if (Math.abs(dx) > diameter) return;
    if (a.z > 0 || b.z > 0) return collide(a,b,dt,rep,notify);
    let dy=b.y-a.y;
    const d2=dx*dx+dy*dy;
    if (d2 > diameter2) return;
    const ux = a.vx-b.vx, uy = a.vy-b.vy;
    const dot = dx*ux+dy*uy;
    // Rewind the contact normal to the time of impact. This is important
    // on thin cuts where the normal changes rapidly during a single step.
    let lag = 0;
    if (dot > .00001) {
      const v2=ux*ux+uy*uy;
      lag = Math.min(dt,(diameter2-d2)/(dot+Math.sqrt(dot*dot+v2*(diameter2-d2))));
      dx += ux*lag;
      dy += uy*lag;
    }
    const dist = Math.sqrt(dx*dx+dy*dy);
    const nx=dist ? dx/dist : 1, ny=dist ? dy/dist : 0;
    const shift = Math.max(0,(diameter-dist)*.5);
    a.x -= nx*shift;
    a.y -= ny*shift;
    b.x += nx*shift;
    b.y += ny*shift;
    const speed=nx*ux+ny*uy;
    if (speed < .001) return;
    const j = speed*(.975-Math.min(.02,speed*.000006));
    // Friction between the balls: throw across the line of centres, plus a
    // little spin passed on by top or back spin rubbing on the object ball.
    const side = -ny*ux+nx*uy+a.wz+b.wz;
    const rise = -((a.rx+b.rx)*nx+(a.ry+b.ry)*ny);
    const rub = Math.sqrt(side*side+rise*rise);
    const grab = rub>1e-6 ? Math.min(friction(rub)*j,rub/7)/rub : 0;
    const throwImpulse = side*grab, climb = 2.5*rise*grab;
    const ix=nx*j-ny*throwImpulse, iy=ny*j+nx*throwImpulse;
    meet(a,b,rep,lag);
    a.vx-=ix; a.vy-=iy;
    b.vx+=ix; b.vy+=iy;
    a.rx+=climb*nx; a.ry+=climb*ny;
    b.rx+=climb*nx; b.ry+=climb*ny;
    a.wz-=2.5*throwImpulse;
    b.wz-=2.5*throwImpulse;
    a.x-=ix*lag; a.y-=iy*lag;
    b.x+=ix*lag; b.y+=iy*lag;
    if (notify && speed>15) notify('ball',speed,b);
  }

  function tick(balls,rep,notify) {
    let maxSpeed2=0;
    for (const b of balls) if (!b.out) maxSpeed2=Math.max(maxSpeed2,b.vx*b.vx+b.vy*b.vy+b.vz*b.vz);
    const count = Math.max(1,Math.ceil(DT*Math.sqrt(maxSpeed2)/2.5));
    const dt=DT/count;
    let active=false;
    for (let t=0;t<count;t++) {
      rep.elapsed+=dt;
      for (const b of balls) {
        if (b.out || !(b.vx || b.vy || b.rx || b.ry || b.vz)) continue;
        if (b.vz || b.z > 0) fly(b,dt,rep,notify); else integrate(b,dt,rep.spinStep);
        // Object balls that have come back to the head string, for the rule of the break.
        if (b.x <= 250+r && b.id !== rep.cueId && !rep.home.includes(b.id)) rep.home.push(b.id);
        boundaries(b,rep,notify);
      }
      for (let i=0;i<balls.length;i++) {
        const a=balls[i];
        if (a.out || !(a.vx || a.vy || a.vz)) continue;
        for (let k=0;k<balls.length;k++) {
          const b=balls[k];
          if (k===i || b.out || (k<i && (b.vx || b.vy || b.vz))) continue;
          contact(a,b,dt,rep,notify);
        }
      }
    }
    for (const b of balls) {
      if (b.out) continue;
      if (!b.vz && b.vx*b.vx+b.vy*b.vy+b.rx*b.rx+b.ry*b.ry < 2.25) {
        b.vx=b.vy=b.rx=b.ry=0;
      } else active=true;
    }
    return active;
  }

  // The solver stays at 200 Hz. Rendering at 60, 90 or 120 Hz directly
  // from its last tick alternates between e.g. three and four steps per
  // frame. Keep the previous tick for live shots only. Displaying one
  // tick (5 ms) behind the solver avoids extrapolating past a contact.
  // Buffers are per shot, never part of a save, report or prediction.
  const frames = new WeakMap();
  const identity = [0,0,0,1];
  const drawFields = ['x','y','z','vx','vy','rx','ry','wz','rollX','rollY','twist'];
  function cloneForDraw(b) {
    return {...b,rotation3d:(b.rotation3d || identity).slice()};
  }
  function capture(previous,balls) {
    for (let i=0;i<balls.length;i++) {
      const b=balls[i], p=previous[i], q=b.rotation3d || identity;
      for (let j=0;j<drawFields.length;j++) {
        const key=drawFields[j];
        p[key]=b[key];
      }
      for (let j=0;j<4;j++) p.rotation3d[j]=q[j];
    }
  }
  function blendSpin(out,a,b,t) {
    // Shortest arc on the unit sphere. q and -q encode the same attitude.
    const dot=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];
    let u=1-t,v=t;
    if (Math.abs(dot)<.9995) {
      const angle=Math.acos(Math.abs(dot)),inv=1/Math.sin(angle);
      u=Math.sin(u*angle)*inv;
      v=Math.sin(v*angle)*inv;
    }
    if (dot<0) v=-v;
    let norm=0;
    for (let j=0;j<4;j++) {
      out[j]=u*a[j]+v*b[j];
      norm+=out[j]*out[j];
    }
    const k=1/Math.sqrt(norm);
    for (let j=0;j<4;j++) out[j]*=k;
  }
  function visualBalls(balls,rep) {
    const frame=rep && frames.get(rep);
    if (!frame?.display || frame.source!==balls) return balls;
    const alpha=clamp(rep.remainder/DT,0,1);
    for (let i=0;i<balls.length;i++) {
      const a=frame.previous[i], b=balls[i], dst=frame.display[i];
      // A pocket event is discrete. Never bring back a ball after it fell.
      dst.out=b.out;
      const t=b.out ? 1 : alpha;
      for (let j=0;j<drawFields.length;j++) {
        const key=drawFields[j];
        dst[key]=a[key]+t*(b[key]-a[key]);
      }
      blendSpin(dst.rotation3d,a.rotation3d,b.rotation3d || identity,t);
    }
    return frame.display;
  }
  function step(balls,seconds,rep,notify) {
    let frame=frames.get(rep);
    if (!frame || frame.source!==balls) {
      const bodies=balls.map(body), seen=rep.spinStep || rep.visual===true;
      frame={source:balls,bodies,previous:seen ? bodies.map(cloneForDraw) : null,display:seen ? bodies.map(cloneForDraw) : null};
      frames.set(rep,frame);
    }
    const {bodies}=frame;
    let moving=true;
    rep.remainder+=Math.max(0,seconds);
    while (rep.remainder >= DT-1e-12) {
      rep.remainder-=DT;
      // Only the final pair of ticks can be seen in this frame.
      if (frame.previous && rep.remainder<DT-1e-12) capture(frame.previous,bodies);
      if (!tick(bodies,rep,notify)) {
        frames.delete(rep);
        rep.remainder=0;
        moving=false;
        break;
      }
    }
    for (let i=0;i<balls.length;i++) store(balls[i],bodies[i]);
    return moving;
  }

  // reach: how far past the first contact the caller will draw the paths.
  /* The same shot for the computer's thinking: while no ball is near another one,
     a cushion or a pocket, all of them move on in one long exact stride; contacts
     go through the ordinary tick. Ends within a millimetre or two of step() in
     about a tenth of the time. until(balls, report) may stop it early. */
  function run(balls,rep,until=null) {
    const bodies=balls.map(body), reach=r+3.01, near=diameter+.02;
    for (let guard=0;guard<9000;guard++) {
      if (until && until(bodies,rep)) break;
      let dt=.4, moving=false;
      for (let i=0;i<bodies.length && dt>0;i++) {
        const a=bodies[i];
        if (a.out || !(a.vx || a.vy || a.rx || a.ry || a.vz)) continue;
        moving=true;
        if (a.vz || a.z>0) {dt=0; break;}
        const v=Math.sqrt(a.vx*a.vx+a.vy*a.vy), sx=a.vx-a.rx, sy=a.vy-a.ry, slip=Math.sqrt(sx*sx+sy*sy);
        const slides=slip>.0032, top=slides ? v+slip*2/7 : v;
        dt=Math.min(dt,slides ? slip/(3.5*slide) : .5*v/(roll+AIR*v*v));
        const l=a.x-reach, q=W-reach-a.x, t=a.y-reach, b=H-reach-a.y;
        if (l<=0 || q<=0 || t<=0 || b<=0) {dt=0; break;}
        if (slides) dt=Math.min(dt,Math.min(l,q,t,b)/top);
        else {
          if (a.vx>0) dt=Math.min(dt,q/a.vx); else if (a.vx<0) dt=Math.min(dt,-l/a.vx);
          if (a.vy>0) dt=Math.min(dt,b/a.vy); else if (a.vy<0) dt=Math.min(dt,-t/a.vy);
        }
        for (let k=0;k<bodies.length;k++) {
          const o=bodies[k];
          if (o===a || o.out) continue;
          const dx=o.x-a.x, dy=o.y-a.y, d2=dx*dx+dy*dy;
          if (slides || o.vx || o.vy || o.rx || o.ry) {
            const w=Math.sqrt(o.vx*o.vx+o.vy*o.vy)+Math.sqrt(sq(o.vx-o.rx)+sq(o.vy-o.ry))*2/7, gap=Math.sqrt(d2)-near;
            if (gap>=dt*(top+w)) continue;
            // Two rolling balls that part need no care.
            const ux=a.vx-o.vx, uy=a.vy-o.vy, close=(dx*ux+dy*uy)/Math.sqrt(d2);
            if (!slides && Math.abs(o.vx-o.rx)+Math.abs(o.vy-o.ry)<.004) {
              if (close<=0) continue;
              const u2=ux*ux+uy*uy, miss=d2-close*close*d2/u2;
              // Passing at a distance: look again when they are side by side.
              if (miss>sq(near+3)) {dt=Math.min(dt,Math.max(gap/(top+w),.5*close*Math.sqrt(d2)/u2)); continue;}
            }
            dt=Math.max(0,gap/(top+w));
          } else if (v>0) {
            const along=(dx*a.vx+dy*a.vy)/v, side2=d2-along*along;
            if (along>0 && side2<near*near) dt=Math.min(dt,Math.max(0,(along-Math.sqrt(near*near-side2))/v));
          }
        }
      }
      if (!moving) break;
      if (dt<2.5*DT) {tick(bodies,rep); continue;}
      rep.elapsed+=dt;
      for (const b of bodies) {
        if (b.out || !(b.vx || b.vy || b.rx || b.ry)) continue;
        integrate(b,dt,null);
        if (b.vx*b.vx+b.vy*b.vy+b.rx*b.rx+b.ry*b.ry < 2.25) b.vx=b.vy=b.rx=b.ry=0;
      }
    }
    for (let i=0;i<balls.length;i++) store(balls[i],bodies[i]);
    return rep;
  }
  function predict(balls,cueId,angle,power,sx=0,sy=0,kind='play',reach=Infinity,club=null,el=0) {
    const rack=balls.filter(b=>!b.out).map(({id,x,y})=>body({id,x,y}));
    const cue=rack.find(b=>b.id===cueId);
    const out={ghost:null,targetId:null,cue:[],object:[],land:null};
    const run=new Map([[out.cue,0],[out.object,0]]);
    if (!cue) return out;
    const rep=shoot(rack,cueId,angle,power,sx,sy,kind,club,0,el);
    let target=null, cueDone=false, objDone=false, cueRails=0, objRails=0;
    function point(path,b,lag=0,force=false) {
      const x=b.x-lag*b.vx, y=b.y-lag*b.vy;
      const last=path[path.length-1];
      if (last && sq(x-last.x)+sq(y-last.y) < (force ? .0001 : b.z>0 ? 144 : 28*28)) return last;
      const p={x,y,z:b.z||0};
      if (last && target) run.set(path,run.get(path)+Math.hypot(x-last.x,y-last.y));
      path.push(p);
      return p;
    }
    point(out.cue,cue);
    rep.trace=(kind,b,lag=0,other)=>{
      if (kind==='first') {
        target=other;
        out.targetId=target.id;
        out.ghost=point(out.cue,cue,lag,true);
        point(out.object,target,lag,true);
        cueRails=0;
        return;
      }
      if (kind==='bed') {
        // Where a jumping cue ball comes down for the first time.
        if (b===cue && !out.land) {
          out.land={x:b.x,y:b.y};
          if (!cueDone) point(out.cue,b,0,true);
        }
        return;
      }
      if (b===cue && !cueDone) {
        point(out.cue,b,lag,true);
        if (kind==='rail' && ++cueRails < (target ? 2 : 4)) return;
        cueDone=true;
      } else if (b===target && !objDone) {
        point(out.object,b,lag,true);
        if (kind==='rail' && ++objRails<2) return;
        objDone=true;
      }
    };
    for (let i=0;i<3000;i++) {
      const moving=tick(rack,rep);
      if (!cueDone) point(out.cue,cue);
      if (target && !objDone) point(out.object,target);
      if (target && run.get(out.cue)>reach) cueDone=true;
      if (target && run.get(out.object)>reach) objDone=true;
      if (!moving || (cueDone || !(cue.vx || cue.vy || cue.rx || cue.ry)) &&
          (!target || objDone || !(target.vx || target.vy || target.rx || target.ry))) break;
    }
    if (!cueDone) point(out.cue,cue,0,true);
    if (target && !objDone) point(out.object,target,0,true);
    return out;
  }
  // How the tip slides off the ball. An offset up to 1 keeps all of the tip on the
  // white field of a training ball, where it holds. On the red rim (up to 1.5) the
  // ball leaves the line of the cue to the other side, slower and with less spin.
  // Too low, and it digs in under the ball and scoops it off the cloth; too high,
  // and it skids over the top, so hardly any of the blow goes into the ball.
  // luck (-1..1) picks the side for a blow straight above or below the centre.
  // hold: how much of that a cue still suffers; a slim light shaft pushes less.
  function slip(sx,sy,luck=0,hold=1) {
    const s=Math.hypot(sx,sy), over=clamp((s-1)/.5,0,1);
    if (over<1e-6) return {over:0,angle:0,power:1,spin:1,lift:0,low:0,high:0};
    const side=sx/s, low=pow15(Math.max(0,-sy/s)), high=pow15(Math.max(0,sy/s)), bad=over*hold;
    return {over, angle:over*hold*(-8*side+6*luck*(1-Math.abs(side)))*Math.PI/180, power:1-bad*(.35+.3*high), spin:1-bad*(.5+.3*high),
      lift:(.055+.155*over)*Math.min(1,over*6)*low*(.55+.45*hold), low, high};
  }
  const api=globalThis.Physics={configure,shoot,step,run,predict,visualBalls,throwAngle,slip,speed:p=>1800*p*(1+p)};
  configure();
});

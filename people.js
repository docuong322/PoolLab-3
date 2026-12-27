/* People at the table. Shape, bones and pictures of each person were made by
   tools/people; this file gives them a body that moves: they walk around the table,
   bend down, make a bridge, swing the cue and wait for their turn.
   World: x and z on the cloth, y up, the floor at -300. One unit is 2.54 mm. */
(() => {
  'use strict';
  const {clamp, mix, smooth, rate, wrap} = Ease, PI = Math.PI, HALF = PI / 2, FLOOR = -300;
  const files = {}, waiting = {};
  const load = name => files[name] ? Promise.resolve(files[name]) : new Promise((done, fail) => {
    if (waiting[name]) { waiting[name].push(done); return; }
    waiting[name] = [done];
    const s = document.createElement('script');
    s.src = 'people/' + name + '.js'; s.onload = () => s.remove();
    s.onerror = () => { delete waiting[name]; fail(new Error('person ' + name)); };
    document.head.append(s);
  });
  globalThis.People = {give(name, data) { files[name] = data; for (const f of waiting[name] || []) f(data); delete waiting[name]; }, load};
  const {bytes, picture} = Load;

  const vertex = `
    attribute vec4 tint, bi, bw; attribute vec4 dir; attribute vec3 lid;
    uniform vec4 bones[81]; uniform float unit, blink;
    #ifdef SHADE
      uniform vec4 from; uniform float ground; varying float above;
    #endif
    varying vec3 rest, restN, n, p, col; varying vec2 at; varying float code, open;
    void main(){
      // lid: the way a point goes when the eye shuts.
      vec4 a = vec4(position/unit+lid*(127./16.)*blink,1.), r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.);
      for (int i = 0; i < 4; i++) { int b = int(bi[i]+.5)*3; r0 += bones[b]*bw[i]; r1 += bones[b+1]*bw[i]; r2 += bones[b+2]*bw[i]; }
      rest = a.xyz; restN = dir.xyz; col = pow(tint.rgb,vec3(2.2)); code = tint.a*255.; open = dir.w; at = uv;
      p = vec3(dot(r0,a),dot(r1,a),dot(r2,a));
      n = vec3(dot(r0.xyz,dir.xyz),dot(r1.xyz,dir.xyz),dot(r2.xyz,dir.xyz));
      #ifdef SHADE
        // The figure pressed flat on the cloth, as one lamp sees it. What is lower than
        // the cloth, legs above all, stands in the shade of the table and throws none.
        above = p.y;
        float k = (from.y-ground)/max(24.,from.y-p.y);
        p = vec3(from.x+(p.x-from.x)*k, ground, from.z+(p.z-from.z)*k);
      #endif
      gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
    }`;
  const fragment = `
    precision highp sampler3D; uniform sampler3D dust; uniform sampler2D art, mug, lock, probe; uniform vec3 skin, shoe0, shoe1, neckband, cloth, iris; uniform vec4 lamp; uniform vec2 lampY; uniform float range, power, sky, veil, inked, glance;
    varying vec3 rest, restN, n, p, col; varying vec2 at; varying float code, open;
    vec3 film(vec3 c){ c = mix(vec3(dot(c,vec3(.25,.6,.15))),c,.92); return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.); }
    vec3 around(vec3 d, float blur){ vec2 q = vec2(atan(d.z,d.x)*.15915494+.5, acos(clamp(d.y,-1.,1.))*.31830989); vec3 m = textureLod(probe,q,blur).rgb*range; return m*m; }
    // Smooth noise out of a small block of random numbers: one look instead of eight sums.
    float grain(vec3 x){ vec3 i = floor(x), f = fract(x); return textureLod(dust,(i+f*f*(3.-2.*f)+.5)*.03125,0.).r; }
    void main(){
      // Somebody right in front of the eyes thins out instead of blocking the view.
      if (veil > 0. && fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))) < veil) discard;
      vec3 N = normalize(n), V = normalize(cameraPosition-p);
      int c = int(floor(code+.5)); vec3 hue = col; float hem = 1.; bool mitt = c == 13;
      // The left hand in its glove: col.r says how far a point is from where the glove ends.
      if (mitt) { hem = 1.-.45*smoothstep(.09,.0,abs(col.r-.5)); c = col.r > .5 ? 1 : 0; hue = c == 1 ? vec3(1.) : vec3(.021,.022,.027); }
      if (dot(N,V) < 0. && !gl_FrontFacing && c < 10) N = -N;
      float cover = 1., lock1 = 1.;
      vec3 a = hue; float gloss = .02, tight = 12., flesh = 0., soft = .10, sheen = .0;
      if (c == 1) {
        a = skin*hue*hem; flesh = 1.;
        // Sleeves of ink, for those who wear them.
        if (inked > 0. && abs(rest.x) > 84.) {
          vec3 w = rest*.14; w += 1.1*sin(w.yzx*1.7)+.5*sin(w.zxy*3.1);
          float s = sin(w.x*1.3)*sin(w.y*1.6+w.z), t = sin(w.z*2.1+s*3.);
          a = mix(a,vec3(.014,.019,.026),inked*(1.-smoothstep(236.,246.,abs(rest.x)))*clamp(1.-smoothstep(.05,.16,abs(s))+.75*smoothstep(.25,.65,t),0.,1.)*.86);
        }
      }
      else if (mitt) { sheen = .55; soft = .24; gloss = .05; tight = 16.; }
      else if (c == 2) { a = texture2D(mug,at).rgb; flesh = 1.; }
      #ifdef STRANDS
      else if (c >= 10) {
        // Locks, brows and lashes: thin sheets with gaps. Far away the gaps would eat
        // the hair up, so the picture is taken for denser there.
        vec4 q = c == 10 ? texture2D(lock,at) : vec4(texture2D(mug,at).r);
        vec2 s = at*vec2(textureSize(lock,0)); float lod = max(0.,.5*log2(max(dot(dFdx(s),dFdx(s)),dot(dFdy(s),dFdy(s)))));
        if (c == 10) { q.a *= 1.+lod*.28; a = col*(.22+2.5*q.r); lock1 = .12+2.*q.r*sqrt(q.r); cover = clamp((q.a-.42)/max(fwidth(q.a),.08)+.5,0.,1.); }
        else if (c == 11) { cover = clamp(q.a*1.25,0.,1.); a = col; gloss = 0.; }
        else { cover = 1.; a = vec3(0.); gloss = .9; tight = 160.; }
        if (cover < .06) discard;
      }
      #endif
      else if (c == 3 || c == 4) {
        float back = step(restN.z,0.);
        vec2 q = c == 3 ? vec2((clamp(rest.x,-174.,174.)+176.)/352.,(600.-rest.y)/275.*.510204) : vec2((rest.x+76.)/152.,.510204+(424.-rest.y)/414.*.489796);
        vec2 u = vec2(clamp(q.x,.002,.998)*.5+back*.5,q.y);
        a = textureGrad(art,u,vec2(dFdx(q.x)*.5,dFdx(q.y)),vec2(dFdy(q.x)*.5,dFdy(q.y))).rgb;
        sheen = c == 3 ? .35 : .2; soft = .22;
        if (c == 4 && rest.y > 399. && rest.y < 416.5 && a.r < .05) { gloss = .12; tight = 40.; }
      } else if (c == 5) {
        float turn = atan(rest.x,rest.z+8.), wave = sin(rest.y*.16+turn*3.)*1.4, tiny = 1.-smoothstep(.10,.45,fwidth(rest.x)+fwidth(rest.z));
        float w = .5+.22*sin(turn*34.+wave)+.28*tiny*sin(turn*121.+wave*2.6+sin(rest.y*.31));
        a = col*(.55+.75*w);
      } else if (c == 6) {
        // The ball of the eye: iris with its rays, a dark edge, shade under the upper lid.
        vec2 e = at*8.; float high = e.y; e.y += glance; float d = length(e), ray = .5+.5*sin(atan(e.y,e.x)*23.+sin(atan(e.y,e.x)*7.)*2.), small = 1.-smoothstep(.12,.5,fwidth(e.x)+fwidth(e.y));
        a = mix(vec3(.70,.655,.62)*(1.-.22*smoothstep(3.,5.,abs(e.x)))*vec3(1.,1.-.05*smoothstep(2.6,5.,abs(e.x)),1.-.07*smoothstep(2.6,5.,abs(e.x))),iris*(.65+1.05*smoothstep(1.,2.1,d)+.6*small*(ray-.5))*(1.-.75*smoothstep(2.05,2.5,d)),smoothstep(2.62,2.40,d)); a *= mix(1.,.04,smoothstep(1.12,.95,d)); a *= 1.-.5*smoothstep(.6,3.2,high); gloss = .75; tight = 420.;
      } else if (c == 7) { gloss = .30; tight = 70.; }
      else if (c == 8) { a = neckband; sheen = .3; soft = .2; }
      else if (c == 9) { a = shoe0*col.g+shoe1*col.b; gloss = .10; tight = 34.; }
      // Threads close by, pores on the skin.
      float near = 1.-smoothstep(180.,520.,distance(cameraPosition,p));
      if (c == 3 || c == 4 || c == 8 || c == 0) a *= 1.+near*(1.-smoothstep(.08,.30,fwidth(rest.x)+fwidth(rest.y)))*.10*sin(rest.x*9.)*sin(rest.y*9.);
      float wet = 1.;
      if (flesh > .5) {
        // Skin is never even: patches of more and less blood, and close by pores and fine
        // lines that catch the light. The lines come from the picture of the face itself.
        float size = fwidth(rest.x)+fwidth(rest.y)+fwidth(rest.z), fine = 1.-smoothstep(.35,1.6,size);
        float patchy = grain(rest*.085)*.65+grain(rest*.21+7.)*.35-.5;
        a *= vec3(1.+.05*patchy,1.-.10*patchy,1.-.13*patchy);
        if (fine > .01) {
          float h = (grain(rest*2.3)*.55+grain(rest*4.7+3.)*.45)*.13;
          if (c == 2) h += dot(a,vec3(.5))*1.5;
          vec3 px = dFdx(p), py = dFdy(p), r1 = cross(py,N), r2 = cross(N,px); float det = dot(px,r1);
          vec3 slope = sign(det)*(dFdx(h)*r1+dFdy(h)*r2); float steepest = abs(det)*.55; slope *= min(1.,steepest/max(length(slope),1e-6));
          N = normalize(abs(det)*N-slope*fine);
        }
        // Forehead, nose and cheekbones shine a little more than the rest.
        if (c == 2) { vec2 f = vec2(abs(rest.x),rest.y-633.); wet = .75+.9*(1.-smoothstep(3.,13.,f.x))*smoothstep(-24.,-8.,f.y)+.5*exp(-dot(f-vec2(17.,-10.),f-vec2(17.,-10.))*.012); }
      }
      if (c == 3 || c == 4) {
        // Folds of the cloth: long soft waves, more of them where it hangs loose.
        vec3 w = rest*(c == 3 ? vec3(.060,.034,.060) : vec3(.075,.020,.075)); float h = (grain(w)*.62+grain(w*2.3+5.)*.27+grain(w*5.1+9.)*.11)*(c == 3 ? 5.4 : 4.2);
        vec3 px = dFdx(p), py = dFdy(p), r1 = cross(py,N), r2 = cross(N,px); float det = dot(px,r1); vec3 slope = sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
        slope *= min(1.,abs(det)*.6/max(length(slope),1e-6)); N = normalize(abs(det)*N-slope*(1.-smoothstep(.8,3.,fwidth(rest.x)+fwidth(rest.y))));
      }
      // The three lamps above the table; the table keeps their light from the legs.
      vec3 key = vec3(0.), shine = vec3(0.);
      float ao = open*open*.35+open*.65;
      for (int i = -1; i < 2; i++) {
        vec3 L = vec3(lamp.x+float(i)*lampY.y-p.x, lampY.x+30.-p.y, lamp.y-p.z); float d2 = dot(L,L); vec3 l = L/sqrt(d2);
        float k = max(0.,(dot(N,l)+soft*(1.-.4*flesh)+flesh*.06)/(1.+soft*(1.-.4*flesh)+flesh*.06)), fall = lampY.x*lampY.x/(d2+14000.);
        vec2 q = p.xz-vec2(500.,250.), g = -q+vec2(float(i)*lampY.y,0.), o = (abs(q)-vec2(549.,299.))/max(abs(g),vec2(1.));
        float t = max(max(o.x,o.y),0.), high = p.y+L.y*t; // height of the ray where it crosses the edge of the table
        float free = mix(1.,smoothstep(-14.,30.,high),step(.001,t));
        // Only light from below the shade gets out: standing heads are in half shadow.
        free *= .30+.70*smoothstep(-.10,.30,l.y);
        vec3 tone = mix(vec3(k),vec3(pow(k,.70),pow(k,1.04),pow(k,1.30)),flesh*.95);
        key += tone*fall*free;
        vec3 H = normalize(l+V); float s = pow(max(dot(N,H),0.),tight);
        shine += s*fall*free*(gloss+flesh*.035*wet)*(k > 0. ? 1. : 0.);
        if (flesh > .5) { float g2 = max(dot(N,H),0.), rim2 = .35+.65*pow(1.-max(dot(V,H),0.),4.)*8.; shine += wet*(.040*pow(g2,28.)+.055*pow(g2,95.))*rim2*fall*free*step(.001,k); }
        if (c == 5 || c == 10) { vec3 T = normalize(vec3(-N.y*.3,1.,.3)-N*dot(N,vec3(0.,1.,.3))); float h = dot(T,H); shine += (.10*pow(sqrt(max(0.,1.-h*h)),60.)+.03*pow(sqrt(max(0.,1.-h*h)),14.))*fall*free*k; }
      }
      vec3 fill = around(normalize(N*.8+vec3(0.,.12,0.)),5.)*sky;
      // Light the cloth throws back from below.
      vec2 off = max(abs(p.xz-vec2(500.,250.))-vec2(500.,250.),0.);
      fill += cloth*(.55*max(0.,-N.y*.75+.35))*exp(-dot(off,off)/16000.)*smoothstep(-20.,30.,p.y)*exp(-max(p.y,0.)/240.)*power;
      float rim = pow(1.-max(dot(N,V),0.),3.);
      vec3 light = key*power*.80*(.45+.55*ao)+fill*ao;
      // Close under the lamps a face keeps its modelling instead of burning out.
      if (flesh > .5) light = mix(light,light*vec3(.92,.98,1.06),.35)*(.74+.26*smoothstep(.15,.9,ao));
      float most = max(light.r,max(light.g,light.b)), bright = flesh > .5 ? 1. : 0.; light /= 1.+max(0.,most-mix(.50,.40,bright))*mix(.95,1.55,bright);
      if (c == 10 || c == 11) light /= 1.+max(0.,most-.62)*.35;
      vec3 r = a*light + shine*power*ao + sheen*a*rim*(key*power+fill)*.8 + flesh*a*rim*fill*.6;
      if (c == 5) r = a*light*.85+shine*power*ao*(.25+.75*a.g/max(col.g,.001))*.07+a*rim*fill*.5;
      if (c == 10) r = a*light*.85+shine*power*ao*lock1*(.22+6.*col)*.85+a*rim*fill*.5;
      if (c == 12) { vec3 m = reflect(-V,N); r = around(m,2.)*sky*(.05+.95*pow(1.-max(dot(N,V),0.),5.))+shine*power; cover = clamp(dot(r,vec3(.5)),0.,.75); if (cover < .10) discard; r /= max(cover,.2); }
      if (c == 6) r += .5*pow(max(dot(N,normalize(V+vec3(0.,.55,0.))),0.),500.)*(key.g*power+fill.g); // a glint keeps the eye alive
      gl_FragColor = vec4(film(r),cover);
      #include <colorspace_fragment>
    }`;

  // ---- small algebra on plain arrays: columns are left, up, front of a part of the body
  const v3 = (x = 0, y = 0, z = 0) => [x, y, z], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const frame = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; // rows
  const turnBy = (m, a) => [m[0] * a[0] + m[1] * a[1] + m[2] * a[2], m[3] * a[0] + m[4] * a[1] + m[5] * a[2], m[6] * a[0] + m[7] * a[1] + m[8] * a[2]];
  const mul = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
  const flip = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const spin = (axis, w) => { const [x, y, z] = unit(axis), c = Math.cos(w), s = Math.sin(w), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
  // Half way (or any part of it) between two attitudes.
  const between = (a, b, t) => { const d = mul(b, flip(a)), c = clamp((d[0] + d[4] + d[8] - 1) / 2, -1, 1), w = Math.acos(c); if (w < 1e-4) return b; const ax = [d[7] - d[5], d[2] - d[6], d[3] - d[1]]; return mul(spin(len(ax) < 1e-5 ? [0, 1, 0] : ax, w * t), a); };
  const level = w => [Math.cos(w), 0, Math.sin(w)], UP = [0, 1, 0];
  // The trunk: heading, how upright (90 degrees is standing), and the left shoulder dipped.
  function trunk(yaw, el, roll) {
    const h = level(yaw), ce = Math.cos(el), se = Math.sin(el), up = [h[0] * ce, se, h[2] * ce], f0 = [h[0] * se, -ce, h[2] * se], l0 = cross(up, f0), c = Math.cos(roll), s = Math.sin(roll);
    const left = [l0[0] * c + f0[0] * s, l0[1] * c + f0[1] * s, l0[2] * c + f0[2] * s];
    return frame(left, up, cross(left, up));
  }
  function gaze(yaw, pitch, tilt = 0) {
    const h = level(yaw), c = Math.cos(pitch), s = Math.sin(pitch), f = [h[0] * c, -s, h[2] * c], u = [h[0] * s, c, h[2] * s];
    return tilt ? mul(spin(f, tilt), frame(cross(u, f), u, f)) : frame(cross(u, f), u, f);
  }

  /* Nobody is built like the next one. build changes a body before it is put on its bones:
     legs: how much longer (the trunk is that much shorter), sh: wider shoulders on each side,
     both in units of 2.54 mm; chest, waist, hips, arm, thigh: how thick. The head stays. */
  function shaped(body, build = {}) {
    const {legs = 0, sh = 0, chest = 1, waist = 1, hips = 1, arm = 1, thigh = 1} = build, J = Object.fromEntries(Object.entries(body.joints).map(([n, v]) => [n, v.slice()]));
    const up = y => y < 352 ? y < 32 ? 0 : legs * (y - 32) / 320 : legs * (1 - smooth(352, 520, y)), girth = y => y < 400 ? mix(hips, waist, smooth(362, 418, y)) : y < 480 ? mix(waist, chest, smooth(430, 492, y)) : mix(chest, 1, smooth(520, 562, y));
    const old = body.joints, of = n => /^(del|arm|elb|fore|hand|clav)/.test(n) ? 1 : /^(thigh|kne|shin|foot|hip[LR])/.test(n) ? 2 : 0, kind = body.bones.map(of);
    for (const n in J) { const s = n.endsWith('L') ? 1 : -1; if (/^(arm|fore|hand)/.test(n)) J[n][0] += s * sh; else if (!/^(clav|head|neck)/.test(n)) J[n][1] += up(J[n][1]); if (/^(thigh|shin|foot|toe)/.test(n)) J[n][0] += s * 33 * (hips - 1) * .5; }
    const lines = ['L', 'R'].map(s => ({arm: ['arm', 'fore', 'hand'].map(n => old[n + s]), leg: ['thigh', 'shin', 'foot'].map(n => old[n + s])}));
    // The nearest point on the bones of a limb, and how far down it lies.
    const near = (l, p) => { let best = 1e9, out = null; for (let i = 0; i < 2; i++) { const a = l[i], d = sub(l[i + 1], a), t = clamp(dot(sub(p, a), d) / dot(d, d), i ? 0 : -.4, 1), c = add(a, d, t), e = len(sub(p, c)); if (e < best) { best = e; out = [c, (i + t) / 2]; } } return out; };
    const warp = (p, n, bi, bw) => {
      for (let i = 0; i < p.length / 3; i++) {
        let v = [p[i * 3] / 40, p[i * 3 + 1] / 40, p[i * 3 + 2] / 40], a = 0, g = 0; for (let j = 0; j < 4; j++) { const w = bw[i * 4 + j] / 255; if (kind[bi[i * 4 + j]] === 1) a += w; else if (kind[bi[i * 4 + j]] === 2) g += w; }
        const s = v[0] < 0 ? -1 : 1, l = lines[s > 0 ? 0 : 1], y = v[1];
        if (a > .02 && arm !== 1) { const [c, t] = near(l.arm, v), f = 1 + (arm - 1) * a * smooth(-.15, .12, t) * (1 - smooth(.86, .98, t)); v = add(c, sub(v, c), f); }
        if (g > .02 && thigh !== 1) { const [c, t] = near(l.leg, v), f = 1 + (thigh - 1) * g * (1 - smooth(.62, .97, t)); v = [c[0] + (v[0] - c[0]) * f, v[1], c[2] + (v[2] - c[2]) * f]; }
        const f = mix(girth(y), 1, a), still = 1 - g * smooth(352, 300, y); v[0] *= 1 + (f - 1) * still; v[2] = -4 + (v[2] + 4) * (1 + (f - 1) * still); if (g) v[0] += s * 33 * (hips - 1) * .5 * g * smooth(352, 300, y);
        v[0] += s * sh * Math.max(a, smooth(26, 74, Math.abs(v[0])) * smooth(440, 520, y) * (1 - g)); v[1] += up(y) * (1 - a);
        for (let j = 0; j < 3; j++) p[i * 3 + j] = v[j] * 40;
      }
    };
    return {...body, joints: J, warp: legs || sh || [chest, waist, hips, arm, thigh].some(q => q !== 1) ? warp : null};
  }
  // How somebody likes to stand. turn: how far the chest is turned from the shot, el: how
  // high the back stays, up: the eyes above the cue, front and rear: where the feet go,
  // ahead and to the right of the hips, toe: how far the rear foot is turned out.
  const FORM = {turn: .5, el: .09, up: 58, front: [62, -26], rear: [-52, 6], toe: .72};

  // ---- the skeleton of one body, solved from where eyes, hands and feet should be
  function createBones(data, size, form) {
    const J = data.joints, k = size, B = Object.fromEntries(data.bones.map((n, i) => [n, i])), rows = new Float32Array(81 * 4), at = {}, R = {};
    const span = (a, b) => len(sub(J[a], J[b])) * k, off = (a, b) => sub(J[b], J[a]).map(v => v * k);
    const EYES = [0, 632.6, 30], L1 = span('armL', 'foreL'), L2 = span('foreL', 'handL'), T1 = span('thighL', 'shinL'), T2 = span('shinL', 'footL');
    const headEye = sub(EYES, J.head).map(v => v * k), neckHead = off('neck', 'head'), chestNeck = off('chest', 'neck'), spineChest = off('spine', 'chest'), hipsSpine = off('hips', 'spine');
    const rest = {}, Q = Math.PI * 27 / 180;
    for (const [q, s] of [['L', 1], ['R', -1]]) {
      const u = [s * Math.cos(Q), -Math.sin(Q), 0], v = [s * Math.sin(Q), Math.cos(Q), 0];
      rest['arm' + q] = flip(frame(u, unit(cross(u, [0, 0, 1])), cross(u, unit(cross(u, [0, 0, 1])))));
      rest['hand' + q] = flip(frame(u, v, [0, 0, 1])); // left hand: u, v, w right-handed; the right one is its mirror
      const t = unit(sub(J['shin' + q], J['thigh' + q])), c = unit(sub(J['foot' + q], J['shin' + q]));
      const x = unit(sub([1, 0, 0], t.map(e => e * t[0]))), y = unit(sub([1, 0, 0], c.map(e => e * c[0])));
      rest['thigh' + q] = flip(frame(t, x, cross(t, x))); rest['shin' + q] = flip(frame(c, y, cross(c, y)));
    }
    const set = (name, m, p, from = name) => {
      const i = B[name] * 12, j = J[from]; R[name] = m; at[name] = p;
      for (let r = 0; r < 3; r++) { const a = m[r * 3] * k, b = m[r * 3 + 1] * k, c = m[r * 3 + 2] * k; rows[i + r * 4] = a; rows[i + r * 4 + 1] = b; rows[i + r * 4 + 2] = c; rows[i + r * 4 + 3] = p[r] - a * j[0] - b * j[1] - c * j[2]; }
    };
    // Two bones from a to b with the joint pointing towards the pole.
    function reach(a, b, l1, l2, pole) {
      let d = sub(b, a), l = len(d); const most = (l1 + l2) * .9985, dir = unit(d);
      if (l > most) { const s = Math.min(1.07, l / most); l1 *= s; l2 *= s; l = Math.min(l, (l1 + l2) * .9985); }
      l = Math.max(l, Math.abs(l1 - l2) + 1);
      const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), side = unit(sub(pole, dir.map(v => v * dot(pole, dir))));
      const mid = add(add(a, dir, x), side, h);
      return {mid, end: add(a, dir, l), far: len(d) / most};
    }
    const trunkOf = q => { // attitudes and places from the eyes down to the hips
      const head = gaze(q.look, q.pitch, q.tilt || 0), chest = trunk(q.yaw, q.el, q.roll), hips = trunk(q.hipYaw ?? q.yaw, q.hipEl ?? mix(HALF, q.el, q.hip), q.hipRoll ?? q.roll * .3);
      const neck = between(chest, q.poise ? gaze(q.look, q.pitch - q.poise, q.tilt || 0) : head, q.crane ?? .45), spine = between(hips, chest, .55); let pHead = sub(q.eye, turnBy(head, headEye)), pNeck = sub(pHead, turnBy(neck, neckHead)), pChest = sub(pNeck, turnBy(chest, chestNeck)), pSpine = sub(pChest, turnBy(spine, spineChest)), pHips = sub(pSpine, turnBy(hips, hipsSpine));
      if (q.slip) { pSpine = add(pSpine, q.slip, .55); pHips = add(pHips, q.slip); } // hips pushed out sideways
      return {head, chest, hips, neck, spine, pHead, pNeck, pChest, pSpine, pHips};
    };
    const joint = (t, q) => add(t.pChest, turnBy(t.chest, sub(J['arm' + q], J.chest).map(v => v * k)));
    function solve(q) {
      const t = trunkOf(q);
      set('hips', t.hips, t.pHips); set('spine', t.spine, t.pSpine); set('chest', t.chest, t.pChest); set('neck', t.neck, t.pNeck); set('head', t.head, t.pHead);
      for (const s of ['L', 'R']) {
        const hand = q['hand' + s], base = add(t.pChest, turnBy(t.chest, sub(J['clav' + s], J.chest).map(v => v * k))), arm0 = turnBy(t.chest, sub(J['arm' + s], J['clav' + s]).map(v => v * k));
        // The collar bone follows the hand part of the way.
        const want = unit(sub(hand.at, add(base, arm0))), a0 = unit(arm0), turn = cross(a0, want), w = Math.acos(clamp(dot(a0, want), -1, 1));
        const clav = mul(spin(len(turn) < 1e-4 ? UP : turn, Math.min(.42, w * .20)), t.chest), S = add(base, mul3(clav, sub(J['arm' + s], J['clav' + s]).map(v => v * k)));
        set('clav' + s, clav, base);
        const e = reach(S, hand.at, L1, L2, hand.pole), u = unit(sub(e.mid, S)), f = unit(sub(e.end, e.mid));
        let n = cross(u, f); n = len(n) < .02 ? cross(u, hand.pole) : n; n = unit(sub(n, u.map(v => v * dot(n, u))));
        const n2 = unit(sub(n, f.map(v => v * dot(n, f)))), up = mul(frame(u, n, cross(u, n)), rest['arm' + s]), fo = mul(frame(f, n2, cross(f, n2)), rest['arm' + s]);
        set('arm' + s, up, S); set('fore' + s, fo, e.mid); set('del' + s, between(clav, up, .5), S, 'arm' + s); set('elb' + s, between(up, fo, .5), e.mid, 'fore' + s);
        set('hand' + s, mul(frame(hand.u, hand.v, hand.w), rest['hand' + s]), e.end);
        const foot = q['foot' + s], H = add(t.pHips, turnBy(t.hips, sub(J['thigh' + s], J.hips).map(v => v * k))), ahead = level(foot.yaw);
        // Too far for a flat foot: the heel comes up, then the whole foot.
        let ankle = [foot.x, FLOOR + 32 * k + (foot.y || 0), foot.z], pitch = foot.pitch || 0; const far = len(sub(ankle, H)), leg = (T1 + T2) * .997;
        if (far > leg && !(foot.free > .5)) { const up2 = Math.min(26 * k, far - leg); pitch = Math.max(pitch, up2 / (44 * k)); ankle = add(ankle, [ahead[0] * up2 * .35, up2, ahead[2] * up2 * .35]); if (len(sub(ankle, H)) > leg) ankle = add(H, unit(sub(ankle, H)), leg); }
        const free = foot.free || 0, knee = free ? unit(lerp3(add(ahead, [0, .15, 0]), foot.pole, free)) : add(ahead, [0, .15, 0]), g = reach(H, ankle, T1, T2, knee), tu = unit(sub(g.mid, H)), tf = unit(sub(g.end, g.mid)); let m = free ? lerp3(cross(ahead, UP).map(v => -v), foot.side, free) : cross(ahead, UP).map(v => -v); m = unit(sub(m, tu.map(v => v * dot(m, tu))));
        const m2 = unit(sub(m, tf.map(v => v * dot(m, tf)))), th = mul(frame(tu, m, cross(tu, m)), rest['thigh' + s]), sh = mul(frame(tf, m2, cross(tf, m2)), rest['shin' + s]);
        set('thigh' + s, th, H); set('shin' + s, sh, g.mid); set('hip' + s, between(t.hips, th, .5), H, 'thigh' + s); set('kne' + s, between(th, sh, .5), g.mid, 'shin' + s);
        // Off the floor the foot hangs from the shin with the toes stretched.
        let sole = gaze(foot.yaw, pitch);
        if (free) { const toe = unit(add(cross(tf, m2).map(v => v * Math.cos(.62)), tf, Math.sin(.62))), side = m2, up3 = cross(toe, side); sole = between(sole, frame(side, up3, toe), free); }
        set('foot' + s, sole, g.end);
      }
      return rows;
    }
    const mul3 = turnBy;
    const hip = (t, q) => add(t.pHips, turnBy(t.hips, sub(J['thigh' + q], J.hips).map(v => v * k)));
    return {form: {...FORM, ...form}, rows, solve, trunkOf, joint, hip, reach, at, R, k, L1, L2, T1, T2, leg: T1 + T2, tall: 632.6 * k};
  }

  // ---- where and how to stand for a shot
  const OUT = 49; // outer edge of the rails, measured from the cushions
  const outside = (x, z, m) => Math.max(-m - x, x - 1000 - m, -m - z, z - 500 - m); // > 0: beyond the edge
  function pushOut(x, z, m) {
    const d = [x + m, 1000 + m - x, z + m, 500 + m - z], i = d.indexOf(Math.min(...d));
    if (d[i] <= 0) return [x, z];
    return i === 0 ? [-m, z] : i === 1 ? [1000 + m, z] : i === 2 ? [x, -m] : [x, 500 + m];
  }
  /* How players stand, measured on photos of good ones: the trunk hinges at the hips
     until the back is nearly flat, chin low over the cue, the upper arm level and the
     forearm hanging square to the cue. The rear leg is straight, the foot turned out and
     close to the line of the shot; the other foot is a step ahead with a soft knee.
     Far balls: hips against the rail first, then one leg leaves the floor, then the thigh
     rests on the rail and the player sits on it. One foot always stays on the floor.
     The search pauses again and again, so that it can be spread over several pictures. */
  const TOP = 21; // the wood of the rail
  // How deep a part of a leg, r thick, is in the table.
  const deep = (x, y, z, r) => { const o = outside(x, z, OUT); return o >= r || y >= TOP + r ? 0 : y < -110 && o > -20 ? 0 : Math.min(r - o, TOP + r - y); };
  function* seek(body, line) {
    // line: angle, ball, tip, dir (tip to butt), long (length of the cue), back (bridge behind the ball), high (cue above the bridge)
    const {angle, ball, dir, tip} = line, F = body.form, k = body.k, h = level(angle), right = [-h[2], 0, h[0]], flat = Math.hypot(dir[0], dir[2]), rise = dir[1] / flat, steep = smooth(.2, .6, rise);
    const above = d => tip[1] + rise * (d - Math.hypot(ball[0] - tip[0], ball[2] - tip[2])); // height of the cue d behind the ball
    const place = (d, side, up) => [ball[0] - h[0] * d + right[0] * side, above(d) + up, ball[2] - h[2] * d + right[2] * side];
    const girth = Math.max(0, (body.belly || 52) - 52) * k, ground = FLOOR + 32 * k, hold = Math.min(line.long - 62, line.back + 330 * k), arms = body.L1 + body.L2;
    const beside = p => { const d = sub(p, tip), t = clamp(dot(d, dir), 0, line.long); return len(sub(d, dir.map(v => v * t))); }; // from the cue
    const attitude = (rest, d, el, turn, up, side) => rest ? {eye: place(d, side, up * k), look: angle, pitch: mix(.30, .55, steep), yaw: angle + turn, el, roll: .18 * (1 - .4 * steep), hip: .66, hipYaw: angle + turn * .9} :
      {eye: place(d, side, up * k), look: angle, pitch: mix(.24, .55, steep), crane: mix(.2, .4, steep), yaw: angle + turn, el, roll: .42 * (1 - .4 * steep), hip: mix(.84, .6, steep), hipYaw: angle + turn * .88, slip: right.map(v => -v * (8 * k + .7 * girth) * (1 - steep))};
    // classes: 0 clear of the table, 1 leaning on the rail, 2 sitting on it, 3 with the mechanical bridge
    const best = [null, null, null, null];
    const consider = (rest, d, el, turn, up = 0, side = 0, seat = null, choke = 0) => {
      const q = seat ? seat.q : attitude(rest, d, el, turn, up, side), t = body.trunkOf(q), p = t.pHips, L = body.joint(t, 'L'), Rj = body.joint(t, 'R'), g = rest ? line.long - 20 - choke : hold, grip = add(tip, dir, g), o = outside(p[0], p[2], OUT), c = t.pChest;
      let cost = seat ? .9 * (el - .30) ** 2 + .35 * ((up - 100) / 32) ** 2 : rest ? 1.1 * (turn - .6) ** 2 + 1.2 * (el - mix(.6, .95, steep)) ** 2 + 4.4 + Math.abs(side) * .004 + .3 * ((up - 150) / 50) ** 2 :
        (turn < F.turn ? 2.2 : .62) * (turn - F.turn) ** 2 + 2.6 * (el - mix(F.el, .95, steep)) ** 2 + .35 * ((up - F.up) / 26) ** 2;
      // Legs nearly straight: that settles how high the hips are.
      const drop = p[1] - 8 * k - ground, s = drop / body.leg, jl = body.hip(t, 'L'), jr = body.hip(t, 'R'), ol = outside(jl[0], jl[2], OUT), or = outside(jr[0], jr[2], OUT), least = Math.min(ol, or), most = Math.max(ol, or);
      const kind = rest ? 3 : seat ? 2 : least >= 22 * k + girth ? 0 : 1, tall = kind ? 1.05 : .985;
      cost += s < .94 ? (.94 - s) * 16 : s > tall ? (s - tall) * 26 : 0; if (!kind) cost += ((s - .965) / .04) ** 2 * .08;
      if (rest) { const free = o - 34 * k; cost += (free < 0 ? -free * .22 : 0) + choke * .006; }
      else if (seat) cost += .55 + .5 * (side / 44) ** 2;
      else if (kind) {
        // One hip has to stay outside, or no foot would reach the floor.
        const need = 14 * k; if (most < need) cost += (need - most) * .075; if (least < 4 * k) cost += (4 * k - least) * .05;
        const low = 38 * k + girth * .4 - Math.min(jl[1], jr[1]); if (low > 0) cost += low * .05;
        cost += .30 + .25 * smooth(22, 8, least / k); cost += .5 * (side / 60) ** 2;
      }
      // Chest and belly stay off cloth and wood, and beside the cue.
      const lie = (v, r) => { const e = outside(v[0], v[2], OUT); return e > r ? 0 : Math.max(0, (e > -52 ? TOP : 4) + r - v[1]); };
      cost += .05 * (lie(c, 38 * k) + lie(t.pSpine, 32 * k + girth * .8));
      const near = (v, r) => Math.max(0, r - beside(v)); if (!rest) cost += .035 * (near(c, 38 * k) + near(t.pSpine, 44 * k + girth) + near(p, 56 * k + girth));
      if (!rest) { const far = len(sub(place(line.back, 0, 0), L)) / (arms + 40 * k); const full = kind ? 1.02 : .97; cost += far > full ? (far - full) * 45 : far < .92 ? (.92 - far) * (kind ? 2.5 : 6) : 0; const aside = dot(sub(Rj, ball), right) / k; cost += .30 * (aside / (seat ? 70 : 45)) ** 2; }
      const fr = len(sub(add(grip, UP, 32 * k), Rj)) / arms; cost += fr > .96 ? (fr - .96) * 45 : fr < .34 ? (.34 - fr) * 8 : 0;
      if (!best[kind] || cost < best[kind].cost) best[kind] = {cost, q, t, rest, g, hips: p, choke, d, el, turn, up, side, kind, seat};
    };
    let n = 0; const ups = [50, 64, F.up > 72 ? F.up : 82], only = line.hold === 'rest';
    if (!only) for (const v of [130, 160, 190, 225, 265]) for (const el of [-.1, .06, .2, .36, .56, .85]) for (let turn = -.3; turn <= 1.75; turn += .25) for (const up of ups) { consider(false, line.back + v * k, el, turn, up); if (!(++n % 24)) yield; }
    if (!only && (!best[0] || best[0].cost > .6 || best[0].turn > .8)) {
      // Far balls: also with the head beside the line,
      for (const v of [130, 170, 215]) for (const el of [-.08, .12, .38]) for (let turn = -.4; turn <= 1.75; turn += .3) for (const up of [58, 84]) { consider(false, line.back + v * k, el, turn, up, -48 * k); if (!(++n % 24)) yield; }
      // and sitting on the rail to the left of the line, facing along it, the right thigh on the wood.
      for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { // the way into the table
        const along = [-nz, 0, nx].map(v => v * (h[2] * nx - h[0] * nz > 0 ? 1 : -1)), ahead = h[0] * along[0] + h[2] * along[2], wide = nz ? 1000 : 500; if (right[0] * nx + right[2] * nz < -.2 || ahead < .45) continue;
        for (const [inside, out] of [[14, .15], [0, .32]]) for (let s = 30; s <= wide - 30; s += 40) {
          const deepAt = inside * k - OUT, face = Math.atan2(along[2] - out * nz, along[0] - out * nx);
          const x = nz ? s : nx > 0 ? deepAt : 1000 - deepAt, z = nz ? (nz > 0 ? deepAt : 500 - deepAt) : s, back = (ball[0] - x) * h[0] + (ball[2] - z) * h[2], off = Math.abs((x - ball[0]) * right[0] + (z - ball[2]) * right[2]); if (back < line.back + 60 * k || back > line.back + 480 * k || off > 330 * k) continue;
          for (const el of [-.22, -.05, .12, .3, .5]) for (let turn = .1; turn <= 1.6; turn += .25) for (const tip2 of [.10, .45]) {
            const q = {eye: [0, 0, 0], look: angle, pitch: .26, crane: .22, yaw: angle + turn, el, roll: .30, hip: 1, hipYaw: face, hipEl: 1.0, hipRoll: tip2};
            q.eye = sub([x, TOP + 29 * k, z], body.trunkOf(q).pHips); const w = [q.eye[0] - ball[0], q.eye[2] - ball[2]], side = w[0] * right[0] + w[1] * right[2], d = -(w[0] * h[0] + w[1] * h[2]), up = q.eye[1] - above(d);
            if (!(++n % 24)) yield; if (Math.abs(side) > 90 * k || up < 58 * k || up > 170 * k || d < line.back + 100 * k) continue; consider(false, d, el, turn, up / k, side / k, {q});
          }
        }
      }
    }
    // Finer around the best of each class.
    for (const kind of [0, 1]) for (let f = 1; f > .2 && best[kind]; f *= .6) for (const [a, b, c, e, g] of [[1, 0, 0, 0], [-1, 0, 0, 0], [0, 1, 0, 0], [0, -1, 0, 0], [0, 0, 1, 0], [0, 0, -1, 0], [0, 0, 0, 1], [0, 0, 0, -1], [1, 0, 1, 0], [-1, 0, -1, 0], [0, 1, 0, -1], [0, -1, 0, 1], [0, 0, 0, 0, 1], [0, 0, 0, 0, -1]]) { const m = best[kind]; if (!kind && g) continue; consider(false, m.d + a * 16 * f * k, m.el + b * .08 * f, m.turn + c * .12 * f, m.up + e * 8 * f, m.side + (g || 0) * 16 * f * k); if (!(++n % 24)) yield; }
    if (Math.min(...best.map(b => b ? b.cost : 99)) > 3) for (const choke of [0, 110, 220]) for (const d of [-20, 50, -110]) for (const el of [.3, .55, .8]) for (let turn = -1.5; turn <= 1.8; turn += .3) for (const up of [110, 160]) for (const side of [0, -45, 45]) { consider(true, line.long - 20 - choke + d, el, turn, up, side, null, choke); if (!(++n % 24)) yield; }
    // Some would rather sit down than stretch, some the other way round.
    if (best[2]) best[2].cost = best[2].cost > 5 ? 99 : best[2].cost - 3.1 - 1.5 * ((ball[0] * 7 + ball[2] * 13) % 10) / 10;
    let win = null;
    for (const b of best) if (b && (!win || b.cost < win.cost + 1.6)) { yield; const l = yield* legs(body, b, h, right, ground, ball); b.cost += l.cost; b.footL = l.footL; b.footR = l.footR; b.style = l.style; if (!win || b.cost < win.cost) win = b; }
    // Hold the butt where the forearm hangs square to the cue.
    if (!win.rest) {
      const S = body.joint(win.t, 'R'), pole = [right[0] * .25 - h[0] * .75, 1, right[2] * .25 - h[2] * .75]; let least = 1e9;
      for (let g = line.back + 210 * k; g <= line.long - 48; g += 11) {
        const a = add(add(tip, dir, g), UP, 27 * k), e = body.reach(S, a, body.L1, body.L2, pole), fore = unit(sub(a, e.mid)), c = 3 * dot(fore, dir) ** 2 + (e.far > .97 ? (e.far - .97) * 30 : 0) + (e.far < .42 ? (.42 - e.far) * 4 : 0);
        if (c < least) { least = c; win.g = g; }
      }
    }
    const p = win.hips, mid = win.kind === 0 ? [(win.footL.x + win.footR.x) / 2, (win.footL.z + win.footR.z) / 2] : [p[0], p[2]];
    win.stand = pushOut(mid[0], mid[1], OUT + 46 * k); win.angle = angle; win.slow = win.seat ? 1.6 : win.kind === 1 ? 1.25 : 1;
    return win;
  }
  // Where the feet go for a trunk that has found its place.
  function* legs(body, b, h, right, ground, ball) {
    const k = body.k, t = b.t, frameOf = t.hips, left = [frameOf[0], frameOf[3], frameOf[6]], up = [frameOf[1], frameOf[4], frameOf[7]], front = [frameOf[2], frameOf[5], frameOf[8]], {T1, T2, leg} = body, angle = Math.atan2(h[2], h[0]);
    const H = {L: body.hip(t, 'L'), R: body.hip(t, 'R')}, parts = [[.4, 25], [.75, 21]], inside = (a, m, e) => { let c = 0; for (const [u, r] of parts) { const v = lerp3(a, m, u); c += deep(v[0], v[1], v[2], r * k); } const v = lerp3(m, e, .5); return c + deep(m[0], m[1], m[2], 18 * k) + deep(v[0], v[1], v[2], 15 * k) + deep(e[0], e[1], e[2], 14 * k); };
    // On the floor.
    const floor = {L: [], R: []}, F = body.form, yawOf = {L: angle - .06, R: angle + F.toe};
    for (const s of ['L', 'R']) {
      const a = H[s], ahead = level(yawOf[s]), [ta, tb, wa] = s === 'R' ? [...F.rear, 75] : [...F.front, 70];
      for (let i = -170; i <= 130; i += 20) for (let j = -110; j <= 110; j += 20) {
        let e = [a[0] + (h[0] * i + right[0] * j) * k, ground, a[2] + (h[2] * i + right[2] * j) * k]; const far = len(sub(e, a)), lift = Math.max(0, far - leg * .997); if (lift > 34 * k) continue;
        let c = .22 * ((i - ta) / wa) ** 2 + .30 * ((j - tb) / 45) ** 2 + (s === 'R' ? 7 : 3.4) * Math.max(0, (s === 'R' ? .988 : .97) - far / leg) + lift / k * .016;
        const g = body.reach(a, add(e, UP, lift), T1, T2, add(ahead, [0, .15, 0])); c += .05 * inside(a, g.mid, g.end); const o = outside(e[0], e[2], OUT); if (o < 2 * k) c += (2 * k - o) * .03;
        floor[s].push({c, x: e[0], z: e[2], i, j, s});
      }
      floor[s].sort((x, y) => x.c - y.c); yield;
    }
    const near = f => f.slice(0, 40); let best = null;
    const take = (cost, footL, footR, style) => { if (!best || cost < best.cost) best = {cost, footL, footR, style}; };
    for (const l of near(floor.L)) for (const r of near(floor.R)) {
      const dx = l.x - r.x, dz = l.z - r.z, gap = Math.hypot(dx, dz) / k, across = -(dx * right[0] + dz * right[2]) / k;
      take(l.c + r.c + (gap < 70 ? (70 - gap) * .02 : gap > 170 ? (gap - 170) * .012 : 0) + (across < 34 ? (34 - across) * .025 : 0) + (b.seat ? .5 : 0), {x: l.x, z: l.z, yaw: yawOf.L}, {x: r.x, z: r.z, yaw: yawOf.R}, 'floor');
    }
    // One of them in the air, or its thigh on the rail.
    if (b.kind === 1 || b.kind === 2) for (const [s, m] of [['L', 1], ['R', -1]]) {
      yield; const a = H[s], stay = floor[s === 'L' ? 'R' : 'L'][0]; if (!stay) continue; let low = null;
      const down = up.map(v => -v), stroke = v => { const d = sub(v, ball); return Math.abs(d[0] * right[0] + d[2] * right[2]) + Math.max(0, d[0] * h[0] + d[2] * h[2]); };
      const pose = (w, e, roll, bend) => {
        const z = level(w), td = [z[0] * Math.cos(e), Math.sin(e), z[2] * Math.cos(e)], open = Math.asin(clamp(dot(td, left) * m, -1, 1)), flex = Math.atan2(dot(td, front), -dot(td, up));
        if (open < -.62 || open > 1.0 || flex < -.38 || flex > 2.0) return;
        // The front of the thigh follows from the way the hip has turned.
        const ax = cross(down, td), turn = Math.acos(clamp(dot(down, td), -1, 1)), face = turnBy(spin(td, roll * m), turnBy(spin(len(ax) < 1e-4 ? left : ax, turn), front));
        const sd = unit(add(td.map(v => v * Math.cos(bend)), face, -Math.sin(bend))), mid = add(a, td, T1), end = add(mid, sd, T2), high = (end[1] - ground) / k; if (high < 14) return;
        const over = lerp3(a, mid, .55), lies = outside(over[0], over[2], OUT) < 0 && over[1] - TOP < 36 * k, foot = outside(end[0], end[2], OUT);
        // Stretched out behind like a dancer, or bent over the rail with the shin hanging outside.
        const line = bend < .3 ? .10 : bend < .8 ? .55 : lies ? .16 : .8;
        const c = .42 + line + .20 * ((high - (lies ? 110 : 74)) / 70) ** 2 + .22 * roll * roll + (flex < -.1 ? (-.1 - flex) * 1.2 : 0) + (open < -.2 ? (-.2 - open) * 1.3 : flex < .9 && open > .75 ? (open - .75) * .8 : 0) + (lies ? -.16 : 0) + .05 * inside(a, mid, end) + (sd[1] > -.1 ? (sd[1] + .1) * 1.4 : 0) + (dot(td, h) > .55 && !lies ? .5 : 0) + (foot < 10 * k ? .5 + (10 * k - foot) * .012 : 0) + Math.max(0, 60 * k - Math.min(stroke(end), stroke(mid))) * .03 + (s === 'R' && !lies ? .22 : 0);
        if (!low || c < low.c) low = {c, end, td, sd, lies, high, at: [w, e, roll, bend]};
      };
      for (let w = 0; w < 12; w++) for (const e of [-1.0, -.72, -.45, -.18, .02]) for (const roll of [-.7, 0, .7]) for (const bend of [.10, .55, 1.15, 1.7]) pose(w * PI / 6, e, roll, bend);
      yield;
      for (let f = 1; f > .15 && low; f *= .55) for (let i = 0; i < 8; i++) { const v = low.at.slice(), step = [.26, .16, .35, .3]; v[i >> 1] += (i & 1 ? 1 : -1) * step[i >> 1] * f; if (v[3] > .04 && v[3] < 2.2 && Math.abs(v[2]) < .95) pose(...v); }
      if (!low) continue;
      const knee = add(a, low.td, T1), dir = unit(sub(low.end, a)), pole = sub(sub(knee, a), dir.map(v => v * dot(sub(knee, a), dir))), side = unit(cross(low.sd, unit(len(pole) > 1 ? pole : front)));
      const free = {x: low.end[0], z: low.end[2], y: low.end[1] - ground, yaw: angle, free: 1, pole: len(pole) > 1 ? unit(pole) : front, side: side.map(v => v * (dot(side, left) < 0 ? -1 : 1))};
      const one = {x: stay.x, z: stay.z, yaw: yawOf[stay.s]};
      take(stay.c + low.c, s === 'L' ? free : one, s === 'L' ? one : free, low.lies ? 'sit' : 'leg');
    }
    return best || {cost: 9, footL: {x: b.hips[0] - right[0] * 30 * k, z: b.hips[2] - right[2] * 30 * k, yaw: angle}, footR: {x: b.hips[0] + right[0] * 30 * k, z: b.hips[2] + right[2] * 30 * k, yaw: angle + .6}, style: 'floor'};
  }

  /* The cue held steeply, for a jump or a massé. The player comes close and stands more
     upright, the head to the left of the cue and looking down on the ball, one step into the
     shot. The bridge hand stands on its fingertips with the elbow bent. Up to some 50 degrees
     the other hand holds the butt high behind with the elbow lifted; steeper than that it
     holds the cue like a dart beside the cheek, the elbow below. Out of reach the shaft lies
     on the bridge: the left hand keeps that down while the player leans on the rail. */
  function* raised(body, line) {
    const {angle, ball, dir, tip} = line, k = body.k, h = level(angle), right = [-h[2], 0, h[0]], rise = dir[1] / Math.hypot(dir[0], dir[2]), rest = line.hold === 'rest', dart = !rest && rise > 1.05, high = smooth(.6, 1.5, rise);
    const ground = FLOOR + 32 * k, arms = body.L1 + body.L2, girth = Math.max(0, (body.belly || 52) - 52) * k, u = line.under;
    const wrist = [u[0] - right[0] * 58 * k - h[0] * 35 * k, line.floor + 65 * k, u[2] - right[2] * 58 * k - h[2] * 35 * k];
    const beside = p => { const d = sub(p, tip), t = clamp(dot(d, dir), 0, line.long); return len(sub(d, dir.map(v => v * t))); };
    const lie = (v, r) => { const e = outside(v[0], v[2], OUT); return e > r ? 0 : Math.max(0, (e > -52 ? TOP : 4) + r - v[1]); };
    const pole = dart ? add([right[0] * .60, -1, right[2] * .60], h, -.12) : add([right[0] * .42, .42, right[2] * .42], h, -1);
    const aimEl = rest ? .72 : mix(.62, 1.08, high), aimTurn = dart ? .78 : rest ? .35 : .5;
    let best = null, n = 0;
    const consider = (d, y, side, el, turn) => {
      const eye = [ball[0] - h[0] * d + right[0] * side, y, ball[2] - h[2] * d + right[2] * side], far = Math.hypot(d, side), down = Math.atan2(y - ball[1], far);
      const q = {eye, look: angle + Math.atan2(side, d) * -.7, pitch: clamp(down * .80, .2, .95), crane: .42, yaw: angle + turn, el, roll: .16, hip: .55, hipYaw: angle + turn * .9}, t = body.trunkOf(q), p = t.pHips, L = body.joint(t, 'L'), R = body.joint(t, 'R');
      let cost = 1.5 * (el - aimEl) ** 2 + .7 * (turn - aimTurn) ** 2 + .3 * ((Math.hypot(far, y) - (rest ? 440 : 330) * k) / (110 * k)) ** 2 + .12 * ((side / k + 44) / 22) ** 2;
      cost += .06 * Math.max(0, 36 * k - beside(eye)) + .03 * (Math.max(0, 40 * k - beside(t.pChest)) + Math.max(0, 40 * k - beside(t.pSpine)));
      const s = (p[1] - 8 * k - ground) / body.leg; cost += s < .93 ? (.93 - s) * 18 : s > .99 ? (s - .99) * 30 : 0;
      const jl = body.hip(t, 'L'), jr = body.hip(t, 'R'), least = Math.min(outside(jl[0], jl[2], OUT), outside(jr[0], jr[2], OUT)), need = 24 * k + girth; cost += least < need ? (need - least) * (least < 6 * k ? .06 : .012) : 0;
      cost += .05 * (lie(t.pChest, 38 * k) + lie(t.pSpine, 32 * k + girth * .8));
      if (!rest) { const f = len(sub(wrist, L)) / arms; cost += f > .95 ? (f - .95) * 40 : f < .62 ? (.62 - f) * 6 : 0; }
      // The place of the right hand on the cue: the forearm square to it and nothing stretched.
      let low = 1e9, g = 0; const from = line.long * (dart ? .52 : .64), upTo = line.long - 26;
      for (let i = 0; i <= 5; i++) { const at = mix(from, upTo, i / 5), a = add(tip, dir, at), e = body.reach(R, a, body.L1, body.L2, pole), fo = unit(sub(a, e.mid)); const c = 1.1 * dot(fo, dir) ** 2 + (e.far > .95 ? (e.far - .95) * 40 : 0) + (e.far < .45 ? (.45 - e.far) * 7 : 0) + (dart ? .22 * ((a[1] - y + 14 * k) / (55 * k)) ** 2 : 0) + .05 * Math.max(0, 26 * k - len(sub(a, eye))); if (c < low) { low = c; g = at; } }
      cost += low; if (!best || cost < best.cost) best = {cost, q, t, rest, g, hips: p, choke: 0, d, y, side, el, turn, up: 0, kind: least >= 14 * k + girth ? 0 : 1, seat: null};
    };
    for (const d of rest ? [250, 320, 390, 460] : [120, 170, 220, 280]) for (const y of [170, 215, 260, 310]) for (const side of [-58, -36]) for (const el of [.4, .7, 1, 1.3]) for (const turn of [-.1, .3, .7, 1.1]) { consider(d * k, y * k, side * k, el, turn); if (!(++n % 20)) yield; }
    for (let f = 1; f > .1; f *= .62) for (let i = 0; i < 10; i++) { const m = best, v = [m.d, m.y, m.side, m.el, m.turn], st = [34 * k, 30 * k, 12 * k, .2, .25]; v[i >> 1] += (i & 1 ? 1 : -1) * st[i >> 1] * f; consider(...v); if (!(++n % 20)) yield; }
    const win = best, l = yield* legs(body, win, h, right, ground, ball); win.cost += l.cost; win.footL = l.footL; win.footR = l.footR; win.style = l.style; win.poleR = pole; win.dart = dart;
    const p = win.hips, mid = win.kind === 0 ? [(win.footL.x + win.footR.x) / 2, (win.footL.z + win.footR.z) / 2] : [p[0], p[2]];
    win.stand = pushOut(mid[0], mid[1], OUT + 46 * k); win.angle = angle; win.slow = 1.1; return win;
  }
  const plan = (body, line) => line.dir[1] > .39 * Math.hypot(line.dir[0], line.dir[2]) && line.hold !== 'flat' ? raised(body, line) : seek(body, line);
  function stance(body, line) { const s = plan(body, line); for (;;) { const e = s.next(); if (e.done) return e.value; } }

  // ---- way around the table: along a rounded rectangle, never across
  const RING = OUT + 78, SX = 1000 + 2 * RING, SZ = 500 + 2 * RING, ROUND = 2 * (SX + SZ);
  const ringAt = (x, z) => { const [a, b] = pushOut(x, z, RING), cx = clamp(a, -RING, 1000 + RING), cz = clamp(b, -RING, 500 + RING), u = cx + RING, v = cz + RING; const d = [v, SX - u, SZ - v, u], i = d.indexOf(Math.min(...d)); return i === 0 ? u : i === 1 ? SX + v : i === 2 ? SX + SZ + SX - u : 2 * SX + SZ + SZ - v; };
  const ringPoint = s => { s = (s % ROUND + ROUND) % ROUND; let x, z; if (s < SX) [x, z] = [s, 0]; else if (s < SX + SZ) [x, z] = [SX, s - SX]; else if (s < 2 * SX + SZ) [x, z] = [2 * SX + SZ - s, SZ]; else [x, z] = [0, ROUND - s];
    // cut the corners round
    const cx = clamp(x, 110, SX - 110), cz = clamp(z, 110, SZ - 110), dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz); if (dx && dz && l > 110) { x = cx + dx * 110 / l; z = cz + dz * 110 / l; } return [x - RING, z - RING]; };
  function route(a, b) {
    const out = [a], direct = () => { for (let i = 1; i < 24; i++) if (outside(mix(a[0], b[0], i / 24), mix(a[1], b[1], i / 24), OUT + 40) < 0) return false; return true; };
    if (!direct()) { const s0 = ringAt(...a), s1 = ringAt(...b), way = wrap((s1 - s0) / ROUND * 2 * PI) / 2 / PI * ROUND, n = Math.ceil(Math.abs(way) / 40); for (let i = 0; i <= n; i++) out.push(ringPoint(s0 + way * i / n)); }
    out.push(b);
    // soften, then measure
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < out.length - 1; i++) out[i] = [(out[i - 1][0] + 2 * out[i][0] + out[i + 1][0]) / 4, (out[i - 1][1] + 2 * out[i][1] + out[i + 1][1]) / 4];
    const at = [0]; for (let i = 1; i < out.length; i++) at.push(at[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    return {pts: out, at, long: at[at.length - 1], point(s) { let i = 1; while (i < at.length - 1 && at[i] < s) i++; const t = clamp((s - at[i - 1]) / Math.max(1e-6, at[i] - at[i - 1]), 0, 1), p = out[i - 1], q = out[i]; return [mix(p[0], q[0], t), mix(p[1], q[1], t), Math.atan2(q[1] - p[1], q[0] - p[0])]; }};
  }

  let dust = null;
  const dusty = T => {
    if (dust) return dust;
    const d = new Uint16Array(32768), half = T.DataUtils.toHalfFloat; let seed = 20261227;
    for (let i = 0; i < d.length; i++) { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0; d[i] = half(((seed ^ seed >>> 13) >>> 0) / 4294967296); }
    const t = new T.Data3DTexture(d, 32, 32, 32); t.format = T.RedFormat; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.needsUpdate = true; t.userData.keep = true;
    return dust = t;
  };

  // settle: sends a texture to the graphics chip ahead of time, ripe: resolves once the shaders are made.
  globalThis.createFigure = (T, scene, changed, index = 0, {settle, ripe} = {}) => {
    const root = new T.Group(); root.name = 'Person'; root.visible = false; scene.add(root);
    const {LAMP} = createGear, blank = new T.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1); blank.needsUpdate = true; blank.userData.keep = true;
    const shared = {bones: {value: new Float32Array(81 * 4)}, blink: {value: 0}, glance: {value: 0}, inked: {value: 0}, dust: {value: dusty(T)}, art: {value: blank}, mug: {value: blank}, lock: {value: blank}, probe: {value: blank}, range: {value: 1}, power: {value: 1}, sky: {value: 1}, veil: {value: 0}, skin: {value: new T.Vector3(.6, .4, .3)}, shoe0: {value: new T.Vector3()}, shoe1: {value: new T.Vector3()}, neckband: {value: new T.Vector3()},
      cloth: {value: new T.Vector3(.2, .2, .2)}, iris: {value: new T.Vector3(.055, .026, .012)}, lamp: {value: new T.Vector4(LAMP.x, LAMP.z, LAMP.w, LAMP.d)}, lampY: {value: new T.Vector2(LAMP.y, LAMP.gap)}};
    const material = u => new T.ShaderMaterial({vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide, uniforms: {...shared, unit: {value: u}}});
    const skinned = {40: material(40), 300: material(300)};
    skinned.hair = material(40); skinned.hair.defines = {STRANDS: 1}; skinned.hair.alphaToCoverage = true;
    // Only somebody bending over the table is seen in its shadows.
    const lean = {value: 0};
    // Three soft shadows on the cloth. The stencil keeps folded parts from counting twice.
    const shades = [-1, 0, 1].map(i => new T.ShaderMaterial({defines: {SHADE: 1}, vertexShader: vertex, transparent: true, depthWrite: false, side: T.DoubleSide,
      stencilWrite: true, stencilFunc: T.NotEqualStencilFunc, stencilRef: i + 2, stencilZPass: T.ReplaceStencilOp,
      uniforms: {bones: shared.bones, unit: {value: 40}, blink: {value: 0}, from: {value: new T.Vector4(LAMP.x + i * LAMP.gap, LAMP.y + 60, LAMP.z, 0)}, ground: {value: .22}, veil: shared.veil, lean},
      fragmentShader: 'varying vec3 p; varying float above; uniform float veil, lean; void main(){ if (above < 6. || p.x < -1. || p.x > 1001. || p.z < -1. || p.z > 501.) discard; gl_FragColor = vec4(0.,0.,0.,.17*lean*(1.-veil)); }'}));
    const meshes = [], owned = [], dark = [], skull = []; // skull: what one does not see of oneself
    let bones = null, who = null, wanted = '', hands = {}, art = [];
    const geometry = (d, change) => {
      const g = new T.BufferGeometry(), P = new Int16Array(bytes(d.p)), N = new Int8Array(bytes(d.nr)), I = new Uint16Array(bytes(d.i));
      const p3 = new Float32Array(d.n * 3), n4 = new Float32Array(d.n * 4);
      for (let i = 0; i < d.n; i++) { for (let a = 0; a < 3; a++) { p3[i * 3 + a] = P[i * 4 + a]; n4[i * 4 + a] = N[i * 4 + a] / 127; } n4[i * 4 + 3] = N[i * 4 + 3] / 127; }
      const bi = new Uint8Array(bytes(d.bi)); const bw = new Uint8Array(bytes(d.bw)); change?.(p3, n4, bi, I, bw);
      const n8 = new Int8Array(n4.map(v => v * 127)), p16 = new Int16Array(p3);
      const ink = new Uint8Array(bytes(d.c)); if (d.mitt) { const m = new Uint8Array(bytes(d.g)); for (let i = 0; i < d.n; i++) { ink[i * 4] = m[i]; ink[i * 4 + 3] = 13; } }
      g.setAttribute('position', new T.BufferAttribute(p16, 3)); g.setAttribute('dir', new T.BufferAttribute(n8, 4, true)); g.setAttribute('tint', new T.BufferAttribute(ink, 4, true));
      g.setAttribute('bi', new T.BufferAttribute(bi, 4)); g.setAttribute('bw', new T.BufferAttribute(bw, 4, true)); g.setIndex(new T.BufferAttribute(I, 1));
      if (d.uv) g.setAttribute('uv', new T.BufferAttribute(new Int16Array(bytes(d.uv)), 2, true));
      if (d.lid) g.setAttribute('lid', new T.BufferAttribute(new Int8Array(bytes(d.lid)), 4, true));
      return g;
    };
    /* A shadow needs no buttons: points that lie close together and hang on the same bone
       become one, which leaves about a fifth of the triangles for the three shadows. */
    const coarse = (g, cell) => {
      const P = g.attributes.position.array, B = g.attributes.bi.array, I = g.index.array, seen = new Map(), to = new Uint16Array(P.length / 3), out = [];
      for (let i = 0; i < to.length; i++) {
        const k = ((Math.round(P[i * 3] / cell) + 512) * 1024 + Math.round(P[i * 3 + 1] / cell) + 512) * 1024 + Math.round(P[i * 3 + 2] / cell) + 512 + B[i * 4] * 2 ** 31, at = seen.get(k);
        if (at === undefined) seen.set(k, to[i] = i); else to[i] = at;
      }
      const had = new Set();
      for (let i = 0; i < I.length; i += 3) {
        const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a === b || b === c || a === c) continue;
        const [x, y, z] = [a, b, c].sort((p, q) => p - q), k = (x * 65536 + y) * 65536 + z; if (had.has(k)) continue; had.add(k); out.push(a, b, c);
      }
      const t = new T.BufferGeometry(); for (const n of ['position', 'dir', 'tint', 'bi', 'bw', 'lid', 'uv']) if (g.attributes[n]) t.setAttribute(n, g.attributes[n]);
      t.setIndex(new T.BufferAttribute(new Uint16Array(out), 1)); return t;
    };
    const show = (g, u, shade = true) => {
      const m = new T.Mesh(g, skinned[u]), all = [m]; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -1;
      const low = shade && coarse(g, u === 300 ? 900 : 480); if (low) owned.push(low);
      if (shade) for (const s of shades) { const q = new T.Mesh(low, s); q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = 1.2; all.push(q); dark.push(q); }
      root.add(...all); owned.push(g); return all;
    };
    function clear() { for (const m of [...root.children]) if (m.userData.keep !== true) root.remove(m); for (const g of owned) g.dispose(); owned.length = 0; meshes.length = 0; dark.length = 0; skull.length = 0; hands = {}; bones = null; for (const t of art) t.dispose(); art = []; }
    /* The person who comes to the table: id in Catalog.people, and the name on the shirt. */
    async function set(id, name) {
      const key = id + '|' + name; if (key === wanted) return; wanted = key;
      const person = Catalog.people[id]; if (!person) { clear(); who = null; return; }
      try {
        const head = await load(id), [plain, hand] = await Promise.all([load('b-' + head.body), load('hands')]), body = shaped(plain, person.build), hair = head.lock ? await load(head.lock) : null, [image, face, locks] = await Promise.all([picture(head.art), picture(head.mug), hair && picture(hair.art)]);
        if (wanted !== key) return;
        // Unpacked in bites, out of sight; the one before stays gone meanwhile.
        const step = Load.bites(4); ready = false; root.visible = false; clear(); who = id; const mine = bones = createBones(body, person.size || 1, person.form);
        const late = async () => { await step(); return wanted !== key; };
        const sheet = document.createElement('canvas'); sheet.width = image.width; sheet.height = image.height;
        const c = sheet.getContext('2d'); c.drawImage(image, 0, 0); print(c, person, name);
        const paper = (from, slot) => { const t = new T.CanvasTexture(from); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = slot === 'lock' ? T.RepeatWrapping : T.ClampToEdgeWrapping; shared[slot].value = t; art.push(t); };
        paper(sheet, 'art'); paper(face, 'mug'); if (locks) paper(locks, 'lock'); if (head.iris) shared.iris.value.fromArray(head.iris);
        shared.skin.value.fromArray(head.skin); shared.inked.value = head.inked || 0; shared.shoe0.value.fromArray(head.shoe[0]); shared.shoe1.value.fromArray(head.shoe[1]); shared.neckband.value.fromArray(head.collar);
        for (const t of [...art]) { await Load.next(); if (wanted !== key) return; settle?.(t); }
        // How far the belly stands out where the waiting hands are.
        mine.belly = 0; show(geometry(body.mesh, (p, n, bi, I, bw) => { body.warp?.(p, n, bi, bw); for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) < 3000 && p[i + 1] > 14800 && p[i + 1] < 17800) mine.belly = Math.max(mine.belly, p[i + 2] / 40); }), 40); if (await late()) return; skull.push(show(geometry(head.mesh), 40)[0]); if (await late()) return; skull.push(show(geometry(head.mane), 'hair')[0]); if (await late()) return;
        // Hands come in their own frame; here they are set on the wrists.
        const Q = PI * 27 / 180, J = body.joints, wrist = (side, slim) => (p, n, bi, I) => {
          const s = side === 'L' ? 1 : -1, u = [s * Math.cos(Q), -Math.sin(Q), 0], v = [s * Math.sin(Q), Math.cos(Q), 0], j = J['hand' + side], b = body.bones.indexOf('hand' + side), slot = side === 'L' ? 0 : 1;
          for (let i = 0; i < p.length / 3; i++) {
            const x = p[i * 3] / 300 * slim, y = p[i * 3 + 1] / 300 * slim, z = p[i * 3 + 2] / 300 * slim;
            // kept near the origin for the sake of small numbers: the wrist is added in the bone
            p[i * 3] = (u[0] * x + v[0] * y) * 300; p[i * 3 + 1] = (u[1] * x + v[1] * y) * 300; p[i * 3 + 2] = z * 300;
            const a = n[i * 4], c2 = n[i * 4 + 1]; n[i * 4] = u[0] * a + v[0] * c2; n[i * 4 + 1] = u[1] * a + v[1] * c2;
            for (let q = 0; q < 4; q++) bi[i * 4 + q] = 0;
          }
          if (s < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
        };
        const slim = person.hand || 1, handShow = (kind, side) => { const u = {...skinned[300].uniforms, bones: {value: new Float32Array(81 * 4)}, veil: {value: 0}}, m = skinned[300].clone(); m.uniforms = {...u, unit: {value: 300}}; const g = geometry({...hand[kind], mitt: side === 'L' && !!hand[kind].g}, wrist(side, slim)), all = show(g, 300, false); all[0].material = m; all[0].visible = false; const sh = shades.map(s => { const c3 = s.clone(); c3.uniforms = {...s.uniforms, unit: {value: 300}, bones: u.bones}; const q = new T.Mesh(g, c3); q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = 1.2; q.visible = false; root.add(q); return q; }); return {all: [all[0], ...sh], bones: u.bones.value, thin: m.uniforms.veil, side}; };
        const all = {J}; for (const [n, kind, side] of [['calmL', 'calm', 'L'], ['bridgeL', 'bridge', 'L'], ['standL', 'stand', 'L'], ['gripL', 'grip', 'L'], ['gripR', 'grip', 'R']]) { all[n] = handShow(kind, side); if (await late()) return; }
        hands = all;
        hands.pivot = hand.pivot; hands.flat = hand.flat; hands.foot = hand.foot; hands.axes = hand.axes; hands.slim = slim;
        await ripe?.(root); if (wanted !== key) return;
        ready = true; act.done = false; changed?.();
      } catch (e) { console.warn(String(e)); }
    }
    // The name on the back, mirrored as the picture of the back is.
    function print(c, person, name) {
      if (!person.back) return;
      const text = String(name || person.name).toLocaleUpperCase('vi'); c.save(); c.translate(1024 + 512, 277); c.scale(-1, 1);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = person.back; c.font = '900 58px "Inter","Roboto Condensed","sans-serif-condensed",Arial,sans-serif'; c.fillText(text, 0, 0, 226); c.restore();
    }

    // ---- what the person is doing
    const act = {x: 1130, z: -210, face: PI * .75, bend: 0, way: null, gone: 0, step: 0, speed: 0, plan: null, spot: null, done: false, time: 0, headYaw: null, look: [500, 250], sit: 0, seat: null, job: null, still: 0, off: 0, nod: 0, wink: 2, shuffle: 0, kind: 'calmL', was: '', mix: 1, idle: 0, fuss: 0, doing: '', roll: 0, slide: 330, near: 0, sight: 0, sent: 0};
    let ready = false, last = null, visible = false;
    const cue = {tip: [0, 0, 0], dir: [0, 1, 0], on: false, rest: null, roll: 0};
    // The cube of chalk, seen only while it is used.
    const cube = new T.Mesh(new T.BoxGeometry(9.4, 8.2, 9.4), new T.MeshPhongMaterial({color: 0x2f7fb4, specular: 0x111111})); cube.visible = false; cube.userData.keep = true; root.add(cube);
    const sideOf = w => { const h = level(w); return [h, [-h[2], 0, h[0]]]; };
    const mapHand = (u, v, w) => ({u, v, w});
    function carry(k, w, x, z, walking, phase, wait) {
      // Standing or walking: eyes, trunk, hands with the cue.
      const [h, r] = sideOf(w), t = act.time, breath = Math.sin(t * 1.5) * .8 * k, sway = Math.sin(t * .43) * 3.2 * k * (1 - walking), bob = walking * (Math.abs(Math.sin(phase * PI * 2)) * 7 - 5) * k;
      // Upright: the hips over the feet, the chest up, the head carried above the shoulders.
      const lean = mix(-.075, .01, walking), hips = [x + h[0] * 7 * k + r[0] * sway, FLOOR + 370 * k + bob - walking * 7 * k, z + h[2] * 7 * k + r[2] * sway], eye = [hips[0] + h[0] * 30 * k, FLOOR + bones.tall, hips[2] + h[2] * 30 * k];
      const look = act.look, want = Math.atan2(look[1] - eye[2], look[0] - eye[0]), off = clamp(wrap(want - w), -1.15, 1.15) * (walking ? .75 : 1), down = clamp(Math.atan2(eye[1] - 11, Math.max(120, Math.hypot(look[0] - eye[0], look[1] - eye[2]))), 0, .62);
      act.headYaw = act.headYaw == null ? off : act.headYaw + (off - act.headYaw) * rate(act.dt, .22); act.headDown = (act.headDown ?? down) + (down - (act.headDown ?? down)) * rate(act.dt, .25);
      const twist = act.headYaw * .22 + walking * Math.sin(phase * 2 * PI) * .10, q = {eye, look: w + act.headYaw, pitch: act.headDown * .38, poise: .65, yaw: w + twist, el: HALF - lean, roll: 0, hip: .3, hipYaw: w + act.headYaw * .06 - walking * Math.sin(phase * 2 * PI) * .10};
      over(q, hips); q.eye[1] += breath * .3;
      const P = (a, b, y) => [x + h[0] * a * k + r[0] * b * k + r[0] * sway, y, z + h[2] * a * k + r[2] * b * k + r[2] * sway];
      let grip, dir, g, uHint, handL;
      if (wait) { // cue on the floor in front, both hands around it
        dir = unit([-.02 * h[0] + .05 * r[0], -1, -.02 * h[2] + .05 * r[2]]); const base = P(clamp(bones.belly + 28, 48, 102), 22, FLOOR); g = 192; grip = [base[0] - dir[0] * (564 - g), FLOOR + 564 - g, base[2] - dir[2] * (564 - g)]; grip[1] = Math.min(grip[1], 98 * k + breath); g = 564 - (grip[1] - FLOOR); uHint = add(h, r, -.45);
        const over = add(grip, dir, -27 * k); handL = {kind: 'gripL', on: over, dir, u: add(h, r, .55), pole: [-r[0] * .8, -1, -r[2] * .8]};
      } else {
        const swing = Math.sin(phase * 2 * PI) * walking; dir = unit([-.30 * h[0] + .10 * r[0], -1, -.30 * h[2] + .10 * r[2]]); g = 352; grip = P(46 + swing * 9, 62, 62 * k + breath + bob * .6); uHint = add(h, [0, -.55, 0]);
        const s = -swing, at = P(6 + s * 58, -72 - 6 * Math.abs(s), FLOOR + 318 * k + Math.abs(s) * 16 * k + bob); handL = {kind: 'calmL', at, u: unit([h[0] * s * .55, -1, h[2] * s * .55]), v: [-r[0], 0, -r[2]], pole: add([0, -.2, 0], h, -1)};
      }
      return {q, cue: {grip, dir, g}, uHint, handL, poleR: add([r[0] * .55, -.9, r[2] * .55], h, -.5)};
    }
    /* What people do with the cue between two shots.
       chalk: the tip in front of the chest, the left hand below it, the right one turns the
       cube on it. show: the cue lies across both hands before the eyes, is rolled between
       the fingers, passed along and brought closer (act.roll, act.slide, act.near). */
    function busyHands(k, q) {
      const w = act.face, [h, r] = sideOf(w), E = q.eye, t = act.time, at = (a, b, y) => [E[0] + h[0] * a * k + r[0] * b * k, E[1] + y * k, E[2] + h[2] * a * k + r[2] * b * k];
      if (act.doing === 'chalk') {
        const turn = Math.sin(t * 9), tip = at(66 + 2 * turn, 4, -92 + 1.6 * Math.cos(t * 9)), dir = unit(add(add(r.map(v => v * -.46), h, .06), UP, -.9));
        return {grip: add(tip, dir, 3), dir, g: 3, hint: add(add(r.map(v => v * -.5), h, .5 + .35 * turn), UP, .2), poleR: add(add(r.map(v => v * .75), h, -.3), UP, -.7), left: {on: add(tip, dir, 104 * k), dir, u: add(h, r, .3), pole: [-r[0] * .7 - h[0] * .3, -.8, -r[2] * .7 - h[2] * .3]}, look: w - .02, pitch: .52, tip};
      }
      const near = act.near, s = act.slide, C = at(mix(142, 92, near), 0, mix(-78, -40, near) + Math.sin(t * 1.3) * .6), dir = unit(add(add(r.slice(), UP, -.05), h, -.10));
      const right = Math.min(546, s + 152 * k), left = Math.max(26, s - 152 * k);
      return {grip: add(C, dir, right - s), dir, g: right, hint: add(h, UP, .35), poleR: add(add(r.map(v => v * .5), h, -.35), UP, -1), left: {on: add(C, dir, left - s), dir, u: add(h, UP, .35), pole: [-r[0] * .5 - h[0] * .35, -1, -r[2] * .5 - h[2] * .35]}, look: w, pitch: .40, at: C};
    }
    // The right hand (or the left, mirrored) closed around the cue at a point of it.
    function around(point, dir, hint, side) {
      const w = dir.map(v => -v), u = unit(sub(hint, w.map(v => v * dot(hint, w)))), c = cross(u, w), v = side === 'R' ? c.map(e => e) : c.map(e => -e), s = hands.slim * bones.k;
      return {at: add(add(point, u, -30 * s), v, 11 * s), u, v, w};
    }
    const easy = v => v * v * v * (v * (v * 6 - 15) + 10);
    // Eyes for hips that are to be at a given place.
    const over = (q, hips) => { q.eye = [0, 0, 0]; q.eye = sub(hips, bones.trunkOf(q).pHips); return q; };
    /* On a seat: the hips rest on it, knees over the feet, the cue stands beside the right
       knee and the left hand lies on the thigh. Somebody on a stool without a back leans
       forward a little. */
    function seated(k, q) {
      const s = act.seat, [h, r] = sideOf(s.yaw), breath = Math.sin(act.time * 1.35) * .7 * k, at = (a, c, y) => [s.x + h[0] * (s.deep + a) + r[0] * c, y, s.z + h[2] * (s.deep + a) + r[2] * c];
      const hips = at(0, 0, FLOOR + s.top + 27 * k), wide = act.lady ? 17 * k : 46 * k, thigh = bones.T1, base = at(thigh + 38 * k, wide + 50 * k, FLOOR), top = at(40 * k, wide + 46 * k, FLOOR + 556), dir = unit(sub(base, top));
      const knee = at(thigh * .94, -wide * .92, FLOOR + bones.T2 + 32 * k), hip = at(0, -34 * k, hips[1]), hand = lerp3(hip, knee, act.lady ? .60 : .70); hand[1] += 27 * k + breath * .3;
      return {hips, wide, look: q.look, pitch: q.pitch * .7, poise: q.poise * .7, yaw: s.yaw + act.headYaw * .16, el: s.stool ? HALF - .30 + breath * .004 : HALF + .09 + breath * .004, roll: 0, hip: s.stool ? .5 : .2, hipYaw: s.yaw,
        grip: add(base, dir, -262 * k), dir, g: 564 - 262 * k, hint: add(h, r, -.6), poleR: [r[0] * .9 - h[0] * .3, -.55, r[2] * .9 - h[2] * .3],
        left: leftOf({at: hand, u: unit([h[0] + r[0] * .34, -.16, h[2] + r[2] * .34]), v: [0, 1, 0], pole: [-r[0] * .9 - h[0] * .3, -.45, -r[2] * .9 - h[2] * .3]})};
    }
    function pose(line) {
      const k = bones.k, b = act.bend, e = easy(b), walking = clamp(act.speed / 380, 0, 1), P = act.plan, S = act.seat ? easy(act.sit) : 0;
      // From the cue at one's side to the cue set down in front, never from one picture to the next.
      const idle = easy(act.idle), c = carry(k, act.face, act.x, act.z, walking, act.step, idle > .5 ? 1 : 0), c2 = idle > 0 && idle < 1 ? carry(k, act.face, act.x, act.z, walking, act.step, idle > .5 ? 0 : 1) : null;
      const q = c.q; let out = {...q}, grip = c.cue.grip, dir = c.cue.dir, g = c.cue.g, hint = c.uHint, poleR = c.poleR, left = leftOf(c.handL), kindL = c.handL.kind, sit = null, m = 0; cue.rest = null; cue.roll = 0;
      if (c2) { const u = idle > .5 ? 1 - idle : idle, lift = Math.sin(idle * PI) * 16 * k; grip = add(lerp3(grip, c2.cue.grip, u), UP, lift); dir = unit(lerp3(dir, c2.cue.dir, u)); g = mix(g, c2.cue.g, u); hint = lerp3(hint, c2.uHint, u); poleR = lerp3(poleR, c2.poleR, u); left = blend(left, leftOf(c2.handL), u, lift * .5); }
      cube.visible = false;
      if (act.fuss > 0) {
        const f = easy(act.fuss) * (1 - e), x = busyHands(k, q); grip = lerp3(grip, x.grip, f); grip[1] += Math.sin(f * PI) * 12 * k; dir = unit(lerp3(dir, x.dir, f)); g = mix(g, x.g, f); hint = lerp3(hint, x.hint, f); poleR = lerp3(poleR, x.poleR, f); left = blend(left, leftOf(x.left), f, 8 * k * Math.sin(f * PI)); if (f > .45) kindL = 'gripL';
        out.look = q.look + wrap(x.look - q.look) * f; out.pitch = mix(q.pitch, x.pitch, f); cue.roll = act.doing === 'show' ? act.roll * f : 0;
        if (x.tip && act.fuss > .8) { cube.visible = true; cube.position.set(x.tip[0], x.tip[1] + 4.6 * k, x.tip[2]); cube.rotation.y = -act.face + .5 * Math.sin(act.time * 9); }
      }
      if (S > 0) {
        // Down onto the seat: the trunk leans forward while the hips go back.
        sit = seated(k, q); const dip = Math.sin(S * PI);
        out = over({look: q.look + wrap(sit.look - q.look) * S, pitch: mix(q.pitch, sit.pitch, S) - .12 * dip, poise: mix(q.poise, sit.poise, S), yaw: q.yaw + wrap(sit.yaw - q.yaw) * S, el: mix(q.el, sit.el, S) - .62 * dip, roll: 0, hip: mix(q.hip, sit.hip, S) + .25 * dip, hipYaw: q.hipYaw + wrap(sit.hipYaw - q.hipYaw) * S}, lerp3(bones.trunkOf(q).pHips, sit.hips, S));
        grip = lerp3(grip, sit.grip, S); dir = unit(lerp3(dir, sit.dir, S)); g = mix(g, sit.g, S); hint = lerp3(hint, sit.hint, S); poleR = lerp3(poleR, sit.poleR, S); left = blend(left, sit.left, S, 10 * k * dip);
      }
      let handR = null;
      if (e > 0 && P && line) {
        /* The cue may still be turned a little: eyes and trunk go with it, the feet stay.
           back: how far the cue is drawn, on: how far it has gone through the ball. */
        const p = P.q, w = act.off, co = Math.cos(w), si = Math.sin(w), round = v => { const x = v[0] - line.ball[0], z = v[2] - line.ball[2]; return [line.ball[0] + x * co - z * si, v[1], line.ball[2] + x * si + z * co]; };
        const h = level(P.angle + w), r = [-h[2], 0, h[0]], gone = dot(sub(line.ball, line.tip), h), back = clamp((gone - 20) / 90, 0, 1), on = clamp((16 - gone) / 36, 0, 1), alive = Math.sin(act.time * 1.6) * .3 * k * e;
        out.eye = lerp3(q.eye, round(p.eye), e); out.eye[1] += Math.sin(e * PI) * 10 * k + alive;
        out.look = q.look + wrap(p.look + w - q.look) * smooth(0, .8, e); out.pitch = mix(q.pitch, p.pitch + .055 * act.nod, e); out.poise = q.poise * (1 - e); out.yaw = q.yaw + wrap(p.yaw + w * .8 + .035 * back - .05 * on - q.yaw) * e; out.hipYaw = q.hipYaw + wrap(p.hipYaw + w * .3 - q.hipYaw) * e; out.el = mix(q.el, p.el, e); out.roll = (p.roll + .03 * back - .07 * on) * e; out.hip = mix(q.hip, p.hip, e); out.slip = p.slip?.map(v => v * e); out.crane = mix(.45, p.crane ?? .45, e); if (p.hipEl != null) { out.hipEl = mix(mix(HALF, out.el, out.hip), p.hipEl, e); out.hipRoll = mix(out.roll * .3, p.hipRoll, e); }
        // The cue goes from beside the body onto the line.
        m = smooth(.05, .92, b); const pt = lerp3(grip, add(line.tip, line.dir, P.g), m); pt[1] += Math.sin(m * PI) * 34 * k;
        grip = pt; dir = unit(lerp3(dir, line.dir, m)); g = mix(g, P.g, m); hint = lerp3(hint, [0, -1, 0], m);
        // After the ball the elbow drops and the arm folds.
        poleR = lerp3(poleR, P.poleR ? P.poleR : P.rest ? add([r[0], .1, r[2]], h, -1) : add([r[0] * (.25 + .5 * on), 1 - .35 * on, r[2] * (.25 + .5 * on)], h, -.75), m);
        let to;
        if (P.rest) { const a = line.under, at = round(P.restHand), dd = unit(sub(at, a)); to = around(at, dd, [0, -1, .001], 'L'); to.pole = add([-r[0], .55, -r[2]], h, -.35); kindL = 'gripL'; cue.rest = m > .4 ? {a, dir: dd, tall: line.tall} : null; }
        else if (P.hold === 'stand' && hands.foot) {
          // The hand on its fingertips, turned about the cue towards its own shoulder.
          const s = hands.slim * k, o = [line.under[0], line.floor + .4, line.under[2]], S = bones.joint(bones.trunkOf(out), 'L'), own = hands.axes[0], flat = add(r.map(v => v * own[0]), h, -own[2]), fromS = [o[0] - S[0], 0, o[2] - S[2]];
          const psi = clamp(wrap(Math.atan2(fromS[2], fromS[0]) - Math.atan2(flat[2], flat[0])) * .7, -.75, .55), cp = Math.cos(psi), sp = Math.sin(psi), spun = v => [v[0] * cp - v[2] * sp, v[1], v[0] * sp + v[2] * cp];
          const [hu, hv] = hands.axes.map(a => spun(add(add(r.map(v => v * a[0]), UP, a[1]), h, -a[2]))), hw = cross(hu, hv), f = hands.foot;
          to = {at: add(add(add(o, hu, -f[0] * s), hv, -f[1] * s), hw, -f[2] * s), u: hu, v: hv, w: hw, pole: add([-r[0], -.25, -r[2]], h, -.35)}; kindL = 'standL';
        } else {
          const beta = .85, u = unit(add(r.map(v => v * Math.cos(beta)), h, Math.sin(beta))), s = hands.slim * k, piv = hands.pivot.map(v => v * s), v = cross(u, UP), at = add(add(add(line.under, u, -piv[0]), UP, -piv[1]), v, -piv[2]);
          at[1] = Math.max(at[1], line.floor - hands.flat[1] * s); to = {at, u, v: UP, w: v, pole: add([-r[0], .30, -r[2]], h, -.15)}; kindL = 'bridgeL';
        }
        const ml = smooth(.12, .95, b); left = blend(left, to, ml, 22 * k * Math.sin(ml * PI));
        // No wrist bends far while the hand is on its way.
        const f = foreOf(out, left, 'L'), bent = Math.acos(clamp(dot(left.u, f), -1, 1)), most = mix(.5, PI, smooth(.72, 1, ml));
        if (bent > most) { left.u = unit(add(f.map(v => v * Math.sin(bent - most)), left.u, Math.sin(most))); left.v = unit(sub(left.v, left.u.map(v => v * dot(left.v, left.u)))); left.w = cross(left.u, left.v); }
        if (ml < .5) kindL = c.handL.kind;
      }
      act.eye = out.eye; const tip = add(grip, dir, -g); handR = around(grip, dir, hint, 'R'); handR.pole = poleR; out.handR = handR; out.handL = left;
      // The wrist stays nearly straight: the hand turns about the cue towards the forearm.
      for (let i = 0; i < 3; i++) { const p = out.handR.pole; out.handR = around(grip, dir, foreOf(out, out.handR, 'R'), 'R'); out.handR.pole = p; }
      if (cue.rest && kindL === 'gripL' && b > .5) for (let i = 0; i < 2; i++) { const p = out.handL.pole; out.handL = around(out.handL.at0 || (out.handL.at0 = add(cue.rest.a, cue.rest.dir, dot(sub(out.handL.at, cue.rest.a), cue.rest.dir))), cue.rest.dir, foreOf(out, out.handL, 'L'), 'L'); out.handL.pole = p; }
      // Feet: planted, or stepping with the walk, or lifted in turn while turning round.
      const [h, r] = sideOf(act.face), stepL = gait(act.step, walking, k), stepR = gait(act.step + .5, walking, k), apart = mix(mix(27, 17, walking) * k, sit ? sit.wide : 0, S), toes = .16 * (1 - walking) + (act.lady ? 0 : .12 * S), still = {L: {x: act.x - r[0] * apart, z: act.z - r[2] * apart, yaw: act.face - toes}, R: {x: act.x + r[0] * apart, z: act.z + r[2] * apart, yaw: act.face + toes}};
      for (const [s, a] of [['L', stepL], ['R', stepR]]) {
        const f = still[s], foot = {x: f.x + h[0] * a.a, z: f.z + h[2] * a.a, y: a.y + act.shuffle * 11 * k * Math.max(0, Math.sin((act.step + (s === 'L' ? 0 : .5)) * 2 * PI)), yaw: f.yaw, pitch: a.pitch};
        if (b > 0 && P) { const to = P['foot' + s], [t0, t1] = s === 'R' ? [.02, .42] : [.28, .74], n = smooth(t0, t1, b); foot.x = mix(foot.x, to.x, n); foot.z = mix(foot.z, to.z, n); foot.yaw += wrap(to.yaw - foot.yaw) * n; foot.y += Math.sin(n * PI) * 20 * k; if (to.free) { const f = smooth(.42, 1, b); foot.x = mix(still[s].x, to.x, f); foot.z = mix(still[s].z, to.z, f); foot.y = to.y * f + Math.sin(f * PI) * 14 * k; foot.free = f; foot.pole = to.pole; foot.side = to.side; } }
        out['foot' + s] = foot;
      }
      cue.tip = tip; cue.dir = dir; cue.on = true;
      return {out, kindL};
    }
    // Direction of the forearm for a hand at its place.
    const foreOf = (q, hand, side) => { const S = bones.joint(bones.trunkOf(q), side), e = bones.reach(S, hand.at, bones.L1, bones.L2, hand.pole); return unit(sub(hand.at, e.mid)); };
    // One hold of the left hand on its way to another, lifted a little.
    function blend(a, b, t, lift) {
      const o = {at: lerp3(a.at, b.at, t), u: unit(lerp3(a.u, b.u, t)), v: unit(lerp3(a.v, b.v, t)), pole: lerp3(a.pole, b.pole, t)}; o.at[1] += lift;
      o.v = unit(sub(o.v, o.u.map(v => v * dot(o.v, o.u)))); o.w = cross(o.u, o.v); return o;
    }
    const leftOf = h => { if (h.on) { const a = around(h.on, h.dir, h.u, 'L'); a.pole = h.pole; return a; } const u = h.u, v = unit(sub(h.v, u.map(e => e * dot(h.v, u)))); return {at: h.at, u, v, w: cross(u, v), pole: h.pole}; };
    function gait(p, walking, k) {
      p = (p % 1 + 1) % 1; const A = 82 * k * walking * act.pace;
      if (p < .6) { const t = p / .6; return {a: A * (1 - 2 * t), y: t > .72 ? (t - .72) * 40 * k * walking : 0, pitch: t > .7 ? (t - .7) * 2 * walking : t < .1 ? -(.1 - t) * 2.4 * walking : 0}; }
      const t = (p - .6) / .4, e = t * t * (3 - 2 * t); return {a: A * (-1 + 2 * e), y: Math.sin(t * PI) * 24 * k * walking, pitch: mix(.55, -.22, t) * walking};
    }
    act.pace = 1;
    /* One picture further. o.turn: it is this person's turn; o.line: the cue on its line
       (null while still thinking); o.goal: the line it is going to take; o.swing: the
       stroke is under way or just played; o.eye: the camera; o.sees: tells whether a ball
       in space is on the screen; o.ball: what to look at; o.seats: where one can sit;
       o.near: where to go while still thinking. Returns true while something moves. */
    const fits = (P, l) => !!P && !!l && P.long === l.long && Math.abs(P.back - l.back) < 14 && P.hold === l.hold && Math.abs(P.rise - l.dir[1]) < (P.poleR ? .16 : .12) && Math.hypot(P.ball[0] - l.ball[0], P.ball[2] - l.ball[2]) < 2 && Math.abs(wrap(l.angle - P.angle)) < .16;
    function think(l, all) {
      if (!fits(act.job?.line, l)) act.job = {line: {...l, rise: l.dir[1]}, steps: plan(bones, l)}; // rise: what fits compares
      // A few milliseconds of every picture, so that the others see the stance at once.
      const until = performance.now() + 4;
      for (let i = 0; i < 2 || all || performance.now() < until; i++) {
        const e = act.job.steps.next(); if (!e.done) continue;
        act.plan = Object.assign(e.value, {ball: l.ball, long: l.long, back: l.back, hold: l.hold, rise: l.dir[1]}); act.job = null; if (act.plan.rest) restSpot(l); return;
      }
    }
    function update(o) {
      const dt = Math.min(.05, o.dt) * (o.pace || 1), seen = visible; act.dt = dt; act.time += dt; // eyes shut for a moment, now and then twice
      act.wink -= dt; if (act.wink < -.16) act.wink = Math.random() < .15 ? .14 : 1.8 + Math.random() * 3.6;
      shared.blink.value = act.wink < 0 ? 1 - Math.abs(act.wink + .08) / .08 : 0; visible = !!(o.show && ready && bones); root.visible = visible;
      if (!visible) { cue.on = false; return false; }
      const k = bones.k; act.look = o.ball ? [o.ball.x, o.ball.y] : [500, 250]; act.lady = !!Catalog.people[who]?.lady;
      let goal = null, bend = 0; const line = o.line, aim = o.goal || line;
      // Whoever has just played is still where the shot was played from.
      if (!seen && o.from && !o.jump && !o.at) { [act.x, act.z] = pushOut(o.from[0], o.from[1], OUT + 46 * k); act.face = Math.atan2(250 - act.z, 500 - act.x); act.bend = act.sit = act.speed = 0; act.way = act.plan = null; }
      if (o.jump) { act.bend = act.sit = act.fuss = act.sight = 0; act.plan = act.job = null; if (!o.turn) choose(o); }
      if (line) { act.still = act.last === line.angle ? act.still + dt : 0; act.last = line.angle; }
      if (aim && !o.swing && act.bend < .02 && !fits(act.plan, aim) && (o.jump || !act.plan || o.goal || act.still > .15)) think(aim, o.jump);
      const mine = !!act.plan && (!!o.swing || fits(act.plan, aim));
      if (line && act.plan) act.off += (clamp(wrap(line.angle - act.plan.angle), -.35, .35) - act.off) * rate(dt, act.bend > .02 ? .03 : .001);
      if (o.turn) {
        act.wait = false;
        // A look along the line of the shot from half a step back, then down into it.
        if (mine && act.bend < .02 && !o.swing && !o.jump && act.sight < 1 && o.sight) { const P = act.plan, a = level(P.angle); goal = pushOut(P.stand[0] - a[0] * 34 * k, P.stand[1] - a[2] * 34 * k, OUT + 46 * k); if (Math.hypot(goal[0] - act.x, goal[1] - act.z) < 6 && Math.abs(wrap(P.angle - act.face)) < .5) act.sight += dt / o.sight; act.gaze = P.angle; }
        else if (mine && act.sight >= 1 && Math.hypot(act.plan.stand[0] - act.x, act.plan.stand[1] - act.z) < 60 * k) { goal = [act.x, act.z]; bend = 1; } // the step into the shot is part of bending down
        else if (mine || line && act.bend > .5 && act.still < .35 && Math.abs(wrap(line.angle - act.plan.angle)) < .4) { goal = act.plan.stand; bend = 1; }
        // While the stance is still being worked out one is already on the way.
        else if (o.near && act.bend < .02) goal = pushOut(o.near[0], o.near[1], OUT + 46 * k);
      } else if (o.does === 'show' && o.near) { if (act.bend < .02) act.plan = act.job = null; goal = pushOut(o.near[0], o.near[1], OUT + 46 * k); act.spot = null; act.wait = false; }
      else { if (act.bend < .02) act.plan = act.job = null; if (!o.busy || !act.spot) choose(o); goal = act.spot; }
      if (!goal || o.does === 'show' && !o.near) goal = [act.x, act.z];
      if (!o.turn || o.swing || o.near && !aim) { if (act.bend < .02) act.sight = 0; if (!o.swing) act.gaze = null; }
      if (act.posed && !o.at) { act.posed = false; choose(o); if (act.spot) [act.x, act.z] = act.spot; act.face = act.seat ? act.seat.yaw : Math.atan2(250 - act.z, 500 - act.x); act.sit = act.seat ? 1 : 0; act.wait = !o.turn; }
      if (o.at) { act.posed = true; [act.x, act.z, act.face] = o.at; act.speed = act.bend = act.sit = 0; act.seat = act.way = null; act.wait = true; }
      if (o.stay || o.at) goal = [act.x, act.z];
      const chair = !o.turn && !o.at && goal === act.spot ? act.seat : null, far = Math.hypot(goal[0] - act.x, goal[1] - act.z);
      if (o.jump && (bend || !o.turn)) { act.x = goal[0]; act.z = goal[1]; act.way = null; act.speed = 0; if (bend) { act.face = act.plan.q.yaw; act.bend = 1; } else { act.face = chair ? chair.yaw : Math.atan2(250 - act.z, 500 - act.x); act.sit = chair ? 1 : 0; } }
      act.shuffle *= 1 - rate(dt, .06);
      // Hands busy with the cue: only while standing still.
      const does = act.bend < .02 && act.sit < .02 && far <= 5 ? o.does || '' : '', now = does && (!act.fuss || act.doing === does); if (now) act.doing = does;
      act.fuss = now ? Math.min(1, act.fuss + dt / .7) : Math.max(0, act.fuss - dt / .55);
      if (o.show2) { const s = o.show2, q = rate(dt, o.inside ? .05 : .12); act.roll += (s.roll - act.roll) * q; act.slide += (s.slide - act.slide) * q; act.near += (s.near - act.near) * q; }
      act.idle = clamp(act.idle + (act.wait && !act.seat && act.speed < 20 && act.bend < .02 && !act.fuss ? dt : -dt) / .55, 0, 1); if (o.jump || o.at) act.idle = act.wait && !act.seat ? 1 : 0;
      // First stand up, then go, then bend or sit down.
      if (far > 5 && (act.bend > 0 || act.sit > 0)) { act.bend = Math.max(0, act.bend - dt / (.85 * (act.plan?.slow || 1))); act.sit = Math.max(0, act.sit - dt / 1.0); }
      else if (far > 5) {
        if (!act.way || Math.hypot(act.way.to[0] - goal[0], act.way.to[1] - goal[1]) > 4) { act.way = route([act.x, act.z], goal); act.way.to = goal; act.gone = 0; }
        const left = act.way.long - act.gone, top = clamp(330 + act.way.long * .32, 380, 780); act.speed = Math.min(act.speed + 1500 * dt, top, Math.sqrt(Math.max(0, 2 * 900 * left)) + 40);
        act.gone = Math.min(act.way.long, act.gone + act.speed * dt); const [x, z, w] = act.way.point(act.gone); act.x = x; act.z = z; act.pace = clamp(act.speed / 480, .7, 1.35);
        act.step += act.speed * dt / (2 * 82 * k * act.pace / .6); act.face += wrap(w - act.face) * rate(dt, .11);
      } else {
        act.way = null; act.speed = Math.max(0, act.speed - 1800 * dt);
        const to = bend ? act.plan.q.yaw : chair ? chair.yaw : act.gaze ?? (o.does === 'show' && o.facing != null ? o.facing : Math.atan2(250 - act.z, 500 - act.x)), off = wrap(to - act.face); act.face += off * rate(dt, bend ? .12 : .2); if (Math.abs(off) > .2) { act.step += dt * 1.5; act.shuffle += (1 - act.shuffle) * rate(dt, .05); }
        if (act.fuss > .05) bend = 0;
        if (bend && Math.abs(off) < .5) act.bend = Math.min(1, act.bend + dt / (1.1 * (act.plan.slow || 1))); else if (!bend) { act.bend = Math.max(0, act.bend - dt / (.85 * (act.plan?.slow || 1))); if (!act.bend) act.wait = !o.turn; }
        if (chair && Math.abs(off) < .3 && !act.bend) act.sit = Math.min(1, act.sit + dt / 1.25); else if (!chair) act.sit = Math.max(0, act.sit - dt / 1.0);
      }
      if (!act.sit && act.seat && !chair && !o.seats) act.seat = null;
      // Two people never stand inside one another: whoever is not at the table gives way.
      const q = o.turn || act.sit > .05 || o.at || o.jump ? null : o.other;
      if (q?.visible) {
        const dx = act.x - q.place[0], dz = act.z - q.place[1], d = Math.hypot(dx, dz), room = 200 * k;
        if (d < room) {
          const out = d > 2 ? [dx / d, dz / d] : unit([act.x - 500, 0, (act.z - 250) * 2]).filter((v, i) => i !== 1), by = seen ? Math.min(room - d, 420 * dt) : room - d;
          [act.x, act.z] = pushOut(act.x + out[0] * by, act.z + out[1] * by, OUT + 46 * k); act.way = null;
        }
      }
      // The eyes go to and fro between the two balls until the cue is drawn for good.
      act.nod += ((o.swing || act.time * .8 % 2 < 1 ? 0 : 1) - act.nod) * rate(dt, .10);
      const ln = line || act.line; if (line) act.line = line;
      act.ready = mine && act.bend >= 1 && act.speed < 1;
      const moving = act.speed > 1 || act.fuss > 0 || act.idle > 0 && act.idle < 1 || act.bend !== (bend ? 1 : 0) || act.sit !== (chair ? 1 : 0) || far > 5 || !!act.job;
      // Nobody works out or draws a person behind the camera.
      if (o.sees && !o.inside && act.bend < .02 && !o.sees(act.x, -80, act.z, 330 * k)) { root.visible = false; cue.on = false; act.seen = false; return moving; }
      act.seen = true;
      lean.value = smooth(.15, .8, act.bend); for (const m of dark) m.visible = lean.value > 0;
      // Standing, the eyes go down to the table more than the head does, and the lids with them.
      const low = clamp((act.headDown || 0) * .55, 0, .32) * (1 - act.bend); shared.glance.value = 4.6 * Math.sin(low); shared.blink.value = Math.max(shared.blink.value, low * .9);
      const {out, kindL} = pose(ln); shared.bones.value.set(bones.solve(out));
      // A hand that takes another shape: the new one fades in, then the old one goes.
      if (kindL !== act.kind) { act.was = o.jump ? '' : act.kind; act.kind = kindL; act.mix = 0; }
      act.mix = Math.min(1, act.mix + dt / .16);
      const near = Math.min(Math.hypot(o.eye.x - act.x, o.eye.z - act.z), Math.hypot(o.eye.x - bones.at.chest[0], o.eye.y - bones.at.chest[1], o.eye.z - bones.at.chest[2]));
      // Who only waits must not hide the table from somebody watching: the same measure as in room3d.js.
      let hides = 0;
      if (o.clear && !o.turn) {
        const R = [930, 340, 680], C = [500, -20, 250], E = [o.eye.x, o.eye.y, o.eye.z], P = [act.x, bones.at.chest[1], act.z], e = E.map((v, i) => (v - C[i]) / R[i]), d = P.map((v, i) => (v - E[i]) / R[i]);
        const t = -dot(e, d) / dot(d, d), miss = Math.hypot(...e.map((v, i) => v + d[i] * t)); hides = Math.max((1 - smooth(.95, 1.25, miss)) * smooth(1.02, 1.16, t), 1 - smooth(330, 560, near));
      }
      shared.veil.value = o.inside ? 0 : Math.max(hides, 1 - smooth(120, 190, near)); for (const m of skull) m.visible = !o.inside; if (shared.veil.value > .97) { root.visible = false; cue.on = false; }
      for (const n of ['calmL', 'bridgeL', 'standL', 'gripL', 'gripR']) {
        const h = hands[n], old = n === act.was && act.mix < 1, on = n === 'gripR' || n === kindL || old; h.all.forEach((m, i) => { m.visible = on && (!i || lean.value > 0 && !old); }); if (!on) continue;
        h.thin.value = Math.max(shared.veil.value, n === 'gripR' || !act.was ? 0 : old ? smooth(.5, 1, act.mix) : 1 - smooth(0, .5, act.mix));
        // a rigid part: its own frame sits on the wrist
        const m = bones.R['hand' + h.side], p = bones.at['hand' + h.side]; for (let r = 0; r < 3; r++) { h.bones[r * 4] = m[r * 3] * k; h.bones[r * 4 + 1] = m[r * 3 + 1] * k; h.bones[r * 4 + 2] = m[r * 3 + 2] * k; h.bones[r * 4 + 3] = p[r]; }
      }
      return moving || !o.turn;
    }
    // The mechanical bridge: its handle lies towards the player, held by the left hand.
    function restSpot(line) {
      const p = act.plan, t = bones.trunkOf(p.q), L = bones.joint(t, 'L'), a = line.under, d = unit([L[0] - a[0], 0, L[2] - a[2]]), reachTo = bones.L1 + bones.L2 - 14; let far = Math.hypot(L[0] - a[0], L[2] - a[2]);
      const y = 19, down = Math.sqrt(Math.max(400, reachTo * reachTo - (L[1] - y) ** 2)) * .86; far = Math.max(120, far - down); p.restHand = [a[0] + d[0] * far, y, a[2] + d[2] * far];
    }
    // A place to wait: in sight, but never between the player and the shot.
    const places = [[-235, -150], [500, -262], [1235, -150], [1262, 250], [1235, 650], [500, 762], [-235, 650], [-262, 250]];
    function choose(o) {
      if (o.seats) {
        const s = o.seats[(o.slot || 0) % o.seats.length]; if (act.seat?.of === s) return;
        // A seat: middle and direction in the room, height, how far back one sits.
        const yaw = Math.atan2(Math.cos(s[2]), Math.sin(s[2])), h = level(yaw), stool = !!s[4], deep = stool ? -14 : 6, far = deep + bones.T1 * .97;
        act.seat = {of: s, x: 500 + s[0], z: 250 + s[1], yaw, top: s[3], stool, deep}; act.spot = [act.seat.x + h[0] * far, act.seat.z + h[2] * far]; act.sit = 0; return;
      }
      if (act.seat && !act.sit) { act.seat = null; act.spot = null; }
      const e = o.eye, w = o.aim, bad = p => { const d = Math.hypot(p[0] - e.x, p[1] - e.z), a = Math.abs(wrap(Math.atan2(p[1] - e.z, p[0] - e.x) - w)); return (d < 420 ? 6 + (420 - d) * .02 : 0) + (a < .24 ? 3 : 0) + (a < 1.2 && outside(p[0], p[1], 0) > 0 && d < Math.hypot(500 - e.x, 250 - e.z) ? 2.5 : 0) + (a > 1.9 ? .4 : 0) + Math.abs(a - .62) * .5 + (o.other?.visible && Math.hypot(p[0] - o.other.place[0], p[1] - o.other.place[1]) < 260 ? 3 : 0); };
      const here = act.spot && bad(act.spot); if (act.spot && here < 2.4) return;
      if (act.spot && (act.hold = (act.hold || 0) + act.dt) < 1.1) return; act.hold = 0;
      let best = null, low = 1e9; for (const p of places) { const c = bad(p) + Math.hypot(p[0] - act.x, p[1] - act.z) / 1400; if (c < low) { low = c; best = p; } }
      if (!act.spot || low < here - .6) act.spot = best;
    }
    // Light of the room the person stands in.
    function room(r) { shared.probe.value = r?.probe || blank; shared.range.value = r?.probe ? r.range : .35; shared.power.value = .62 * (r?.power ?? 1); shared.sky.value = .8 * (r?.sky ?? 1); }
    return {root, set, update, cue, act, room, cloth(c) { shared.cloth.value.set(c.r, c.g, c.b); },
      get ready() { return ready; }, get who() { return who; }, get visible() { return visible; }, get set0() { return !!act.ready; }, get high() { return visible && bones?.at.head ? bones.at.head[1] + 48 * bones.k : 0; }, get place() { return [act.x, act.z]; },
      // Eyes, and the cue if it is held up to be looked at, for a camera that looks at this person or through these eyes.
      get eye() { return act.eye; }, get elbow() { return act.seen && act.bend > .3 ? bones?.at.foreR : null; }, get top() { const k = bones ? bones.k : 1; return act.seen && act.eye ? act.eye : [act.x, FLOOR + bones?.tall * mix(1, .74, act.sit), act.z]; }, get seated() { return act.sit; }, bones: () => bones,
      dispose() { wanted = ''; clear(); scene.remove(root); for (const m of [skinned[40], skinned[300], skinned.hair, ...shades]) m.dispose(); blank.dispose(); }};
  };
  globalThis.createFigure.stance = stance; globalThis.createFigure.createBones = createBones;
})();

/* What a table is built of: rails, apron, legs, castings, pocket leathers. Every maker has a
   shape of his own (FORM); only what a ball can touch is the same everywhere. All of it is
   one mesh with one shader: what a surface is made of is told point by point. */
(() => {
  'use strict';
  const PI = Math.PI, HALF = PI / 2, OUT = 49, TOP = 19.6, FLOOR = -300, {mix} = Ease;
  // wood, polished metal, leather, lacquer, matt, carbon fibre, brushed metal, pearl, top of the rails, a lit panel
  const WOOD = 0, METAL = 1, LEATHER = 2, LACQUER = 3, MATT = 4, CARBON = 5, BRUSHED = 6, PEARL = 7, FACE = 8, LIGHT = 9;
  const vertex = 'attribute float kind; attribute vec3 tint; varying vec3 p, n, hue; varying float what; void main(){ p = position; n = normal; hue = tint; what = kind; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const fragment = `
    uniform sampler2D fibre, probe; uniform vec4 lamp, line1, line2, plates; uniform vec2 lampY, bend; uniform float fall; uniform vec3 ink1, ink2, plateHue, dark; uniform float range, power, sky, face, polish, figure;
    varying vec3 p, n, hue; varying float what;
    vec3 around(vec3 d, float blur){ vec2 q = vec2(atan(d.z,d.x)*.15915494+.5, acos(clamp(d.y,-1.,1.))*.31830989); vec3 m = textureLod(probe,q,blur).rgb*range; return m*m; }
    void main(){
      vec3 N = normalize(n), V = normalize(cameraPosition-p), a = hue; if (dot(N,V) < 0.) N = -N;
      int k = int(floor(what+.5)); bool top = k == 8; float lay = 0., laidK = 0.; vec3 laid = vec3(0.);
      vec2 q = abs(p.xz-vec2(500.,250.))-vec2(500.,250.);
      // How far out a point of the rail lies, measured along the shape of its outer edge.
      float e = 49.-bend.x, o = bend.y > .5 ? max(max(q.x,q.y),(q.x+q.y-98.+bend.x)*.70711+49.) : e+length(max(q-e,0.))+min(max(q.x-e,q.y-e),0.);
      float w = fwidth(o)+.02, rough = .25, f0 = .04, bump = 0.; vec2 way = q.y > q.x ? vec2(p.x,p.z) : vec2(p.z,p.x);
      if (top) {
        k = int(face+.5);
        float s1 = smoothstep(w,-w,abs(o-line1.x)-line1.y), s2 = smoothstep(w,-w,abs(o-line2.x)-line2.y);
        // A line thinner than a pixel is drawn that much fainter.
        s1 *= step(0.,line1.y)*min(1.,line1.y*2.2/w); s2 *= step(0.,line2.y)*min(1.,line2.y*2.2/w);
        if (s1 > 0.) { lay = s1; laid = ink1; laidK = line1.z; } else if (s2 > 0.) { lay = s2; laid = ink2; laidK = line2.z; }
        if (plates.x > 3.5) { float d = plates.y-min(length(abs(p.xz-vec2(500.,250.))-vec2(500.+plates.z,250.+plates.z)),length(vec2(p.x-500.,abs(p.z-250.)-250.-plates.w))); d = max(d,max(min(q.x,q.y)+plates.y*.35,min(plates.y*.72-abs(p.x-500.),q.y-plates.w))); if (d > 0.) { a = plateHue; k = 2; lay = 0.; } else if (d > -w*1.5-.3) a *= .3; }
        // Castings round the pockets.
        if (plates.x > .5 && plates.x < 3.5) {
          float d = plates.x < 1.5 ? (q.x+q.y-plates.y)*.70711 : plates.x < 2.5 ? min(q.x,q.y)+plates.y : length(vec2(500.,250.)-abs(p.xz-vec2(500.,250.))+vec2(4.))*-1.+plates.y;
          if (plates.z > 0.) d = max(d,min(plates.z-abs(p.x-500.),q.y));
          if (d > 0.) { a = plateHue; k = int(plates.w+.5); lay = 0.; } else if (d > -w*1.5-.35) a *= .25;
        }
      }
      // Castings are poured round the edge of the rail as well.
      else if (p.y > -fall && p.y > -122. && plates.x > .5 && plates.x < 2.5) {
        float t = clamp((8.-p.y)/(fall+8.),0.,1.), d = p.y > 8. ? min(q.x,q.y)+plates.y : t < 1. ? min(q.x,q.y)+(plates.y+14.)*sqrt(1.-t*t)-14.-10.*t : -9.; if (plates.z > 0. && p.y > -7.9) d = max(d,min(plates.z*(p.y > 8. ? 1. : .9-.02*(8.-p.y))-abs(p.x-500.),q.y));
        if (d > 0.) { a = plateHue; k = int(plates.w+.5); } else if (d > -w*1.5-.35) a *= .25;
      }
      if (!top && plates.x > 3.5 && p.y > -fall && k != 2) {
        float t = clamp((16.-p.y)/(16.+fall),0.,1.), c1 = sqrt(max(0.,1.-t*t*t)), d = max(min(q.x,q.y)+(plates.y*.62+12.)*c1-12.-8.*t,min(plates.y*.80*c1-abs(p.x-500.),q.y));
        if (d > 0.) { a = plateHue; k = 2; } else if (d > -w*1.5-.3) a *= .3;
      }
      if (k == 0) {
        // Boards: fibres along each rail, upright in the legs, with the lighter and darker years of the tree.
        vec2 u = top || p.y > -12. ? vec2(way.x,way.y+p.y) : p.y > -122. ? vec2(way.x+way.y*.2,p.y*1.02) : vec2(p.y*1.6,p.x*.9+p.z*1.1);
        // On a cut corner the fibres run across the cut.
        if (!top && bend.y > .5 && p.y > -122. && abs(abs(N.x)-abs(N.z)) < .3) u.x = dot(p.xz,vec2(-N.z,N.x));
        float g = texture2D(fibre,u/vec2(820.,132.)).r, h = textureLod(fibre,u/vec2(2600.,420.)+vec2(.31,.57),4.).r, pore = texture2D(fibre,u/vec2(240.,37.)+vec2(.7,.13)).r;
        float fine = 1.-smoothstep(.5,2.6,fwidth(u.x)+fwidth(u.y)); pore = mix(.6,pore,fine); g = mix(.56,g,.35+.65*fine);
        float year = .5+.5*sin((u.y*.42+h*7.+sin(u.x*.011)*2.2)*1.35); float t = clamp(.5+(g-.56)*1.9+(year-.5)*.42*figure,0.,1.);
        a = mix(dark,a*1.14,t)*(.86+.26*pore); a = mix(vec3(dot(a,vec3(.35,.5,.15))),a,.86); rough = .18+.35*(1.-polish); f0 = .045;
        // The joint of two boards in the corner.
        if (top && min(q.x,q.y) > 0.) a *= mix(.35,1.,smoothstep(.0,w*.8+.18,abs(q.x-q.y)*.7071));
      } else if (k == 1) { f0 = .62; rough = .10; }
      else if (k == 2) { float g = texture2D(fibre,p.xz*.021+p.y*.017).r*texture2D(fibre,p.zx*.033+p.y*.023).r; a *= .8+.5*g; rough = .5; f0 = .05; }
      else if (k == 3) { rough = .06; f0 = .055; }
      else if (k == 4) { rough = .6; f0 = .03; }
      else if (k == 5) { vec2 c = (abs(N.y) > .6 ? p.xz : vec2(p.x+p.z,p.y))*.62; float i = mod(floor(c.x)+floor(c.y),4.) < 2. ? 1. : 0., far = 1.-smoothstep(.25,.9,fwidth(c.x)+fwidth(c.y)); a *= mix(1.,.62+.9*i,far); rough = .07; f0 = .06; }
      else if (k == 6) { float g = texture2D(fibre,way/vec2(190.,9.)).r; a *= .82+.34*g; f0 = .5; rough = .34; }
      else if (k == 9) { rough = .5; }
      else if (k == 7) { a *= .9+.25*sin(p.x*.9+V.x*9.)*sin(p.z*1.1+V.z*7.); rough = .12; f0 = .08; }
      if (bump != 0.) { vec3 px = dFdx(p), py = dFdy(p); vec3 r1 = cross(py,N), r2 = cross(N,px); float det = dot(px,r1); vec3 s = sign(det)*(dFdx(bump)*r1+dFdy(bump)*r2); s *= min(1.,abs(det)*.4/max(length(s),1e-6)); N = normalize(abs(det)*N-s); }
      float metal = k == 1 || k == 6 ? 1. : 0.;
      if (lay > 0.) { a = mix(a,laid,lay); bool m2 = laidK == 1. || laidK == 6.; metal = mix(metal,m2 ? 1. : 0.,lay); f0 = mix(f0,m2 ? .6 : .06,lay); rough = mix(rough,.12,lay); }
      // The lamps over the table: full on the rails, past the edge only what the shades let out.
      float key = 0.; for (int i = -1; i < 2; i++) { vec3 L = vec3(lamp.x+float(i)*lampY.y-p.x,lampY.x-p.y,lamp.y-p.z); float d2 = dot(L,L); key += max(0.,dot(N,L)/sqrt(d2))*lampY.x*lampY.x/(d2+14000.); }
      float side = max(q.x,q.y), low = smoothstep(-300.,-60.,p.y), under = p.y < -78. ? mix(.34,1.,smoothstep(-70.,46.,side)) : 1.; key *= mix(.35,1.,smoothstep(11.,19.,p.y));
      vec3 fill = around(normalize(N*.8+vec3(0.,.12,0.)),5.)*sky*(.55+.45*low)*under+vec3(.055,.052,.05)*(.5+.5*low);
      vec3 light = vec3(1.,.97,.925)*key*.47*power+fill*1.25;
      // Under the overhang of the rails it is darker, and darker again towards the floor.
      float shelf = p.y < -7. && p.y > -122. && side > 12. ? mix(.5,1.,smoothstep(-7.,-21.,p.y))*mix(1.,.70,smoothstep(-28.,-96.,p.y)) : 1.; light *= shelf;
      // What the polish mirrors: the room, and the lamps as long bright strips.
      vec3 R = reflect(-V,N); vec3 room = around(R,rough*7.)*sky; room = room/(1.+.9*max(room.r,max(room.g,room.b))); float strip = 0.;
      if (R.y > .02) { float t = (lampY.x-p.y)/R.y; vec2 h = p.xz+R.xz*t; float soft = 7.+rough*t*.75; for (int i = -1; i < 2; i++) { vec2 b = abs(h-vec2(lamp.x+float(i)*lampY.y,lamp.y))-lamp.zw; strip += smoothstep(soft,-soft,max(b.x,b.y))*min(1.,90./(soft+60.)); } }
      vec3 mirror = room*(p.y > 14. ? .8 : mix(.34,1.,metal)*(.55+.45*low))*under+vec3(1.9,1.8,1.66)*strip*power*(p.y > 14. ? 1. : .25);
      // Bare metal and lacquer on the sides show the dark floor below and the bright room above a soft horizon.
      if (p.y < 14.) { float sky2 = smoothstep(-.22,.30,R.y+.05*sin(R.x*5.+R.z*3.)), glow = .10+.95*sky2+.55*exp(-pow((R.y-.16)/.10,2.)); mirror = mix(mirror,(mirror*.55+vec3(.30,.29,.275)*glow)*shelf*(.45+.55*low),max(metal,(k == 3 || k == 5) ? .5 : 0.)); if (k == 3 || k == 5) mirror *= .62; }
      float fres = pow(1.-max(dot(N,V),0.),5.); vec3 F = mix(vec3(f0+(1.-f0)*fres*(1.-rough*.85)*(p.y > 14. ? .8 : k == 3 || k == 5 ? .75 : .30)),a*(.72+.28*fres),metal);
      vec3 c = mix(a*light*(1.-F.g)+F*mirror,a*light*.26+F*mirror*1.1,metal);
      c /= 1.+.42*max(0.,max(c.r,max(c.g,c.b))-.42);
      if (k == 9) c = hue*(.75+.35*smoothstep(-300.,-90.,p.y));
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }`;

  /* ---- the makers.
     edge: shape of the outer corner (round, cut, square) and its size; rail: profile from the top
     outwards and down, as [out, height]; apron: the same below it; legs: which, and with what. */
  /* Drawn after photographs of the real ones. trim: how many steps of the rail's edge are bare
     metal. cast: castings round the pockets [kind of cut, size, half width in the middle, what of],
     fall: how far those of the corners run down the apron, narrowing like a drop. */
  const edge = [[46.6, TOP], [48.2, 19.2], [49, 18], [49, 9], [48, 8], [48, -6], [47.4, -8]], soft = [[44.6, TOP], [46.8, 19.2], [48.4, 17.8], [49, 15.4], [49, -2], [48.2, -6], [47, -8]];
  const slope = (o, y, far = 24) => [[47.4, -8], [46.6, -12], [o + 9, -58], [o, y - 4], [o - 3, y]];
  const FORM = {
    aileex: {edge: ['round', 30], rail: edge, trim: 4, apron: slope(34, -78), legs: 'arch', cast: [2, 26, 44, METAL], fall: 74, plate: -40, name: '#f2f2f2', paint: {top: '#4a2016', side: '#2c0f0c', leg: '#26100c', metal: '#c9ccd1', sight: '#f4f2ea'}},
    hollywood: {edge: ['round', 26], rail: edge, trim: 4, apron: slope(38, -80), legs: 'arch', slats: 1, box: 1, cast: [2, 24, 42, METAL], fall: 88, plate: -40, name: '#f4f4f4', paint: {top: '#1d1c1e', side: '#1a191b', leg: '#151416', metal: '#c4c7cc', sight: '#f2f2ee'}},
    aplus: {edge: ['round', 14], rail: soft, railKind: MATT, apron: [[47, -8], [47, -70], [45, -73], [42, -74]], apronKind: LACQUER, legs: 'vee', plate: -40, name: '#f4f4f4', paint: {top: '#17181b', side: '#141518', leg: '#121316', metal: '#8f949c', sight: '#f2f2ee'}},
    mit: {edge: ['round', 34], rail: edge, trim: 4, railKind: LACQUER, apron: slope(36, -80), apronKind: LACQUER, legs: 'arch', box: 1, cast: [2, 27, 46, METAL], fall: 46, plate: -40, name: '#5d6168', paint: {top: '#e9e8e4', side: '#dfdeda', leg: '#dddcd8', metal: '#c9ccd1', sight: '#2a2c31'}},
    min: {edge: ['round', 34], rail: edge, trim: 4, railKind: MATT, apron: [[47.4, -8], [47, -12], [47, -62], [44, -74], [38, -80]], apronKind: LACQUER, legs: 'post', cast: [2, 25, 43, LACQUER], castHue: '#eceae5', plate: -38, name: '#f4f4f4', paint: {top: '#26272a', side: '#131417', leg: '#101114', metal: '#c2c5cb', sight: '#f2f2ee'}},
    gabriels: {edge: ['round', 30], rail: edge, trim: 0, apron: [[47.4, -8], [46.6, -12], [43, -46], [30, -84], [18, -108], [14, -110]], apronKind: LACQUER, legs: 'drum', cast: [2, 24, 42, METAL], fall: 78, plate: -32, name: '#f2f2f2', paint: {top: '#a9793f', side: '#151619', leg: '#101113', metal: '#a39a90', sight: '#2a1c10'}},
    gc6: {edge: ['round', 32], rail: edge, trim: 4, apron: slope(36, -80), legs: 'gate', box: 2, cast: [2, 25, 44, BRUSHED], fall: 70, plate: -40, name: '#e9e6df', paint: {top: '#4b3325', side: '#4a3022', leg: '#452c1f', metal: '#d3d6da', sight: '#f4f2ea'}},
    goldcrown: {edge: ['round', 36], rail: edge, trim: 4, apron: slope(32, -76), legs: 'gate', box: 1, cast: [2, 27, 46, METAL], fall: 40, plate: -38, name: '#e9e6df', paint: {top: '#5a2318', side: '#4f1e15', leg: '#471a12', metal: '#cfd2d6', sight: '#f4f2ea'}},
    connelly: {edge: ['round', 30], rail: soft, apron: [[47, -8], [45, -11], [44, -16], [40, -60], [35, -84], [33, -87]], legs: 'claw', arch: 1, panels: 1, leather: '#1d1512', net: 1, plate: -46, paint: {top: '#5b3520', side: '#4f2d1b', leg: '#4a2918', sight: '#efe6d2'}},
    schmidt: {edge: ['round', 24], rail: soft, apron: [[47, -8], [45, -11], [45, -74], [43, -78]], legs: 'square', leather: '#17110f', net: 1, plate: -44, paint: {top: '#5d1f16', side: '#561c14', leg: '#4f1911', sight: '#efe6d2'}},
    olhausen: {edge: ['round', 28], rail: soft, apron: [[47, -8], [45, -11], [43, -20], [41, -62], [38, -80], [36, -83]], legs: 'claw', arch: 1, leather: '#101012', net: 1, plate: -44, paint: {top: '#4a3022', side: '#442b1e', leg: '#40281b', sight: '#efe6d2'}},
    rasson: {edge: ['round', 26], rail: edge, trim: 4, railKind: MATT, apron: [[47.4, -8], [47, -11], [47, -66], [45, -70], [40, -72]], apronKind: LACQUER, legs: 'pyramid', cast: [2, 23, 41, METAL], plate: -38, name: '#f4f4f4', paint: {top: '#2b2d31', side: '#101114', leg: '#0e0f12', metal: '#c6c9ce', sight: '#f2f2ee'}},
    diamond: {edge: ['cut', 24], rail: [[46.4, TOP], [48.4, 19], [49, 17.4], [49, 6], [46, -2], [42.5, -6], [41.5, -8]], railKind: LACQUER, apron: [[41.5, -8], [41, -10], [41, -126], [39, -128]], apronKind: LACQUER, legs: 'corner', plate: -40, name: '#f4f4f4', deepBody: 1, paint: {top: '#121214', side: '#101012', leg: '#0e0e10', sight: '#f4f4f0'}},
    apex: {edge: ['round', 32], rail: soft, railKind: MATT, apron: [[47, -8], [46.6, -12], [44, -58], [38, -74], [34, -78]], apronKind: LACQUER, legs: 'glow', plate: -38, name: '#f4f4f4', paint: {top: '#1b1c1f', side: '#121316', leg: '#0f1013', metal: '#8f949c', sight: '#e9ebee'}},
    chinese: {edge: ['cut', 16], rail: [[45, TOP], [47.4, 19], [48.6, 17], [49, 14], [48.6, 10], [47, 8], [47, -8]], railHue: [5, '#c9a46a', BRUSHED], apron: [[47, -8], [47, -10], [40, -12], [40, -62], [38, -66]], legs: 'six', leather: '#e8e6e0', hooks: 1, plate: 0, name: '#2b1a10', paint: {top: '#1d1310', side: '#3c0d14', leg: '#c9a46a', metal: '#d9dade', sight: '#1d1310'}, sight: 'none'},
    snooker: {edge: ['cut', 16], rail: [[45, TOP], [47.4, 19], [48.6, 17], [49, 14], [48.6, 10], [47, 8], [47, -8]], railHue: [5, '#b3ad95', BRUSHED], apron: [[47, -8], [47, -10], [40, -12], [40, -62], [38, -66]], legs: 'eight', leather: '#e6d3c0', hooks: 1, plate: 0, name: '#1d1310', paint: {top: '#241512', side: '#2c0f16', leg: '#b3ad95', metal: '#d9dade', sight: '#241512'}, sight: 'none'},
    carom: {edge: ['square', 7], rail: soft, apron: [[47, -8], [44, -11], [44, -78], [41, -82]], legs: 'plinth', plate: -44, name: '#d9b978', paint: {top: '#6b4026', side: '#5c361f', leg: '#55311c', metal: '#b98d3c', sight: '#f4f2ea'}},
    plain: {edge: ['round', 34], rail: edge, trim: 4, apron: slope(34, -78), legs: 'post', plate: -40, paint: {top: '#26272a', side: '#131417', leg: '#101114', metal: '#c2c5cb', sight: '#f2f2ee'}}
  };
  FORM.three = FORM.carom;
  const idOf = (name, mode) => Object.keys(Catalog.tables).find(k => Catalog.tables[k].name === name) || (FORM[mode] && /heyball|snooker|carom/.test(name) ? mode : 'plain');

  globalThis.createBody = (T, kit, {look, name, mode, hole}) => {
    const id = idOf(name, mode), F = FORM[id], P = [], N = [], C = [], K = [], col = new T.Color(), v = new T.Vector3(), m = new T.Matrix4(), nm = new T.Matrix3(), quat = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
    look = {...look, ...F.paint};
    const put = (p, n, c, k) => { P.push(...p); N.push(...n); C.push(c.r, c.g, c.b); K.push(k); };
    function add(geo, color, k, x = 0, y = 0, z = 0, turn = 0) {
      const g = geo.index ? geo.toNonIndexed() : geo, {position, normal} = g.attributes; m.compose(v.set(x, y, z), quat.setFromAxisAngle(up, turn), one); nm.getNormalMatrix(m); col.set(color); const c = col.clone();
      for (let i = 0; i < position.count; i++) { v.fromBufferAttribute(position, i).applyMatrix4(m); const p = [v.x, v.y, v.z]; v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize(); put(p, [v.x, v.y, v.z], c, k); }
    }
    const box = (w, h, d, color, k, x, y, z, turn) => add(new T.BoxGeometry(w, h, d), color, k, x, y, z, turn);
    const quad = (a, b, c, d, color, k) => { col.set(color); const e = col.clone(), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1; for (const q of [a, b, c, a, c, d]) put(q, n.map(t => t / l), e, k); };
    // A block that grows thinner from y0 down to y1, or leans: middle, width and depth above and below.
    function taper(x0, z0, w0, d0, y0, x1, z1, w1, d1, y1, color, k) {
      const a = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x0 + i * w0 / 2, y0, z0 + j * d0 / 2]), b = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x1 + i * w1 / 2, y1, z1 + j * d1 / 2]);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(a[i], a[j], b[j], b[i], color, k); } quad(a[3], a[2], a[1], a[0], color, k); quad(b[0], b[1], b[2], b[3], color, k);
    }
    // The corner is never cut so far that the wood behind the pocket grows thin.
    const shapeOf = F.edge[0], far = Math.max(0, ...(Physics.holes || []).filter(h => !h.mid).map(h => h.d * Math.SQRT2 + h.r + 3.7)) + 4.5 + OUT - F.rail[0][0], size = far < 7 ? F.edge[1] : Math.max(5, Math.min(F.edge[1], shapeOf === 'cut' ? 98 - far * Math.SQRT2 : (OUT * Math.SQRT2 - far) / (Math.SQRT2 - 1)));
    // The outline of the table, o beyond the cushions: always the same number of points.
    function border(o) {
      const r = Math.max(1.5, size + o - OUT), pts = [], at = [[1000 + o, 500 + o, 1, 1], [1000 + o, -o, 1, -1], [-o, -o, -1, -1], [-o, 500 + o, -1, 1]];
      at.forEach(([x, z, i, j], n) => {
        if (shapeOf === 'cut') { const a = [[x, z - j * r], [x - i * r, z]]; pts.push(...(n % 2 ? a.reverse() : a)); }
        else { const cx = x - i * r, cz = z - j * r, w0 = [HALF, 0, -HALF, -PI][n], steps = shapeOf === 'square' ? 3 : 12; for (let s = 0; s <= steps; s++) { const w = w0 - HALF * s / steps; pts.push([cx + r * Math.cos(w), cz + r * Math.sin(w)]); } }
      });
      if (shapeOf === 'cut') { // one way round: bottom right, top right, top left, bottom left
        const a = [[1000 + o - r, 500 + o], [1000 + o, 500 + o - r], [1000 + o, -o + r], [1000 + o - r, -o], [-o + r, -o], [-o, -o + r], [-o, 500 + o - r], [-o + r, 500 + o]]; return a;
      }
      return pts;
    }
    const smooth = shapeOf !== 'cut';
    function loft(profile, paint) {
      const rings = profile.map(([o, y]) => border(o).map(q => [q[0], y, q[1]])), n = rings[0].length, hs = [];
      for (let j = 0; j < n; j++) { const a = rings[0][j], b = rings[0][(j + 1) % n], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; hs.push([-dz / l, dx / l]); if (hs[j][0] * ((a[0] + b[0]) / 2 - 500) + hs[j][1] * ((a[2] + b[2]) / 2 - 250) < 0) hs[j] = hs[j].map(t => -t); }
      const at = j => { const a = hs[(j + n - 1) % n], b = hs[j], c = a[0] * b[0] + a[1] * b[1]; if (c < .8) return b; const s = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...s); return [s[0] / l, s[1] / l]; };
      for (let i = 0; i + 1 < profile.length; i++) {
        const [o0, y0] = profile[i], [o1, y1] = profile[i + 1], l = Math.hypot(o1 - o0, y1 - y0) || 1, side = (y0 - y1) / l, rise = (o1 - o0) / l, [color, k] = paint(i); col.set(color); const c = col.clone();
        for (let j = 0; j < n; j++) {
          const j2 = (j + 1) % n, h0 = smooth ? at(j) : hs[j], a2 = smooth ? at(j2) : hs[j], h1 = smooth && hs[j][0] * a2[0] + hs[j][1] * a2[1] < .8 ? hs[j] : a2, n0 = [h0[0] * side, rise, h0[1] * side], n1 = [h1[0] * side, rise, h1[1] * side];
          const A = rings[i][j], B = rings[i][j2], D = rings[i + 1][j], E = rings[i + 1][j2]; for (const [q, e] of [[A, n0], [B, n1], [E, n1], [A, n0], [E, n1], [D, n0]]) put(q, e, c, k);
        }
      }
    }
    const shape = pts => new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
    const railKind = F.railKind ?? WOOD, apronKind = F.apronKind ?? WOOD, metal = look.metal || '#b9bec6';
    // ---- top of the rails, their outer edge, the apron, the floor of the body
    const top = shape(border(F.rail[0][0])); top.holes.push(new T.Path(hole.map(([x, z]) => new T.Vector2(x, -z)))); add(new T.ShapeGeometry(top, 24).rotateX(-HALF), look.top, FACE, 0, TOP, 0);
    loft(F.rail, i => i < (F.trim || 0) ? [metal, METAL] : F.railHue && i >= F.railHue[0] ? [F.railHue[1], F.railHue[2]] : [look.top, railKind]);
    loft(F.apron, i => F.band && i >= F.band[0] - 1 && i < F.band[0] + F.band[1] - 1 + (F.band[1] > 1 ? 0 : 0) ? [metal, BRUSHED] : F.band2?.some(([a, b]) => i >= a && i < b) ? [metal, METAL] : [look.side, apronKind]);
    { const last = F.apron.at(-1), low = shape(border(last[0])); add(new T.ShapeGeometry(low).rotateX(HALF).scale(1, 1, -1), '#08080a', MATT, 0, last[1], 0); }
    const bottom = F.apron.at(-1)[1];
    // Something on each of the four sides: along it, out from the cushion, up.
    const sides = f => { for (const [x, z, turn, len] of [[0, 0, 0, 1000], [1000, 0, -HALF, 500], [1000, 500, PI, 1000], [0, 500, HALF, 500]]) { const c = Math.cos(turn), n = Math.sin(turn); f((i, o) => [x + i * c - o * n, z - i * n - o * c], turn, len); } };
    const outAt = y => { for (let i = 0; i + 1 < F.apron.length; i++) { const [a, b] = [F.apron[i], F.apron[i + 1]]; if (y <= a[1] && y >= b[1]) return mix(a[0], b[0], (a[1] - y) / Math.max(.01, a[1] - b[1])); } return F.apron[0][0]; };
    // ---- sights
    if (F.sight !== 'none') sides((at, turn, len) => {
      for (let i = 125; i < len; i += 125) {
        if (i === 500 && mode !== 'carom' && mode !== 'three') continue;
        const [x, z] = at(i, 33), y = TOP + .12, flat = (pts, hue, kind, dx = 0) => { const s = new T.Shape(pts.map(q => new T.Vector2(q[0] + dx, q[1]))); add(new T.ShapeGeometry(s, 20).rotateX(-HALF), hue, kind, x, y, z, turn); };
flat([[-5.2, 0], [0, -2.7], [5.2, 0], [0, 2.7]], look.sight, PEARL);
      }
    });
    // ---- what stands out of the apron: raised panels, a row of little blocks under the rail
    const panel = '#' + new T.Color(look.side).lerp(new T.Color(look.top), .62).getHexString();
    if (F.panels) sides((at, turn, len) => {
      // One raised field with sloping edges to each stretch between two pockets, cut from the same board.
      const n = len === 1000 ? 2 : 1, y1 = bottom + 18, y0 = -24, o = outAt((y0 + y1) / 2);
      for (let i = 0; i < n; i++) { const a = len === 1000 ? i * 500 + 62 : 58, w = len === 1000 ? 376 : 384, [x, z] = at(a + w / 2, o - 1); const q = new T.Shape([[-w / 2, y1], [w / 2, y1], [w / 2, y0], [-w / 2, y0]].map(e => new T.Vector2(...e))); add(new T.ExtrudeGeometry(q, {depth: .6, bevelEnabled: true, bevelSize: 6, bevelThickness: 2.6, bevelSegments: 1, bevelOffset: -6}).translate(0, 0, .2), panel, WOOD, x, 0, z, turn); }
    });
    // ---- pockets that hang at the corners: leather bags with a shield, or nets on brass
    const holes = Physics.holes || [];
    if (F.net) for (const h of holes) {
      const dx = h.mid ? 0 : h.x < 500 ? -1 : 1, dz = h.y < 250 ? -1 : 1, l = Math.hypot(dx, dz), x = h.x + dx / l * (h.mid ? 20 : 24), z = h.y + dz / l * (h.mid ? 20 : 24), turn = Math.atan2(dx, dz), R = y => 23 * Math.pow(Math.max(.05, 1 - ((-y - 24) / 46) ** 2), .42);
      const at = (w, y, d) => [x + Math.sin(turn + w) * (R(y) + d), y, z + Math.cos(turn + w) * (R(y) + d)];
      for (const s2 of [-1, 1]) for (let n = -5; n <= 5; n++) for (let q = 0; q < 8; q++) { const y0 = -24 - q * 5, y1 = y0 - 5, w0 = n * .34 + s2 * q * .15, w1 = w0 + s2 * .15; if (Math.max(Math.abs(w0), Math.abs(w1)) > 1.75) continue; quad(at(w0 - .045, y0, s2 * .3), at(w0 + .045, y0, s2 * .3), at(w1 + .045, y1, s2 * .3), at(w1 - .045, y1, s2 * .3), '#6a4326', LEATHER); }
      for (let n = -7; n <= 7; n++) { const p = at(n * .24, -62, 0); box(1.5, 13, 1.5, '#6a4326', LEATHER, p[0], -68, p[2], turn + n * .24); }
    }

    // ---- legs
    const four = f => { for (const x of [150, 850]) for (const z of [105, 395]) f(x, z, x < 500 ? -1 : 1, z < 250 ? -1 : 1); }, leg = look.leg, B = -120, lathe = pts => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)).reverse(), 32), lathed = (pts, color, k, x, z) => add(lathe(pts), color, k, x, 0, z);
    const prism = (pts, depth, color, k, x, y, z, turn, bevel = 1.5) => { const s = new T.Shape(); pts(s); add(new T.ExtrudeGeometry(s, {depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 18}).translate(0, 0, -depth / 2), color, k, x, y, z, turn); };
    const LK = apronKind, FL = FLOOR;
    // A steel foot that can be screwed up and down.
    const foot = (x, z, r = 27) => lathed([[9, -268], [9, -284], [r - 4, -287], [r, -290], [r, FL], [0, FL]], '#c4c7cc', METAL, x, z);
    // A board between the legs with its lower edge cut to an arch. o: how far out, a: where it begins, deep: how far down at its ends.
    const skirt = (o, a, deep, rise, color, k, ends = true) => sides((at, turn, len) => {
      if (!ends && len < 1000) return; const e = len === 1000 || a < 90 ? a : a - 40, b = len - e, s2 = new T.Shape(); s2.moveTo(e, 1); s2.lineTo(e, -deep); s2.lineTo(e + 14, -deep); s2.bezierCurveTo(e + (b - e) * .22, -rise - (deep - rise) * .18, e + (b - e) * .34, -rise, len / 2, -rise); s2.bezierCurveTo(b - (b - e) * .34, -rise, b - (b - e) * .22, -rise - (deep - rise) * .18, b - 14, -deep); s2.lineTo(b, -deep); s2.lineTo(b, 1); s2.closePath();
      const [x, z] = at(0, o); add(new T.ExtrudeGeometry(s2, {depth: 9, bevelEnabled: false, curveSegments: 20}).translate(0, 0, -9), color, k, x, B, z, turn);
    });
    const turned = (x, z) => { box(66, 40, 66, leg, BRUSHED, x, -140, z); lathed([[19, -158], [31, -160], [34, -165], [31, -170], [23, -173], [22, -178], [29, -190], [35, -206], [35, -222], [30, -240], [23, -254], [22, -259], [29, -262], [31, -267], [28, -272], [22, -275], [27, -284], [30, -292], [26, FL], [0, FL]], leg, BRUSHED, x, z); };
    const LEGS = {
      arch() { four((x, z, i, j) => { taper(x + i * 2, z + j * 2, 96, 84, B, x + i * 16, z + j * 14, 58, 54, -284, leg, LK); foot(x + i * 16, z + j * 14); }); skirt(-58, 180, 86, 20, leg, LK); },
      post() { four((x, z, i, j) => { taper(x + i * 10, z + j * 8, 112, 76, B, x + i * 10, z + j * 8, 104, 70, -284, leg, LK); taper(x + i * 10, z + j * 8, 108, 74, -284, x + i * 10, z + j * 8, 110, 76, -293, metal, METAL); taper(x + i * 10, z + j * 8, 92, 60, -293, x + i * 10, z + j * 8, 92, 60, FL, '#0c0c0e', MATT); }); },
      vee() { for (const x of [190, 810]) { const s = x < 500 ? -1 : 1; for (const j of [-1, 1]) { taper(x, 250 + j * 46, 104, 92, B, x + s * 10, 250 + j * 158, 92, 40, -284, leg, LK); taper(x + s * 10, 250 + j * 158, 150, 52, -284, x + s * 10, 250 + j * 158, 156, 58, FL, leg, LK); quad([x + s * 53, B - 10, 250 + j * 78], [x + s * 53, B - 10, 250 + j * 83], [x + s * 56.6, -276, 250 + j * 173], [x + s * 56.6, -276, 250 + j * 168], '#e8e8ea', PEARL); } taper(x, 250, 96, 190, B, x, 250, 80, 90, -170, leg, LK); } taper(500, 250, 560, 90, B, 500, 250, 560, 60, -158, leg, LK); },
      gate() { for (const x of [165, 835]) { const s = x < 500 ? -1 : 1; prism(c => { c.moveTo(-176, 0); c.lineTo(176, 0); c.bezierCurveTo(172, -60, 164, -120, 160, -163); c.lineTo(104, -163); c.bezierCurveTo(92, -96, 60, -52, 0, -50); c.bezierCurveTo(-60, -52, -92, -96, -104, -163); c.lineTo(-160, -163); c.bezierCurveTo(-164, -120, -172, -60, -176, 0); c.closePath(); }, 78, leg, LK, x, B, 250, HALF, 3); for (const j of [-1, 1]) foot(x + s * 2, 250 + j * 132, 31); } skirt(-88, 120, 40, 10, leg, LK, false); },
      drum() { for (const x of [170, 830]) { taper(x, 250, 250, 420, B, x, 250, 170, 352, -196, side3, LK); for (const j of [-1, 1]) lathed([[46, -194], [47, -198], [47, -292], [44, FL], [0, FL]], '#2e3438', MATT, x, 250 + j * 122); } skirt(-40, 150, 62, 12, side3, LK, false); },
      pyramid() { for (const x of [225, 775]) { taper(x, 250, 200, 330, B, x, 250, 66, 76, -204, leg, LK); taper(x, 250, 66, 76, -204, x, 250, 196, 330, -282, leg, LK); taper(x, 250, 204, 340, -282, x, 250, 204, 340, -292, metal, METAL); taper(x, 250, 196, 332, -292, x, 250, 196, 332, FL, '#0c0c0e', MATT); } },
      corner() {},
      glow() { four((x, z, i, j) => { const cx = x + i * 14, cz = z + j * 6; taper(cx, cz, 124, 96, B, cx + i * 6, cz + j * 4, 92, 74, -288, leg, LK); taper(cx - i * 30, cz - j * 22, 84, 76, B, cx - i * 16, cz - j * 12, 66, 62, -284, '#8fd0ff', LIGHT); taper(cx + i * 6, cz + j * 4, 78, 62, -288, cx + i * 6, cz + j * 4, 78, 62, FL, '#0c0c0e', MATT); }); },
      claw() { const path = [[0, -120, 78], [0, -134, 78], [5, -136, 70], [12, -150, 66], [15, -168, 58], [11, -190, 46], [5, -214, 36], [2, -238, 30], [3, -256, 29], [8, -268, 33], [14, -278, 42], [17, -288, 47], [16, -296, 44], [15, -300, 38]]; four((x, z, i, j) => { const bx = i < 0 ? 43 - outB : 957 + outB, bz = j < 0 ? 43 - outB : 457 + outB; for (let n = 0; n + 1 < path.length; n++) { const [a, y0, w0] = path[n], [b, y1, w1] = path[n + 1]; round(bx + i * a * .7, bz + j * a * .7, w0, y0, bx + i * b * .7, bz + j * b * .7, w1, y1); } }); },
      square() { four((x, z, i, j) => { const bx = i < 0 ? 54 - outB : 946 + outB, bz = j < 0 ? 54 - outB : 446 + outB; taper(bx, bz, 104, 104, B, bx, bz, 104, 104, -134, look.side, LK); taper(bx, bz, 96, 96, -134, bx + i * 2, bz + j * 2, 62, 62, -290, leg, LK); taper(bx + i * 2, bz + j * 2, 66, 66, -290, bx + i * 2, bz + j * 2, 66, 66, FL, leg, LK); }); },
      six() { for (const x of [34, 500, 966]) for (const z of [34, 466]) turned(x, z); },
      eight() { for (const x of [34, 345, 655, 966]) for (const z of [34, 466]) turned(x, z); },
      plinth() { for (const x of [165, 835]) { taper(x, 250, 128, 372, B, x, 250, 100, 318, -272, leg, LK); taper(x, 250, 130, 352, -272, x, 250, 130, 352, FL, look.side, LK); } taper(500, 250, 560, 70, B, 500, 250, 560, 60, -160, look.side, LK); }
    };
    const side3 = look.side, outB = F.apron.at(-1)[0];
    // A piece of a leg with softened corners.
    function round(x0, z0, w0, y0, x1, z1, w1, y1) {
      col.set(leg); const e = col.clone(), n = 16, ring = (x, z, w, y) => Array.from({length: n}, (_, i) => { const a = i * 2 * PI / n, c = Math.cos(a), q = Math.sin(a), k = Math.pow(Math.abs(c) ** 4 + Math.abs(q) ** 4, -.25); return {p: [x + c * k * w / 2, y, z + q * k * w / 2], n: [c, 0, q]}; }), a = ring(x0, z0, w0, y0), b = ring(x1, z1, w1, y1), rise = (w0 - w1) / 2 / Math.max(1, y0 - y1);
      const nn = v2 => { const l = Math.hypot(1, rise); return [v2[0] / l, -rise / l, v2[2] / l]; };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const q of [a[i], a[j], b[j], a[i], b[j], b[i]]) put(q.p, nn(q.n), e, apronKind); }
    }
    { const from = P.length; LEGS[F.legs](); const k = (bottom + 2 - FLOOR) / (-118 - FLOOR); for (let i = from + 1; i < P.length; i += 3) P[i] = FLOOR + (P[i] - FLOOR) * k; }
    if (F.deepBody) for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = 500 + i * 492, z = 250 + j * 242; taper(x, z, 104, 104, -9, x - i * 6, z - j * 6, 62, 62, -290, leg, LK); taper(x - i * 6, z - j * 6, 54, 54, -290, x - i * 6, z - j * 6, 54, 54, FL, '#0c0c0e', MATT); }
    // The box at the end where the balls come back.
    if (F.box) { const x = -outAt(bottom + 2) + 2, y = bottom; box(70, 58, 216, look.side, LK, x + 33, y - 28, 250); box(1.6, 40, 190, '#060607', MATT, x - 2.6, y - 29, 250); for (const d of [-1, 1]) { box(2.4, 3, 200, metal, METAL, x - 3.4, y - 29 + d * 21.5, 250); box(2.4, 46, 3, metal, METAL, x - 3.4, y - 29, 250 + d * 98.5); } }
    // Wire runners below the pockets of the big green tables.
    if (F.hooks) for (const h of holes) if (!h.mid) { const sx = h.x < 500 ? 1 : -1, sz = h.y < 250 ? 1 : -1; for (const d of [0, 9, 18]) { const w = new T.CylinderGeometry(1.1, 1.1, 120, 8).rotateZ(HALF); add(w, '#1b1b1d', METAL, h.x + sx * 66, -66 - d * .9, h.y - sz * (16 - d)); } }

    // ---- one mesh of it all
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('tint', new T.Float32BufferAttribute(C, 3)); g.setAttribute('kind', new T.Float32BufferAttribute(K, 1));
    const {LAMP} = createGear, line = (l, d = 0) => l ? new T.Vector4(l[0], l[1], l[2], d) : new T.Vector4(0, -9, 0, 0), ink = l => { const c = new T.Color(l ? l[3] : '#000'); return new T.Vector3(c.r, c.g, c.b); }, hueOf = h => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b); };
    const fibre = kit.paint(1024, 256, c => {
      let q = 77; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; c.fillStyle = '#b4b4b4'; c.fillRect(0, 0, 1024, 256);
      for (let i = 0; i < 1500; i++) {
        const y = rnd() * 256, x = rnd() * 1024, l = 80 + rnd() * 420, d = rnd() < .62; c.strokeStyle = d ? 'rgba(20,10,4,' + (.05 + rnd() * .22) + ')' : 'rgba(255,240,220,' + (.04 + rnd() * .14) + ')'; c.lineWidth = .5 + rnd() * 1.7;
        for (const o of [0, -1024]) { c.beginPath(); c.moveTo(x + o, y); c.bezierCurveTo(x + o + l * .3, y + 3, x + o + l * .7, y - 3, x + o + l, y + 1); c.stroke(); }
      }
    }, {repeat: true, aniso: 8}); fibre.colorSpace = T.NoColorSpace;
    const blank = new T.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1); blank.needsUpdate = true;
    const darkOf = new T.Color(look.top).multiplyScalar(.34), U = {fibre: {value: fibre}, probe: {value: blank}, lamp: {value: new T.Vector4(LAMP.x, LAMP.z, LAMP.w, LAMP.d)}, lampY: {value: new T.Vector2(LAMP.y, LAMP.gap)}, line1: {value: line(F.line1)}, line2: {value: line(F.line2)}, ink1: {value: ink(F.line1)}, ink2: {value: ink(F.line2)}, plates: {value: F.leather ? (() => { const c = holes.find(h => !h.mid), m = holes.find(h => h.mid); return new T.Vector4(4, c.r + 11, c.d, m.d); })() : F.cast && (holes.length || F.cast[0] < 2.5) ? new T.Vector4(...F.cast) : new T.Vector4()}, plateHue: {value: hueOf(F.leather || F.castHue || metal)}, bend: {value: new T.Vector2(size, shapeOf === 'cut' ? 1 : 0)},
      dark: {value: new T.Vector3(darkOf.r, darkOf.g, darkOf.b)}, face: {value: railKind}, fall: {value: F.leather ? 32 : F.fall || 7.9}, polish: {value: look.grain ? .8 : .9}, figure: {value: 1}, range: {value: .35}, power: {value: 1}, sky: {value: .8}};
    return {mesh: new T.Mesh(g, new T.ShaderMaterial({vertexShader: vertex, fragmentShader: fragment, uniforms: U, side: T.DoubleSide})),
      plate: {y: F.plate, o: (F.far ?? outAt(F.plate)) + .6, tilt: Math.atan((outAt(F.plate + 10) - outAt(F.plate - 10)) / 20), hue: F.name},
      // How deep a pocket may be before its wall would show through the apron; on tables with bags the name is at the ends only.
      deep: (() => { for (let y = -8; y > -70; y -= 2) if (outAt(y) < 43.5) return Math.max(12, -y); return 72; })(), ends: !!F.leather,
      air(r) { U.probe.value = r?.probe || blank; U.range.value = r?.probe ? r.range : .35; U.power.value = r?.power ?? 1; U.sky.value = .8 * (r?.sky ?? 1); }};
  };
})();

/* Sounds are computed from how the bodies touch: a contact force of realistic
   length, the ringing of what was hit, and the room around the table. Every
   sound is rendered once into short buffers; playing one costs next to nothing. */
(part => { globalThis.SoundPart = part; part(); })(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  // Pressure sent out by a ball that is jerked for tau seconds. A sphere of this
  // size answers with one strongly damped swing around 2 kHz.
  function knock(d, sr, at, tau, level, size = 1) {
    const over = 4, h = 1 / (sr * over), w = 12000 / size, n = Math.min(d.length, Math.ceil((at + tau + .004 * size) * sr));
    let x = 0, v = 0, old = 0, peak = 0;
    const from = Math.floor(at * sr), out = new Float32Array(Math.max(0, n - from));
    for (let i = 0; i < out.length; i++) {
      let sum = 0;
      for (let k = 0; k < over; k++) {
        const t = (i * over + k) * h, f = t < tau ? Math.pow(Math.sin(Math.PI * t / tau), 1.5) : 0;
        v += (w * w * (f - x) - 1.35 * w * v) * h; x += v * h;
        sum += v;
      }
      out[i] = sum - old * .2; old = sum;
      peak = Math.max(peak, Math.abs(out[i]));
    }
    for (let i = 0; i < out.length; i++) d[from + i] += level * out[i] / (peak || 1);
  }
  // Damped ringing: [frequency, level, decay time in ms].
  function ring(d, sr, at, modes, soft = .0004) {
    const from = Math.floor(at * sr);
    for (const [f, a, ms] of modes) {
      const phase = Math.random() * .6, k = 1000 / ms;
      for (let i = from; i < d.length; i++) {
        const t = (i - from) / sr;
        if (t * k > 9) break;
        d[i] += a * Math.sin(TAU * f * t + phase) * Math.exp(-k * t) * Math.min(1, t / soft);
      }
    }
  }
  // Noise between two corner frequencies with a decay in ms.
  function hiss(d, sr, at, lo, hi, level, ms, soft = .0005) {
    const a = 1 - Math.exp(-TAU * hi / sr), b = 1 - Math.exp(-TAU * lo / sr), k = 1000 / ms;
    let x = 0, y = 0, z = 0;
    for (let i = Math.floor(at * sr), t = 0; i < d.length && t * k < 9; i++, t += 1 / sr) {
      x += (Math.random() * 2 - 1 - x) * a; y += (x - y) * a; z += (y - z) * b;
      d[i] += level * 2.2 * (y - z) * Math.exp(-k * t) * Math.min(1, t / soft);
    }
  }
  const near = (v, s) => v * (1 + (Math.random() - .5) * s);
  // Each recipe draws one buffer; hard is 0 for a touch and 1 for full force.
  const recipes = {
    ball: {length: .09, layers: 3, takes: 3, draw(d, sr, hard) {
      const tau = near(.00036 - .00015 * hard, .08);
      knock(d, sr, 0, tau, 1);
      knock(d, sr, near(.00021, .1), tau * 1.1, -.42);          // off the slate
      ring(d, sr, 0, [[near(5150, .03), .07 + .07 * hard, 1.3], [near(7900, .03), .03 + .05 * hard, .9], [near(3080, .03), .10, 1.7]], .0001);
      ring(d, sr, .0003, [[near(410, .06), .05, 6], [near(735, .06), .04, 4]]);
      hiss(d, sr, 0, 900, 5200, .10 + .10 * hard, 2.4, .0001);
    }},
    shot: {length: .14, layers: 2, takes: 2, draw(d, sr, hard) {
      knock(d, sr, 0, near(.0013 - .0004 * hard, .06), 1, 1.9);  // leather on resin
      ring(d, sr, 0, [[near(980, .03), .30, 8], [near(1720, .03), .15, 5], [near(395, .04), .24, 17], [near(228, .04), .16, 26]]);
      hiss(d, sr, 0, 700, 3400, .22, 3.2);
    }},
    breakShot: {length: .16, layers: 2, takes: 2, draw(d, sr, hard) {
      knock(d, sr, 0, near(.0007 - .0002 * hard, .06), 1, 1.35);
      ring(d, sr, 0, [[near(1240, .03), .32, 8], [near(2380, .03), .20, 4], [near(320, .04), .30, 22], [near(172, .04), .22, 34]]);
      hiss(d, sr, 0, 900, 5200, .32, 4);
    }},
    jumpShot: {length: .2, layers: 1, takes: 2, draw(d, sr) {
      knock(d, sr, 0, .0006, 1, 1.2);
      ring(d, sr, 0, [[1480, .28, 6], [2650, .16, 4]]);
      ring(d, sr, .0012, [[196, .28, 34], [345, .42, 24], [610, .36, 13], [980, .18, 7]], .001);
      hiss(d, sr, 0, 500, 3800, .28, 5);
    }},
    // Rubber under cloth: one soft push without any click or ringing, over long
    // before a ball that drops into a pocket has made its first knock.
    rail: {length: .10, layers: 2, takes: 3, draw(d, sr, hard) {
      ring(d, sr, 0, [[near(165, .05), .28, 13], [near(262, .05), .42, 10], [near(385, .05), .60, 7.5], [near(540, .05), .26 + .12 * hard, 4.5]], .0052 - .0018 * hard);
      hiss(d, sr, 0, 170, 620 + 330 * hard, .34, 6.5, .0032);
    }},
    // The three kinds of pocket follow recordings of real tables. A drop pocket:
    // the ball meets the liner, then .19 s later the bottom, then rattles.
    pocket: {length: .62, layers: 2, takes: 3, draw(d, sr, hard) {
      hiss(d, sr, 0, 300, 1700 + 900 * hard, .55, 14, .001);
      ring(d, sr, 0, [[near(105, .06), .26, 24], [near(352, .05), .40, 14], [near(516, .05), .30, 11], [near(715, .05), .40, 8], [near(1320, .05), .08 + .06 * hard, 4]], .0011);
      let t = near(.175, .12), a = .72;
      for (let i = 0; i < 4; i++) {
        ring(d, sr, t, [[near(190, .08), a * .30, 20], [near(398, .06), a * .55, 15], [near(457, .06), a * .40, 13], [near(551, .06), a * .42, 10], [near(1150, .08), a * .10, 4]], .0008);
        hiss(d, sr, t, 300, 1900, a * .32, 9);
        t += near(.088 - i * .017, .25); a *= .30;
      }
    }},
    // A ball return: the ball drops in and knocks twice more on its way down. The long
    // roll through the trough is left out: heard after every pot, it was only a drone.
    gutter: {length: .5, layers: 1, takes: 3, draw(d, sr) {
      hiss(d, sr, 0, 300, 1800, .5, 14, .001);
      ring(d, sr, 0, [[near(120, .06), .16, 23], [near(380, .05), .36, 14], [near(560, .05), .44, 11], [near(760, .05), .40, 8], [near(1250, .05), .10, 4]], .001);
      let t = near(.10, .15), a = .6;
      for (let i = 0; i < 2; i++) {
        ring(d, sr, t, [[near(210, .08), a * .18, 20], [near(504, .04), a * .48, 15], [near(586, .04), a * .42, 13], [near(762, .05), a * .38, 9], [near(1180, .06), a * .09, 4]], .0009);
        hiss(d, sr, t, 350, 2100, a * .25, 8);
        t += near(.13, .2); a *= .38;
      }
    }},
    // A net or leather bag: soft, low, no rattle.
    net: {length: .66, layers: 2, takes: 2, draw(d, sr, hard) {
      hiss(d, sr, 0, 240, 1100 + 500 * hard, .55, 20, .002);
      ring(d, sr, 0, [[near(117, .05), .18, 28], [near(188, .05), .36, 22], [near(375, .05), .55, 15], [near(445, .05), .42, 12], [near(700, .05), .12, 6]], .002);
      let t = near(.18, .15), a = .42;
      for (let i = 0; i < 2; i++) {
        ring(d, sr, t, [[near(188, .06), a * .36, 22], [near(375, .06), a * .55, 15], [near(560, .06), a * .24, 8]], .002);
        t += near(.21, .2); a *= .4;
      }
    }},
    bed: {length: .2, layers: 1, takes: 2, draw(d, sr) {
      knock(d, sr, 0, .0011, .55, 2);
      ring(d, sr, 0, [[near(160, .05), .4, 42], [near(290, .05), .55, 28], [near(520, .05), .4, 14], [near(930, .05), .16, 7]], .0008);
      hiss(d, sr, 0, 150, 1300, .4, 12);
    }},
    floor: {length: 1.5, layers: 1, takes: 1, draw(d, sr) {
      let t = .34, a = 1;
      for (const wait of [.40, .27, .18, .12, .08, .05]) {
        ring(d, sr, t, [[near(120, .08), a * .4, 48], [near(265, .08), a * .6, 30], [near(510, .1), a * .4, 14], [near(940, .1), a * .16, 7]], .001);
        hiss(d, sr, t, 260, 2000, a * .35, 11);
        t += wait * .8; a *= .6;
      }
    }},
    chalk: {length: .26, layers: 1, takes: 4, draw(d, sr) {
      let x = 0, y = 0, z = 0, grit = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        if (Math.random() < .05) grit = .35 + Math.random() * .65;
        x += (Math.random() * 2 - 1 - x) * .48; y += (x - y) * .36; z += (y - z) * .16;
        d[i] = (y - z) * grit * Math.pow(Math.sin(Math.PI * t), .8);
      }
    }},
    win: {length: 1.3, layers: 1, takes: 1, draw(d, sr) {
      ring(d, sr, 0, [[660, .3, 260], [990, .2, 200], [1320, .12, 150]], .004);
      ring(d, sr, .13, [[880, .3, 300], [1320, .18, 220], [1760, .1, 160]], .004);
    }}
  };
  // speed at full force, loudest gain, curve, share sent into the room
  const mixes = {ball: [2300, .74, .92, .06], shot: [3300, .80, .62, .15], breakShot: [4100, 1, .6, .24], jumpShot: [2100, .95, .5, .22],
    rail: [1700, .115, 1.05, .02], pocket: [1300, .58, .42, .06], gutter: [1300, .54, .38, .05], net: [1300, .52, .42, .05], bed: [900, .72, .8, .2], floor: [1500, .5, .3, .35], chalk: [1, .034, 1, .03], win: [1, .34, 1, .3]};

  function render(sr) {
    const bank = {};
    for (const [name, r] of Object.entries(recipes)) {
      bank[name] = [];
      for (let l = 0; l < r.layers; l++) {
        const takes = [];
        for (let k = 0; k < r.takes; k++) {
          const d = new Float32Array(Math.ceil(r.length * sr));
          r.draw(d, sr, r.layers > 1 ? l / (r.layers - 1) : 1);
          let peak = 0;
          for (const v of d) peak = Math.max(peak, Math.abs(v));
          const n = d.length, tail = Math.floor(.006 * sr);
          for (let i = 0; i < n; i++) d[i] *= .95 / peak * Math.min(1, (n - i) / tail);
          takes.push(d);
        }
        bank[name].push(takes);
      }
    }
    return bank;
  }
  // The club is full of carpet and cloth: a few early reflections and hardly any tail.
  function room(sr) {
    const n = Math.ceil(.26 * sr), sides = [new Float32Array(n), new Float32Array(n)];
    sides.forEach((d, s) => {
      for (const [ms, a] of [[4.3, .5], [7.9, -.34], [12.7, .24], [17.1, .16], [24.6, -.09]]) d[Math.floor((ms + s * .9) * sr / 1000)] += a * (s ? .8 : 1);
      let y = 0;
      for (let i = Math.floor(.006 * sr); i < n; i++) {
        const t = i / sr, open = .55 * Math.exp(-t * 5) + .07;
        y += (Math.random() * 2 - 1 - y) * open;
        d[i] += y * .16 * Math.exp(-t * 26) * Math.min(1, t / .012);
      }
    });
    return sides;
  }

  /* The samples are made once, before the first touch, by a worker; players of another rate
     stretch them by themselves. Only the room has to have the rate of the speaker. */
  const RATE = 48000, rooms = {}; let bank = null, asked = null;
  const buffer = (list, sr) => { const b = new AudioBuffer({length: list[0].length, numberOfChannels: list.length, sampleRate: sr}); list.forEach((d, i) => b.copyToChannel(d, i)); return b; };
  const fill = raw => { if (bank) return; bank = {}; for (const [name, layers] of Object.entries(raw)) bank[name] = layers.map(takes => takes.map(d => buffer([d], RATE))); };
  const ready = () => asked ||= Helper(() => [SoundPart], sr => { const raw = SoundArt.render(sr); return [raw, Object.values(raw).flat(2).map(d => d.buffer)]; }).ask(RATE).then(fill, () => fill(render(RATE)));
  globalThis.SoundArt = {render};
  // Limiter, dry and wet way on any context: the speaker's or that of a film.
  function desk(ctx) {
    if (!bank) fill(render(RATE));
    const sr = ctx.sampleRate, echo = rooms[sr] ||= buffer(room(sr), sr), limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -7; limit.knee.value = 4; limit.ratio.value = 18; limit.attack.value = .001; limit.release.value = .09;
    limit.connect(ctx.destination);
    const dry = ctx.createGain(); dry.gain.value = .74; dry.connect(limit);
    const hall = ctx.createConvolver(); hall.buffer = echo;
    const wet = ctx.createGain(); wet.gain.value = .7; wet.connect(hall); hall.connect(limit);
    return function strike(note, start) {
      const layers = bank[note.name], takes = layers[Math.min(layers.length - 1, Math.floor(Math.pow(note.force, .7) * layers.length))];
      const src = ctx.createBufferSource(), gain = ctx.createGain(), back = ctx.createGain();
      src.buffer = takes[Math.floor(note.take * takes.length)]; src.playbackRate.value = note.tune;
      gain.gain.value = note.level; back.gain.value = note.send;
      src.connect(gain); gain.connect(back); back.connect(wet);
      if (note.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, note.pan)); gain.connect(p); p.connect(dry); } else gain.connect(dry);
      src.start(Math.max(0, start), Math.max(0, -start) * note.tune);
    };
  }

  globalThis.createSound = enabled => {
    setTimeout(ready, 1200);
    let ctx, strike, recent = [], tape = null;
    return {
      unlock() {
        if (!enabled()) return;
        try {
          if (!ctx) { const c = ctx = new AudioContext({latencyHint: 'interactive'}); ready().then(() => { if (ctx === c) strike = desk(c); }); }
          if (ctx.state !== 'running') ctx.resume().catch(() => {});
        } catch { ctx = null; }
      },
      // at: seconds from now, pan: -1..1, far: distance from the ear.
      play(name, speed = 1, {at = 0, pan = 0, far = 350} = {}) {
        if (!tape && (!enabled() || !ctx || ctx.state !== 'running' || !strike) || !mixes[name]) return;
        const [full, loud, curve, send] = mixes[name], force = Math.min(1, Math.max(0, speed / full));
        const level = loud * Math.pow(force, curve) * Math.min(1.25, Math.pow(350 / Math.max(120, far), .45));
        if (level < .004) return;
        const start = (tape ? tape.now() : ctx.currentTime) + at;
        // A full rack breaking is dozens of contacts; the faintest are inaudible.
        recent = recent.filter(v => v.t > start - .03 && v.t < start + 1);
        if (name === 'ball' && recent.length > 13 && level < .12) return;
        recent.push({t: start});
        const note = {name, force, level, pan, send: send * (.7 + far / 900), take: Math.random(), tune: name === 'win' ? 1 : .97 + Math.random() * .06};
        if (tape) tape.notes.push({...note, t: start}); else strike(note, start);
      },
      // While a film is saved the sounds are written down by its clock instead of played.
      record(now) { recent = []; tape = now && {now, notes: []}; return tape?.notes; },
      pause() { ctx?.suspend(); },
      resume() { if (enabled()) ctx?.resume().catch(() => {}); },
      get state() { return ctx?.state || 'none'; }
    };
  };
  /* The sound of a film from one second to another. What began up to two seconds
     earlier is played along, so that nothing is cut off where two pieces meet. */
  const LEAD = 2;
  globalThis.createSound.mix = async (notes, from, to, sr = 48000) => {
    const lead = Math.min(LEAD, from), ctx = new OfflineAudioContext(2, Math.round((lead + to - from) * sr), sr), strike = desk(ctx);
    for (const n of notes) if (n.t > from - LEAD && n.t < to) strike(n, n.t - from + lead);
    const all = await ctx.startRendering(), skip = Math.round(lead * sr);
    return [0, 1].map(c => all.getChannelData(c).slice(skip));
  };
  globalThis.createSound.render = render;
  globalThis.createSound.room = room;
});

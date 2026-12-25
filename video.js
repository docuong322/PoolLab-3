/* A film as an MP4 file: pictures as H.264, sound as AAC, both made by the coders
   of the phone. The file is written piece by piece, so that a whole match needs
   no more memory than one shot: first the media, at the end the table of contents. */
(() => {
  'use strict';
  const RATE = 48000, FRAME = 1024;
  /* ---- Boxes of the file ---- */
  const u8 = (...v) => new Uint8Array(v), u16 = v => u8(v >> 8 & 255, v & 255), u32 = v => u8(v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255), u64 = v => join([u32(Math.floor(v / 4294967296)), u32(v % 4294967296)]);
  const text = s => Uint8Array.from(s, c => c.charCodeAt(0)), zero = n => new Uint8Array(n);
  function join(list) { let n = 0; for (const a of list) n += a.length; const all = new Uint8Array(n); n = 0; for (const a of list) { all.set(a, n); n += a.length; } return all; }
  const box = (name, ...parts) => { const body = join(parts); return join([u32(body.length + 8), text(name), body]); };
  const full = (name, flags, ...parts) => box(name, u32(flags), ...parts);
  const table = (name, rows, make) => full(name, 0, u32(rows.length), join(rows.map(make)));
  // Neighbours that are alike, counted: [[how many, value], ...].
  function runs(list) { const all = []; for (const v of list) { const last = all[all.length - 1]; if (last && last[1] === v) last[0]++; else all.push([1, v]); } return all; }
  const matrix = join([65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000].map(u32));

  // track: {kind, scale, sizes, spans: [[samples, place in the file]], length, step, keys, shifts, entry, w, h}
  function trak(t, id) {
    const seen = Math.round(t.length * 1000 / t.scale), video = t.kind === 'vide';
    // Which chunk holds how many samples, told only where that changes.
    const stsc = []; t.spans.forEach(([n], i) => { if (!stsc.length || stsc[stsc.length - 1][1] !== n) stsc.push([i + 1, n]); });
    const late = video && t.shifts.some(v => v), first = late ? -Math.min(...t.shifts) : 0;
    return box('trak',
      full('tkhd', 3, u32(0), u32(0), u32(id), u32(0), u32(seen), zero(8), u16(0), u16(0), u16(video ? 0 : 256), u16(0), matrix, u32(t.w * 65536), u32(t.h * 65536)),
      first ? box('edts', full('elst', 0, u32(1), u32(seen), u32(first), u32(65536))) : zero(0),
      box('mdia',
        full('mdhd', 0, u32(0), u32(0), u32(t.scale), u32(t.length), u16(0x55c4), u16(0)),
        full('hdlr', 0, u32(0), text(t.kind), zero(12), text(video ? 'PoolLab video\0' : 'PoolLab sound\0')),
        box('minf',
          video ? full('vmhd', 1, zero(8)) : full('smhd', 0, zero(4)),
          box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl',
            full('stsd', 0, u32(1), t.entry),
            table('stts', [[t.sizes.length, t.step]], ([n, v]) => join([u32(n), u32(v)])),
            late ? table('ctts', runs(t.shifts.map(v => v + first)), ([n, v]) => join([u32(n), u32(v)])) : zero(0),
            video ? table('stss', t.keys, u32) : zero(0),
            table('stsc', stsc, ([from, n]) => join([u32(from), u32(n), u32(1)])),
            full('stsz', 0, u32(0), u32(t.sizes.length), join(t.sizes.map(u32))),
            table('co64', t.spans, s => u64(s[1]))))));
  }
  const pictureEntry = (w, h, avcC, colour) => box('avc1', zero(6), u16(1), zero(16), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), zero(32), u16(24), u16(65535), box('avcC', avcC), colour ? box('colr', text('nclx'), u16(colour[0]), u16(colour[1]), u16(colour[2]), u8(colour[3] ? 128 : 0)) : zero(0));
  function soundEntry(config) {
    const say = (tag, body) => join([u8(tag, 0x80, 0x80, 0x80, body.length), body]);
    return box('mp4a', zero(6), u16(1), zero(8), u16(2), u16(16), zero(4), u32(RATE * 65536),
      full('esds', 0, say(3, join([u16(2), u8(0), say(4, join([u8(0x40, 0x15), zero(3), u32(160000), u32(128000), say(5, config)])), say(6, u8(2))]))));
  }
  const spaces = {primaries: {bt709: 1, bt470bg: 5, smpte170m: 6}, transfer: {bt709: 1, smpte170m: 6, 'iec61966-2-1': 13}, matrix: {rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6}};

  /* ---- Where the bytes go ---- */
  // On the phone into a file of the app, which then goes to the gallery.
  const encode = part => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(new Blob([part])); });
  const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  function phone(host) {
    if (!host.videoOpen()) throw new Error('room');
    return {
      async put(at, part) { for (let i = 0; i < part.length; i += 786432) if (!host.videoWrite(at + i, await encode(part.subarray(i, i + 786432)))) throw new Error('room'); },
      save: name => new Promise(ok => { window.videoSaved = good => { window.videoSaved = null; ok(good); }; host.videoSave(name); }),
      send: host.videoSend ? () => host.videoSend() : null, drop() { host.videoDrop(); }
    };
  }
  // In a browser as a download.
  function browser() {
    const parts = []; let file = null;
    return {
      async put(at, part) { const old = parts.find(p => p.at === at); if (old) old.part = part; else parts.push({at, part}); },
      async save(name) { file = new Blob(parts.map(p => p.part), {type: 'video/mp4'}); globalThis.Film.last = file; const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name + '.mp4'; if (!globalThis.Film.quiet) a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true; },
      send: null, drop() { parts.length = 0; }
    };
  }

  /* ---- Coders ---- */
  async function pictureCoder(width, height, fps) {
    if (!globalThis.VideoEncoder) return null;
    for (const profile of ['6400', '4d00', '42e0', '4200']) for (const level of fps > 30 ? ['20', '28'] : ['1f', '28']) {
      const c = {codec: 'avc1.' + profile + level, width, height, framerate: fps, bitrate: fps > 30 ? 9e6 : 6e6, avc: {format: 'avc'}, latencyMode: 'quality'};
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch {}
    }
    return null;
  }
  // The sound coder of the browser, or that of Android, or none: then the film is silent.
  async function soundCoder(put) {
    const c = {codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 128000};
    try {
      if (globalThis.AudioEncoder && (await AudioEncoder.isConfigSupported(c)).supported) {
        let bad = null; const coder = new AudioEncoder({output: chunk => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); put(d); }, error: e => { bad = e; }}); coder.configure(c);
        return {kind: 'web', async push([l, r], at) {
          if (bad) throw bad;
          const both = new Float32Array(l.length * 2); both.set(l); both.set(r, l.length);
          const data = new AudioData({format: 'f32-planar', sampleRate: RATE, numberOfFrames: l.length, numberOfChannels: 2, timestamp: Math.round(at * 1e6), data: both}); coder.encode(data); data.close();
        }, async end() { await coder.flush(); coder.close(); if (bad) throw bad; }, stop() { try { coder.close(); } catch {} }};
      }
    } catch {}
    const host = globalThis.Host;
    if (!host?.aac) return null;
    // Frames come back one after the other, each led by its length in two bytes.
    const take = s => { if (s === null || s === undefined) throw new Error('sound'); const d = decode(s); for (let i = 0; i + 2 <= d.length;) { const n = d[i] << 8 | d[i + 1]; put(d.slice(i + 2, i + 2 + n)); i += 2 + n; } };
    return {kind: 'android', async push([l, r]) { const pcm = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { pcm[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; } take(host.aac(await encode(pcm), false)); },
      async end() { take(host.aac('', true)); }, stop() { try { host.aac('', true); } catch {} }};
  }

  async function open({width, height, fps, sink = null}) {
    const config = await pictureCoder(width, height, fps);
    if (!config) throw new Error('coder');
    const file = sink || (globalThis.Host?.videoOpen ? phone(Host) : browser()), scale = 90000, step = scale / fps;
    const video = {kind: 'vide', scale, step, sizes: [], keys: [], shifts: [], spans: [], length: 0, w: width, h: height}, audio = {kind: 'soun', scale: RATE, step: FRAME, sizes: [], spans: [], length: 0, w: 0, h: 0};
    const head = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41'));
    let wait = [], heard = [], place = head.length + 16, bad = null, info = null, frames = 0;
    await file.put(0, join([head, u32(1), text('mdat'), u64(16)]));
    const coder = new VideoEncoder({error: e => { bad = e; }, output: (chunk, meta) => {
      if (meta?.decoderConfig) info = meta.decoderConfig;
      const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d);
      if (chunk.type === 'key') video.keys.push(video.sizes.length + wait.length + 1);
      wait.push({d, pts: Math.round(chunk.timestamp * fps / 1e6)});
    }});
    coder.configure(config);
    let sound = await soundCoder(d => heard.push(d));
    const write = async (t, list) => { if (!list.length) return; const part = join(list); t.spans.push([list.length, place]); for (const d of list) t.sizes.push(d.length); place += part.length; await file.put(place - part.length, part); };
    const pause = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); c.port2.postMessage(0); });
    const check = () => { if (bad) throw bad; };
    return {
      lag: globalThis.Host?.videoOpen ? .03 : 0, get sound() { return sound?.kind || ''; }, codec: config.codec,
      get time() { return frames / fps; },
      // The picture on this canvas right now.
      async frame(canvas) {
        check();
        const f = new VideoFrame(canvas, {timestamp: Math.round(frames * 1e6 / fps), duration: Math.round(1e6 / fps)});
        coder.encode(f, {keyFrame: frames % (fps * 2) === 0}); f.close(); frames++;
        do await pause(); while (coder.encodeQueueSize > 3 && !bad);
      },
      // Everything up to now goes to the file, with the sound that belongs to it.
      async part(pcm, at) {
        check(); if (sound && pcm) try { await sound.push(pcm, at); } catch { sound.stop(); sound = null; } // better silent than lost
        const list = wait; wait = [];
        const n = video.sizes.length; list.forEach((q, i) => video.shifts.push((q.pts - n - i) * step));
        await write(video, list.map(q => q.d)); const s = heard; heard = []; await write(audio, s);
      },
      async close(name) {
        await coder.flush(); check(); coder.close(); if (sound) try { await sound.end(); } catch { sound = null; } await this.part();
        if (!info?.description || !video.sizes.length) throw new Error('empty');
        const raw = info.description, avcC = new Uint8Array(raw.buffer ? raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) : raw), c = info.colorSpace, colour = c && spaces.matrix[c.matrix] !== undefined && [spaces.primaries[c.primaries] || 1, spaces.transfer[c.transfer] || 1, spaces.matrix[c.matrix], c.fullRange];
        video.entry = pictureEntry(width, height, avcC, colour); video.length = video.sizes.length * step;
        // AAC LC, 48 kHz, two channels.
        audio.entry = soundEntry(u8(0x11, 0x90)); audio.length = audio.sizes.length * FRAME;
        const long = Math.round(video.length / scale * 1000), tracks = [trak(video, 1)]; if (audio.sizes.length) tracks.push(trak(audio, 2));
        await file.put(place, box('moov', full('mvhd', 0, u32(0), u32(0), u32(1000), u32(long), u32(65536), u16(256), zero(10), matrix, zero(24), u32(3)), ...tracks));
        await file.put(0, join([head, u32(1), text('mdat'), u64(place - head.length)]));
        return await file.save(name);
      },
      send: () => file.send?.(), canSend: !!file.send,
      stop() { try { coder.close(); } catch {} sound?.stop(); file.drop(); }
    };
  }
  globalThis.Film = {open, able: async () => !!await pictureCoder(1280, 720, 30), RATE};
})();

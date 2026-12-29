/* What players may use in a published PoolLab. The owner writes it down in one plain
   text file, tu-do.txt: a line per thing, "Name = mở", "Name = khóa" or "Name = 300"
   for a price in coins. The web edition reads the file each time it starts; a copy
   comes with the game (build.js) for the first start and for the Android package. */
(() => {
  'use strict';
  const plain = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
  const shelves = {...Catalog.shelves, people: Catalog.people};
  const heads = {codanh: 'play', copha: 'break', conhay: 'jump', ban: 'table', bobi: 'balls', bi: 'balls', khonggian: 'arena', cothu: 'people', riengtungmay: 'own', rieng: 'own', aiduocvao: 'door', mayduocvao: 'door', duocvao: 'door'};
  // Always free, so that nobody is ever left without a cue, a table or somebody to play.
  const always = {play: ['ngocmy'], people: ['toi', 'son']};
  for (const s in Catalog.shelves) always[s] = [Catalog.first(s)];
  const index = {}, all = {};
  for (const s in shelves) { index[s] = {}; for (const id in shelves[s]) { index[s][plain(shelves[s][id].name)] = id; all[plain(shelves[s][id].name)] ??= [s, id]; } for (const id in shelves[s]) index[s][plain(id)] ??= id; }

  function parse(text) {
    const rules = {}, own = {}, bad = []; let at = '';
    for (const raw of String(text).split(/\r?\n/)) {
      const line = raw.replace(/(^|\s)#.*$/, '').trim(); if (!line) continue;
      const head = /^\[(.+)\]$/.exec(line);
      if (head) { at = heads[plain(head[1])] || ''; if (!at) bad.push(line); continue; }
      // Who may come in at all is looked at by tools/web/cua.js; here only slips of the pen are found.
      if (at === 'door') { const who = line.split('=')[0]; if (plain(who) !== 'khoa' && Relay.clean(who).length !== Relay.size) bad.push(line); continue; }
      const cut = line.lastIndexOf('='), name = line.slice(0, cut), value = line.slice(cut + 1).trim();
      if (cut < 1 || !at) { bad.push(line); continue; }
      if (at === 'own') {
        const code = Relay.clean(name), got = own[code] ||= {};
        if (code.length !== Relay.size) { bad.push(line); continue; }
        for (const part of value.split(/[,;]/)) { const p = plain(part); if (!p) continue; if (p === 'tatca' || p === 'het') got['*'] = 1; else if (all[p]) got[all[p].join(':')] = 1; else bad.push(raw.trim() + ' (' + part.trim() + ')'); }
        continue;
      }
      const id = index[at][plain(name)], v = plain(value), price = /^[\d. ]+(xu)?$/i.test(value) ? +value.replace(/\D/g, '') : null;
      if (!id) { bad.push(line); continue; }
      if (price !== null) (rules[at] ||= {})[id] = {price: Math.min(price, 1e6)};
      else if (v === 'mo' || v === 'mienphi') (rules[at] ||= {})[id] = {price: 0};
      else if (v === 'khoa') (rules[at] ||= {})[id] = {price: 0, shut: true};
      else bad.push(line);
    }
    return {rules, own, bad};
  }

  const build = globalThis.PoolBuild || {}, open = !!build.open;
  // What the owner opened for this phone alone, as the door was told (tools/web/cua.js).
  let mineToo = {}; const gift = t => { mineToo = t ? parse('[Riêng từng máy]\nABCDEF = ' + String(t).replace(/[\r\n#]/g, ' ')).own.ABCDEF || {} : {}; };
  let text = '', list = {rules: {}, own: {}, bad: []}, told = null;
  const stored = k => { try { return JSON.parse(localStorage.getItem('poollab.' + k)); } catch { return null; } };
  const keep = (k, v) => { try { localStorage.setItem('poollab.' + k, JSON.stringify(v)); } catch {} };
  // The name of this phone, which its player sends to the owner to get things opened.
  let code = stored('device'); if (typeof code !== 'string' || code.length !== Relay.size) { code = Relay.newCode(); keep('device', code); }
  const use = t => { if (t === text) return false; text = t; list = parse(t); return true; };
  // The copy in the package counts until a newer one was read from the net.
  const last = stored('list'); use(last && last.build === build.stamp && last.text || build.list || '');

  gift(stored('items'));

  globalThis.Locks = {
    code, parse, open,
    get bad() { return list.bad; },
    // {shut} may not be used at all, {price} costs that many coins, 0 is free.
    of(shelf, id) {
      if (open || always[shelf]?.includes(id)) return {price: 0};
      const mine = list.own[code]; if (mine && (mine['*'] || mine[shelf + ':' + id]) || mineToo['*'] || mineToo[shelf + ':' + id]) return {price: 0};
      return list.rules[shelf]?.[id] || {price: shelves[shelf]?.[id]?.price || 0};
    },
    changed(fn) { told = fn; },
    own(t) { gift(t); told?.(); },
    async refresh() {
      if (open || !/^http/.test(location.protocol)) return;
      try {
        const r = await fetch('tu-do.txt?t=' + Date.now(), {cache: 'no-store'}); if (!r.ok) return;
        const t = await r.text(); if (t.length > 60000 || !/\[/.test(t)) return;
        keep('list', {build: build.stamp, text: t}); if (use(t)) told?.();
      } catch {}
    }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Locks.refresh(); });
})();

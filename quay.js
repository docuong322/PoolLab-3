/* Buying and inviting, in the web edition only. The server (server/src/gate.js, /quay) says
   what this phone may buy, what the bank account is and who came by its link; the owner
   looks at his bank himself and opens what was paid for. */
globalThis.Quay = (() => {
  'use strict';
  const hall = (globalThis.PoolBuild || {}).hall || '', get = k => { try { return JSON.parse(localStorage.getItem('poollab.' + k)); } catch { return null; } };
  const page = document.createElement('section'); page.id = 'quay'; page.setAttribute('role', 'dialog'); page.setAttribute('aria-modal', 'true');
  const el = (t, p, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p || {})) if (v === undefined || v === null || v === false) continue; else if (a in e) e[a] = v; else e.setAttribute(a, v === true ? '' : v); e.append(...k.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
  const money = v => v.toLocaleString('vi-VN') + 'đ', nice = c => c.slice(0, 3) + ' ' + c.slice(3), code = () => typed || get('device') || '';
  const plain = s => s.toUpperCase().replace(/O/g, '0').replace(/[^0-9A-Z]/g, '').replace(/0/g, 'Q').replace(/[1I]/g, 'L');
  // On the web page the bank account and paying; in the game only the invitation and the way to that page.
  const web = 'web' in document.documentElement.dataset, there = () => ((globalThis.PoolBuild || {}).home || 'gioi-thieu.html') + '?ma=' + code() + '#mua'; let typed = '';
  let d = null, tab = 'mua', timer = 0, from = null, busy = false, last = '', waiting = false;

  async function ask(more) {
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 9000);
    try { const r = await fetch(hall + (web ? '/mua' : '/quay'), {method: 'POST', cache: 'no-store', signal: stop.signal, body: JSON.stringify({code: code(), key: web ? undefined : get('rankkey'), ...more})}); return await r.json(); }
    catch { return null; } finally { clearTimeout(late); }
  }
  async function act(more) {
    if (busy) return; busy = true; const r = await ask(more); busy = false;
    if (!r) { say('Chưa nối được máy chủ. Kiểm tra mạng rồi bấm lại.'); return; }
    if (r.why === 'ref') { say('Không có mã máy này, hoặc mã này không dùng được.'); return; }
    if (r.why) { say('Chưa làm được. Đóng phần này rồi mở lại.'); return; }
    d = r; paint();
  }
  const say = t => { const p = page.querySelector('#quaySays'); if (p) p.textContent = t; };
  async function copy(text, done) {
    let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; page.append(a); a.select(); try { ok = document.execCommand('copy'); } catch {} a.remove(); }
    say(ok ? done : 'Chưa chép được. Nhấn giữ vào chữ để chép.');
  }
  const talk = () => d.tel ? el('a', {className: 'secondary', href: 'https://zalo.me/' + d.tel.replace(/^\+/, ''), target: '_blank', rel: 'noopener'}, 'Nhắn Zalo ' + d.tel) : null;
  const button = (t, fn, main) => el('button', {className: main ? 'primary' : 'secondary', onclick: fn}, t);

  // The owner looks at his bank himself and sleeps from 22 to 8, Vietnamese time.
  const night = () => { const h = (new Date().getUTCHours() + 7) % 24; return h >= 22 || h < 8 ? el('p', {className: 'warn'}, 'Đang giờ nghỉ đêm (22h đến 8h). Mua bây giờ thường phải đợi đến sáng mới được mở.') : null; };
  function choose() {
    const own = d.state === 'own', full = d.packs.find(p => /tất cả/i.test(p.items)), list = own ? d.all ? [] : d.packs.filter(p => !d.have.includes(p.id)) : [{id: 'game', name: 'Cài game', price: d.game, items: 'Chơi mãi trên máy này, trả một lần. Đồ trong cửa hàng mua thêm sau.'}, {id: 'full', name: 'Cài game + mở hết', price: d.full, items: 'Chơi mãi, và mọi cơ, bàn, cơ thủ, không gian đều mở.' + (full && d.game + full.price > d.full ? ' Rẻ hơn mua sau ' + money(d.game + full.price - d.full) + '.' : '')}];
    if (!list.length) return [el('p', {}, 'Máy này đã mở hết mọi thứ. Không còn gì phải mua.')];
    const wide = own ? '' : ' two';
    return [night(), d.state === 'try' ? el('p', {}, 'Đang dùng thử, còn ' + span(d.left) + '.') : null,
      el('div', {className: 'goods' + wide}, list.map(p => el('button', {className: /tất cả/i.test(p.items) || p.id === 'full' ? 'best' : '', onclick: () => act({act: 'order', kind: p.id})}, el('b', {}, p.name), el('i', {}, money(p.price)), el('span', {}, /^tất cả$/i.test(p.items.trim()) ? 'Mọi cơ, bàn, cơ thủ, không gian, kể cả đồ thêm sau này.' : p.items.replaceAll('PoolLab ', ''))))),
      el('p', {className: 'dim'}, 'Giá cho 1 máy, trả một lần.')];
  }
  function invitedBy() {
    const i = el('input', {id: 'quayRef', maxLength: 9, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'Mã 6 ký tự'});
    return el('form', {className: 'ref', onsubmit: e => { e.preventDefault(); const c = plain(i.value); if (c.length !== 6) { say('Mã máy có 6 ký tự.'); return; } act({act: 'ref', ref: c}); }}, el('label', {htmlFor: 'quayRef'}, 'Có người mời? Nhập mã máy của người đó'), i, el('button', {className: 'secondary'}, 'Lưu'));
  }
  const span = ms => { const m = Math.max(1, Math.round(ms / 6e4)), h = Math.floor(m / 60); return h ? h + ' giờ' + (m % 60 ? ' ' + m % 60 + ' phút' : '') : m + ' phút'; };
  function pay() {
    const o = d.order, words = 'PL3 ' + code(), back = button('Chọn gói khác', () => act({act: 'drop'}));
    if (o.state === 'sent') return [el('h2', {}, 'Đang chờ kiểm tra tiền'), el('p', {}, o.name + ', ' + money(o.price) + ', nội dung ' + words + '.'), el('p', {}, 'Chủ game xem tài khoản rồi mở. Mở xong là máy này tự dùng được, không cần làm gì thêm.'), night(), el('div', {className: 'keys'}, talk())];
    if (!d.bank) return [el('h2', {}, o.name + ', ' + money(o.price)), el('p', {}, 'Chưa có tài khoản nhận tiền. Nhắn mã máy ' + nice(code()) + ' cho chủ game.'), el('div', {className: 'keys'}, talk(), back)];
    const pic = VietQR.picture(VietQR.text(d.bank.bin, d.bank.acc, o.price, words)); pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', 'Mã QR chuyển khoản ' + money(o.price));
    const line = (t, v, c) => el('div', {}, el('dt', {}, t), el('dd', {}, v), c ? el('button', {className: 'copy', 'aria-label': 'Chép ' + t.toLowerCase(), onclick: () => copy(c, 'Đã chép ' + t.toLowerCase() + '.')}, 'Chép') : null);
    const save = async () => {
      const blob = await new Promise(r => pic.toBlob(r, 'image/png')), file = new File([blob], 'PoolLab-' + code() + '.png', {type: 'image/png'});
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [file]})) try { await navigator.share({files: [file]}); return; } catch (e) { if (e.name === 'AbortError') return; }
      const a = el('a', {href: URL.createObjectURL(blob), download: file.name}); page.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); say('Đã lưu ảnh QR. Mở app ngân hàng, chọn quét QR từ ảnh.');
    };
    return [night(), o.state === 'no' ? el('p', {className: 'warn'}, 'Chưa thấy tiền về tài khoản. Kiểm tra lại đã chuyển chưa, đúng số tiền và nội dung chưa.') : null,
      el('div', {className: 'pay'}, el('div', {className: 'pic'}, pic, button('Lưu ảnh QR', save)), el('div', {}, el('h2', {}, o.name), el('dl', {}, line('Số tiền', money(o.price), String(o.price)), line('Nội dung', words, words), line('Số tài khoản', d.bank.acc, d.bank.acc), line('Người nhận', [d.bank.holder, d.bank.name].filter(Boolean).join(', '))), el('p', {className: 'warn'}, 'Giữ đúng nội dung ', el('b', {}, words), '. Ghi nhầm hoặc thiếu thì phải xác minh lại, máy sẽ được mở chậm hơn.'),
        el('div', {className: 'keys'}, button(o.state === 'no' ? 'Báo chuyển lại' : 'Tôi đã chuyển khoản', () => act({act: 'sent'}), true), o.state === 'no' ? talk() : null, back))),
      el('p', {className: 'dim'}, 'Quét bằng app ngân hàng là điền sẵn hết.')];
  }
  const link = () => { const b = globalThis.PoolBuild || {}; if (b.home) return location.origin + '/?gt=' + code(); return (location.protocol === 'https:' ? b.site : new URL('./', location.href).href.split('?')[0]) + 'gioi-thieu.html?gt=' + code(); };
  function invite() {
    const url = link(), text = 'Chơi thử bi-a PoolLab 3 nhé: ' + url, due = d.gifts.filter(g => !g.done), had = d.gifts.filter(g => g.done), what = g => g.kind === 'cash' ? money(g.sum) : g.name;
    const pic = VietQR.picture(url, 420); pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', 'Mã QR link mời');
    return [el('div', {className: 'pay'}, el('div', {className: 'pic'}, pic), el('div', {}, el('h2', {}, 'Mời khách, nhận quà'), el('p', {}, 'Khách vào từ link của bạn được gắn với mã máy này. Khách trả tiền cài game mới được tính.'),
      el('dl', {}, el('div', {}, el('dt', {}, 'Khách đã vào'), el('dd', {}, String(d.came))), el('div', {}, el('dt', {}, 'Khách đã trả tiền'), el('dd', {}, String(d.paid)))),
      el('div', {className: 'keys'}, button('Gửi link mời', async () => { if (navigator.share) try { await navigator.share({text}); return; } catch (e) { if (e.name === 'AbortError') return; } copy(url, 'Đã chép link mời. Dán vào tin nhắn để gửi.'); }, true), button('Chép link', () => copy(url, 'Đã chép link mời.'))))),
      el('ul', {className: 'steps'}, d.gift2 ? el('li', {}, el('b', {}, '2 khách'), 'Tặng ' + d.gift2) : null, el('li', {}, el('b', {}, '5 khách'), 'Mở hết mọi thứ trên máy này'), el('li', {}, el('b', {}, 'Từ khách thứ 6'), 'Nhận ' + money(d.cashGame) + ' mỗi khách cài game, ' + money(d.cashFull) + ' mỗi khách cài game + mở hết. Máy đã mở hết thì tính từ khách đầu tiên.')),
      due.length ? el('p', {}, 'Đang chờ trao: ' + due.map(what).join(', ') + '.') : null, had.length ? el('p', {className: 'dim'}, 'Đã nhận: ' + had.map(what).join(', ') + '.') : null,
      !d.ref && d.state !== 'own' ? invitedBy() : null];
  }
  function paint() {
    const now = JSON.stringify([tab, d && {...d, left: 0}]); if (now === last && page.querySelector('.goods,.pay')) return; last = now;
    const tabs = el('strong', {}, web ? 'Mua' : 'Mời bạn');
    const body = web && (!code() || d?.why === 'code') ? asking() : !d ? [el('p', {}, waiting ? 'Đang tải…' : 'Chưa nối được máy chủ. Kiểm tra mạng rồi thử lại.'), waiting ? null : el('div', {className: 'keys'}, button('Thử lại', load, true))] : d.why || d.state === 'off' ? [el('p', {}, 'Máy này chưa mua được trong game. Nhắn mã máy ' + nice(code()) + ' cho người đã đưa link cho bạn.'), el('div', {className: 'keys'}, d.tel ? talk() : null)] : tab === 'moi' ? invite() : d.order ? pay() : choose();
    page.replaceChildren(el('header', {}, tabs, code() ? el('small', {}, 'Mã máy ', el('b', {}, nice(code()))) : el('small'), el('button', {className: 'iconbtn', 'aria-label': 'Đóng', id: 'quayClose', onclick: close}, '✕')), el('div', {className: 'body'}, body.filter(Boolean), el('p', {id: 'quaySays', role: 'status'})));
  }
  function asking() {
    const i = el('input', {id: 'quayCode', maxLength: 9, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'Ví dụ K7P 2MX', value: typed});
    return [d?.why === 'code' ? el('p', {className: 'warn'}, 'Chưa thấy mã này. Xem lại mã trong game, máy phải mở game ít nhất một lần.') : null, el('form', {className: 'ref', onsubmit: e => { e.preventDefault(); const c = plain(i.value); if (c.length !== 6) { say('Mã máy có 6 ký tự.'); return; } typed = c; d = null; last = ''; load(); }}, el('label', {htmlFor: 'quayCode'}, 'Mã máy của bạn'), i, el('button', {className: 'primary'}, 'Tiếp tục')), el('p', {className: 'dim'}, 'Mã máy có 6 ký tự, xem trong game ở phần Mời bạn hoặc trên màn hình khóa.')];
  }
  async function load() {
    if (web && !code()) { paint(); return; }
    waiting = true; if (!d) paint(); const was = d?.order?.state, r = await ask(); waiting = false; if (!page.isConnected) return;
    if (!r) { if (!d) paint(); return; } const paid = was && !r.order; d = r; paint();
    // Paid and opened: the door is asked at once, so that the new things are there.
    if (paid) { globalThis.askDoor?.(); say('Đã nhận được tiền và mở cho máy này. Vào game là chơi được.'); }
  }
  function close() { clearInterval(timer); page.remove(); from?.focus?.(); from = null; }
  function open(where = 'mua', ma = '') {
    if (!web && where === 'mua') { location.href = there(); return; } if (ma) typed = plain(ma);
    tab = where; from = document.activeElement; last = ''; if (!page.isConnected) document.body.append(page); paint(); page.querySelector('#quayClose').focus(); load();
    clearInterval(timer); timer = setInterval(() => { if (!document.hidden && !busy) load(); }, 15e3);
  }
  page.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });

  // On the front page of the game: how long the trial still lasts, buying and inviting.
  function home() {
    const at = document.getElementById('home'); if (!hall || !at || document.getElementById('quayBar')) return;
    const buy = el('button', {id: 'quayBuy', onclick: () => open('mua')}), bar = el('div', {id: 'quayBar'}, buy, el('button', {onclick: () => open('moi')}, 'Mời bạn')); at.append(bar);
    const tell = () => { const v = get('door'), left = v?.until ? v.until - Date.now() : 0; bar.classList.toggle('trial', left > 0); buy.textContent = left > 0 ? 'Mua, thử còn ' + (left > 36e5 ? Math.round(left / 36e5) + ' giờ' : span(left)) : 'Mua gói đồ'; buy.hidden = !left && /tất cả/i.test(get('items') || ''); }; tell(); setInterval(tell, 20e3);
  }
  return {open, close, home};
})();

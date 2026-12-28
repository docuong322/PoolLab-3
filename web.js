/* Only in the web edition: works without a net once visited, and tells how the game
   gets onto the home screen, where it has the whole display for itself. */
(() => {
  'use strict';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const alone = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true;
  const note = (k, v) => { try { if (v === undefined) return localStorage.getItem('poollab.' + k); localStorage.setItem('poollab.' + k, v); } catch { return null; } };
  navigator.storage?.persist?.().catch(() => {});

  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller; let fresh = false;
    navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(r => {
      globalThis.renewWeb = async () => { try { await r.update(); for (const k of await caches.keys()) await caches.delete(k); } catch {} location.reload(); };
      // Asked for at every start: left to itself a browser may wait for a day.
      if (had) r.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    }, () => {});
    // A new edition arrived: taken over at once on the front page, else at the next start.
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) fresh = true; });
    // Keep what is on the table now, so that the next start needs no net.
    navigator.serviceWorker.ready.then(r => setTimeout(() => {
      const root = new URL('./', location.href).href.split('?')[0];
      r.active?.postMessage({keep: performance.getEntriesByType('resource').map(v => v.name.split('?')[0]).filter(v => v.startsWith(root)).map(v => decodeURIComponent(v.slice(root.length)))});
    }, 6000));
    setInterval(() => { if (fresh && document.body.classList.contains('home') && document.getElementById('shade').hidden && document.getElementById('gallery').hidden) location.reload(); }, 1500);
  }

  if (alone) return;
  let ask = null;
  const tip = document.createElement('div'); tip.id = 'install'; tip.hidden = true;
  tip.innerHTML = '<span></span><button class="secondary" id="installGo"></button><button class="iconbtn" id="installNo" aria-label="Ẩn">✕</button>';
  const text = tip.firstChild, go = tip.querySelector('#installGo'), away = () => { tip.hidden = true; note('install', '1'); };
  tip.querySelector('#installNo').onclick = away;
  const offer = (words, button, act) => { if (note('install')) return; text.textContent = words; go.textContent = button; go.onclick = act; tip.hidden = false; };
  document.getElementById('home').append(tip);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; offer('Chơi toàn màn hình như ứng dụng', 'Cài đặt', async () => { away(); ask.prompt(); }); });
  if (ios) offer('Chơi toàn màn hình như ứng dụng', 'Cách làm', () => {
    text.innerHTML = 'Mở trang này bằng <b>Safari</b>, bấm nút <b>Chia sẻ</b> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/></svg>, chọn <b>Thêm vào MH chính</b>, rồi mở PoolLab 3 từ màn hình chính.';
    go.textContent = 'Đã hiểu'; go.onclick = away;
  });
})();

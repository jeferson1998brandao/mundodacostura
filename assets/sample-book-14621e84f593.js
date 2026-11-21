(() => {
  'use strict';
  const root = document.getElementById('sample-book');
  if (!root) return;
  const stage = root.querySelector('.book-stage');
  const pages = [...root.querySelectorAll('[data-book-page]')];
  const prev = root.querySelector('[data-book-prev]');
  const next = root.querySelector('[data-book-next]');
  const auto = root.querySelector('[data-book-auto]');
  const lastSpread = Math.ceil(pages.length / 2) - 1;
  const status = root.querySelector('[data-book-status]');
  const dialog = root.querySelector('dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let spread = 0, visible = false, playing = !reduced.matches, timer, busy = false, ready = false, startX = null, swiped = false;
  function load(index) {
    const img = pages[index]?.querySelector('img');
    if (!img) return Promise.resolve();
    img.loading = 'eager';
    if (!img.src) img.src = img.dataset.src;
    return img.decode().catch(() => {});
  }
  function render() {
    pages.forEach((p, i) => { p.hidden = i !== spread * 2 && i !== spread * 2 + 1; });
    status.textContent = `Páginas ${spread * 2 + 1}–${spread * 2 + 2} de ${pages.length}`;
    prev.disabled = spread === 0 || busy;
    next.disabled = spread === lastSpread || busy;
    auto.setAttribute('aria-pressed', String(playing));
    auto.textContent = playing ? 'Pausar animação' : 'Retomar animação';
  }
  function schedule(delay = 4000) {
    clearTimeout(timer);
    if (visible && playing && !document.hidden && !dialog.open && !busy && ready) {
      timer = setTimeout(() => turn(spread === lastSpread ? 0 : spread + 1), delay);
    }
  }
  async function turn(target) {
    if (busy || target < 0 || target > lastSpread || target === spread) return;
    clearTimeout(timer); busy = true; render();
    try {
      await Promise.all([load(target * 2), load(target * 2 + 1)]);
      if (!reduced.matches && stage.animate) {
        const forward = target > spread;
        const flap = document.createElement('div'); flap.className = 'book-flap';
        const front = pages[forward ? spread * 2 + 1 : target * 2 + 1].querySelector('img').cloneNode();
        const back = pages[forward ? target * 2 : spread * 2].querySelector('img').cloneNode();
        flap.append(front, back); stage.append(flap);
        const oldLeft = pages[spread * 2]; const oldRight = pages[spread * 2 + 1];
        if (forward) { oldRight.hidden = true; pages[target * 2 + 1].hidden = false; }
        else { oldLeft.hidden = true; pages[target * 2].hidden = false; }
        try { await flap.animate([{transform:`rotateY(${forward ? 0 : -180}deg)`},{transform:`rotateY(${forward ? -180 : 0}deg)`}],{duration:600,easing:'cubic-bezier(.35,.05,.25,1)',fill:'forwards'}).finished; }
        finally { flap.remove(); }
      }
      spread = target;
      if (visible) { const ahead = spread === lastSpread ? 0 : spread + 1; load(ahead * 2); load(ahead * 2 + 1); }
    } finally { busy = false; render(); schedule(); }
  }
  function manual(target) { playing = false; clearTimeout(timer); render(); turn(target); }
  prev.addEventListener('click', () => manual(spread - 1));
  next.addEventListener('click', () => manual(spread + 1));
  auto.addEventListener('click', () => { playing = !playing; render(); schedule(1000); });
  root.addEventListener('keydown', e => {
    if (dialog.open) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); manual(spread + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
  stage.addEventListener('pointerdown', e => { startX = e.clientX; swiped = false; });
  stage.addEventListener('pointerup', e => {
    if (startX !== null && Math.abs(e.clientX - startX) > 40) { swiped = true; manual(spread + (e.clientX < startX ? 1 : -1)); }
    startX = null;
  });
  stage.addEventListener('pointercancel', () => { startX = null; });
  pages.forEach((p, i) => p.addEventListener('click', async () => {
    if (swiped || busy) return;
    playing = false; render(); clearTimeout(timer); await load(i);
    dialog.querySelector('img').src = p.querySelector('img').src;
    dialog.querySelector('img').alt = p.querySelector('img').alt;
    dialog.querySelector('[data-zoom-label]').textContent = `Página ${i + 1} da prévia`;
    dialog.showModal(); dialog.querySelector('.book-zoom-scroll').scrollTo(0,0);
  }));
  root.querySelector('[data-zoom-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => schedule());
  document.addEventListener('visibilitychange', () => schedule());
  reduced.addEventListener('change', () => { if (reduced.matches) playing = false; render(); schedule(); });
  if ('IntersectionObserver' in window) {
    const preload = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { Promise.all([load(0),load(1),load(2),load(3)]).then(() => { ready = true; schedule(1000); }); preload.disconnect(); }
    }, {rootMargin:'300px'}); preload.observe(stage);
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting && entries[0].intersectionRatio >= .25; schedule(1000); }, {threshold:[0,.25]});
    observer.observe(stage);
  } else { Promise.all([load(0),load(1)]).then(() => { ready = true; }); }
  render();
})();

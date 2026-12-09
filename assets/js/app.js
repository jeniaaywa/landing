(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { fx: !reduced, sound: false };

  /* ---------- 1. depth: прогресс прокрутки ---------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const h = document.body.scrollHeight - window.innerHeight;
      root.style.setProperty('--depth', (h > 0 ? window.scrollY / h : 0).toFixed(4));
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 2. слои живописи под бумажными секциями ---------- */
  const layers = [...document.querySelectorAll('.bgstack .layer')];
  const showLayer = (i) => layers.forEach(l => l.classList.toggle('on', +l.dataset.layer === i));
  const bgSections = [...document.querySelectorAll('[data-bg]')];
  if (bgSections.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) showLayer(+e.target.dataset.bg); });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    bgSections.forEach(s => io.observe(s));
    const first = bgSections[0];
    const ioFirst = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) showLayer(+e.target.dataset.bg); });
    }, { rootMargin: '0px 0px -70% 0px' });
    ioFirst.observe(first);
  }

  /* ---------- 3. тёмная шапка над тёмными секциями ---------- */
  const topbar = document.getElementById('topbar');
  const darks = [...document.querySelectorAll('.on-dark, .s-final')];
  if (darks.length) {
    const ioDark = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) topbar.classList.add('dark');
        else if (!darks.some(d => d.getBoundingClientRect().top < 70 && d.getBoundingClientRect().bottom > 70)) topbar.classList.remove('dark');
      });
    }, { rootMargin: '-60px 0px -80% 0px', threshold: 0 });
    darks.forEach(d => ioDark.observe(d));
  }

  /* ---------- 4. появление блоков ---------- */
  const rvs = [...document.querySelectorAll('.rv')];
  if (rvs.length) {
    const ioRv = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ioRv.unobserve(e.target); } });
    }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(el => ioRv.observe(el));
  }

  /* ---------- 5. счётчики ---------- */
  const counters = [...document.querySelectorAll('[data-count]')];
  const runCounter = (el) => {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || '';
    const dur = 1100;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('ru-RU') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (counters.length) {
    const ioC = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { runCounter(e.target); ioC.unobserve(e.target); } });
    }, { threshold: .6 });
    counters.forEach(el => ioC.observe(el));
  }

  /* ---------- 6. программируемый сбой ---------- */
  const glitches = [...document.querySelectorAll('.glitch')];
  let lastGlitch = 0;
  const fireGlitch = () => {
    if (!state.fx || reduced) return;
    const now = Date.now();
    if (now - lastGlitch < 1400) return;
    const pool = glitches.filter(el => {
      const r = el.getBoundingClientRect();
      return r.top < window.innerHeight * .92 && r.bottom > 40;
    });
    if (!pool.length) return;
    const el = pool[Math.floor(Math.random() * pool.length)];
    el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 360 + Math.random() * 260);
    lastGlitch = now;
  };
  const glitchLoop = () => {
    if (document.visibilityState === 'visible' && Math.random() > .45) fireGlitch();
    setTimeout(glitchLoop, 3200 + Math.random() * 3200);
  };
  setTimeout(glitchLoop, 2400);

  // сбой по наведению на изображения
  document.querySelectorAll('.dig-art, .mgmt-art, .portrait, .case').forEach(el => {
    el.addEventListener('mouseenter', () => {
      if (!state.fx || reduced) return;
      el.classList.add('rgb', 'on');
      setTimeout(() => el.classList.remove('on'), 340);
    });
  });

  /* ---------- 7. матрица (только в секции AI) ---------- */
  const canvas = document.getElementById('matrix');
  const aiSection = document.getElementById('ai');
  let matrixRun = false, matrixRaf = 0;
  if (canvas && aiSection) {
    const ctx = canvas.getContext('2d');
    let cols = 0, drops = [], size = 16;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width));
      canvas.height = Math.max(1, Math.floor(r.height));
      size = r.width < 700 ? 12 : 16;
      cols = Math.floor(canvas.width / size);
      drops = new Array(cols).fill(0).map(() => Math.random() * -40);
    };
    const glyphs = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ01ХОДУНОВА';
    const draw = () => {
      if (!matrixRun) return;
      ctx.fillStyle = 'rgba(38,39,31,0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = size + 'px monospace';
      for (let i = 0; i < cols; i++) {
        const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
        const y = drops[i] * size;
        ctx.fillStyle = Math.random() > .94 ? '#e0a03c' : 'rgba(156,194,173,0.85)';
        ctx.fillText(ch, i * size, y);
        if (y > canvas.height && Math.random() > .975) drops[i] = 0;
        drops[i] += .55;
      }
      matrixRaf = requestAnimationFrame(draw);
    };
    const startMatrix = () => { if (matrixRun || reduced || !state.fx) return; matrixRun = true; resize(); draw(); };
    const stopMatrix = () => { matrixRun = false; cancelAnimationFrame(matrixRaf); };
    new IntersectionObserver((entries) => {
      entries.forEach(e => e.isIntersecting ? startMatrix() : stopMatrix());
    }, { threshold: .12 }).observe(aiSection);
    window.addEventListener('resize', () => { if (matrixRun) { cancelAnimationFrame(matrixRaf); resize(); draw(); } });
    // пауза при скрытой вкладке
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopMatrix();
      else if (aiSection.getBoundingClientRect().top < window.innerHeight && aiSection.getBoundingClientRect().bottom > 0) startMatrix();
    });
  }

  /* ---------- 8. горизонтальные ленты ---------- */
  // боковые кнопки для ленты кейсов
  (() => {
    const rail = document.getElementById('rail');
    if (!rail) return;
    const shell = rail.closest('.rail-shell');
    if (!shell) return;
    const prev = shell.querySelector('.rail-prev');
    const next = shell.querySelector('.rail-next');
    const step = () => {
      const card = rail.querySelector('.case');
      return card ? card.getBoundingClientRect().width + 18 : 420;
    };
    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth - 2;
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= max;
    };
    prev && prev.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
    next && next.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
    rail.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  })();

  ['rail', 'prints'].forEach((id) => {
    const rail = document.getElementById(id);
    if (!rail) return;
    rail.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = rail.scrollWidth - rail.clientWidth;
      if ((rail.scrollLeft <= 0 && e.deltaY < 0) || (rail.scrollLeft >= max - 1 && e.deltaY > 0)) return;
      e.preventDefault();
      rail.scrollLeft += e.deltaY * 1.15;
    }, { passive: false });

    let down = false, startX = 0, startLeft = 0;
    rail.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      down = true; startX = e.clientX; startLeft = rail.scrollLeft;
      rail.classList.add('dragging');
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      rail.scrollLeft = startLeft - (e.clientX - startX);
    });
    window.addEventListener('pointerup', () => { down = false; rail.classList.remove('dragging'); });
  });

  /* ---------- 9. звук: плейлист в случайном порядке ---------- */
  const soundBtn = document.getElementById('soundBtn');
  const audio = document.getElementById('track');
  if (soundBtn && audio) {
    audio.volume = 0.22;

    const tracks = [
      'assets/audio/track1.mp3',
      'assets/audio/track2.mp3',
      'assets/audio/track3.mp3',
      'assets/audio/track4.mp3',
      'assets/audio/track5.mp3',
      'assets/audio/track6.mp3',
      'assets/audio/track7.mp3'
    ];

    let order = [];   // перемешанный порядок, новый при каждой загрузке страницы
    let idx = -1;     // какой трек играет сейчас

    const shuffle = (list) => {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      // новый круг не начинается с трека, которым закончился предыдущий
      if (a.length > 1 && a[0] === list[list.length - 1]) {
        [a[0], a[a.length - 1]] = [a[a.length - 1], a[0]];
      }
      return a;
    };

    const setOn = (on) => {
      soundBtn.textContent = on ? '♫ звук: вкл' : '♫ звук: выкл';
      soundBtn.classList.toggle('on', on);
      soundBtn.setAttribute('aria-pressed', String(on));
    };

    const playTrack = async (i) => {
      idx = i;
      audio.src = order[idx];
      soundBtn.title = 'трек ' + (idx + 1) + ' из ' + order.length;
      try {
        await audio.play();
        setOn(true);
      } catch (e) {
        setOn(false);   // браузер не дал автозапуск — ждём клика
      }
    };

    audio.addEventListener('ended', () => {
      let next = idx + 1;
      if (next >= order.length) { order = shuffle(order); next = 0; }
      playTrack(next);
    });

    // битый или недоступный файл — пропускаем
    audio.addEventListener('error', () => {
      if (!order.length) return;
      let next = idx + 1;
      if (next >= order.length) { order = shuffle(order); next = 0; }
      playTrack(next);
    });

    soundBtn.addEventListener('click', async () => {
      if (audio.paused) {
        if (idx < 0) {
          order = shuffle(tracks);
          await playTrack(0);
        } else {
          try { await audio.play(); setOn(true); } catch (e) { setOn(false); }
        }
      } else {
        audio.pause();
        setOn(false);
      }
    });
  }

  /* ---------- 10. тумблер эффектов ---------- */
  const fxBtn = document.getElementById('fxBtn');
  if (fxBtn) {
    if (!state.fx) { root.classList.add('no-fx'); fxBtn.classList.remove('on'); }
    fxBtn.addEventListener('click', () => {
      state.fx = !state.fx;
      root.classList.toggle('no-fx', !state.fx);
      fxBtn.classList.toggle('on', state.fx);
      fxBtn.setAttribute('aria-pressed', String(state.fx));
    });
  }

  /* ---------- 12. кнопка наверх ---------- */
  const totop = document.getElementById('totop');
  if (totop) {
    const toggleTop = () => totop.classList.toggle('show', window.scrollY > window.innerHeight * 1.1);
    window.addEventListener('scroll', toggleTop, { passive: true });
    toggleTop();
    totop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 11. лёгкий параллакс живописи ---------- */
  if (!reduced) {
    const arts = [...document.querySelectorAll('.hero-art img, .fin-art img, .dig-art, .mgmt-art')];
    const drops = [...document.querySelectorAll('.drop')];
    const mindSec = document.getElementById('mind');
    const mcs = [...document.querySelectorAll('.mc')];
    const vfire = document.querySelector('.vfire');
    const vfireWrap = vfire ? vfire.closest('.fl') : null;
    const adEl = document.getElementById('ad');
    const adPanel = adEl ? adEl.querySelector('.ad-panel') : null;
    const adCopy = adEl ? adEl.querySelector('.ad-copy') : null;
    const adClose = adEl ? adEl.querySelector('.ad-close') : null;
    const gas = [...document.querySelectorAll('.ga')];
    if (adClose) {
      adClose.addEventListener('click', () => {
        adEl.classList.add('ad--off');
        adEl.style.height = '0px';
      });
    }
    let pTick = false;
    const parallax = () => {
      if (pTick) return;
      pTick = true;
      requestAnimationFrame(() => {
        arts.forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
          const mid = r.top + r.height / 2 - window.innerHeight / 2;
          el.style.transform = `translate3d(0,${(mid * -0.035).toFixed(2)}px,0) scale(1.03)`;
        });
        drops.forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.bottom < -300 || r.top > window.innerHeight + 300) return;
          const mid = r.top + r.height / 2 - window.innerHeight / 2;
          const speed = parseFloat(el.dataset.speed || '0.05');
          el.style.setProperty('--py', (mid * -speed).toFixed(2) + 'px');
        });
        // винтажное пламя под «тру»: уходит вверх и гаснет при прокрутке
        if (vfire && vfireWrap) {
          const vh2 = window.innerHeight;
          const fr = vfireWrap.getBoundingClientRect();
          const p = Math.max(0, Math.min(1, (vh2 * 0.30 - fr.top) / (vh2 * 0.38)));
          const inView = Math.max(0, Math.min(1, (vh2 - fr.top) / (vh2 * 0.22)));
          vfire.style.setProperty('--fy', (-p * 130).toFixed(0) + 'px');
          vfire.style.setProperty('--fo', Math.min(inView, 1 - p).toFixed(2));
        }
        // рекламная вставка: схлопывается при прокрутке
        if (adEl && adPanel) {
          const r = adEl.getBoundingClientRect();
          const total = adEl.offsetHeight - window.innerHeight;
          const p = total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0;
          const e = p * p * (3 - 2 * p);
          adPanel.style.setProperty('--ads', (1 - 0.64 * e).toFixed(3));
          adPanel.style.setProperty('--adz', (1 + 0.18 * e).toFixed(3));
          adPanel.style.setProperty('--adr', (e * 26).toFixed(1) + 'px');
          if (adCopy) adCopy.style.opacity = Math.max(0, 1 - Math.max(0, (p - 0.34) / 0.42)).toFixed(2);
        }
        // арт-объекты в GROWTH: вращаются по мере прокрутки
        if (gas.length) {
          const sy = window.scrollY;
          gas.forEach(el => {
            const sp = parseFloat(el.dataset.sp || '.05');
            el.style.setProperty('--rot', (sy * sp).toFixed(1) + 'deg');
          });
        }
        // портреты в блоке 11: из центра к краям по мере прокрутки
        if (mindSec && mcs.length) {
          const r = mindSec.getBoundingClientRect();
          if (r.bottom > -200 && r.top < window.innerHeight + 200) {
            const vh = window.innerHeight;
            const sc = r.top + r.height / 2;
            const k = Math.max(0, Math.min(1, (vh * 0.86 - sc) / (vh * 0.56)));
            const cx = mindSec.clientWidth / 2, cy = mindSec.clientHeight / 2;
            mcs.forEach(el => {
              if (!el.dataset.op) el.dataset.op = getComputedStyle(el).opacity;
              const base = parseFloat(el.dataset.op) || .3;
              const ex = (el.offsetLeft + el.offsetWidth / 2) - cx;
              const ey = (el.offsetTop + el.offsetHeight / 2) - cy;
              const f = (1 - k) * 0.92;
              el.style.setProperty('--tx', (-ex * f).toFixed(1) + 'px');
              el.style.setProperty('--ty', (-ey * f).toFixed(1) + 'px');
              el.style.opacity = (base * (0.12 + 0.88 * k)).toFixed(2);
            });
          }
        }
        pTick = false;
      });
    };
    window.addEventListener('scroll', parallax, { passive: true });
    parallax();
  }
})();

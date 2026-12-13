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
    // шапка тёмная, пока её полосу перекрывает тёмный блок;
    // считаем по позициям, а не по IntersectionObserver: observer снимал класс,
    // когда из зоны выходил любой другой тёмный блок, и над следующим шапка светлела
    const checkDark = () => {
      const band = 70;
      const on = darks.some(d => {
        const r = d.getBoundingClientRect();
        return r.top <= band && r.bottom >= band;
      });
      topbar.classList.toggle('dark', on);
    };
    // без requestAnimationFrame: в фоновой вкладке он не тикает, и шапка залипала светлой
    window.addEventListener('scroll', checkDark, { passive: true });
    window.addEventListener('resize', checkDark);
    window.addEventListener('load', checkDark);
    // плюс наблюдатель как страховка: сработает и при переходе по якорю, когда scroll-события нет
    if ('IntersectionObserver' in window) {
      const ioDark = new IntersectionObserver(checkDark, { rootMargin: '-70px 0px -100% 0px', threshold: 0 });
      darks.forEach(d => ioDark.observe(d));
    }
    checkDark();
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

  /* ---------- 11. закрытие рекламной врезки ---------- */
  (() => {
    const sec = document.getElementById('arch-order');
    if (!sec) return;
    const btn = sec.querySelector('.aa-close');
    const KEY = 'adarch-closed';
    const hideNow = () => { sec.style.display = 'none'; };
    try { if (sessionStorage.getItem(KEY) === '1') { hideNow(); return; } } catch (e) {}
    if (!btn) return;
    btn.addEventListener('click', () => {
      const h = sec.offsetHeight;
      sec.style.height = h + 'px';
      sec.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        sec.style.transition = 'height .45s cubic-bezier(.4,0,.2,1),opacity .3s ease,padding .45s ease';
        sec.style.height = '0px';
        sec.style.opacity = '0';
        sec.style.paddingTop = '0';
        sec.style.paddingBottom = '0';
        sec.style.borderTopWidth = '0';
        sec.style.borderBottomWidth = '0';
      });
      setTimeout(hideNow, 520);
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    });
  })();

  /* ---------- 10. свёрнутый технический профиль ---------- */
  (() => {
    const box = document.getElementById('techCollapse');
    const btn = document.querySelector('.tech-toggle');
    if (!box || !btn) return;
    const label = btn.querySelector('span');
    btn.addEventListener('click', () => {
      const open = box.classList.toggle('is-open');
      box.classList.toggle('is-collapsed', !open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (label) label.textContent = open ? 'Свернуть' : 'Показать полностью';
    });
  })();

  /* ---------- 9. колесо архетипов ---------- */
  (() => {
    const host = document.getElementById('archWheel');
    if (!host) return;
    const A = [
      { n: 'Невинный',  d: 'рай, простота, безопасность', b: 'Coca-Cola · Dove · Aveeno' },
      { n: 'Свой парень', d: 'принадлежность, равенство', b: "IKEA · Levi's · Avito" },
      { n: 'Герой',     d: 'доказать себя делом', b: 'Nike · FedEx · Сбер' },
      { n: 'Бунтарь',   d: 'освобождение, слом правил', b: 'Harley-Davidson · Diesel' },
      { n: 'Искатель',  d: 'свобода и открытие', b: 'Jeep · Patagonia · Airbnb' },
      { n: 'Творец',    d: 'создать нечто ценное', b: 'Lego · Adobe · Canva' },
      { n: 'Правитель', d: 'контроль и порядок', b: 'Rolex · Mercedes-Benz' },
      { n: 'Маг',       d: 'понять и преобразить', b: 'Apple · Dyson · Tesla' },
      { n: 'Любовник',  d: 'близость и чувственность', b: 'Chanel · Magnum' },
      { n: 'Шут',       d: 'радость момента', b: "M&M's · Old Spice · Duolingo" },
      { n: 'Мудрец',    d: 'истина и понимание', b: 'Google · BBC · TED' },
      { n: 'Заботливый', d: 'защитить других', b: 'Volvo · Johnson & Johnson' }
    ];
    const NS = 'http://www.w3.org/2000/svg';
    const cx = 300, cy = 300, ro = 268, ri = 198, rl = 233;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 600 600');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Двенадцать архетипов бренда');
    const ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('cx', cx); ring.setAttribute('cy', cy); ring.setAttribute('r', ro + 18);
    ring.setAttribute('class', 'arch-ring');
    svg.appendChild(ring);
    const ring2 = document.createElementNS(NS, 'circle');
    ring2.setAttribute('cx', cx); ring2.setAttribute('cy', cy); ring2.setAttribute('r', ri - 12);
    ring2.setAttribute('class', 'arch-ring2');
    svg.appendChild(ring2);

    const nameEl = document.getElementById('archName');
    const desEl = document.getElementById('archDesire');
    const brEl = document.getElementById('archBrands');
    const ghost = document.getElementById('archGhost');
    const secs = [], lbls = [];
    const setActive = (i) => {
      secs.forEach((s2, k) => s2.classList.toggle('on', k === i));
      lbls.forEach((l, k) => l.classList.toggle('on', k === i));
      nameEl.textContent = A[i].n;
      desEl.textContent = A[i].d;
      brEl.textContent = A[i].b;
      if (ghost) ghost.textContent = A[i].n.toUpperCase();
    };

    A.forEach((a, i) => {
      const a0 = (-90 + i * 30) * Math.PI / 180, a1 = (-90 + (i + 1) * 30) * Math.PI / 180;
      const x0 = cx + ro * Math.cos(a0), y0 = cy + ro * Math.sin(a0);
      const x1 = cx + ro * Math.cos(a1), y1 = cy + ro * Math.sin(a1);
      const x2 = cx + ri * Math.cos(a1), y2 = cy + ri * Math.sin(a1);
      const x3 = cx + ri * Math.cos(a0), y3 = cy + ri * Math.sin(a0);
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', `M${x0.toFixed(1)},${y0.toFixed(1)} A${ro},${ro} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} A${ri},${ri} 0 0 0 ${x3.toFixed(1)},${y3.toFixed(1)} Z`);
      path.setAttribute('class', 'arch-sec');
      path.setAttribute('tabindex', '0');
      path.setAttribute('aria-label', a.n);
      const mid = (a0 + a1) / 2;
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', (cx + rl * Math.cos(mid)).toFixed(1));
      t.setAttribute('y', (cy + rl * Math.sin(mid)).toFixed(1));
      t.setAttribute('class', 'arch-lbl');
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('dominant-baseline', 'middle');
      t.textContent = a.n.toUpperCase();
      secs.push(path); lbls.push(t);
      path.addEventListener('mouseenter', () => setActive(i));
      path.addEventListener('click', () => setActive(i));
      path.addEventListener('focus', () => setActive(i));
      svg.appendChild(path);
      svg.appendChild(t);
    });
    host.appendChild(svg);
    setActive(5);
  })();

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

  /* ---------- 9. звук: три жанра, плейлист в случайном порядке ---------- */
  const soundBtn = document.getElementById('soundBtn');
  const audio = document.getElementById('track');
  const genreBtns = [...document.querySelectorAll('.snd-g')];
  if (soundBtn && audio) {
    audio.volume = 0.22;

    const lists = {
      jazz: [
        'assets/audio/jazz/relaxing-jazz.mp3',
        'assets/audio/jazz/retro-jazz.mp3',
        'assets/audio/jazz/jazz-music.mp3',
        'assets/audio/jazz/cool-jazz.mp3'
      ],
      techno: [
        'assets/audio/track1.mp3',
        'assets/audio/track2.mp3',
        'assets/audio/track3.mp3',
        'assets/audio/track4.mp3',
        'assets/audio/track5.mp3',
        'assets/audio/track6.mp3',
        'assets/audio/track7.mp3'
      ],
      classic: [
        'assets/audio/classic/debussy-arabesque.mp3',
        'assets/audio/classic/debussy-clair-de-lune.mp3',
        'assets/audio/classic/clair-de-lune-piano.mp3'
      ]
    };

    let genre = 'techno';   // жанр по умолчанию — тот плейлист, что играл раньше
    let order = [];         // перемешанный порядок выбранного жанра
    let idx = -1;           // какой трек играет сейчас
    const LAST_KEY = 'aywa_last_track';   // трек прошлого включения, чтобы не повторялся после перезагрузки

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

    // стартовый трек: случайный и не тот, что звучал в прошлое включение
    const startOrder = (list) => {
      const a = shuffle(list);
      let last = '';
      try { last = sessionStorage.getItem(LAST_KEY) || ''; } catch (e) {}
      if (a.length > 1 && a[0] === last) {
        const j = 1 + Math.floor(Math.random() * (a.length - 1));
        [a[0], a[j]] = [a[j], a[0]];
      }
      return a;
    };

    const sndState = soundBtn.querySelector('.snd-s');
    const setOn = (on) => {
      if (sndState) sndState.textContent = on ? 'вкл' : 'выкл';
      soundBtn.setAttribute('aria-label', 'Фоновая музыка: ' + (on ? 'включена' : 'выключена'));
      soundBtn.classList.toggle('on', on);
      soundBtn.setAttribute('aria-pressed', String(on));
    };

    const markGenre = () => {
      genreBtns.forEach((b) => {
        const on = b.dataset.genre === genre;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    };

    const playTrack = async (i) => {
      idx = i;
      audio.src = order[idx];
      try { sessionStorage.setItem(LAST_KEY, order[idx]); } catch (e) {}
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
          order = startOrder(lists[genre]);
          await playTrack(0);
        } else {
          try { await audio.play(); setOn(true); } catch (e) { setOn(false); }
        }
      } else {
        audio.pause();
        setOn(false);
      }
    });

    // выбор жанра: включённая музыка сразу переезжает на новый плейлист,
    // выключенная — просто запоминает жанр до нажатия «звук: вкл»
    genreBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const g = b.dataset.genre;
        if (!lists[g] || g === genre) return;
        genre = g;
        markGenre();
        order = [];
        idx = -1;
        if (!audio.paused) {
          order = startOrder(lists[genre]);
          playTrack(0);
        }
      });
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

/* ---------- 15. форма обратной связи (демо, без отправки) ---------- */
(function () {
  const form = document.getElementById('finForm');
  if (!form) return;
  const note = document.getElementById('ffNote');
  const baseNote = note ? note.textContent : '';
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements['name'].value.trim();
    const contact = form.elements['contact'].value.trim();
    if (!name || !contact) {
      note.textContent = 'Заполните имя и контакт — иначе не смогу ответить.';
      note.classList.add('ok');
      return;
    }
    note.textContent = 'Форма пока в демо-режиме: сообщение не отправлено. Напишите в Telegram @jeniajeia или на akimi@ya.ru.';
    note.classList.add('ok');
    form.reset();
    setTimeout(() => { note.textContent = baseNote; note.classList.remove('ok'); }, 9000);
  });
})();

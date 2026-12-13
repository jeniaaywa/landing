/* Изолинии в блоке «Аналитика и исследования».
   Тонкие графитовые линии на мятном фоне, мягко вспучиваются под курсором.
   Без библиотек. Статичный кадр на тач-устройствах и при prefers-reduced-motion. */
(function () {
  var sec = document.getElementById('analytics');
  if (!sec) return;
  var cv = sec.querySelector('.iso-field');
  if (!cv || !cv.getContext) return;

  var ctx = cv.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;

  var W = 0, H = 0, dpr = 1;
  var raf = 0, last = 0, t = 0, visible = false;
  var mx = -9999, my = -9999, tx = -9999, ty = -9999;

  var ROW = 13;      // шаг между линиями, px
  var COL = 16;      // шаг точек по горизонтали, px
  var R = 230;       // радиус влияния курсора, px
  var LIFT = 30;     // на сколько линии вспучиваются, px

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = sec.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function line(i, x) {
    var y = i * ROW
      + Math.sin(x * 0.0062 + t * 0.35 + i * 0.21) * 6.5
      + Math.sin(x * 0.0141 - t * 0.22 + i * 0.09) * 3.5
      + Math.sin(x * 0.0021 + t * 0.11) * 8;
    if (mx > -999) {
      var dx = x - mx, dy = i * ROW - my;
      var infl = Math.exp(-(dx * dx + dy * dy) / (2 * R * R));
      if (infl > 0.004) y += infl * LIFT * Math.sin(dy * 0.02 + t * 1.4);
    }
    return y;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    var rows = Math.ceil(H / ROW) + 2;
    for (var i = -1; i < rows; i++) {
      var near = 0;
      if (my > -999) {
        var d = Math.abs(i * ROW - my);
        near = Math.max(0, 1 - d / 300);
      }
      ctx.beginPath();
      for (var x = -COL; x <= W + COL; x += COL) {
        var y = line(i, x);
        if (x <= -COL) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      if (near > 0.5) {
        ctx.strokeStyle = 'rgba(212,85,58,' + (0.28 + (near - 0.5) * 1.2).toFixed(3) + ')';
      } else {
        ctx.strokeStyle = 'rgba(38,39,31,' + (0.15 + near * 0.32).toFixed(3) + ')';
      }
      ctx.stroke();
    }
  }

  function frame(ts) {
    if (!last) last = ts;
    var dt = Math.min(48, ts - last);
    last = ts;
    t += dt * 0.001;
    mx += (tx - mx) * 0.07;
    my += (ty - my) * 0.07;
    draw();
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  function start() {
    if (reduce || coarse) return;      // статичный кадр — без анимации
    if (raf) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  sec.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var r = sec.getBoundingClientRect();
    tx = e.clientX - r.left;
    ty = e.clientY - r.top;
  }, { passive: true });

  sec.addEventListener('pointerleave', function () { tx = -9999; ty = -9999; });

  function onResize() { size(); if (reduce || coarse || !visible) draw(); }

  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(sec);
  else window.addEventListener('resize', onResize);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        visible = en.isIntersecting;
        if (visible) start(); else stop();
      });
    }, { rootMargin: '120px' }).observe(sec);
  } else {
    visible = true;
    start();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else if (visible) start();
  });

  size();
  draw();
})();

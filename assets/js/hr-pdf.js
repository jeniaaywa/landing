/* Генератор PDF для страницы «Вопрос — ответ»: собирает файл прямо в браузере,
   без диалога печати. jsPDF и шрифт Roboto (кириллица) подгружаются по клику. */
(function () {
  var JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var FONTS_URL = new URL('../assets/js/hr-pdf-fonts.js', location.href).href;

  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error('не загрузился ' + src)); };
      document.head.appendChild(s);
    });
  }

  function collect() {
    var out = [];
    [].forEach.call(document.querySelectorAll('section.sect'), function (sec) {
      var bar = sec.querySelector('.sect-bar');
      if (bar) {
        out.push({ t: 'sect', text: bar.querySelector('.sect-n').textContent.trim() + '. ' + bar.querySelector('h3').textContent.trim() });
      }
      [].forEach.call(sec.querySelectorAll('.q'), function (a) {
        out.push({ t: 'q', text: a.querySelector('.qn').textContent.trim() + '  ' + a.querySelector('.qt').textContent.trim() });
        var body = a.querySelector('.qa-body');
        [].forEach.call(body.children, function (el) {
          if (el.tagName === 'UL' || el.tagName === 'OL') {
            [].forEach.call(el.children, function (li) { out.push({ t: 'li', text: '— ' + li.textContent.trim() }); });
          } else {
            out.push({ t: 'p', text: el.textContent.trim() });
          }
        });
      });
    });
    return out;
  }

  window.hrMakePdf = async function () {
    if (!window.jspdf) await load(JSPDF_URL);
    if (!window.ROBOTO_REG) await load(FONTS_URL);

    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
    doc.addFileToVFS('Roboto-Regular.ttf', window.ROBOTO_REG);
    doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
    doc.addFileToVFS('Roboto-Bold.ttf', window.ROBOTO_BOLD);
    doc.addFont('Roboto-Bold.ttf', 'Roboto', 'bold');
    doc.setFont('Roboto', 'normal');

    var W = 210, M = 16, maxW = W - 2 * M, y = M, page = 1;

    function footer() {
      doc.setFont('Roboto', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(150);
      doc.text('Ходунова Евгения · вопросы и ответы HR', M, 289);
      doc.text(String(page), W - M, 289, { align: 'right' });
      doc.setTextColor(20);
    }
    function newPage() { footer(); doc.addPage(); page++; y = M; }
    function need(h) { if (y + h > 281) newPage(); }

    doc.setFont('Roboto', 'bold');
    doc.setFontSize(18);
    doc.text('ХОДУНОВА ЕВГЕНИЯ', M, y + 6);
    y += 13;

    doc.setFont('Roboto', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(80);
    var sub = doc.splitTextToSize('Вопрос — ответ: ведущий менеджер Wildberries / РОП маркетплейсы', maxW);
    doc.text(sub, M, y);
    y += sub.length * 5.2 + 2;

    doc.setFontSize(8.5);
    doc.text('Документ сформирован ' + new Date().toLocaleDateString('ru-RU'), M, y);
    y += 6;

    // контакты — берём из шапки страницы, чтобы не расходились с ней
    var contacts = [];
    [].forEach.call(document.querySelectorAll('.head-contacts a'), function (a) {
      var label = a.querySelector('span');
      contacts.push((label ? label.textContent.trim() + ': ' : '') + a.textContent.replace(label ? label.textContent : '', '').trim());
    });
    if (!contacts.length) contacts = ['Телефон: +7 917 512-04-01', 'Telegram: @jeniajeia', 'Почта: akimi@ya.ru'];
    doc.setFont('Roboto', 'bold');
    doc.setFontSize(9);
    var cl = doc.splitTextToSize(contacts.join('   |   '), maxW);
    doc.text(cl, M, y);
    y += cl.length * 4.6 + 2;
    doc.setFont('Roboto', 'normal');
    doc.setDrawColor(200, 30, 30);
    doc.setLineWidth(0.8);
    doc.line(M, y, W - M, y);
    y += 9;
    doc.setTextColor(20);

    collect().forEach(function (b) {
      if (b.t === 'sect') {
        need(18);
        doc.setFont('Roboto', 'bold');
        doc.setFontSize(11.5);
        doc.setTextColor(11, 42, 91);
        var ls = doc.splitTextToSize(b.text.toUpperCase(), maxW);
        doc.text(ls, M, y);
        y += ls.length * 5.4 + 3.4;
        doc.setTextColor(20);
      } else if (b.t === 'q') {
        need(14);
        doc.setFont('Roboto', 'bold');
        doc.setFontSize(9.6);
        var lq = doc.splitTextToSize(b.text, maxW);
        doc.text(lq, M, y);
        y += lq.length * 4.5 + 1.6;
      } else {
        doc.setFont('Roboto', 'normal');
        doc.setFontSize(9.2);
        var indent = b.t === 'li' ? 5 : 0;
        var lp = doc.splitTextToSize(b.text, maxW - indent);
        need(lp.length * 4.3 + 4);
        doc.text(lp, M + indent, y);
        y += lp.length * 4.3 + 2.4;
      }
    });

    footer();
    doc.save('Ходунова — вопросы и ответы.pdf');
  };
})();

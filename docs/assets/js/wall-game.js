/* ==========================================================================
   «Сложи часовню» — игра про стройку газобетонной часовни.

   Обложка на главной, игровое поле в диалоге. В простом режиме блоки
   подгоняются автоматически, в сложном нужны кран, рулетка и киянка.
   ========================================================================== */
(function () {
  'use strict';

  var media = document.querySelector('.build__media');
  var section = document.querySelector('.build');
  if (!media || !section || !window.matchMedia || !window.requestAnimationFrame) return;
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Режимы ----------
     bh, bw — высота и длина блока в единицах чертежа (стена 600 × 300);
     tolX, tolY — как близко к месту надо отпустить блок; tolTop — для частей верха;
     tolGap, tolH — допуск щели и высоты («ровно»); sideStep, topStep — сколько
     сдвигает один удар киянки; dz — насколько блок сидит выше ряда на свежем
     клее; jiggle — удар сверху тревожит соседа; cutSnap — шаг рулетки.
     Кран: sling — длина строп (маятник), winch — скорость лебёдки вниз, vSoft — с какой
     скорости посадка считается жёсткой, hardK — насколько глубоко уходит блок при жёсткой
     посадке, tiltK — насколько выше встаёт край, если блок качался; wind — ветер;
     slip — при какой раскачке (в радианах) блок срывается со строп.
     Киянка: sideMax, topMax — сила полного удара, period — скорость шкалы замаха. */
  var CFG = {
    easy: { bh: 100, bw: 200, porchH: 200, tolX: 40, tolY: 55, tolTop: 46, tolGap: 3, tolH: 2, sideStep: 4, topStep: 2.2, dz: [1, 3], jiggle: 0, cutSnap: 2,
            sideMax: 12, topMax: 7, period: 1.35, winch: 160, vSoft: 110, hardK: .03, tiltK: .5, sling: 62, wind: 0, slip: .55 },
    hard: { bh: 60, bw: 144, porchH: 180, tolX: 26, tolY: 26, tolTop: 22, tolGap: 2, tolH: 1, sideStep: 3, topStep: 1.4, dz: [1.5, 3.5], jiggle: .5, cutSnap: 1,
            sideMax: 10, topMax: 6, period: .9, winch: 220, vSoft: 95, hardK: .05, tiltK: .7, sling: 56, wind: 1, slip: .48 }
  };

  var NS = 'http://www.w3.org/2000/svg';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function easeOut(k) { return 1 - Math.pow(1 - k, 3); }
  function plural(n, f) { var a = Math.abs(n) % 100, b = a % 10; return f[a > 10 && a < 20 ? 2 : b === 1 ? 0 : b > 1 && b < 5 ? 1 : 2]; }
  function sv(tag, attrs, parent, html) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function f1(v) { return (+v).toFixed(1); }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* нет вибрации */ } }

  /* ---------- Звук ---------- */
  var AC = null, muted = false;
  function ac() {
    if (muted) return null;
    try {
      if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); }
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function tone(f, dur, vol, f2, type) {
    var c = ac(); if (!c) return;
    var t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol, freq) {
    var c = ac(); if (!c) return;
    var t = c.currentTime, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = freq || 1500; g.gain.value = vol;
    s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(t);
  }
  var sfx = {
    place: function () { tone(170, .18, .2, 90); noise(.08, .25, 700); },
    knock: function () { tone(420, .07, .12, 260, 'triangle'); noise(.05, .2, 2400); },
    bump: function () { tone(120, .25, .3, 60); noise(.14, .35, 500); },
    saw: function () { for (var i = 0; i < 4; i++) setTimeout(function () { noise(.11, .18, 3200); }, i * 120); },
    crack: function () { noise(.25, .3, 4200); tone(900, .12, .04, 300, 'sawtooth'); },
    good: function () { tone(784, .16, .05); setTimeout(function () { tone(1175, .26, .035); }, 70); },
    err: function () { tone(200, .2, .07, 140, 'triangle'); },
    bell: function () { [[.5, .1, 4], [1, .12, 3], [1.5, .05, 2], [2, .04, 1.5], [3, .02, 1]].forEach(function (p) { tone(196 * p[0], p[2], p[1]); }); }
  };

  /* ==========================================================================
     Игра. host — пустой блок с размерами; mode — 'easy' | 'hard';
     opts.onMode(mode) — попросить переключить режим (для кнопки в финале).
     ========================================================================== */
  function Game(host, mode, opts) {
    opts = opts || {};
    var C = CFG[mode];
    var root = h('div', 'wg wg--' + mode);
    root.innerHTML =
      '<div class="wg-hud" data-wg-hud></div>' +
      '<div class="wg-stage"><div class="wg-card" data-wg-card hidden></div></div>' +
      '<div class="wg-coach"><div class="wg-messages"><p class="wg-hint"></p>' +
      '<p class="wg-say" role="status" aria-live="polite"></p></div>' +
      '<button class="wg-assist" type="button">Взять блок</button></div>';
    host.appendChild(root);
    var ui = { hud: root.querySelector('[data-wg-hud]'), say: root.querySelector('.wg-say'), card: root.querySelector('[data-wg-card]'),
      stage: root.querySelector('.wg-stage'), hint: root.querySelector('.wg-hint'), assist: root.querySelector('.wg-assist') };
    ui.assist.hidden = mode === 'hard';
    var svg = sv('svg', { 'class': 'wg-svg', role: 'img', 'aria-label': 'Игровое поле. Контур часовни и поддон с деталями.' });
    ui.stage.insertBefore(svg, ui.card);
    var id = 'wg' + mode + Math.floor(Math.random() * 1e6);

    sv('defs', null, svg,
      '<pattern id="' + id + '-pore" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#EEEBE4"/><circle cx="2" cy="2" r=".7" fill="#D3CEC3"/><circle cx="6.5" cy="5" r=".55" fill="#D9D4CA"/><circle cx="3.5" cy="7.4" r=".45" fill="#D3CEC3"/></pattern>' +
      '<linearGradient id="' + id + '-gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C99A45"/><stop offset=".38" stop-color="#F0D28E"/><stop offset="1" stop-color="#B98A3A"/></linearGradient>' +
      '<linearGradient id="' + id + '-cop" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A9592F"/><stop offset=".4" stop-color="#C9784A"/><stop offset="1" stop-color="#9C5029"/></linearGradient>' +
      '<radialGradient id="' + id + '-glow"><stop offset="0" stop-color="#F6DFA4" stop-opacity=".9"/><stop offset=".5" stop-color="#EBC877" stop-opacity=".3"/><stop offset="1" stop-color="#EBC877" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + id + '-clip"><rect data-clip x="-400" y="0" width="1600" height="0"/></clipPath>');
    var PORE = 'url(#' + id + '-pore)', GOLD = 'url(#' + id + '-gold)', COP = 'url(#' + id + '-cop)';
    var clipRect = svg.querySelector('[data-clip]');

    var Lr = {};
    Lr.bg = sv('g', { fill: 'none', stroke: '#3E3122', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    Lr.ghost = sv('g', { 'class': 'wg-ghost' }, svg);                                   // бледный контур храма
    Lr.done = sv('g', { 'clip-path': 'url(#' + id + '-clip)' }, svg);                 // готовые ряды — настоящая стена
    Lr.raw = sv('g', null, svg);                                                       // блоки текущего ряда
    Lr.slots = sv('g', null, svg);                                                     // места под блоки
    Lr.top = sv('g', null, svg);                                                       // кровля, купол, крест
    Lr.pallet = sv('g', null, svg);
    Lr.drag = sv('g', { 'class':'wg-moving' }, svg);
    Lr.meter = sv('g', null, svg);
    Lr.fx = sv('g', null, svg);

    /* ---------- Чертёж часовни (вид сбоку, по рендеру проекта) ----------
       Мир: земля y = 0, стены до y = -WALL. Притвор слева (вход смотрит влево),
       апсида справа, над ними кровля, барабан с куполом и крест. */
    var WALL = 300, PL = 40;
    var PORCH = { x0: -170, x1: 0, top: -C.porchH };
    var MAIN = { x0: 0, x1: 600, top: -WALL };
    var APSE = { x0: 600, x1: 690, top: -WALL };
    var WINS = mode === 'easy'
      ? [{ x0: 180, x1: 390, y0: -200, y1: -100, group: true }]
      : [{ x0: 186, x1: 226, y0: -210, y1: -100 }, { x0: 266, x1: 306, y0: -210, y1: -100 }, { x0: 346, x1: 386, y0: -210, y1: -100 }, { x0: 630, x1: 660, y0: -200, y1: -110 }];
    var ROOF = { ax: 300, ay: -345 }, DOME = { ax: 300, ay: -455 }, CROSS = { ax: 300, ay: -555 };

    function archWin(x0, x1, y0, y1) {   // арочное окно с кирпичной аркой и подоконником
      var w = x1 - x0, r = w / 2, cx = x0 + r;
      return '<path d="M' + x0 + ' ' + y1 + 'V' + (y0 + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + x1 + ' ' + (y0 + r) + 'V' + y1 + 'Z" fill="#4F5F68" stroke="#3E3122" stroke-width="1.6"/>' +
        '<path d="M' + cx + ' ' + (y0 + 3) + 'V' + y1 + 'M' + x0 + ' ' + (y0 + r + 30) + 'H' + x1 + '" stroke="#C9A35C" stroke-width="1"/>' +
        '<path d="M' + (x0 - 5) + ' ' + (y0 + r) + 'A' + (r + 5) + ' ' + (r + 5) + ' 0 0 1 ' + (x1 + 5) + ' ' + (y0 + r) + '" fill="none" stroke="#C4643C" stroke-width="8" stroke-dasharray="6 1.6"/>' +
        '<rect x="' + (x0 - 5) + '" y="' + y1 + '" width="' + (w + 10) + '" height="5" fill="#E8DCC8" stroke="#3E3122" stroke-width="1"/>';
    }
    function wallsArt() {
      var o = '', P = '#F6EEE2';
      // штукатурка: притвор, стена, апсида (скруглённая справа)
      o += '<rect x="' + PORCH.x0 + '" y="' + PORCH.top + '" width="' + (PORCH.x1 - PORCH.x0) + '" height="' + (-PORCH.top) + '" fill="' + P + '" stroke="#3E3122" stroke-width="2"/>';
      o += '<path d="M' + APSE.x0 + ' 0V' + APSE.top + 'H' + (APSE.x1 - 40) + 'Q' + APSE.x1 + ' ' + APSE.top + ' ' + APSE.x1 + ' ' + (APSE.top + 40) + 'V0Z" fill="' + P + '" stroke="#3E3122" stroke-width="2"/>';
      o += '<rect x="' + MAIN.x0 + '" y="' + MAIN.top + '" width="' + (MAIN.x1 - MAIN.x0) + '" height="' + (-MAIN.top) + '" fill="' + P + '" stroke="#3E3122" stroke-width="2"/>';
      // каменный цоколь
      o += '<rect x="' + PORCH.x0 + '" y="' + (-PL) + '" width="' + (APSE.x1 - PORCH.x0) + '" height="' + PL + '" fill="#D8C6A4" stroke="#3E3122" stroke-width="2"/>';
      for (var x = PORCH.x0 + 4; x < APSE.x1 - 10; x += 34) o += '<path d="M' + x + ' ' + (-PL) + 'v' + (PL / 2) + 'M' + (x + 17) + ' ' + (-PL / 2) + 'v' + (PL / 2) + '" stroke="#B8A47E" stroke-width="1"/>';
      o += '<path d="M' + PORCH.x0 + ' ' + (-PL / 2) + 'H' + APSE.x1 + '" stroke="#B8A47E" stroke-width="1"/>';
      // окна: в простом режиме — три окна в одном проёме
      WINS.forEach(function (w) {
        if (w.group) { var st = (w.x1 - w.x0) / 3; for (var k = 0; k < 3; k++) o += archWin(w.x0 + st * k + st * .22, w.x0 + st * (k + 1) - st * .22, w.y0 - 6, w.y1 - 4); }
        else o += archWin(w.x0, w.x1, w.y0, w.y1);
      });
      if (mode === 'easy') o += archWin(630, 660, -200, -110);
      // кирпичный крест на стене
      o += '<path d="M500 -230V-130M486 -200H514" stroke="#C4643C" stroke-width="8"/>';
      // притвор стоит к нам боком: кирпичная кромка портала слева и ступени
      o += '<rect x="' + (PORCH.x0 - 6) + '" y="' + PORCH.top + '" width="12" height="' + (-PORCH.top - PL) + '" fill="#C4643C" stroke="#3E3122" stroke-width="1.2"/>';
      o += '<path d="M' + PORCH.x0 + ' 0h-60v-10h20v-10h20v-10h20" fill="#E3D6BE" stroke="#3E3122" stroke-width="1.4"/>';
      return o;
    }
    function mainRoofArt() {
      var seams = '';
      for (var x = 6; x < 600; x += 18) seams += '<path d="M' + x + ' -304L' + (300 + (x - 300) * .8) + ' -386" stroke="#8E4A2A" stroke-width="1"/>';
      return '<path d="M-12 -298L60 -390H540L612 -298Z" fill="' + COP + '" stroke="#3E3122" stroke-width="2"/>' + seams;
    }
    function porchRoofArt() {
      var o = '<path d="M' + (PORCH.x0 - 14) + ' ' + (PORCH.top + 2) + 'L' + (PORCH.x0 + 4) + ' ' + (PORCH.top - 46) + 'H6V' + (PORCH.top + 2) + 'Z" fill="' + COP + '" stroke="#3E3122" stroke-width="2"/>';
      for (var px = PORCH.x0 + 8; px < 0; px += 16) o += '<path d="M' + px + ' ' + (PORCH.top) + 'V' + (PORCH.top - 44) + '" stroke="#8E4A2A" stroke-width="1"/>';
      return o;
    }
    function apseRoofArt() { return '<path d="M594 -300Q700 -306 702 -268H594Z" fill="' + COP + '" stroke="#3E3122" stroke-width="2"/>'; }
    function drumArt() {
      var o = '<rect x="228" y="-460" width="144" height="74" fill="#F6EEE2" stroke="#3E3122" stroke-width="2"/>';
      [258, 300, 342].forEach(function (x) { o += archWin(x - 10, x + 10, -448, -400); });
      return o + '<path d="M214 -460H386" stroke="#3E3122" stroke-width="3"/>';
    }
    function domeArt() {
      return '<path d="M220 -460C228 -528 372 -528 380 -460Z" fill="' + COP + '" stroke="#3E3122" stroke-width="2"/>' +
        '<path d="M268 -462Q276 -505 300 -514M332 -462Q324 -505 300 -514M300 -514V-462" fill="none" stroke="#8E4A2A" stroke-width="1.2"/><path d="M214 -460H386" stroke="#3E3122" stroke-width="3"/>';
    }
    function crossArt() {
      // восьмиконечный крест: нижняя перекладина — левый от зрителя конец выше
      return '<circle cx="300" cy="-560" r="70" fill="url(#' + id + '-glow)"/>' +
        '<circle cx="300" cy="-522" r="7" fill="' + GOLD + '" stroke="#7A5A22" stroke-width="1.4"/>' +
        '<g stroke="#B88A3E" stroke-width="4" stroke-linecap="round"><path d="M300 -529V-596M293 -588h14M284 -576h32M291 -556l18 8"/></g>';
    }
    function roofArt() { return porchRoofArt() + mainRoofArt() + apseRoofArt(); }
    // части верха по порядку; a — опорная точка (куда тянуть), sc — масштаб на поддоне
    var STAGES = [
      { key: 'porch', name: 'Кровля притвора', art: porchRoofArt, a: { ax: -82, ay: -C.porchH - 22 }, sc: .55, lift: 30 },
      { key: 'main', name: 'Главная кровля', art: mainRoofArt, a: { ax: 300, ay: -344 }, sc: .26, lift: 30 },
      { key: 'apse', name: 'Кровля апсиды', art: apseRoofArt, a: { ax: 648, ay: -288 }, sc: .9, lift: 24 },
      { key: 'drum', name: 'Барабан', art: drumArt, a: { ax: 300, ay: -423 }, sc: .55, lift: 30 },
      { key: 'dome', name: 'Купол', art: domeArt, a: { ax: 300, ay: -488 }, sc: .55, lift: 24 },
      { key: 'cross', name: 'Крест', art: crossArt, a: { ax: 300, ay: -560 }, sc: .55, lift: 30 }
    ];

    /* ---------- Ряды и места под блоки ----------
       Ряд — полоса высотой C.bh. В ряд входят те части здания, что достают до
       его верха; окна вырезаются. Места раскладываются с перевязкой: чётные ряды
       начинаются с целого блока, нечётные — с половинки. */
    function buildRows() {
      var rows = [], n = Math.round(WALL / C.bh);
      for (var r = 0; r < n; r++) {
        var yb = -r * C.bh, yt = yb - C.bh;
        var spans = [];
        [PORCH, MAIN, APSE].forEach(function (p) { if (p.top <= yt + .5) spans.push([p.x0, p.x1]); });
        spans.sort(function (a, b) { return a[0] - b[0]; });
        var merged = [];
        spans.forEach(function (s) { var l = merged[merged.length - 1]; if (l && s[0] <= l[1] + .5) l[1] = Math.max(l[1], s[1]); else merged.push(s.slice()); });
        WINS.forEach(function (w) {
          if (!(yt < w.y1 && yb > w.y0)) return;
          var out = [];
          merged.forEach(function (s) {
            if (w.x1 <= s[0] || w.x0 >= s[1]) { out.push(s); return; }
            if (w.x0 > s[0]) out.push([s[0], w.x0]);
            if (w.x1 < s[1]) out.push([w.x1, s[1]]);
          });
          merged = out;
        });
        var slots = [];
        merged.forEach(function (sp, si) {
          var x = sp[0], first = true;
          while (x < sp[1] - .5) {
            var half = first && r % 2 && sp[1] - sp[0] > C.bw * .8, w = half ? C.bw / 2 : C.bw;
            first = false;
            var rest = sp[1] - x;
            if (rest <= C.bw + .5) w = rest;                         // последний на участке — по месту
            else if (rest - w < C.bw * .3) w = rest - C.bw * .5;     // чтобы последний не вышел крошечным
            slots.push({ x: x, w: w, y: yt, h: C.bh, row: r, seg: r + ':' + si, segStart: sp[0], segEnd: sp[1], half: half && Math.abs(w - C.bw / 2) < .5, last: false, block: null });
            x += w;
          }
          slots[slots.length - 1].last = true;
        });
        rows.push({ y: yt, yb: yb, slots: slots });
      }
      return rows;
    }

    /* ---------- Раскладка ---------- */
    var portrait = false, view = null, PAL = { x: 0, y: 0 }, UK = 1;   // UK — единиц чертежа в одном пикселе экрана
    var beamX = -175, beamY, mastX;
    function layout() {
      var r = ui.stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      portrait = r.width / r.height < 1.05;
      mastX = portrait ? 735 : 976;
      beamY = portrait ? -773 : -701;
      var box = portrait ? { x:-239, y:-930, w:1056, h:1300 } : { x:-270, y:-844, w:1370, h:943 };
      PAL = portrait ? { x:276, y:225 } : { x:840, y:-8 };
      var w = r.width, h = r.height;
      if (S && S.phase === 'final') {
        // Отводим место для результата, сохраняя всю часовню в кадре.
        var card = ui.card.getBoundingClientRect();
        if (card.left - r.left < w * .32) h = Math.max(1,card.top - r.top);
        else w = card.left - r.left;
        box = { x:-260, y:-670, w:1000, h:786 };
      }
      var k = Math.max(box.w / w, box.h / h);
      view = { x: box.x - (w*k - box.w)/2, y: box.y - (h*k - box.h)/2, w:r.width*k, h:r.height*k };
      // На высоком телефоне используем свободное место между небом и поддоном.
      if (portrait && S.phase !== 'final') {
        var extra = Math.max(0, view.h - box.h);
        PAL.y += Math.min(140, extra*.32);
        beamY -= Math.round(Math.min(96, extra*.24));
      }
      UK = k;
      PAL.y = Math.min(PAL.y,view.y + view.h - 22 - 42*UK);
      svg.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map(f1).join(' '));
      drawBg();
      if (S && S.phase !== 'intro' && !S.locked && !S.drag) { renderSlots(); renderRaw(); renderPallet(); updateHint(); }
    }
    // Стрела выше креста (y = -596) и доходит до крайнего левого блока.
    // Высота меняется вместе с доступным пространством над часовней.
    function tower() {
      var x = mastX, base = -12, top = beamY - 30, tip = top - 92;
      var tail = x + (portrait ? 60 : 94);
      var rig = sv('g', { 'class':'wg-tower', fill:'none', stroke:'#62452a', 'stroke-width':2, 'stroke-linejoin':'round' }, Lr.bg);
      function line(parent, d, color, size) {
        sv('path', {d:d,stroke:color,'stroke-width':size},parent);
      }
      var steel = '#9b5b20', sun = '#edb450', cable = '#615952';
      var mast = sv('g',{transform:'translate(' + x + ' 0)'},rig);
      var i, bracing = '', count = Math.ceil((base-beamY)/44), step = (base-beamY)/count;
      for (i=0;i<count;i++) {
        var y = f1(base-i*step);
        bracing += 'M-17 ' + y + 'l34 -' + f1(step) + 'h-34l34 ' + f1(step);
      }
      line(mast,bracing,steel,4.4);
      line(mast,bracing,sun,2.4);
      var rails = 'M-18 ' + base + 'V' + beamY + 'M18 ' + base + 'V' + beamY;
      line(mast,rails,steel,7); line(mast,rails,sun,3.8);
      sv('path',{d:'M-40 0v-19h80V0ZM-29 -19v-12h58v12Z',fill:'#98846b'},mast);
      var arm = sv('g',{'class':'wg-arm'},rig);
      var wires = 'M' + (beamX+24) + ' ' + top + 'L' + x + ' ' + tip + 'L' + (tail-10) + ' ' + top +
        'M' + f1((beamX+x)/2) + ' ' + top + 'L' + x + ' ' + tip;
      line(arm,wires,cable,2);
      var crown = 'M' + (x-28) + ' ' + top + 'L' + x + ' ' + tip + 'L' + (x+24) + ' ' + top;
      line(arm,crown,steel,7); line(arm,crown,sun,3.5);
      var jib = 'M' + beamX + ' ' + beamY + 'V' + top + 'H' + tail + 'V' + beamY + 'Z';
      count = Math.round((tail-beamX)/52); step = (tail-beamX)/count;
      bracing = 'M' + beamX + ' ' + beamY;
      for (i=0;i<count;i++) bracing += 'l' + f1(step/2) + ' -30 ' + f1(step/2) + ' 30';
      line(arm,bracing,steel,4); line(arm,bracing,sun,2.2);
      line(arm,jib,steel,7); line(arm,jib,sun,3.5);
      // Кабина, площадка и противовес.
      var cab = sv('g',{transform:'translate(' + x + ' ' + beamY + ')'},rig);
      sv('g',null,cab,
        '<path d="M-31 2H30V24H-31Z" fill="#795332"/><path d="M-72 47h102v9H-72Z" fill="#cb832e"/>' +
        '<path d="M-21 2H-60l-6 28v17h45Z" fill="#de9832"/><path d="M-28 7h-27l-5 23h32Z" fill="#345461"/>' +
        '<path d="M-50 9l-5 18" stroke="#a9c7bf"/><path d="M-43 7v23" stroke="#d8913a"/>');
      sv('rect',{x:tail-35,y:beamY+2,width:35,height:40,rx:2,fill:'#71695d'},rig);
      line(rig,'M'+(tail-17)+' '+(beamY+2)+'v40','#a49883',3);
      var parked = sv('g',{'class':'wg-parked'},rig);
      hoist(parked)(52,beamY+195);
    }
    // Каретка движется по стреле вместе с грузом. Если курсор выходит за
    // пределы стрелы, канат начинается у ближайшего ограничителя.
    function hoist(parent) {
      var cart = sv('g',{'class':'wg-trolley',stroke:'#67482a','stroke-width':2},parent,
        '<rect x="-20" y="-8" width="40" height="17" rx="3" fill="#bc7f38"/><path d="M-14 -7v14M14 -7v14" stroke="#edb450" stroke-width="4"/>');
      var ropes = sv('path',{'class':'wg-crane__rope'},parent);
      var hook = sv('g',{stroke:'#614528','stroke-width':2,fill:'none'},parent,
        '<path d="M-10 -21h20L6 -6H-6Z" fill="#e6a438"/><path d="M-6 -8l7 -12m-1 14 8 -13M0 -6v10a6 6 0 1 0 6 6" stroke-width="3"/>');
      return function (x,y) {
        var tx = clamp(x,beamX+22,mastX-24);
        cart.setAttribute('transform','translate('+f1(tx)+' '+beamY+')');
        ropes.setAttribute('d','M'+f1(tx-6)+' '+(beamY+9)+'L'+f1(x-6)+' '+f1(y-20)+' M'+f1(tx+6)+' '+(beamY+9)+'L'+f1(x+6)+' '+f1(y-20));
        hook.setAttribute('transform','translate('+f1(x)+' '+f1(y)+')');
      };
    }
    function autumnTree(x,y,scale) {
      var tree = sv('g',{transform:'translate(' + x + ' ' + y + ') scale(' + scale + ')',stroke:'none'},Lr.bg);
      sv('g',null,tree,
        '<path d="M-6 0L-3 -146H4L6 0Z" fill="#82603a"/>' +
        '<path d="M0 -48L-44 -106M0 -65L42 -116" fill="none" stroke="#84552e" stroke-width="5"/>');
      for (var n = 0; n < 21; n++) {
        var a = n * 2.4, r = Math.sqrt(n / 21);
        sv('circle',{cx:52*r*Math.cos(a),cy:-140+67*r*Math.sin(a),r:24-(n%6),
          fill:['#b97d40','#ce9143','#a57044','#c88c48','#dbb262'][n%5]},tree);
      }
    }
    function scenery() {
      var left = view.x, width = view.w;
      var scene = sv('g', { 'class':'wg-hills', stroke:'none' }, Lr.bg);
      function hills(color,y,range,offset) {
        var d = 'M' + left + ' 4';
        for (var x = left; x <= left + width + 40; x += 32) {
          d += 'L' + f1(x) + ' ' + f1(y + range * (.59 * Math.sin(x / 188 + offset) + .41 * Math.cos(x / 74 - offset)));
        }
        sv('path', { fill:color, d:d + 'V4Z' }, scene);
      }
      hills('#d0d6bb',-104,45,2); hills('#aec09e',-68,32,1);
      hills('#91aa86',-28,19,3);
      for (var j = 0; j < 46; j++) {
        var px = left + width * (j + .5)/46;
        var ht = 28 + (j*23 % 48);
        if ((px > -195 && px < 710) || (!portrait && Math.abs(px - 830) < 124)) continue;
        var tree = sv('g', {transform:'translate(' + f1(px) + ' -14) scale(' + (ht/60) + ')'},scene);
        sv('path', {d:'M-2 0V-40H2V0Z',fill:'#8c8062'},tree);
        sv('path', {d:'M0-76 -13-44 -8-45 -20-24 -13-27 -25-8 22-8 12-27 18-24 8-46 12-43Z',
          fill:['#60817a','#557367','#c59b50','#779888'][j%4]},tree);
      }
      autumnTree(-201,-28,1.3);
      if (S && S.phase === 'final') autumnTree(735,-10,1.12);
      else tower();
      sv('ellipse', {cx:260,cy:9,rx:520,ry:14,fill:'#765c30',opacity:.14},scene);
    }
    function guide(nx) {
      if (S.placed || S.drag || !nx || !view || S.locked) return;
      var x = nx.x + nx.w/2, y = nx.y - 16;
      var startX = PAL.x, startY = PAL.y - 110;
      var d = portrait
        ? 'M' + (startX - 115) + ' ' + (PAL.y-50) + 'Q' + x + ' ' + (PAL.y-45) + ' ' + x + ' ' + (nx.y + nx.h + 12)
        : 'M' + startX + ' ' + startY + 'C' + (startX-55) + ' -290 ' + (x+50) + ' -290 ' + x + ' ' + y;
      sv('path', { 'class':'wg-guide', d:d }, Lr.slots);
      sv('path', { 'class':'wg-tip', transform: 'translate(' + x + ' ' + (portrait ? nx.y+nx.h+12 : y) + ') rotate(' + (portrait ? 180 : 15) + ')', d:'M-12-17 0 1 12-17'},Lr.slots);
    }
    function drawBg() {
      clear(Lr.bg); scenery();
      var gx0 = view.x - 40, gx1 = view.x + view.w + 40, sx = view.x + 98, sy = view.y + 62;
      sv('g', null, Lr.bg,
        '<circle cx="' + f1(sx) + '" cy="' + f1(sy) + '" r="30" stroke="#B88A3E"/><g stroke="#C9A35C" stroke-width="1.6"><path d="M' + f1(sx) + ' ' + f1(sy - 44) + 'v-12M' + f1(sx) + ' ' + f1(sy + 44) + 'v12M' + f1(sx - 44) + ' ' + f1(sy) + 'h-12M' + f1(sx + 44) + ' ' + f1(sy) + 'h12"/></g>' +
        '<path d="M' + f1(view.x + 182) + ' ' + f1(view.y + 90) + 'c30-10 60-10 90 0M' + f1(view.x + view.w * .42) + ' ' + f1(view.y + 34) + 'c26-9 52-9 78 0" stroke="#C9B48E" stroke-width="1.4"/>' +
        '<path d="M' + f1(gx0) + ' 2c' + f1((gx1 - gx0) * .3) + ' 4 ' + f1((gx1 - gx0) * .6) + ' -3 ' + f1(gx1 - gx0) + ' 1"/>' +
        '<g stroke="#7E7A4E" stroke-width="1.4"><path d="M' + f1(gx0 + 60) + ' 12l4-10M' + f1(gx0 + 90) + ' 13l3-9M' + f1(gx1 - 120) + ' 12l4-10M' + f1(gx1 - 80) + ' 13l3-9"/></g>');
    }

    /* ---------- Состояние ---------- */
    var S = null, raf = 0, tweens = [], parts = [], timers = [], alive = true;
    function later(fn, ms) { var t = setTimeout(function () { if (alive) fn(); }, ms); timers.push(t); }
    function tween(dur, fn, done) { tweens.push({ t0: performance.now(), dur: dur, fn: fn, done: done }); kick(); }

    function reset() {
      clearTimeout(sayT); ui.say.className = 'wg-say';
      Lr.ghost.style.opacity = '';
      root.classList.remove('is-picked');
      falls.length = 0; ptr = null; clear(Lr.meter);
      timers.forEach(clearTimeout); timers = []; tweens = [];
      parts.forEach(function (p) { p.el.remove(); }); parts = [];
      [Lr.ghost, Lr.done, Lr.raw, Lr.slots, Lr.top, Lr.pallet, Lr.drag, Lr.fx].forEach(clear);
      S = { phase: 'intro', rows: buildRows(), row: 0, stage: 0, placed: 0, miss: 0, redo: 0, over: 0, drag: null, sel: null, carry: null, piece: null, tips: {} };
      // бледный контур будущего храма
      sv('g', { opacity: .37 }, Lr.ghost, wallsArt() + roofArt() + drumArt() + domeArt() + crossArt());
      sv('g', { 'class': 'wg-outline' }, Lr.ghost,
        '<path d="M' + PORCH.x0 + ' 0V' + PORCH.top + 'H0V' + MAIN.top + 'H' + (APSE.x1 - 40) + 'Q' + APSE.x1 + ' ' + APSE.top + ' ' + APSE.x1 + ' ' + (APSE.top + 40) + 'V0"/>' +
        '<path d="M-12 -298L60 -390H540L612 -298M228 -390V-460M372 -390V-460M220 -460C228 -528 372 -528 380 -460M300 -529V-596"/>');
      sv('g', null, Lr.done, wallsArt());
      clipRect.setAttribute('y', '0'); clipRect.setAttribute('height', '0');
      root.classList.remove('is-final'); svg.classList.remove('is-final');
      layout();
      hud();
    }

    /* ---------- Места под блоки и сами блоки ----------
       Блок ложится там, где его отпустили, — без примагничивания. Слева от него
       остаётся щель до соседа (или до края стены, окна), а на свежем клее он
       сидит чуть выше ряда. Киянкой: «◀» — подбить к соседу, «▼» — осадить,
       «↺» — снять и переложить. Перестарался сбоку — соседа приподнимет,
       сверху — блок уйдёт ниже ряда. Следующий блок — только когда этот ровный. */
    function curRow() { return S.rows[S.row]; }
    function nextSlot() { var sl = curRow().slots; for (var i = 0; i < sl.length; i++) if (!sl[i].block) return sl[i]; return null; }
    function prevOf(s) { var sl = curRow().slots, i = sl.indexOf(s); return i > 0 && sl[i - 1].seg === s.seg ? sl[i - 1] : null; }
    function prevEnd(s) {
      var p = prevOf(s);
      // Пока сосед снят для перекладки, сохраняем границу его места.
      if (p && !p.block) return s.block ? s.block.x : s.x;
      return p ? p.block.x + p.block.w : s.segStart;
    }
    function gapOf(b) { return b.x - prevEnd(b.slot); }
    function endGapOf(b) { return b.slot.last ? b.slot.segEnd - (b.x + b.w) : 0; }
    function okOf(b) {
      return Math.abs(gapOf(b)) <= C.tolGap + .01 && Math.abs(b.dz) <= C.tolH + .01 &&
        (!b.slot.last || (endGapOf(b) <= C.tolGap * 1.5 + .01 && endGapOf(b) >= -C.tolGap - .01));
    }
    // нужен ли подрезанный блок и какой длины
    function needLen(s) { return (s.last ? s.segEnd : s.x + s.w) - prevEnd(s); }
    // пилить нужно только у края участка (угол, окно) и там, где по раскладке стоит неполный блок
    function needsCut(s) { return !s.half && (s.last ? Math.abs(needLen(s) - C.bw) > 1.5 : s.w < C.bw - 1); }

    function renderSlots() {
      clear(Lr.slots);
      if (!S || S.phase !== 'play') return;
      var row = curRow(), nx = nextSlot();
      sv('rect', { x: PORCH.x0 - 30, y: row.y, width: APSE.x1 - PORCH.x0 + 60, height: row.yb - row.y, 'class': 'wg-band' }, Lr.slots);
      if (nx && S.drag && S.drag.crane) {
        var zw = S.drag.piece.w;
        sv('rect', { x: f1(nx.x - C.bw * .8), y: f1(row.y - C.bh * 1.2), width: f1(C.bw * 1.6 + zw), height: f1(C.bh * 2.2), rx: 6, 'class': 'wg-zone' + (S.drag.target ? ' is-on' : '') }, Lr.slots);
      }
      guide(nx);
      row.slots.forEach(function (s) {
        if (s.block) return;
        sv('rect', { x: f1(s.x + 3), y: f1(s.y + 3), width: f1(s.w - 6), height: f1(s.h - 6), rx: 3, 'class': 'wg-slot' + (s === nx ? ' is-next' : '') + (S.drag && S.drag.target === s ? ' is-target' : '') }, Lr.slots);
      });
    }
    function blockMarkup(w, hgt, cls) {
      return '<rect x="0" y="0" width="' + f1(w) + '" height="' + f1(hgt) + '" fill="' + PORE + '" stroke="#3E3122" stroke-width="2" rx="1.5"' + (cls ? ' class="' + cls + '"' : '') + '/>' +
        '<path d="M' + f1(w * .16) + ' ' + f1(hgt * .34) + 'h' + f1(Math.min(w * .22, 40)) + '" stroke="#DAD5CB" stroke-width="1.2"/>';
    }
    // блоки текущего ряда: положение, подсветка, подписи и кнопки киянки
    function renderRaw() {
      clear(Lr.raw);
      if (!S || S.phase !== 'play') return;
      curRow().slots.forEach(function (s) {
        var b = s.block; if (!b) return;
        var ok = okOf(b), sel = b === S.sel;
        var g = sv('g', { transform: 'translate(' + f1(b.x) + ' ' + f1(s.y - b.dz) + ')', 'class': 'wg-blk' + (ok ? ' is-ok' : '') + (sel ? ' is-sel' : '') }, Lr.raw, blockMarkup(b.w, s.h, 'wg-blk__body'));
        g.setAttribute('data-blk', S.row + ':' + curRow().slots.indexOf(s));
        b.el = g;
      });
      var b = S.sel;
      if (!b) return;
      var s = b.slot, gap = gapOf(b), eg = endGapOf(b), y = s.y - b.dz, cx = b.x + b.w / 2;
      // мерка: щель слева и высота
      var bits = [];
      if (gap < -C.tolGap - .01) bits.push('нахлёст ' + Math.round(-gap));
      if (gap > C.tolGap + .01) bits.push('щель ' + Math.round(gap));
      if (b.dz > C.tolH + .01) bits.push('выше на ' + Math.round(b.dz));
      if (b.dz < -C.tolH - .01) bits.push('ниже на ' + Math.round(-b.dz));
      if (s.last && eg > C.tolGap * 1.5 + .01) bits.push('у края щель ' + Math.round(eg));
      if (s.last && eg < -C.tolGap - .01) bits.push('выступает на ' + Math.round(-eg));
      var ok = okOf(b);
      // мерка и кнопки — постоянного экранного размера, при любом масштабе сцены
      var tag = sv('g', { 'class': 'wg-tag' + (ok ? ' is-ok' : '') }, Lr.raw);
      var txt = ok ? 'ровно ✓' : bits.join(' · ');
      var tw = Math.max(58, txt.length * 7 + 18);
      function safeX(pad) { return clamp(cx, view.x + pad * UK, view.x + view.w - pad * UK); }
      tag.setAttribute('transform', 'translate(' + f1(safeX(tw/2 + 5)) + ' ' + f1(Math.min(y+s.h+6*UK,view.y+view.h-24*UK)) + ') scale(' + UK.toFixed(3) + ')');
      sv('rect', { x: f1(-tw / 2), y: 0, width: f1(tw), height: 22, rx: 11 }, tag);
      sv('text', { x: 0, y: 15.5, 'text-anchor': 'middle' }, tag).textContent = txt;
      if (gap > .5) sv('path', { d: 'M' + f1(b.x - gap) + ' ' + f1(y + s.h / 2) + 'H' + f1(b.x), 'class': 'wg-gapline' }, Lr.raw);
      // кнопки киянки над блоком
      if (mode === 'easy') return;
      var bs = [['side', '◀', 'подбить'], ['top', '▼', 'осадить'], ['undo', '↺', 'переложить']];
      var r = 18, gapb = 42, by = y - (r + 8) * UK;
      bs.forEach(function (d, i) {
        var bg = sv('g', { 'class': 'wg-btn wg-btn--' + d[0], 'data-act': d[0], transform: 'translate(' + f1(safeX(65) + (i - 1) * gapb * UK) + ' ' + f1(by) + ') scale(' + UK.toFixed(3) + ')' }, Lr.raw);
        sv('circle', { r: r }, bg);
        sv('text', { y: 5.5, 'text-anchor': 'middle', style: 'font-size:15px' }, bg).textContent = d[1];
        sv('title', null, bg).textContent = d[0] === 'undo' ? d[2] : d[2] + ': зажмите для замаха';
      });
    }

    // lnd — как села: vy — скорость вниз, vx — вбок, th — качка в момент касания
    function landBlock(s, x, piece, lnd) {
      lnd = lnd || { vy: 0, vx: 0, th: 0 };
      var p = prevEnd(s), w = piece.w, msg = null;
      if (x < p) x = p + rnd(2, 5);                        // наехал на соседа — клей отжал назад
      var dz = rnd(C.dz[0], C.dz[1]) + Math.abs(lnd.th) * 57.3 * C.tiltK;   // качался — встал с перекосом, край выше
      if (lnd.vy > C.vSoft) { dz -= (lnd.vy - C.vSoft) * C.hardK; msg = 'Опустили резко — клей выдавило, блок сел глубоко'; }
      if (lnd.h > 6) { dz += Math.min(lnd.h * .035, 7); x += rnd(0, Math.min(lnd.h * .06, 14)); msg = 'Отпустили с высоты — лёг криво. Подбейте киянкой'; }
      x += clamp(lnd.vx * .03, -6, 6);
      if (x < p) x = p + rnd(.5, 2);
      var pv = prevOf(s);
      if (pv && pv.block && lnd.vx < -60 && x - p < 4) { pv.block.dz += clamp(-lnd.vx / 80, .8, 3); msg = 'Задели соседний блок — его приподняло'; S.over++; }
      else if (Math.abs(lnd.th) > .12 && !msg) msg = 'Блок качался — встал с перекосом';
      if (mode === 'easy') { x = s.x; w = s.w; dz = 0; msg = null; }
      var b = { slot: s, x: x, w: w, dz: dz, cut: piece.cut };
      s.block = b; S.sel = b; S.placed++;
      sfx.place(); buzz(10); dust(x + w / 2, s.y + s.h, 4);
      if (msg) say(msg, 'warn', 2600);
      else if (mode === 'hard' && !okOf(b) && !S.tips.mallet) { S.tips.mallet = 1; say('Блок лёг. Зажмите ◀ или ▼ — растёт сила удара, отпустите в зелёной зоне', null, 4200); }
      afterChange();
    }
    function firstBad() { var sl = curRow().slots; for (var i = 0; i < sl.length; i++) if (sl[i].block && !okOf(sl[i].block)) return sl[i].block; return null; }
    function afterChange() {
      // текущий блок ровный, а другой в ряду сбился — переводим внимание на него
      var bad = firstBad();
      if (bad && (!S.sel || okOf(S.sel)) && bad !== S.sel) { S.sel = bad; say('Этот блок сбился — поправьте его', 'warn', 2200); }
      renderRaw(); renderSlots(); renderPallet(); hud();
      var row = curRow();
      if (row.slots.every(function (q) { return q.block && okOf(q.block); })) { S.sel = null; S.locked = true; renderRaw(); updateHint(); later(rowDone, 270); }
    }
    function act(kind, pw) {
      var b = S.sel; if (!b || S.phase !== 'play') return;
      var s = b.slot, gap = gapOf(b);
      if (kind === 'side') {
        var step = pw == null ? C.sideStep : C.sideMax * pw * rnd(.92, 1.08);
        b.dz -= rnd(0, .4);
        if (gap > step) b.x -= step;
        else {
          b.x -= gap;
          var extra = step - gap, pv = prevOf(s);
          if (extra > 1 && pv && pv.block) {
            pv.block.dz += extra * .7;                      // перестарались — соседа приподняло
            say('Перестарались — соседний блок приподняло. Осадите его ▼', 'warn', 2800);
            S.sel = pv.block; S.over++;
          } else if (extra > 1) say('Уже в стык — дальше некуда', null, 1400);
        }
        sfx.knock();
      } else if (kind === 'top') {
        b.dz -= (pw == null ? C.topStep : C.topMax * pw) * rnd(.92, 1.08);
        if (C.jiggle) [prevOf(s)].forEach(function (q) { if (q && q.block && q.block !== b) q.block.dz += rnd(-C.jiggle, C.jiggle); });
        if (b.dz < -C.tolH - .01) { say('Слишком глубоко — снимите блок ↺ и уложите заново', 'warn', 2800); S.over++; }
        sfx.knock();
      } else if (kind === 'undo') {
        s.block = null; S.sel = null; S.redo++; S.placed--;
        // целый блок возвращается на поддон; неудачно подрезанный — в обрезки, пилим новый
        S.carry = null;
        if (b.cut) say('Обрезок — в сторону. Возьмите новый блок и отпилите заново', null, 2600);
        sfx.err();
      }
      if (S.sel && okOf(S.sel) && kind !== 'undo') { sfx.good(); }
      afterChange();
    }
    // замах: шкала силы ходит туда-обратно, удар — когда отпустили
    function power(t) { var ph = ((t - S.wind.t0) / 1000 / C.period) % 2; return ph < 1 ? ph : 2 - ph; }
    function idealOf(kind) {
      var b = S.sel; if (!b) return null;
      return kind === 'side' ? { c: gapOf(b) / C.sideMax, tol: C.tolGap / C.sideMax } : { c: b.dz / C.topMax, tol: C.tolH / C.topMax };
    }
    function renderMeter(t) {
      clear(Lr.meter);
      if (!S.wind || !S.sel) return;
      var b = S.sel, p = power(t), id = idealOf(S.wind.kind), W = 140, H = 14;
      var g = sv('g', { 'class': 'wg-meter', transform: 'translate(' + f1(clamp(b.x + b.w / 2, view.x + 76*UK, view.x + view.w - 76*UK)) + ' ' + f1(b.slot.y - b.dz - 72 * UK) + ') scale(' + UK.toFixed(3) + ')' }, Lr.meter);
      sv('rect', { x: -W / 2, y: -H / 2, width: W, height: H, rx: 7, 'class': 'wg-meter__bg' }, g);
      if (id && id.c > 0) {
        var a = clamp(id.c - id.tol, 0, 1), z = clamp(id.c + id.tol * .6, 0, 1);
        if (id.c > 1) { a = .88; z = 1; }
        sv('rect', { x: f1(-W / 2 + a * W), y: -H / 2, width: f1(Math.max(4, (z - a) * W)), height: H, 'class': 'wg-meter__zone' }, g);
      }
      sv('rect', { x: -W / 2, y: -H / 2, width: f1(p * W), height: H, rx: 7, 'class': 'wg-meter__fill' }, g);
      sv('text', { x: 0, y: -H / 2 - 5, 'text-anchor': 'middle', 'class': 'wg-meter__lbl' }, g).textContent = S.wind.kind === 'side' ? 'сила удара сбоку' : 'сила удара сверху';
    }
    // ряд готов — блоки становятся настоящей стеной
    function rowDone() {
      var row = curRow();
      var y0 = +clipRect.getAttribute('y'), h0 = +clipRect.getAttribute('height');
      var els = Array.prototype.slice.call(Lr.raw.childNodes);
      tween(650, function (k) {
        clipRect.setAttribute('y', f1(lerp(y0, row.y, k)));
        clipRect.setAttribute('height', f1(lerp(h0, -row.y, k)));
        els.forEach(function (e) { e.style.opacity = 1 - k; });
      }, function () { clear(Lr.raw); });
      sfx.good();
      S.row++; S.carry = null;
      var complete = S.row === S.rows.length;
      if (complete) S.phase = 'top';
      hud();
      say(complete ? 'Первая звезда! Стены готовы.' : 'Ряд ' + S.row + ' готов!', 'ok', 1650);
      later(function () {
        S.locked = false;
        renderSlots(); renderPallet(); updateHint();
      }, 680);
    }

    /* ---------- Поддон: блок (или его подрезка), потом части верха ---------- */
    var palScale = 1;
    function renderPallet() {
      clear(Lr.pallet);
      S && (S.palHit = null, S.sawHit = null, S.recutHit = null);
      if (!S || !view || S.phase === 'final' || S.stage >= STAGES.length) return;
      var g = sv('g', { transform: 'translate(' + f1(PAL.x) + ' ' + f1(PAL.y) + ')' }, Lr.pallet);
      sv('g', { fill: 'none', stroke: '#3E3122', 'stroke-width': 2 }, g, '<rect x="-90" y="0" width="180" height="8" fill="#CDB289"/><rect x="-90" y="13" width="180" height="6" fill="#CDB289"/><path d="M-80 8v5M0 8v5M80 8v5" stroke="#A88A5C" stroke-width="5"/>');
      var lx = clamp(0, view.x + 86*UK - PAL.x, view.x + view.w - 86*UK - PAL.x);
      var label = sv('text', { x: f1(lx), y: f1(22 + 14 * UK), 'text-anchor': 'middle', 'class': 'wg-pal-label', style: 'font-size:' + f1(13 * UK) + 'px' }, g);
      if (S.phase === 'play') {
        var nx = nextSlot();
        if (!nx) return;
        if (S.falling) { label.textContent = 'несут новый блок…'; return; }
        if (firstBad()) { label.textContent = 'выровняйте блок'; g.classList.add('is-wait'); return; }
        var piece = mode === 'easy' ? { w:nx.w, cut:false } : S.carry;
        if (!piece) {
          if (nx.half) piece = { w: C.bw / 2, cut: false };
          else if (!needsCut(nx)) piece = { w: C.bw, cut: false };
        }
        palScale = Math.min(1, 170 / C.bw);
        if (piece) {
          var w = piece.w * palScale, hh = C.bh * palScale;
          sv('g', { transform: 'translate(' + f1(-w / 2) + ' ' + f1(-hh - 2) + ')' }, g, blockMarkup(w, hh));
          // Вокруг мелких деталей оставляем область для касания пальцем.
          var halfW = Math.max(22*UK,w/2 + 12), halfH = Math.max(22*UK,hh/2 + 14);
          S.palHit = { x:PAL.x-halfW, y:PAL.y-hh/2-halfH, w:2*halfW, h:2*halfH };
          S.piece = piece;
          g.classList.add('wg-take');
          label.textContent = S.picked ? 'блок выбран' : piece.cut ? 'подрезанный блок' : nx.half ? 'половинка' : 'возьмите блок';
          if (piece.cut) {
            var re = sv('text', { x: f1(lx), y: f1(22 + 32 * UK), 'text-anchor': 'middle', 'class': 'wg-recut', style: 'font-size:' + f1(12 * UK) + 'px' }, g);
            re.textContent = '↺ отпилить заново';
            S.recutHit = { x: PAL.x + lx - 60 * UK, y: PAL.y + 22 + 20 * UK, w: 120 * UK, h: 18 * UK };
          }
        } else {
          // подрезка: щёлкните по блоку там, где пилить; рулетка показывает нужную длину
          var need = needLen(nx), W0 = C.bw * palScale, H0 = C.bh * palScale, bx = -W0 / 2, by = -H0 - 2;
          sv('g', { transform: 'translate(' + f1(bx) + ' ' + f1(by) + ')' }, g, blockMarkup(W0, H0));
          var t = sv('g', { 'class': 'wg-tape' }, g);
          sv('path', { d: 'M' + f1(bx) + ' ' + f1(by - 12) + 'h' + f1(need * palScale) }, t);
          for (var k = 0; k <= C.bw; k += 10) sv('path', { d: 'M' + f1(bx + k * palScale) + ' ' + f1(by - 12) + 'v' + (k % 50 ? 4 : 8), 'class': 'wg-tape__tick' }, t);
          sv('text', { x: f1(bx + need * palScale / 2), y: f1(by - 18), 'text-anchor': 'middle', style: 'font-size:' + f1(13 * UK) + 'px' }, t).textContent = 'нужно ' + Math.round(need);
          S.sawHit = { x: PAL.x + bx, y: PAL.y + by - 20, w: W0, h: H0 + 24, need: need };
          g.classList.add('wg-saw');
          label.textContent = 'где отпилить?';
          if (!S.tips.saw) { S.tips.saw = 1; say('Нажмите на блок под концом красной линии.', null, 3600); }
        }
      } else if (S.phase === 'top') {
        var st = STAGES[S.stage], sc = st.sc || .5;
        var mini = sv('g', { transform: 'translate(' + f1(-st.a.ax * sc) + ' ' + f1(-st.a.ay * sc - st.lift) + ') scale(' + sc + ')' }, g, st.art());
        mini.style.pointerEvents = 'none';
        S.palHit = { x: PAL.x - 110, y: PAL.y - 120, w: 220, h: 130 };
        g.classList.add('wg-take');
        label.textContent = S.picked ? 'деталь выбрана' : st.name.toLowerCase();
        clear(Lr.slots);
        sv('g', { 'class': 'wg-spot', opacity: .55 }, Lr.slots, st.art());
      }
    }
    function saw(wp) {
      var h0 = S.sawHit, cutAt = clamp((wp.x - h0.x) / palScale, C.bw * .15, C.bw - 4);
      cutAt = Math.round(cutAt / C.cutSnap) * C.cutSnap;
      S.carry = { w: cutAt, cut: true };
      sfx.saw(); dust(PAL.x, PAL.y - 10, 6);
      var err = cutAt - h0.need;
      if (Math.abs(err) > C.tolGap * 1.5) say(err > 0 ? 'Отпилили ' + Math.round(cutAt) + ' — длинновато, может не влезть' : 'Отпилили ' + Math.round(cutAt) + ' — коротковато, будет щель', 'warn', 2400);
      else say('Отпилили ' + Math.round(cutAt) + ' — в самый раз', 'ok', 1600);
      renderPallet(); updateHint();
    }

    /* ---------- Перетаскивание и киянка ---------- */
    function wpt(e) {
      var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      var m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
    }
    function inBox(b, wp) { return b && wp.x >= b.x && wp.x <= b.x + b.w && wp.y >= b.y && wp.y <= b.y + b.h; }
    function nearTop(wp, st) {
      return Math.hypot(wp.x - st.a.ax, wp.y - st.a.ay) <= Math.max(C.tolTop, UK * (mode === 'easy' ? 30 : 14));
    }
    function nearSlot(wp, w) {
      var s = nextSlot(); if (!s) return null;
      var left = wp.x - w / 2;
      return Math.abs(left - s.x) <= C.tolX && Math.abs(wp.y - (s.y + s.h / 2)) <= s.h / 2 + C.tolY ? s : null;
    }
    // Простой режим поддерживает перенос, два касания и кнопки с клавиатуры.
    function pick() {
      if (mode !== 'easy' || S.locked || S.drag || !S.palHit) return;
      S.picked = !S.picked;
      root.classList.toggle('is-picked', S.picked);
      sfx.knock(); renderPallet(); updateHint();
    }
    function install() {
      if (!S.picked || S.locked || !S.palHit) return;
      S.picked = false; S.locked = true; S.installing = true;
      root.classList.remove('is-picked');
      var wall = S.phase === 'play', slot = wall && nextSlot(), st = STAGES[S.stage];
      var from = { x: PAL.x, y: PAL.y - (wall ? C.bh / 2 : st.lift) };
      var to = wall ? { x: slot.x + slot.w / 2, y: slot.y + slot.h / 2 } : { x: st.a.ax, y: st.a.ay };
      var load = sv('g',null,Lr.drag);
      var liftHook = hoist(load);
      var item = sv('g', { 'class': 'wg-held' }, load);
      var sprite = sv('g', null, item, wall ? blockMarkup(slot.w, slot.h) : st.art());
      var rope = sv('path', { 'class': 'wg-crane__sling' }, item);
      var lift = Math.min(from.y, to.y) - (wall ? 155 : 35);
      clear(Lr.pallet); S.palHit = null; updateHint();
      tween(REDUCED.matches ? 1 : 820, function (eased) {
        var t = 1 - Math.cbrt(1 - eased);
        var x = lerp(from.x, to.x, (1 - Math.cos(Math.PI * t)) / 2);
        var y = t < .5 ? lerp(from.y,lift,Math.sin(t*Math.PI)) : lerp(to.y,lift,Math.sin(t*Math.PI));
        var size = wall ? 1 : lerp(st.sc,1,t);
        item.setAttribute('transform', 'translate(' + f1(x) + ' ' + f1(y) + ')');
        sprite.setAttribute('transform', wall ? 'translate(' + (-slot.w/2) + ' ' + (-slot.h/2) + ')' :
          'scale(' + size + ') translate(' + (-to.x) + ' ' + (-to.y) + ')');
        var hook = wall ? -slot.h/2 : -24 * size;
        var spread = wall ? slot.w*.29 : (st.key === 'cross' ? 5 : 29)*size;
        liftHook(x,y+hook-54);
        rope.setAttribute('d', 'M0 ' + (hook-42) + 'l-' + spread + ' 42m' + (spread*2) + ' 0l-' + spread + ' -42');
      }, function () {
        load.remove(); S.locked = false; S.installing = false;
        if (wall) landBlock(slot,slot.x,S.piece); else topPlaced(st);
      });
    }
    ui.assist.addEventListener('click', function () { if (S.picked) install(); else pick(); });
    var ptr = null;
    svg.addEventListener('pointerdown', function (e) {
      if (!S || ptr || S.locked || (S.phase !== 'play' && S.phase !== 'top')) return;
      var wp = wpt(e), btn = e.target.closest && e.target.closest('[data-act]');
      if (S.picked) {
        e.preventDefault();
        if (inBox(S.palHit, wp)) { pick(); renderPallet(); return; }
        var dest = S.phase === 'play' ? nextSlot() : STAGES[S.stage].a;
        var hit = S.phase === 'play' ? inBox({ x:dest.x-16*UK, y:dest.y-16*UK, w:dest.w+32*UK, h:dest.h+32*UK }, wp)
          : Math.hypot(wp.x-dest.ax,wp.y-dest.ay) < Math.max(75,48*UK) || e.target.closest('.wg-spot');
        if (hit) install(); else say('Нажмите на золотую отметку на часовне.', null, 1500);
        return;
      }
      if (btn) {
        e.preventDefault();
        var k = btn.getAttribute('data-act');
        if (k === 'undo') { act(k); return; }
        try { svg.setPointerCapture(e.pointerId); } catch (er) { /* */ }
        ptr = { id: e.pointerId };
        S.wind = { kind: k, t0: performance.now() }; kick();
        return;
      }
      var bel = e.target.closest && e.target.closest('[data-blk]');
      if (bel && mode === 'hard' && S.phase === 'play') {         // выбрать уложенный блок текущего ряда
        var i = +bel.getAttribute('data-blk').split(':')[1], s = curRow().slots[i];
        if (s && s.block) { S.sel = s.block; renderRaw(); renderPallet(); updateHint(); }
        return;
      }
      if (S.phase === 'play' && S.sawHit && inBox(S.sawHit, wp)) { e.preventDefault(); saw(wp); return; }
      if (S.phase === 'play' && S.recutHit && inBox(S.recutHit, wp)) { e.preventDefault(); S.carry = null; S.redo++; sfx.err(); renderPallet(); hud(); return; }
      if (!inBox(S.palHit, wp)) return;
      e.preventDefault();
      try { svg.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      ptr = { id: e.pointerId, x:e.clientX, y:e.clientY };
      if (S.phase === 'play') {
        var pc = S.piece;
        // блок цепляют краном: тележка идёт за рукой, блок висит на стропах и качается
        var cr = sv('g', { 'class': 'wg-crane' }, Lr.drag);
        S.drag = { kind: 'block', piece: pc, target: null, crane: cr,
          liftHook: hoist(cr), slings: sv('path', { 'class': 'wg-crane__sling' }, cr),
          el: sv('g', { 'class': 'wg-held' }, cr, blockMarkup(pc.w, C.bh)),
          off: C.sling + C.bh / 2 + (e.pointerType === 'mouse' ? 0 : 70 * UK),
          px: wp.x, py: wp.y, tx: wp.x, hy: wp.y - C.sling - C.bh / 2, th: 0, om: 0, vs: 0, vp: 0, lx: wp.x, ly: wp.y, vx: 0, vy: 0, bumpT: 0, lifted: false };
        kick();
      } else {
        var st = STAGES[S.stage];
        var upper = sv('g', null, Lr.drag);
        S.drag = { kind:'top', st:st, el:upper, liftHook:hoist(upper),
          sling:sv('path',{'class':'wg-crane__sling'},upper),
          detail:sv('g',{'class':'wg-held'},upper,st.art()) };
      }
      sfx.knock();
      root.classList.add('is-lifting'); updateHint(); moveDrag(wp);
    });
    function moveDrag(wp) {
      var d = S.drag; if (!d) return;
      if (d.kind === 'block') { d.px = wp.x; d.py = wp.y; return; }
      else {
        var dx = wp.x - d.st.a.ax, dy = wp.y - d.st.a.ay, near = nearTop(wp,d.st);
        if (near) { dx *= .25; dy *= .25; }
        dy = Math.max(dy, beamY + 120 - d.st.a.ay);
        var x = d.st.a.ax + dx, y = d.st.a.ay + dy, spread = d.st.key === 'cross' ? 5 : 29;
        d.liftHook(x,y-78);
        d.sling.setAttribute('d','M'+f1(x)+' '+f1(y-66)+'l-'+spread+' 42m'+(spread*2)+' 0l-'+spread+' -42');
        d.detail.setAttribute('transform', 'translate(' + f1(dx) + ' ' + f1(dy) + ')');
        Lr.slots.classList.toggle('is-near', near);
      }
    }
    svg.addEventListener('pointermove', function (e) {
      var wp = wpt(e);
      if (ptr && e.pointerId === ptr.id) {
        if (S.drag && Math.hypot(e.clientX-ptr.x,e.clientY-ptr.y) >= 9) S.drag.moved = true;
        moveDrag(wp); return;
      }
      if (S) svg.style.cursor = inBox(S.palHit, wp) ? 'grab' : inBox(S.sawHit, wp) ? 'crosshair' : '';
    });
    function endDrag(e, cancel) {
      if (!ptr || e.pointerId !== ptr.id) return;
      var initial = ptr; ptr = null;
      root.classList.remove('is-lifting');
      if (S.wind) {                                       // удар киянкой
        var pw = power(performance.now()), kind = S.wind.kind;
        S.wind = null; clear(Lr.meter);
        if (!cancel) act(kind, pw);
        return;
      }
      var d = S.drag; S.drag = null;
      if (!d) { updateHint(); return; }
      var wp = wpt(e);
      if (!cancel && mode === 'easy' && !d.moved && Math.hypot(e.clientX-initial.x,e.clientY-initial.y)<9) {
        (d.crane || d.el).remove(); Lr.slots.classList.remove('is-near'); renderSlots(); pick(); renderPallet(); return;
      }
      updateHint();
      if (d.crane) {                                      // отпустили — блок падает со строп на своё место
        if (!cancel && mode === 'easy' && overSlot(wp.x - d.piece.w/2)) {
          placeFromCrane(d, wp.x - d.piece.w/2, 0); return;
        }
        if (cancel || d.left == null || !d.moved) { d.crane.remove(); renderSlots(); return; }
        // место горит зелёным — блок встаёт; иначе: подняли и бросили — падает, нет — тихо вернулся
        if (overSlot(d.left)) placeFromCrane(d, d.left, Math.max(0, curRow().yb - d.bottom));
        else if (d.lifted) placeFromCrane(d, d.left, 0);
        else { d.crane.remove(); renderSlots(); }
        return;
      }
      d.el.remove();
      Lr.slots.classList.remove('is-near');
      if (cancel) { renderSlots(); return; }
      if (d.kind === 'block') {
        var s = nearSlot(wp, d.piece.w);
        if (s) {
          var x = wp.x - d.piece.w / 2, endLimit = s.last ? s.segEnd : Infinity;
          // отпустили с запасом у края — блок упирается в край, щель остаётся слева (её закроет киянка)
          if (x + d.piece.w > endLimit && prevEnd(s) + d.piece.w <= endLimit + C.tolGap + .5) x = Math.max(prevEnd(s), endLimit - d.piece.w);
          if (prevEnd(s) + d.piece.w > endLimit + C.tolGap + .5) {
            S.miss++; sfx.err();
            say(d.piece.cut ? 'Длинный — не помещается. Подрежьте новый блок короче' : 'Не помещается до края', 'warn', 2600);
            if (d.piece.cut) S.carry = null;
            renderSlots(); renderPallet(); return;
          }
          S.carry = null;
          landBlock(s, x, d.piece);
        } else {
          renderSlots();
          if (!inBox(S.palHit, wp)) {
            S.miss++; sfx.err();
            var row = curRow();
            if (wp.y < row.y - C.tolY) say('Сначала закончите этот ряд — выше блоку не на что опереться', 'warn', 2400);
            else say('Кладите блок к подсвеченному месту — вплотную к соседу', 'warn', 2200);
          }
        }
      } else {
        if (nearTop(wp,d.st)) topPlaced(d.st);
        else if (!inBox(S.palHit, wp)) { S.miss++; sfx.err(); say('Не на месте — совместите с контуром', 'warn', 2000); }
      }
    }
    svg.addEventListener('pointerup', function (e) { endDrag(e, false); });
    svg.addEventListener('pointercancel', function (e) { endDrag(e, true); });
    ['touchstart', 'touchmove'].forEach(function (t) { svg.addEventListener(t, function (e) { if (ptr || e.target.closest('[data-act], [data-blk]') || (S && (inBox(S.palHit, wpt(e.touches[0] || e.changedTouches[0])) || inBox(S.sawHit, wpt(e.touches[0] || e.changedTouches[0]))))) e.preventDefault(); }, { passive: false }); });
    root.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function topPlaced(st) {
      var g = sv('g', null, Lr.top, st.art());
      g.style.opacity = 0;
      tween(380, function (k) { g.style.opacity = k; g.setAttribute('transform', 'translate(0 ' + f1(-14 * (1 - k)) + ')'); });
      sfx.place(); shake();
      S.stage++;
      hud();
      if (S.stage >= STAGES.length) { clear(Lr.slots); clear(Lr.pallet); S.palHit = null; S.locked = true; later(finale, 430); return; }
      say(S.stage === 3 ? 'Вторая звезда! Кровля готова.' : st.name + ' на месте!', 'ok', 1300);
      renderPallet(); updateHint();
    }

    /* Звезда за каждый законченный этап. Отсчёт только пока окно открыто. */
    var elapsed = 0, runningSince = null;
    function resume() {
      if (runningSince === null && S.phase !== 'final') runningSince = performance.now();
      layout();
    }
    function pause() {
      if (runningSince !== null) elapsed += performance.now() - runningSince;
      runningSince = null;
      if (ptr) endDrag({ pointerId: ptr.id, clientX: 0, clientY: 0 }, true);
    }
    function progress() {
      var total = S.rows.reduce(function (n, row) { return n + row.slots.length; }, 0);
      var upper = S.row >= S.rows.length;
      var stars = Number(upper) + Number(S.stage >= 3) + Number(S.stage === STAGES.length);
      var label = upper ? 'Верх ' + S.stage + ' из ' + STAGES.length : 'Блоки ' + S.placed + ' из ' + total;
      var done = S.phase === 'final';
      var fraction = (S.placed + S.stage) / (total + STAGES.length);
      return { label:label, total:total, stars:stars, fraction:fraction, done:done, upper:upper };
    }
    function starsHtml(n) {
      var marks = '<div class="wg-stars" role="img" aria-label="Звёзд ' + n + ' из 3">';
      for (var i = 0; i < 3; i++) marks += '<svg aria-hidden="true" class="' + (i < n ? 'is-on' : '') + '" viewBox="0 0 24 24"><path d="m12 2 3.1 6.6 7.3 1-5.3 5 .9 7.1-6-3.5-6 3.5.9-7.1-5.3-5 7.3-1Z"/></svg>';
      return marks + '</div>';
    }
    function hud() {
      if (!S || S.phase === 'intro') return;
      var p = progress();
      ui.hud.innerHTML = (p.upper
        ? '<span><b>Верх</b> ' + S.stage + ' / ' + STAGES.length + '</span>'
        : '<span><b>Ряд</b> ' + (S.row + 1) + ' / ' + S.rows.length + '</span>') +
        '<span><b>Блоки</b> ' + S.placed + ' / ' + p.total + '</span>' +
        '<progress max="1" value="' + p.fraction + '" aria-label="Постройка часовни"></progress>' + starsHtml(p.stars);
      updateHint();
    }
    function updateHint() {
      if (!S || S.phase === 'intro') return;
      var t, easy = mode === 'easy';
      if (S.phase === 'final' || S.stage === STAGES.length) t = 'Часовня готова!';
      else if (S.picked) t = 'Теперь нажмите на выделенное место на часовне.';
      else if (S.installing) t = S.phase === 'top' ? 'Кран поднимает деталь.' : 'Кран переносит блок.';
      else if (S.phase === 'top') t = STAGES[S.stage].name + '. Переместите деталь на её контур.';
      else if (S.locked) t = 'Ряд готов!';
      else if (!easy && firstBad()) {
        var b = S.sel && !okOf(S.sel) ? S.sel : firstBad();
        t = b.dz < -C.tolH || gapOf(b) < -C.tolGap || (b.slot.last && (endGapOf(b) > C.tolGap * 1.5 || endGapOf(b) < -C.tolGap) && gapOf(b) <= C.tolGap)
          ? 'Нажмите ↺ и переложите блок.' : 'Удерживайте ' + (gapOf(b) > C.tolGap ? '◀, чтобы убрать щель' : '▼, чтобы опустить блок') + '. Отпустите в зелёной зоне.';
      } else if (S.sawHit) t = 'Нажмите на блок под концом красной линии, чтобы отпилить его.';
      else t = easy ? 'Перетащите блок с поддона на золотую отметку.' : 'Ведите блок плавно. Опустите его над зелёным контуром.';
      ui.hint.textContent = t;
      ui.assist.disabled = Boolean(S.locked || S.drag || !S.palHit || S.phase === 'final' || S.stage >= STAGES.length);
      ui.assist.textContent = S.picked ? 'Установить' : S.phase === 'top' ? 'Взять деталь' : 'Взять блок';
    }
    var sayT = 0;
    function say(t, tone, ms) {
      ui.say.textContent = t;
      ui.say.className = 'wg-say is-on' + (tone ? ' wg-say--' + tone : '');
      clearTimeout(sayT); sayT = setTimeout(function () { ui.say.classList.remove('is-on'); }, ms || 2200);
    }
    function shake() { if (REDUCED.matches) return; svg.classList.remove('is-shake'); void svg.getBoundingClientRect(); svg.classList.add('is-shake'); }
    function dust(x, y, n) {
      if (REDUCED.matches) n = 2;
      for (var i = 0; i < n; i++) {
        var c = sv('circle', { r: rnd(1.5, 3.5), fill: '#D6D0C4' }, Lr.fx);
        parts.push({ el: c, x: x + rnd(-20, 20), y: y, vx: rnd(-60, 60), vy: rnd(-90, -20), life: 0, max: rnd(.4, .7) });
      }
      kick();
    }

    function start() {
      elapsed = 0; runningSince = performance.now();
      S.phase = 'play';
      ui.card.hidden = true;
      renderSlots(); renderPallet(); hud();
    }
    function finale() {
      S.phase = 'final';
      pause();
      root.classList.add('is-final'); svg.classList.add('is-final');
      Lr.ghost.style.opacity = 0;
      var seconds = Math.max(1, Math.round(elapsed / 1000));
      var improved = saveBest(mode, seconds);
      sfx.bell(); hud();
      ui.card.innerHTML = starsHtml(3) + '<h3>Часовня готова!</h3>' +
        '<p>' + S.placed + ' ' + plural(S.placed, ['блок', 'блока', 'блоков']) +
        ' · 6 деталей · ' + clock(seconds) + (improved ? ' · Новый рекорд' : '') + '</p>' +
        '<div class="wg-actions"><button class="btn btn--gold" type="button" data-wg="again">Ещё раз</button>' +
        (mode === 'easy' ? '<button class="wg-link" type="button" data-wg="hard">Сложный режим</button>' : '') +
        '<a href="build.html">О строительстве храма</a></div>';
      ui.card.hidden = false;
      layout();
      if (!root.hidden && host.open && !instructions.open) ui.card.querySelector('button').focus({preventScroll:true});
      cover();
    }
    ui.card.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wg]'); if (!b) return;
      if (b.dataset.wg === 'again') { reset(); start(); close.focus({preventScroll:true}); cover(); }
      else if (b.dataset.wg === 'hard') opts.onMode('hard');
    });

    /* ---------- Физика крана ----------
       Рука ведёт тележку крана (с запаздыванием) и крюк (лебёдка вниз — не быстрее
       C.winch). Блок висит на стропах длины C.sling — маятник: резкое движение
       тележки раскачивает его, качка гаснет медленно. Касание ряда — посадка:
       скорость вниз, вбок и качка в этот момент решают, как ляжет блок. */
    // над своим местом? — щедро: левый край блока в пределах большей части блока от места
    function overSlot(left) { var s = nextSlot(); return s && Math.abs(left - s.x) <= C.bw * .8 ? s : null; }
    // поставить блок с крана: всегда на своё место, но чем выше отпустили и сильнее качался — тем кривее
    // блок сорвался или брошен мимо — он падает, кувыркаясь, на землю; потом новый — на поддоне
    var falls = [];
    function fallBlock(d, left) {
      var w = d.piece.w, top = d.top != null ? d.top : (d.bottom - C.bh);
      if (d.crane.parentNode) d.crane.remove();
      S.drag = null; renderSlots();
      S.falling = true; renderPallet();
      var g = sv('g', { 'class': 'wg-fall' }, Lr.fx, blockMarkup(w, C.bh));
      falls.push({ el: g, x: left, y: top, w: w, vx: clamp(d.vx || 0, -400, 400) * .6, vy: Math.max(0, d.vy || 0) * .5, r: d.th * 28.6, w0: (d.om || 0) * 40 + (d.th >= 0 ? 90 : -90), t: 0, bounced: 0 });
      kick();
    }
    function fallTick(dt) {
      for (var i = falls.length - 1; i >= 0; i--) {
        var f = falls[i]; f.t += dt;
        f.vy += 1800 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.w0 * dt;
        var ground = -C.bh * .5;
        if (f.y > ground && f.vy > 0) {
          if (f.bounced < 1) { f.vy *= -.28; f.vx *= .5; f.w0 *= -.4; f.bounced++; sfx.knock(); dust(f.x + f.w / 2, 0, 10); shake(); }
          else { f.y = ground; f.vy = 0; f.vx *= .9; f.w0 *= .8; }
        }
        f.el.setAttribute('transform', 'translate(' + f1(f.x) + ' ' + f1(f.y) + ') rotate(' + f1(f.r) + ' ' + f1(f.w / 2) + ' ' + f1(C.bh / 2) + ')');
        if (f.t > 1.3) f.el.style.opacity = Math.max(0, 1 - (f.t - 1.3) / .4);
        if (f.t > 1.7) { f.el.remove(); falls.splice(i, 1); if (!falls.length) { S.falling = false; renderPallet(); updateHint(); } }
      }
    }
    function placeFromCrane(d, left, h) {
      var s = overSlot(left);
      d.crane.remove(); S.drag = null; renderSlots();
      if (!s) { S.miss++; sfx.err(); say('Мимо места — блок упал. Его вернули на поддон', 'warn', 2400); fallBlock(d, left); return; }
      var bw = d.piece.w, endLimit = s.last ? s.segEnd : Infinity, pe = prevEnd(s);
      if (pe + bw > endLimit + C.tolGap + .5) {
        S.miss++; sfx.err(); say(d.piece.cut ? 'Длинный — не помещается. Подрежьте новый блок короче' : 'Не помещается до края', 'warn', 2600);
        if (d.piece.cut) S.carry = null;
        renderPallet(); return;
      }
      // куда сядет: где был блок, но не дальше 30 от соседа и не за край
      var x = clamp(left, pe, pe + 30);
      if (x + bw > endLimit) x = Math.max(pe, endLimit - bw);
      S.carry = null;
      landBlock(s, x, d.piece, { vy: h > 0 ? 0 : d.vy, vx: d.vx, th: d.th, h: h });
    }
    function craneTick(dt) {
      var d = S.drag, row = curRow(), s = nextSlot();
      var k = Math.min(1, dt * 9), ntx = lerp(d.tx, d.px, k);
      var v = (ntx - d.tx) / dt; d.vs += (v - d.vs) * Math.min(1, dt * 12);
      var ax = clamp((d.vs - d.vp) / dt, -8000, 8000); d.vp = d.vs; d.tx = ntx;
      var want = Math.max(beamY+45, d.py - d.off), maxDown = C.winch * dt;
      d.hy = want > d.hy ? Math.min(want, d.hy + maxDown) : lerp(d.hy, want, Math.min(1, dt * 12));
      // ветер (сложный режим): порывы раскачивают блок
      S.windT = (S.windT || 0) + dt;
      var gust = C.wind ? C.wind * (Math.sin(S.windT * .8) * .6 + Math.sin(S.windT * 2.3 + 1) * .4) * 260 : 0;
      var L = C.sling, n = Math.max(1, Math.ceil(dt * 240)), hh = dt / n;
      for (var i = 0; i < n; i++) {
        var a = -(1100 / L) * Math.sin(d.th) - 2.4 * d.om - (ax * .3 / L) * Math.cos(d.th) + gust / L;
        d.om += a * hh; d.th = clamp(d.th + d.om * hh, -.8, .8);
      }
      var bw = d.piece.w, bh = C.bh;
      var cx = d.tx + L * Math.sin(d.th), top = d.hy + L * Math.cos(d.th), left = cx - bw / 2, bottom = top + bh;
      // крюк выше подсвеченного ряда, если внизу уже готовый ряд, — нельзя ниже его верха
      var support = row.yb;
      // задели уложенный блок текущего ряда
      d.bumpT -= dt;
      if (mode === 'hard' && d.moved && bottom > row.y + 4) {
        row.slots.forEach(function (q) {
          var bk = q.block; if (!bk || d.bumpT > 0) return;
          if (left < bk.x + bk.w - 1 && left + bw > bk.x + 1) {
            var ov = Math.min(bk.x + bk.w - left, left + bw - bk.x);
            // чуть зашёл на соседа и движется спокойно — клей отжимает блок в сторону, без удара
            if (ov <= 10 && Math.abs(d.vx) < 90) { var dir = left > bk.x ? 1 : -1; d.tx += dir * (ov + .5); d.px += dir * (ov + .5); return; }
            bk.dz += clamp(Math.abs(d.vx) / 120 + d.vy / 200, .6, 3); S.over++;
            d.hy -= 26; d.om += (d.vx > 0 ? -1 : 1) * 1.2; d.bumpT = .5;
            sfx.knock(); say('Задели уложенный блок — его сдвинуло', 'warn', 2200);
            S.sel = bk; renderRaw();
          }
        });
      }
      // сильно раскачали — блок срывается со строп
      if (mode === 'hard' && d.lifted && Math.abs(d.th) > C.slip) {
        S.miss++; sfx.err();
        say('Сорвался со строп — несите плавнее', 'warn', 2800);
        d.left = left; d.top = top; fallBlock(d, left); return;
      }
      // ниже основания ряда — нельзя: либо посадка, либо упор
      if (bottom >= support) {
        if (overSlot(left) && d.moved && d.py - d.off + C.sling + bh <= support + 36 * UK) { placeFromCrane(d, left, 0); return; }
        d.hy = support - bh - L * Math.cos(d.th);
        if (d.lifted && (!d.warnT || S.windT - d.warnT > 2.5)) { d.warnT = S.windT; say(d.py < row.y - C.tolY ? 'Сначала закончите этот ряд' : 'Сюда нельзя — опускайте на подсвеченное место', 'warn', 2000); }
        top = d.hy + L * Math.cos(d.th); bottom = top + bh;
      }
      d.vx = (cx - d.lx) / dt; d.vy = (top - d.ly) / dt; d.lx = cx; d.ly = top;
      if (top < row.y - 40) d.lifted = true;
      // подсветка места, если блок над ним
      var tg = overSlot(left);
      d.left = left; d.bottom = bottom;
      if (tg !== d.target || !d.zoneDrawn) { d.target = tg; d.zoneDrawn = true; renderSlots(); }
      // рисуем: трос до крюка, стропы, блок с наклоном по качке
      var rot = d.th * 57.3 * .5;
      d.liftHook(d.tx,d.hy);
      var c = Math.cos(rot / 57.3), sn = Math.sin(rot / 57.3);
      function pt(px, py) { return f1(cx + (px - bw / 2) * c - py * sn) + ' ' + f1(top + (px - bw / 2) * sn + py * c); }
      d.slings.setAttribute('d', 'M' + f1(d.tx) + ' ' + f1(d.hy + 12) + 'L' + pt(bw * .15, 0) + 'M' + f1(d.tx) + ' ' + f1(d.hy + 12) + 'L' + pt(bw * .85, 0));
      d.el.setAttribute('transform', 'translate(' + pt(0, 0) + ') rotate(' + f1(rot) + ')');
    }

    /* ---------- Цикл ---------- */
    function kick() { if (!raf && alive) raf = requestAnimationFrame(loop); }
    var lastT = 0;
    function loop(t) {
      raf = 0; if (!alive) return;
      var dt = Math.max(.001, Math.min(.05, lastT ? (t - lastT) / 1000 : .016)); lastT = t;
      for (var i = tweens.length - 1; i >= 0; i--) {
        var tw = tweens[i], k = clamp((t - tw.t0) / tw.dur, 0, 1);
        tw.fn(easeOut(k)); if (k >= 1) { tweens.splice(i, 1); tw.done && tw.done(); }
      }
      for (var j = parts.length - 1; j >= 0; j--) {
        var p = parts[j]; p.life += dt;
        if (p.life > p.max) { p.el.remove(); parts.splice(j, 1); continue; }
        p.vy += 200 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        p.el.setAttribute('cx', f1(p.x)); p.el.setAttribute('cy', f1(p.y)); p.el.setAttribute('opacity', f1(1 - p.life / p.max));
      }
      if (S && S.drag && S.drag.crane) craneTick(dt);
      if (falls.length) fallTick(dt);
      if (S && S.wind) renderMeter(t);
      if (tweens.length || parts.length || falls.length || (S && ((S.drag && S.drag.crane) || S.wind))) kick(); else lastT = 0;
    }

    var ro = window.ResizeObserver ? new ResizeObserver(function () { layout(); }) : null;
    if (ro) { ro.observe(ui.stage); ro.observe(ui.card); } else window.addEventListener('resize', layout);
    reset();
    start();

    return {
      destroy: function () { alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); clearTimeout(sayT); if (ro) ro.disconnect(); else window.removeEventListener('resize',layout); root.remove(); },
      root: root,
      progress: progress,
      pause: pause,
      resume: resume
    };
  }

  function soundBtn() {
    var b = h('button', 'wg-icon', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path class="wg-wave" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path class="wg-mute" d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>');
    b.type = 'button'; b.setAttribute('aria-label', 'Звук'); b.setAttribute('aria-pressed', String(!muted)); b.classList.toggle('is-muted', muted);
    b.addEventListener('click', function () { muted = !muted; document.querySelectorAll('.wg-icon[aria-label="Звук"]').forEach(function (x) { x.setAttribute('aria-pressed', String(!muted)); x.classList.toggle('is-muted', muted); }); });
    return b;
  }

  /* Обложка и игровое окно. Отдельная партия для каждого режима до перезагрузки. */
  var poster = media.querySelector('.wg-poster');
  if (!poster || typeof HTMLDialogElement === 'undefined') return;
  var mode = poster.querySelector('[data-level][aria-pressed="true"]').dataset.level, sessions = {}, current = null;
  var play = poster.querySelector('.wg-play'), goal = poster.querySelector('.wg-goal');
  var record = poster.querySelector('.wg-record');
  var levels = poster.querySelectorAll('[data-level]');
  var windowEl = h('dialog', 'wg-window');
  windowEl.setAttribute('aria-labelledby', 'wg-name');
  var controls = h('div', 'wg-controls',
    '<h2 id="wg-name">Сложи часовню</h2><span class="wg-level-name"></span>' +
    '<button class="wg-help" type="button" aria-label="Как играть" aria-haspopup="dialog"><b>?</b><span>Как играть</span></button>');
  controls.appendChild(soundBtn());
  var close = h('button', 'wg-icon', '<svg aria-hidden="true"><use href="#i-close"/></svg>');
  close.type = 'button'; close.setAttribute('aria-label', 'Закрыть игру');
  controls.appendChild(close);
  windowEl.appendChild(controls);
  document.body.appendChild(windowEl);

  var instructions = h('dialog', 'wg-instructions');
  instructions.setAttribute('aria-labelledby', 'wg-rules-title');
  document.body.appendChild(instructions);
  function howTo() {
    current.pause();
    var easy = mode === 'easy';
    instructions.innerHTML =
      '<span class="eyebrow">' + (easy ? 'Простой' : 'Сложный') + ' режим</span>' +
      '<h3 id="wg-rules-title">Как играть</h3><ol>' +
      (easy
        ? '<li><b>Кран.</b> Перетащите блок с поддона на золотую отметку. Можно нажать на блок, а затем на его место.</li>' +
          '<li><b>Кладка.</b> Блоки сами подгоняются по размеру. Соберите три ряда снизу вверх.</li>'
        : '<li><b>Кран.</b> Ведите плавно. Когда контур станет зелёным, опустите блок как можно ниже и отпустите. Сильная раскачка сорвёт груз.</li>' +
          '<li><b>Киянка.</b> Зажмите ◀, чтобы убрать щель, или ▼, чтобы опустить блок. Отпустите на зелёной отметке. Кнопка ↺ снимает блок.</li>' +
          '<li><b>Рулетка.</b> Нажмите на блок там, где заканчивается красная линия. Подрезанный блок можно поднимать.</li>') +
      '<li><b>Верх.</b> Совместите каждую деталь с контуром. Крест ставится последним.</li></ol>' +
      '<p>Звёзды даются за готовые стены, кровлю и завершённую часовню.</p>' +
      '<button class="btn btn--gold" type="button">Вернуться к игре</button>';
    instructions.querySelector('button').onclick = function () { instructions.close(); };
    instructions.showModal();
  }
  controls.querySelector('.wg-help').onclick = howTo;
  instructions.addEventListener('close', function () { if (windowEl.open) current.resume(); });
  function clock(seconds) {
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  function best(m) {
    try { return Number(localStorage.getItem('kim.chapel.time.v1.' + m)) || 0; } catch (_) { return 0; }
  }
  function saveBest(m, seconds) {
    var prev = best(m);
    if (prev && prev <= seconds) return false;
    try { localStorage.setItem('kim.chapel.time.v1.' + m, String(seconds)); return true; }
    catch (_) { return false; }
  }
  function cover() {
    var game = sessions[mode], progress = game && game.progress();
    var ongoing = progress && !progress.done;
    levels.forEach(function (b) { b.setAttribute('aria-pressed', String(mode === b.dataset.level)); });
    play.querySelector('span').textContent = ongoing ? 'Продолжить' : 'Играть';
    goal.textContent = ongoing ? progress.label : mode === 'easy' ? '3 ряда кладки и купол' : '5 рядов, ветер и подрезка';
    var time = best(mode);
    record.hidden = !time;
    record.textContent = time ? 'Ваш рекорд  ' + clock(time) : '';
  }
  function openGame(m) {
    mode = m;
    var game = sessions[m];
    if (game && game.progress().done) {
      game.destroy();
      if (game === current) current = null;
      game = null;
    }
    if (current && current !== game) { current.pause(); current.root.hidden = true; }
    controls.querySelector('.wg-level-name').textContent = mode === 'easy' ? 'Простой' : 'Сложный';
    if (!windowEl.open) {
      windowEl.showModal();
      document.documentElement.classList.add('wg-open');
    }
    if (!game) {
      game = sessions[m] = Game(windowEl, m, { onMode: openGame });
    }
    current = game;
    game.root.hidden = false;
    game.resume();
    cover();
    ac();
    close.focus({ preventScroll: true });
  }
  function exitGame() {
    if (!windowEl.open) return;
    current.pause();
    windowEl.close();
    document.documentElement.classList.remove('wg-open');
    cover();
    play.focus({ preventScroll:true });
  }
  close.onclick = exitGame;
  windowEl.addEventListener('cancel', function (e) { e.preventDefault(); exitGame(); });
  document.addEventListener('visibilitychange', function () {
    if (windowEl.open && !instructions.open) {
      if (document.hidden) current.pause(); else current.resume();
    }
  });
  levels.forEach(function (b) { b.onclick = function () { mode = b.dataset.level; cover(); }; });
  play.onclick = function () { openGame(mode); };
  cover();
  poster.hidden = false;
  media.classList.add('is-game');
})();

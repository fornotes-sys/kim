/* Работа с разделами без запросов к серверу. */
(function () {
  'use strict';
  const one = selector => document.querySelector(selector);
  document.querySelectorAll('[data-gallery]').forEach(gallery => {
    const figures = [...gallery.querySelectorAll('.slides figure')];
    const controls = gallery.querySelector('.turns');
    const [prev,next] = controls.querySelectorAll('button');
    let position = 0;
    function show(i) {
      position = (i + figures.length) % figures.length;
      figures.forEach((figure,index) => { figure.hidden = index !== position; });
      controls.querySelector('span').textContent = (position + 1) + ' из ' + figures.length;
    }
    prev.addEventListener('click', () => show(position - 1));
    next.addEventListener('click', () => show(position + 1));
    gallery.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(position + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    controls.hidden = false;
    show(0);
  });

  document.querySelectorAll('[data-work] details').forEach(item => {
    const a = document.createElement('a');
    a.href = 'mailto:hram-km-pv@yandex.ru?subject=' + encodeURIComponent('Помощь приходу. ' + item.querySelector('summary').textContent);
    a.textContent = 'Написать в приход';
    item.append(a);
  });

  const input = one('#find-answer');
  if (input) {
    const answers = [...document.querySelectorAll('[data-answers] details')];
    const state = one('.find-state');
    const normalize = s => s.trim().toLowerCase().replace(/ё/g,'е');
    const initial = answers.map(row => row.open);
    input.parentElement.hidden = false;
    input.addEventListener('input', () => {
      const aliases = new Map([
        ['исповедь', 'исповед'], ['записка', 'записк'], ['помощь', 'помочь'], ['крестить', 'крещен']
      ]);
      const query = normalize(input.value);
      const term = aliases.get(query) || query;
      let count = 0;
      answers.forEach((row,i) => {
        row.hidden = !normalize(row.textContent).includes(term);
        row.open = term ? !row.hidden : initial[i];
        if (!row.hidden) count++;
      });
      state.hidden = !term;
      state.textContent = count ? 'Найдено ответов: ' + count : 'Совпадений нет. Попробуйте другое слово или свяжитесь с настоятелем.';
    });
  }

  function expand() {
    const entry = document.getElementById(location.hash.slice(1));
    if (entry && entry.tagName === 'DETAILS') {
      entry.open = true;
      requestAnimationFrame(() => entry.scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  window.addEventListener('hashchange',expand);
  expand();

  const text = one('#prayer-text');
  if (text) {
    const kind = one('#prayer-kind'), state = one('#prayer-state');
    const notes = new Map();
    let active = kind.value;
    const label = () => kind.selectedOptions[0].textContent;
    const valid = () => {
      const lines = text.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      let reason = '';
      if (!lines.length) reason = 'Сначала напишите просьбу или имя.';
      else if (active !== 'request') {
        if (lines.length > 25) reason = 'На одном листе помещается до 25 имён.';
        else if (lines.some(name => name.length > 40 || !/^[А-Яа-яЁё][А-Яа-яЁё -]*$/.test(name))) reason = 'Проверьте написание. В каждой строке одно имя кириллицей, до 40 букв.';
      }
      state.textContent = reason;
      if (reason) text.focus();
      return !reason;
    };
    text.addEventListener('input', () => { state.textContent = ''; });
    kind.addEventListener('change', () => {
      notes.set(active,text.value);
      active = kind.value;
      text.value = notes.get(active) || '';
      text.placeholder = active === 'request' ? 'Прошу помолиться о…' : 'Марии';
      one('.letter .stamp').src = 'assets/img/seal-' + (active === 'repose' ? 'dark' : 'red') + '.webp';
      state.textContent = '';
    });
    one('#copy-prayer').addEventListener('click', async () => {
      if (!valid()) return;
      try {
        await navigator.clipboard.writeText(label() + '\n' + text.value.trim());
        state.textContent = 'Текст скопирован.';
      } catch (_) {
        text.select();
        state.textContent = 'Текст выделен. Выберите «Копировать» в меню устройства.';
      }
    });
    one('#print-prayer').addEventListener('click', () => {
      if (!valid()) return;
      one('.printed h2').textContent = label();
      one('.printed p').textContent = text.value.trim();
      document.body.classList.add('print-note');
      window.print();
    });
    window.addEventListener('afterprint', () => {
      document.body.classList.remove('print-note');
      one('.printed p').textContent = '';
    });
  }
})();

/* Загружаем тяжёлые ресурсы за 800 пикселей до появления блока. */
(function () {
  'use strict';
  function nearby(node, load) {
    if (!node) return;
    if (!window.IntersectionObserver) return load();
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      load();
    }, {rootMargin: '800px 0px'});
    observer.observe(node);
  }

  document.querySelectorAll('[data-near-src]').forEach(image => {
    function reveal() {
      if (!image.dataset.nearSrc) return;
      image.setAttribute(image.localName === 'image' ? 'href' : 'src', image.dataset.nearSrc);
      delete image.dataset.nearSrc;
    }
    nearby(image.closest('.prayer__notes, .place__media, .wg-poster, .mx-stage') || image, reveal);
    window.addEventListener('beforeprint', reveal, {once:true});
  });

  const poster = document.querySelector('.wg-poster');
  if (!poster || !window.HTMLDialogElement) return;
  const play = poster.querySelector('.wg-play');
  const label = play.querySelector('span');
  const levels = poster.querySelectorAll('[data-level]');
  const goal = poster.querySelector('.wg-goal');
  let pending = false;
  let requested = false;
  function loadGame() {
    if (pending) return;
    pending = true;
    const script = document.createElement('script');
    script.src = poster.dataset.gameSrc;
    script.onload = () => {
      if (requested) play.click();
    };
    script.onerror = () => {
      pending = false;
      requested = false;
      label.textContent = 'Загрузить ещё раз';
      script.remove();
    };
    document.head.appendChild(script);
  }
  levels.forEach(button => {
    button.onclick = () => {
      levels.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      goal.textContent = button.dataset.level === 'easy' ? '3 ряда кладки и купол' : '5 рядов, ветер и подрезка';
      loadGame();
    };
  });
  play.onclick = () => {
    requested = true;
    label.textContent = 'Загрузка…';
    loadGame();
  };
  poster.hidden = false;
  poster.closest('.build__media').classList.add('is-game');
  nearby(poster, loadGame);
  poster.addEventListener('focusin', loadGame, {once:true});
})();

(function () {
  'use strict';
  const page = document.querySelector('.ev');
  if (!page) return;

  const switcher = page.querySelector('.ev-view');
  const dialog = document.querySelector('.ev-photo');
  const stories = Array.from(page.querySelectorAll('.ev-story'));
  let current = -1;
  let pushed = false;
  function setView(view) {
    page.classList.toggle('ev-feed', view === 'feed');
    switcher.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.evView === view));
    });
  }
  function changeAddress(hash, push) {
    const url = new URL(location.href);
    if (page.classList.contains('ev-feed')) url.searchParams.set('view', 'feed');
    else url.searchParams.delete('view');
    url.hash = hash;
    try {
      if (push) history.pushState({ evPhoto: true }, '', url.href);
      else history.replaceState(history.state, '', url.href);
      return true;
    } catch (error) {
      // The embedded file preview may prohibit history changes.
      return false;
    }
  }
  switcher.hidden = false;
  switcher.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
      setView(button.dataset.evView);
      changeAddress('', false);
    });
  });
  function show(index) {
    current = (index + stories.length) % stories.length;
    const story = stories[current];
    const image = story.querySelector('img').cloneNode();
    image.loading = 'eager';
    dialog.querySelector('.ev-stage').replaceChildren(image);
    dialog.querySelector('.ev-count').textContent = (current + 1) + ' из ' + stories.length;
    dialog.querySelector('#ev-caption').textContent = story.querySelector('h2').textContent;
    dialog.querySelector('#ev-note').textContent = story.querySelector('p').textContent;
    if (!dialog.open) dialog.showModal();
  }
  function move(amount) {
    show(current + amount);
    changeAddress(stories[current].id, false);
  }
  function dismiss() {
    dialog.close();
    if (pushed) history.back();
    else changeAddress('', false);
    pushed = false;
  }
  function sync() {
    setView(new URLSearchParams(location.search).get('view') === 'feed' || location.hash === '#feed' ? 'feed' : 'album');
    const index = stories.findIndex(item => '#' + item.id === location.hash);
    if (index >= 0 && dialog.showModal) {
      show(index);
      pushed = Boolean(history.state && history.state.evPhoto);
    } else if (dialog.open) {
      dialog.close();
      pushed = false;
    }
  }
  stories.forEach((story, index) => {
    if (!dialog.showModal) return;
    story.setAttribute('aria-haspopup', 'dialog');
    story.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      pushed = changeAddress(story.id, true);
      show(index);
    });
  });
  dialog.querySelector('[data-ev-close]').addEventListener('click', dismiss);
  dialog.querySelector('[data-ev-prev]').addEventListener('click', () => move(-1));
  dialog.querySelector('[data-ev-next]').addEventListener('click', () => move(1));
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  sync();
})();

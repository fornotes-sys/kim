(function () {
  'use strict';
  const page = document.querySelector('.ev');
  if (!page) return;

  const dialog = document.querySelector('.ev-photo');
  const stories = Array.from(page.querySelectorAll('.ev-story'));
  const singles = stories.filter(story => !story.dataset.album);
  const stage = dialog.querySelector('.ev-stage');
  let album, photos;
  let current = -1;
  let pushed = false;
  function changeAddress(hash, push) {
    const url = new URL(location.href);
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
  function openStory(story) {
    album = story.dataset.album ? story : null;
    photos = album ? Array.from(document.getElementById(story.dataset.album).querySelectorAll('figure')) : singles;
    dialog.querySelectorAll('[data-ev-prev],[data-ev-next]').forEach(button => button.hidden = photos.length < 2);
    // The chosen cover identifies the album. Start reading in the editor's order.
    show(album ? 0 : photos.indexOf(story));
  }
  function show(index) {
    current = (index + photos.length) % photos.length;
    const story = album || photos[current];
    const image = photos[current].querySelector('img').cloneNode();
    image.loading = 'eager';
    stage.replaceChildren(image);
    dialog.querySelector('.ev-count').textContent = (current + 1) + ' из ' + photos.length;
    dialog.querySelector('#ev-caption').textContent = story.querySelector('h2').textContent;
    const note = dialog.querySelector('#ev-note');
    note.textContent = story.querySelector('p').textContent;
    const caption = photos[current].querySelector('figcaption');
    if (caption) {
      const label = document.createElement('span');
      label.className = 'ev-photo-label';
      label.textContent = caption.textContent;
      note.prepend(label);
    }
    note.parentElement.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
  }
  function move(amount) {
    if (photos.length < 2) return;
    show(current + amount);
    if (!album) changeAddress(photos[current].id, false);
  }
  function dismiss() {
    dialog.close();
    if (pushed) history.back();
    else changeAddress('', false);
    pushed = false;
  }
  function sync() {
    const id = location.hash.slice(1);
    const story = stories.find(item => item.id === id || item.dataset.album === id);
    if (story && dialog.showModal) {
      // Following the fallback link in another tab should still open the viewer.
      if (story.dataset.album === id) changeAddress(story.id, false);
      openStory(story);
      pushed = Boolean(history.state && history.state.evPhoto);
    } else if (dialog.open) {
      dialog.close();
      pushed = false;
    }
  }
  stories.forEach(story => {
    if (!dialog.showModal) return;
    story.setAttribute('aria-haspopup', 'dialog');
    story.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      pushed = changeAddress(story.id, true);
      openStory(story);
    });
  });
  dialog.querySelector('[data-ev-close]').addEventListener('click', dismiss);
  dialog.querySelector('[data-ev-prev]').addEventListener('click', () => move(-1));
  dialog.querySelector('[data-ev-next]').addEventListener('click', () => move(1));
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let start;
  stage.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { start = null; });
  stage.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX, dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) move(dx < 0 ? 1 : -1);
  }, { passive: true });
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  sync();
})();

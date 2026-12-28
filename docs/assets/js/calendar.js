(function () {
  'use strict';
  const page = document.querySelector('.kc-calendar');
  if (!page) return;
  const get = selector => page.querySelector(selector);
  const days = get('.kc-days');
  const nextDate = get('.kc-coming');
  let entries = {};
  try { entries = JSON.parse(document.getElementById('calendar-data').textContent); }
  catch (_) { /* A date can still be opened on Azbyka. */ }
  const feasts = (entries.feasts || []).slice().sort((a,b) => a.date.localeCompare(b.date));
  const names = new Map(feasts.map(entry => [entry.date, entry.title]));
  const day = 86400000;
  const iso = date => date.toISOString().slice(0, 10);
  const asDate = key => new Date(key + 'T00:00:00Z');
  const moscow = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' });
  const today = () => moscow.format(new Date());
  const formatter = options => new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', ...options });
  const short = formatter({ day: 'numeric', month: 'long' });
  const full = formatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const weekday = formatter({ weekday: 'long' });
  const month = formatter({ month: 'long' });
  const upper = s => s[0].toUpperCase() + s.slice(1);
  const min = '1901-01-01', max = '2099-12-31'; // Разница между стилями составляет 13 дней.
  const initial = new URLSearchParams(location.search).get('date');
  const valid = initial && /^\d{4}-\d\d-\d\d$/.test(initial) && !isNaN(asDate(initial)) &&
                iso(asDate(initial)) === initial && initial >= min && initial <= max;
  let selected = asDate(page.dataset.serverDay || (valid ? initial : today()));

  function render() {
    const key = iso(selected);
    const current = today();
    const year = selected.getUTCFullYear(), m = selected.getUTCMonth();
    const old = new Date(selected.getTime() - 13 * day);
    get('#kc-date').dateTime = key;
    get('#kc-number').textContent = selected.getUTCDate();
    get('#kc-name').textContent = short.formatToParts(selected).find(part => part.type === 'month').value;
    get('#kc-old').textContent = upper(weekday.format(selected)) + ' · ' + short.format(old) +
      (old.getUTCFullYear() === year ? '' : ' ' + old.getUTCFullYear()) + ' по старому стилю';
    const record = (entries.days || {})[key] || {};
    const label = [names.get(key), record.saint].filter(Boolean).join('. ');
    get('#kc-feast').textContent = label;
    get('#kc-feast').hidden = !label;
    get('#kc-fast').textContent = record.fast || '';
    get('#kc-fast').hidden = !record.fast;
    get('#kc-link').href = 'https://azbyka.ru/days/' + key;
    const upcoming = feasts.find(f => f.date > key && f.date <= max);
    nextDate.hidden = !upcoming;
    if (upcoming) {
      const dt = asDate(upcoming.date);
      nextDate.dataset.date = upcoming.date;
      get('#kc-coming-date').textContent = 'Далее · ' + short.format(dt) +
        (dt.getUTCFullYear() === year ? '' : ' ' + dt.getUTCFullYear());
      get('#kc-coming-name').textContent = upcoming.title;
    }
    const monthTitle = upper(month.format(selected)) + ' ' + year;
    if (get('#kc-month').textContent !== monthTitle) get('#kc-month').textContent = monthTitle;
    get('#kc-prev').disabled = m === 0 && year === 1901;
    get('#kc-next').disabled = m === 11 && year === 2099;
    const size = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    const fragment = document.createDocumentFragment();
    for (let i = 1; i <= size; i++) {
      const date = new Date(Date.UTC(year, m, i));
      const id = iso(date);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = i;
      button.dataset.date = id;
      button.tabIndex = id === key ? 0 : -1;
      if (i === 1) button.style.gridColumnStart = (date.getUTCDay() + 6) % 7 + 1;
      if (date.getUTCDay() === 0) button.classList.add('kc-sunday');
      if (id === current) button.setAttribute('aria-current', 'date');
      const detail = names.get(id) || (entries.days || {})[id]?.saint;
      if (detail) {
        button.classList.add('kc-noted');
        button.title = detail;
      }
      button.setAttribute('aria-label', [full.format(date), detail].filter(Boolean).join(', '));
      button.setAttribute('aria-pressed', id === key ? 'true' : 'false');
      fragment.append(button);
    }
    days.replaceChildren(fragment);
    get('.kc-spread').hidden = false;
  }

  function pick(date, focus) {
    if (iso(date) < min || iso(date) > max) return;
    if(page.dataset.serverDay&&iso(date)!==page.dataset.serverDay){
      const target=new URL(location.href)
      target.searchParams.set('date',iso(date))
      target.hash='kc-title'
      location.assign(target)
      return
    }
    selected = date;
    render();
    if (focus) days.querySelector('[aria-pressed="true"]').focus();
    try {
      const url = new URL(location.href);
      url.searchParams.set('date', iso(date));
      history.replaceState(history.state, '', url.href);
    } catch (_) { /* Автономный просмотр может не поддерживать смену URL. */ }
  }
  function changeMonth(step, focus) {
    const year = selected.getUTCFullYear(), m = selected.getUTCMonth() + step;
    const last = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    pick(new Date(Date.UTC(year, m, Math.min(last, selected.getUTCDate()))), focus);
  }
  get('#kc-prev').addEventListener('click', () => changeMonth(-1, false));
  get('#kc-next').addEventListener('click', () => changeMonth(1, false));
  get('#kc-today').addEventListener('click', () => {
    if(page.dataset.serverDay)location.assign('/calendar.html#kc-title')
    else pick(asDate(today()), true)
  });
  nextDate.addEventListener('click', () => pick(asDate(nextDate.dataset.date), true));
  days.addEventListener('click', event => {
    if (event.target.dataset.date) pick(asDate(event.target.dataset.date), true);
  });
  days.addEventListener('keydown', event => {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in steps) pick(new Date(selected.getTime() + steps[event.key] * day), true);
    else if (event.key === 'PageUp' || event.key === 'PageDown') changeMonth(event.key === 'PageUp' ? -1 : 1, true);
    else return;
    event.preventDefault();
  });
  if(page.dataset.serverDay){
    const opened=today()
    const tick=()=>{
      get('#msk').textContent=new Date().toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'})
      if(!valid&&opened!==today()){
        location.reload()
      }
    }
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
    tick()
    setInterval(tick,30000)
  }
  render();
})();

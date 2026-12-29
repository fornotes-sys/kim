const questionForm = document.querySelector('[data-q-form]');
questionForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = questionForm.querySelector('[type=submit]');
  if (button.disabled) return;
  const status = questionForm.querySelector('[data-q-status]');
  const fields = new URLSearchParams(new FormData(questionForm));
  button.disabled = true;
  status.hidden = false;
  status.textContent = 'Отправляем вопрос…';
  try {
    const response = await fetch(questionForm.action, {
      method: 'POST', body: fields, redirect: 'error', signal: AbortSignal.timeout(20000)
    });
    if (response.status === 201 && (await response.json()).received === true) {
      if (fields.toString() === new URLSearchParams(new FormData(questionForm)).toString()) questionForm.reset();
      status.textContent = 'Вопрос передан в приход. Ответ придёт на указанную почту.';
    } else if (response.status === 400) {
      status.textContent = 'Проверьте текст вопроса и адрес почты.';
    } else if (response.status === 429) {
      status.textContent = 'Попробуйте ещё раз через 15 минут.';
    } else throw Error();
  } catch {
    status.textContent = 'Не удалось подтвердить отправку. Текст остался в форме. Попробуйте позже или позвоните настоятелю.';
  } finally {
    button.disabled = false;
  }
});

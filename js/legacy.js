// Shared navigation and demo support chat on the React-backed pages.
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.site-nav');
menuButton?.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!expanded));
  menuButton.setAttribute('aria-label', expanded ? 'Открыть меню' : 'Закрыть меню');
  nav?.classList.toggle('is-open', !expanded);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Открыть меню');
    nav?.classList.remove('is-open');
    menuButton.focus();
  }
});

document.body.insertAdjacentHTML('beforeend', `<button class="chat-launch" type="button" aria-label="Открыть чат" aria-controls="chat-panel" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h7"/></svg></button><section class="chat-panel" id="chat-panel" role="dialog" aria-labelledby="chat-title" aria-hidden="true"><div class="chat-head"><div><strong id="chat-title">PACE · поддержка</strong><small>Демо чат магазина</small></div><button class="chat-close" type="button" aria-label="Закрыть чат">×</button></div><div class="chat-messages" aria-live="polite"><div class="chat-message">Привет! Подскажу по моделям, размерам и часам работы.</div></div><form class="chat-form"><label class="sr-only" for="chat-input">Ваше сообщение</label><input id="chat-input" placeholder="Напишите вопрос…" required maxlength="300"><button type="submit" aria-label="Отправить сообщение">↑</button></form></section>`);
const launch = document.querySelector('.chat-launch');
const panel = document.querySelector('.chat-panel');
const chatForm = document.querySelector('.chat-form');
const chatInput = chatForm.querySelector('input');
const messages = document.querySelector('.chat-messages');
const closeButton = panel.querySelector('.chat-close');
const addMessage = (message, who = '') => {
  const item = document.createElement('div');
  item.className = `chat-message ${who}`.trim();
  item.textContent = message;
  messages.append(item);
  messages.scrollTop = messages.scrollHeight;
};
const closeChat = () => {
  panel.classList.remove('is-open');
  panel.setAttribute('aria-hidden', 'true');
  launch.setAttribute('aria-expanded', 'false');
  launch.focus();
};
launch.addEventListener('click', () => {
  const open = !panel.classList.contains('is-open');
  panel.classList.toggle('is-open', open);
  panel.setAttribute('aria-hidden', String(!open));
  launch.setAttribute('aria-expanded', String(open));
  if (open) closeButton.focus();
});
closeButton.addEventListener('click', closeChat);
panel.addEventListener('keydown', event => { if (event.key === 'Escape') closeChat(); });
chatForm.addEventListener('submit', event => {
  event.preventDefault();
  const question = chatInput.value.trim();
  if (!question) return;
  addMessage(question, 'user');
  chatInput.value = '';
  const q = question.toLocaleLowerCase('ru');
  const answer = q.includes('размер') ? 'Размеры и наличие указаны в карточке модели. Можно оставить заявку — уточним детали по телефону.' : q.includes('время') || q.includes('работ') ? 'Магазин в макете работает с понедельника по субботу, с 10:00 до 20:00.' : q.includes('достав') ? 'Детали доставки можно указать в комментарии к заявке.' : 'Спасибо за вопрос! Это демонстрационный чат: оставь заявку, и на учебном макете появится подтверждение.';
  window.setTimeout(() => addMessage(answer), 350);
});

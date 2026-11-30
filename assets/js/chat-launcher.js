
document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('.tt-chat-launcher')) return;
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'tt-chat-launcher';
  launcher.setAttribute('aria-label', 'Написать инженеру ТЕРРАТЕРМ');
  launcher.innerHTML = '<span class="tt-chat-launcher__icon" aria-hidden="true">✉</span><span>Задать вопрос</span>';
  launcher.addEventListener('click', () => {
    if (window.jivo_api && typeof window.jivo_api.open === 'function') {
      window.jivo_api.open();
      return;
    }
    if (typeof window.openCallbackModalWithFile === 'function') {
      window.openCallbackModalWithFile('Вопрос через кнопку связи на сайте ТЕРРАТЕРМ. Прошу связаться со мной.');
      return;
    }
    window.location.href = '/contacts/index.html';
  });
  document.body.appendChild(launcher);
});

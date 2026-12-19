import { h, render } from 'vue';
import AccountStatusCard from '@/views/login/components/auth/AccountStatusCard.vue';
import './logout-confirm.css';

let promptOpen = false;

export function confirmLogout(logOut) {
  if (promptOpen) return Promise.resolve();
  promptOpen = true;

  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'account-logout-overlay';
    overlay.tabIndex = -1;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '退出登录确认');
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    let state = 'confirm';

    function close() {
      if (state === 'loading') return;
      render(null, overlay);
      overlay.removeEventListener('keydown', onKeydown);
      overlay.remove();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
      promptOpen = false;
      resolve();
    }

    function onKeydown(event) {
      if (event.key === 'Escape') close();
      if (event.key !== 'Tab' || state === 'loading') return;
      const buttons = [...overlay.querySelectorAll('button:not(:disabled)')];
      if (!buttons.length) return;
      const current = buttons.indexOf(document.activeElement);
      const next = event.shiftKey ? (current <= 0 ? buttons.length - 1 : current - 1)
        : (current >= buttons.length - 1 ? 0 : current + 1);
      event.preventDefault();
      buttons[next].focus();
    }

    async function submit() {
      state = 'loading';
      draw();
      try {
        await logOut();
        state = 'done';
        close();
        location.href = '/index';
      } catch {
        state = 'error';
        draw();
        overlay.querySelector('button')?.focus();
      }
    }

    function draw() {
      const title = state === 'loading' ? '正在退出登录' : state === 'error' ? '退出登录失败' : '退出登录';
      const description = state === 'loading' ? '正在安全结束当前会话，请稍候…'
        : state === 'error' ? '暂时无法退出，请重试。'
          : '退出后将返回登录页，当前未保存的操作可能不会保留。';
      render(h(AccountStatusCard, {
        title,
        description,
        busy: state === 'loading',
        onDismiss: close,
      }, {
        default: () => state === 'loading' ? [] : [
          h('button', { type: 'button', onClick: close }, state === 'error' ? '关闭' : '继续使用'),
          h('button', { type: 'button', onClick: submit }, state === 'error' ? '重试' : '退出登录'),
        ],
      }), overlay);
    }

    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    overlay.addEventListener('keydown', onKeydown);
    draw();
    overlay.querySelector('button')?.focus();
  });
}

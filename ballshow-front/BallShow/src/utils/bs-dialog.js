import { h, render } from 'vue';
import BsDialog from '@/components/dialog/BsDialog.vue';

function createDialog(message, options = {}) {
  return new Promise((resolve, reject) => {
    const mount = document.createElement('div');
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.appendChild(mount);
    document.body.style.overflow = 'hidden';
    let closed = false;

    function close(confirmed, result) {
      if (closed) return;
      closed = true;
      render(null, mount);
      mount.remove();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
      if (confirmed) resolve(result);
      else reject('cancel');
    }

    render(h(BsDialog, {
      ...options,
      message: String(message),
      onConfirm: result => close(true, result),
      onCancel: () => close(false),
    }), mount);
  });
}

export function bsConfirm(message, options = {}) {
  return createDialog(message, { showCancel: true, ...options });
}

export function bsAlert(message, options = {}) {
  return createDialog(message, { showCancel: false, confirmButtonText: '知道了', ...options });
}

export function bsPrompt(message, options = {}) {
  return createDialog(message, { showCancel: true, showInput: true, ...options });
}

export function createElMessageBoxProxy() {
  function dialogOptions(title, options) {
    return typeof title === 'string' ? { title, ...options } : { ...title };
  }
  return {
    confirm(message, title, options = {}) {
      return bsConfirm(message, dialogOptions(title, options));
    },
    alert(message, title, options = {}) {
      return bsAlert(message, dialogOptions(title, options));
    },
    prompt(message, title, options = {}) {
      return bsPrompt(message, dialogOptions(title, options));
    },
  };
}

import { createIcon } from './icons.js';
import { h } from './utils.js';

/**
 * Modal confirmation built on the native <dialog> element.
 * Resolves true when the primary action is confirmed.
 */
export function confirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  icon = 'alert',
  onConfirm,
}) {
  return new Promise((resolve) => {
    const dialog = h(
      'dialog',
      {
        class: 'dialog dialog--confirm',
        'aria-labelledby': 'confirm-title',
        'aria-describedby': 'confirm-message',
      },
      h(
        'div',
        { class: 'dialog__header' },
        h(
          'span',
          { class: 'dialog__icon', dataset: { tone }, 'aria-hidden': 'true' },
          createIcon(icon, 'icon'),
        ),
        h(
          'div',
          { class: 'dialog__heading' },
          h('h2', { class: 'dialog__title', id: 'confirm-title' }, title),
          h('p', { class: 'dialog__description', id: 'confirm-message' }, message),
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'icon-btn dialog__close',
            'aria-label': 'Close dialog',
            onclick: () => dialog.close('cancel'),
          },
          createIcon('close', 'icon'),
        ),
      ),
      h(
        'div',
        { class: 'dialog__footer' },
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn--secondary',
            autofocus: true,
            onclick: () => dialog.close('cancel'),
          },
          cancelLabel,
        ),
        h(
          'button',
          {
            type: 'button',
            class: `btn ${tone === 'danger' ? 'btn--danger' : 'btn--primary'}`,
            onclick: async () => {
              try {
                await onConfirm?.();
                dialog.close('confirm');
              } catch (error) {
                console.error('Confirmed action failed:', error);
                dialog.close('cancel');
              }
            },
          },
          confirmLabel,
        ),
      ),
    );

    let settled = false;
    const finish = (confirmed) => {
      if (settled) return;
      settled = true;
      resolve(confirmed);
      dialog.remove();
    };

    dialog.addEventListener('close', () => finish(dialog.returnValue === 'confirm'));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close('cancel');
    });

    document.body.append(dialog);
    dialog.showModal();
  });
}

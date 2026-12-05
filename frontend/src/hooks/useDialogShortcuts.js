import { useEffect, useRef } from 'react';

export function useDialogShortcuts(onClose) {
  const dialogRef = useRef(null);
  // A função de fechar muda a cada render; o ouvinte de teclado lê sempre a mais recente sem ser recriado.
  const fecharRef = useRef(onClose);
  useEffect(() => { fecharRef.current = onClose; });

  useEffect(() => {
    const previousFocus = document.activeElement;
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) {
      const inicial = dialog.querySelector('[data-initial-focus]') ||
        dialog.querySelector('input:not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled)');
      inicial?.focus();
    }
    return () => { if (previousFocus?.isConnected) previousFocus.focus(); };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.isComposing) return;
      const dialogs = document.querySelectorAll('.dialog-surface');
      if (dialogs[dialogs.length - 1] !== dialogRef.current) return;
      if (event.key === 'Tab') {
        const controls = [...dialogRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]')].filter(el => el.getClientRects().length);
        const target = event.shiftKey ? controls.at(-1) : controls[0];
        const edge = event.shiftKey ? controls[0] : controls.at(-1);
        if (target && (document.activeElement === edge || !dialogRef.current.contains(document.activeElement))) {
          event.preventDefault();
          target.focus();
        }
        return;
      }
      if (event.key !== 'Escape') return;
      // Esc dentro de um menu aberto fecha só o menu (o próprio Menu trata a tecla).
      if (event.target.closest?.('[role="menu"]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      fecharRef.current();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, []);

  return dialogRef;
}

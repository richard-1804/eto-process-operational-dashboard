// Aparência (claro / escuro / automático), escolhida na janela de Configurações.
import { $ } from './utils.js';
import { openDialog } from './dialogs.js';

const CHAVE = 'eto_theme';

function modoSalvo() {
  try {
    const t = localStorage.getItem(CHAVE);
    return t === 'dark' || t === 'light' ? t : 'auto';
  } catch {
    return 'auto';
  }
}

function aplicar(modo) {
  const raiz = document.documentElement;
  try {
    if (modo === 'auto') {
      raiz.removeAttribute('data-theme');
      localStorage.removeItem(CHAVE);
    } else {
      raiz.setAttribute('data-theme', modo);
      localStorage.setItem(CHAVE, modo);
    }
  } catch {
    /* sem localStorage: vale só nesta visita */
  }
}

export function initTheme() {
  const opcoes = document.querySelectorAll('input[name="tema"]');
  $('btnConfig').addEventListener('click', () => {
    const atual = modoSalvo();
    opcoes.forEach((o) => (o.checked = o.value === atual));
    openDialog('dlgConfig');
  });
  opcoes.forEach((o) => o.addEventListener('change', () => aplicar(o.value)));
}

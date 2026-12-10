// Modo claro / escuro. Sem escolha salva, segue o tema do sistema.
import { $ } from './utils.js';

const CHAVE = 'eto_theme';
const sistemaEscuro = window.matchMedia('(prefers-color-scheme: dark)');

function temaAtual() {
  return document.documentElement.getAttribute('data-theme') || (sistemaEscuro.matches ? 'dark' : 'light');
}

export function initTheme() {
  const botao = $('btnTema');
  const refletir = () => botao.setAttribute('aria-pressed', String(temaAtual() === 'dark'));
  refletir();

  botao.addEventListener('click', () => {
    const novo = temaAtual() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', novo);
    try {
      localStorage.setItem(CHAVE, novo);
    } catch {
      /* sem localStorage: vale só nesta visita */
    }
    refletir();
  });

  sistemaEscuro.addEventListener('change', refletir);
}

// Diálogos nativos (<dialog>): foco preso, Esc fecha e leitores de tela entendem sozinhos.
// Também substituem o confirm() e o prompt() do navegador.
import { $ } from './utils.js';

export function openDialog(id) {
  const d = $(id);
  if (!d.open) d.showModal();
  return d;
}

export function closeDialog(id) {
  const d = $(id);
  if (d.open) d.close();
}

function esperarFechar(dialog) {
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true });
  });
}

// confirmar('Excluir este card?', { ok: 'Excluir', perigo: true }) -> true | false
export async function confirmar(texto, { titulo = 'Confirmar', ok = 'Confirmar', perigo = false } = {}) {
  $('confirmTitulo').textContent = titulo;
  $('confirmTexto').textContent = texto;
  const botao = $('confirmOk');
  botao.textContent = ok;
  botao.classList.toggle('btn--danger', perigo);
  botao.classList.toggle('btn--primary', !perigo);
  const dialog = $('dlgConfirm');
  dialog.returnValue = '';
  dialog.showModal();
  return (await esperarFechar(dialog)) === 'ok';
}

// perguntar('Status separados por vírgula:', valorAtual) -> texto | null (cancelado)
export async function perguntar(rotulo, valor = '', { titulo = 'Editar' } = {}) {
  $('promptTitulo').textContent = titulo;
  $('promptLabel').textContent = rotulo;
  $('promptInput').value = valor;
  const dialog = $('dlgPrompt');
  dialog.returnValue = '';
  dialog.showModal();
  const retorno = await esperarFechar(dialog);
  return retorno === 'ok' ? $('promptInput').value : null;
}

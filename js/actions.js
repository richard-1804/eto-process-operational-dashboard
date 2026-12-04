// Executa uma chamada à API, aplica o estado devolvido e redesenha a tela.
import { applyState, ui } from './state.js';
import { renderAll } from './render.js';
import { toast } from './utils.js';

export async function run(promessa, mensagemOk) {
  ui.pendentes++;
  try {
    const resposta = await promessa;
    applyState(resposta.state ?? resposta);
    ui.pendentes--;
    ui.versao++;
    renderAll();
    if (mensagemOk) toast(mensagemOk);
    return resposta;
  } catch (erro) {
    ui.pendentes--;
    ui.versao++;
    toast(erro.message || 'Erro ao falar com o servidor.');
    renderAll(); // devolve os controles ao valor real (ex.: o status de um card)
    return null;
  }
}

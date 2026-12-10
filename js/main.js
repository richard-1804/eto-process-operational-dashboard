// Ponto de entrada: liga os eventos e inicia a tela.
import { S, ui, applyState } from './state.js';
import { api } from './api.js';
import { POLL_MS } from './config.js';
import { $, toast } from './utils.js';
import { renderAll } from './render.js';
import { filtered, syncFiltersFromTurno, clearFilters } from './filters.js';
import { openDialog, closeDialog, confirmar, perguntar } from './dialogs.js';
import { run } from './actions.js';
import { initTheme } from './theme.js';
import {
  newCard, editCard, saveCard, quickStatus, dupCard, delCard,
  anexarArquivo, removerAnexo, enviarAnexos, onCardStatusChange,
} from './cards.js';
import {
  openTurno, saveTurno, aplicarTurnoAuto, salvarRelatorio, puxarRelatorioPorData, abrirCopiar, copiarParaData,
} from './turno.js';
import { openGeral, addAba, delAba, addRowGeral, saveGeral } from './geral.js';
import { exportarExcel } from './export.js';

// ---------- aviso de conexão ----------
function banner(texto, { erro = false, tentar = false } = {}) {
  const el = $('banner');
  el.hidden = false;
  el.classList.toggle('banner--erro', erro);
  el.setAttribute('role', erro ? 'alert' : 'status');
  $('bannerTexto').textContent = texto;
  $('btnRetry').hidden = !tentar;
}
const esconderBanner = () => ($('banner').hidden = true);

// ---------- carga inicial e atualização automática ----------
let iniciado = false;

async function carregar() {
  banner('Conectando ao servidor… na primeira vez pode levar cerca de 1 minuto.');
  try {
    applyState(await api.state());
  } catch (erro) {
    banner(`${erro.message} Verifique a conexão e tente novamente.`, { erro: true, tentar: true });
    return false;
  }
  esconderBanner();
  return true;
}

async function iniciar() {
  if (!(await carregar())) return;
  syncFiltersFromTurno();
  renderAll();
  try {
    await aplicarTurnoAuto(false);
  } catch {
    /* a próxima checagem tenta de novo */
  }
  renderAll();
  if (!iniciado) {
    iniciado = true;
    setInterval(atualizar, POLL_MS);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) atualizar();
    });
  }
}

// Confere se outra pessoa alterou algo e se o turno virou. Não interrompe quem está editando.
async function atualizar() {
  if (document.hidden || document.querySelector('dialog[open]')) return;
  if (document.activeElement?.closest?.('.card__actions')) return;
  if (ui.pendentes) return;
  const versao = ui.versao;
  try {
    const novo = await api.state();
    if (versao !== ui.versao || ui.pendentes) return; // houve alteração nossa enquanto buscava
    if (!$('banner').hidden) esconderBanner();
    if (applyState(novo)) renderAll();
    await aplicarTurnoAuto(false);
  } catch {
    banner('Sem conexão com o servidor. As alterações podem não ser salvas.', { erro: true });
  }
}

// ---------- ações dos botões ----------
async function restaurarBranco() {
  const a1 = S.areas[0]?.label ?? 'Vulcanização';
  const a2 = (S.areas[1] ?? S.areas[0])?.label ?? 'Construção';
  const ok = await confirmar(
    `Restaurar com 2 cards em branco em ${a1} e 2 em branco em ${a2}? Isso apaga os cards atuais.`,
    { titulo: 'Restaurar cards', ok: 'Restaurar', perigo: true },
  );
  if (!ok) return;
  await run(
    api.resetCards(`Restauração: 2 cards em branco em ${a1} + 2 em branco em ${a2}.`),
    'Restaurado: 2 + 2 cards em branco',
  );
}

async function excluirHistorico() {
  const ok = await confirmar('Excluir todo o histórico do turno? Os cards serão mantidos.', {
    titulo: 'Excluir histórico',
    ok: 'Excluir',
    perigo: true,
  });
  if (ok) await run(api.clearHistory(), 'Histórico excluído');
}

async function editarStatus() {
  const texto = await perguntar('Status separados por vírgula:', S.statuses.join(', '), {
    titulo: 'Editar lista de status',
  });
  if (texto === null) return;
  const lista = [...new Set(texto.split(',').map((s) => s.trim()).filter(Boolean))];
  if (!lista.length) {
    toast('A lista ficou vazia — nada foi alterado.');
    return;
  }
  await run(api.saveStatuses(lista), 'Lista de status atualizada');
}

async function botaoAgora() {
  try {
    await aplicarTurnoAuto(true);
  } catch (erro) {
    toast(erro.message);
    return;
  }
  syncFiltersFromTurno();
  $('fTurno').value = '';
  $('fBusca').value = '';
  $('fStatus').value = '';
  renderAll();
  toast('Filtros no turno atual (auto)');
}

// ---------- eventos ----------
function ligarEventos() {
  initTheme();

  // filtros
  $('filtros').addEventListener('submit', (e) => e.preventDefault());
  ['fBusca', 'fStatus', 'fData', 'fTurno', 'fTurma', 'fSemana', 'fAno'].forEach((id) =>
    $(id).addEventListener('input', renderAll),
  );
  $('fData').addEventListener('change', puxarRelatorioPorData);

  // botões da barra
  $('btnAgora').addEventListener('click', botaoAgora);
  $('btnLimpar').addEventListener('click', () => {
    clearFilters();
    renderAll();
  });
  $('btnTurno').addEventListener('click', openTurno);
  $('btnSalvarRel').addEventListener('click', salvarRelatorio);
  $('btnExcel').addEventListener('click', exportarExcel);
  $('btnPrint').addEventListener('click', () => window.print());
  $('btnEditStatus').addEventListener('click', editarStatus);
  $('btnNewVulc').addEventListener('click', () => newCard(S.areas[0].id));
  $('btnNewConst').addEventListener('click', () => newCard((S.areas[1] ?? S.areas[0]).id));
  $('btnCopiarData').addEventListener('click', abrirCopiar);
  $('btnRestaurar').addEventListener('click', restaurarBranco);
  $('btnGeral').addEventListener('click', openGeral);
  $('btnExcluirHist').addEventListener('click', excluirHistorico);
  $('btnRetry').addEventListener('click', iniciar);

  // formulários (os diálogos só fecham se o servidor aceitou)
  $('formTurno').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await saveTurno()) closeDialog('dlgTurno');
  });
  $('formCard').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await saveCard()) closeDialog('dlgCard');
  });
  $('formCopiar').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await copiarParaData()) closeDialog('dlgCopiar');
  });
  $('formGeral').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await saveGeral()) closeDialog('dlgGeral');
  });
  $('cStatus').addEventListener('change', onCardStatusChange);
  $('btnAddAba').addEventListener('click', addAba);
  $('btnAddRow').addEventListener('click', addRowGeral);
  $('fileAnex').addEventListener('change', (e) => enviarAnexos(e.target));

  // abas (padrão ARIA: setas, Home e End)
  $('tabs').addEventListener('click', (e) => {
    const aba = e.target.closest('[data-tab]');
    if (!aba) return;
    ui.tab = aba.dataset.tab;
    renderAll();
  });
  $('tabs').addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const abas = [...$('tabs').querySelectorAll('[role="tab"]')];
    const i = abas.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const n =
      e.key === 'Home' ? 0 : e.key === 'End' ? abas.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + abas.length) % abas.length;
    const id = abas[n].id;
    ui.tab = abas[n].dataset.tab;
    renderAll();
    $(id)?.focus();
  });

  // botões dentro dos cards e dos diálogos (delegação: funciona mesmo depois de redesenhar)
  document.addEventListener('click', (e) => {
    const fechar = e.target.closest('[data-close]');
    if (fechar) {
      fechar.closest('dialog')?.close();
      return;
    }
    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'SELECT') return;
    const id = Number(el.dataset.id);
    switch (el.dataset.action) {
      case 'new-card': return newCard(el.dataset.area);
      case 'edit': return editCard(id);
      case 'dup': return dupCard(id);
      case 'del': return delCard(id);
      case 'anexar': return anexarArquivo(id);
      case 'del-anexo': return removerAnexo(id);
      case 'del-aba': return delAba(el.dataset.slug);
    }
  });
  document.addEventListener('change', (e) => {
    const sel = e.target.closest('select[data-action="quick-status"]');
    if (sel) quickStatus(Number(sel.dataset.id), sel.value);
  });
}

ligarEventos();
iniciar();

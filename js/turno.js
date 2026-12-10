// Turno vigente, virada automática e relatórios salvos.
import { S } from './state.js';
import { api } from './api.js';
import { $, brDate, fmtDate, weekOf, turnoAutomatico, toast } from './utils.js';
import { applyState } from './state.js';
import { renderAll } from './render.js';
import { syncFiltersFromTurno } from './filters.js';
import { openDialog, closeDialog, confirmar } from './dialogs.js';
import { run } from './actions.js';

export function openTurno() {
  const t = S.turno;
  $('tData').value = t.data || '';
  $('tTurno').value = t.turno || '1';
  $('tTurma').value = t.turma || 'A';
  $('tSemana').value = t.semana || '';
  $('tAno').value = t.ano || '';
  $('tInspVulc').value = t.inspVulc || '';
  $('tInspConst').value = t.inspConst || '';
  $('tPass').value = t.pass || '';
  $('tObs').value = t.obs || '';
  $('tAuto').checked = t.auto !== false;
  openDialog('dlgTurno');
}

export async function saveTurno() {
  const dados = {
    data: $('tData').value,
    turno: $('tTurno').value,
    turma: $('tTurma').value,
    semana: $('tSemana').value,
    ano: $('tAno').value,
    inspVulc: $('tInspVulc').value.trim(),
    inspConst: $('tInspConst').value.trim(),
    pass: $('tPass').value.trim(),
    obs: $('tObs').value.trim(),
    auto: $('tAuto').checked,
  };
  dados.log = `Turno editado: ${brDate(dados.data)} ${dados.turno}º Turma ${dados.turma}.`;
  const resposta = await run(api.saveShift(dados), 'Turno salvo');
  if (resposta) {
    syncFiltersFromTurno();
    renderAll();
  }
  return Boolean(resposta);
}

// Confere se o turno mudou (07:15 / 15:15 / 23:15) e, se sim, pede ao servidor para virar.
// O servidor garante que só um usuário consegue virar o turno, mesmo com várias telas abertas.
export async function aplicarTurnoAuto(force = false) {
  if (!S.turno.auto && !force) return false;
  const { turno, dataReferencia } = turnoAutomatico(new Date());
  const data = fmtDate(dataReferencia);
  const mudou = S.turno.turno !== turno || S.turno.data !== data;
  if (!mudou && !(force && !S.turno.auto)) return false;

  const resposta = await api.advanceShift({
    data,
    turno,
    semana: String(weekOf(dataReferencia)),
    ano: String(dataReferencia.getFullYear()),
    force,
  });
  applyState(resposta.state);
  if (resposta.changed) {
    // o turno anterior foi arquivado por data; limpa data/turno/turma para o trabalho continuativo continuar à vista
    ['fData', 'fTurno', 'fTurma'].forEach((id) => ($(id).value = ''));
    const agora = new Date();
    const hora = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
    toast(`Virou para o ${turno}º turno às ${hora} — nada foi perdido`);
  }
  renderAll();
  return resposta.changed;
}

export async function salvarRelatorio() {
  if (!S.turno.data) {
    toast('Defina a data do turno antes de salvar.');
    return;
  }
  const resposta = await run(api.saveReport());
  if (resposta) {
    const r = resposta.report;
    toast(`Relatório salvo: ${brDate(r.data)} ${r.turno}º Turma ${r.turma}`);
  }
}

// Ao escolher uma data com relatório salvo, oferece carregá-lo.
// ATENÇÃO: o turno é compartilhado; carregar um relatório troca o que todos estão vendo
// (o turno atual é arquivado antes), por isso pedimos confirmação.
export async function puxarRelatorioPorData() {
  const data = $('fData').value;
  if (!data || data === S.turno.data) return;

  let salvos;
  try {
    salvos = await api.listReports(data);
  } catch (erro) {
    toast(erro.message);
    return;
  }
  if (!salvos.length) {
    toast('Nenhum relatório salvo em ' + brDate(data));
    return;
  }

  const ok = await confirmar(
    `Há relatório salvo em ${brDate(data)}. Carregá-lo substitui o turno atual para todos os usuários (o turno atual é arquivado antes). Carregar?`,
    { titulo: 'Carregar relatório salvo', ok: 'Carregar' },
  );
  if (!ok) return;

  try {
    const resposta = await api.restoreReport({
      data,
      turno: $('fTurno').value || undefined,
      turma: $('fTurma').value || undefined,
    });
    applyState(resposta.state);
    syncFiltersFromTurno();
    $('fData').value = resposta.report.data || data;
    renderAll();
    toast(`Relatório recuperado: ${brDate(resposta.report.data)} ${resposta.report.turno}º Turma ${resposta.report.turma}`);
  } catch (erro) {
    toast(erro.message);
  }
}

// ---------- Copiar cards preenchidos para outra data ----------
const preenchido = (c) => [c.cr, c.cav, c.med].some((v) => (v || '').trim());

function diaSeguinte(iso) {
  const base = iso ? new Date(iso + 'T12:00') : new Date();
  base.setDate(base.getDate() + 1);
  return fmtDate(base);
}

export function abrirCopiar() {
  const total = S.cards.filter(preenchido).length;
  if (!total) {
    toast('Nenhum card preenchido para copiar');
    return;
  }
  $('copiarInfo').textContent = `${total} card(s) preenchido(s) (com CR, cavidade ou medida) serão copiados. Se já houver relatório no destino, os cards são acrescentados a ele.`;
  $('cpData').value = diaSeguinte(S.turno.data);
  $('cpTurno').value = S.turno.turno || '1';
  $('cpTurma').value = S.turno.turma || 'A';
  $('cpAbrir').checked = true;
  openDialog('dlgCopiar');
}

// devolve true se copiou (para o formulário poder fechar)
export async function copiarParaData() {
  const dados = {
    data: $('cpData').value,
    turno: $('cpTurno').value,
    turma: $('cpTurma').value,
    open: $('cpAbrir').checked,
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dados.data)) {
    toast('Data inválida. Escolha a data de destino.');
    return false;
  }
  const resposta = await run(api.copyCards(dados));
  if (!resposta) return false;
  const destino = `${brDate(dados.data)} ${dados.turno}º Turma ${dados.turma}`;
  if (resposta.opened) {
    syncFiltersFromTurno();
    toast(`Copiados ${resposta.copied} cards. Destino aberto: ${destino}`);
  } else {
    toast(`Cards copiados para ${destino}`);
  }
  return true;
}

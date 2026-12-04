// Cards de CR: criar, editar, status rápido, duplicar, excluir e anexos.
import { S, ui, areaLabel } from './state.js';
import { api } from './api.js';
import { $, toast } from './utils.js';
import { openDialog, confirmar } from './dialogs.js';
import { run } from './actions.js';
import { SIT_AUTO, ACAO_AUTO } from './constants.js';
import { MAX_ANEXO_BYTES } from './config.js';

const tituloCard = (c) => `${c.cr || '(sem CR)'} ${c.cav || ''}`.trim();

// garante que o <select> tenha a opção (status antigo que saiu da lista, por exemplo)
function garantirOpcao(select, valor) {
  if (valor && ![...select.options].some((o) => o.value === valor)) {
    select.add(new Option(valor, valor));
  }
}

export function newCard(area) {
  ui.editingId = null;
  $('cardTitle').textContent = 'Novo CR — ' + areaLabel(area);
  $('cArea').value = area;
  $('cStatus').value = S.statuses.includes('Em andamento') ? 'Em andamento' : S.statuses[0];
  ['cCR', 'cCav', 'cMed', 'cSit', 'cAcao', 'cResp', 'cCrit'].forEach((i) => ($(i).value = ''));
  $('cTurma').value = S.turno.turma || 'A';
  openDialog('dlgCard');
}

export function editCard(id) {
  const c = S.cards.find((x) => x.id === id);
  if (!c) return;
  ui.editingId = id;
  $('cardTitle').textContent = 'Editar CR';
  garantirOpcao($('cStatus'), c.status);
  $('cArea').value = c.area;
  $('cStatus').value = c.status;
  $('cCR').value = c.cr || '';
  $('cCav').value = c.cav || '';
  $('cMed').value = c.med || '';
  $('cTurma').value = c.turma || 'A';
  $('cSit').value = c.sit || '';
  $('cAcao').value = c.acao || '';
  $('cResp').value = c.resp || '';
  $('cCrit').value = c.crit || '';
  openDialog('dlgCard');
}

// Ao trocar o status no formulário, preenche situação e ação se estiverem vazias
export function onCardStatusChange(e) {
  const v = e.target.value;
  if (SIT_AUTO[v] && !$('cSit').value.trim()) $('cSit').value = SIT_AUTO[v];
  if (ACAO_AUTO[v] && !$('cAcao').value.trim()) $('cAcao').value = ACAO_AUTO[v];
}

// devolve true se salvou (para o formulário poder fechar)
export async function saveCard() {
  const area = $('cArea').value;
  const status = $('cStatus').value;
  const d = {
    area,
    status,
    cr: $('cCR').value.trim(),
    cav: $('cCav').value.trim(),
    med: $('cMed').value.trim(),
    turma: $('cTurma').value,
    sit: $('cSit').value.trim(),
    acao: $('cAcao').value.trim(),
    resp: $('cResp').value.trim(),
    crit: $('cCrit').value.trim(),
  };
  if (!d.sit && SIT_AUTO[status]) d.sit = SIT_AUTO[status];
  if (!d.acao && ACAO_AUTO[status]) d.acao = ACAO_AUTO[status];

  const resposta = ui.editingId
    ? await run(
        api.updateCard(ui.editingId, { ...d, log: `Editado ${d.cr || ''} ${d.cav || ''} (${status}).` }),
        'CR salvo',
      )
    : await run(
        api.createCard({
          ...d,
          log: `Criado ${d.cr || '(sem CR)'} ${d.cav || ''} em ${areaLabel(area)} (${status}).`,
        }),
        'CR salvo',
      );
  return Boolean(resposta);
}

// Troca de status direto no card: atualiza situação e ação automaticamente
export async function quickStatus(id, val) {
  const c = S.cards.find((x) => x.id === id);
  if (!c) return;
  let sit = c.sit;
  let acao = c.acao;
  if (SIT_AUTO[val] && (!c.sit || Object.values(SIT_AUTO).includes(c.sit))) sit = SIT_AUTO[val];
  if (ACAO_AUTO[val] && (!c.acao || c.acao === '—' || Object.values(ACAO_AUTO).includes(c.acao))) {
    acao = ACAO_AUTO[val];
  }
  await run(
    api.updateCard(id, {
      status: val,
      sit,
      acao,
      log: `${tituloCard(c)}: status → ${val}. Situação atualizada e ação gerada.`,
    }),
    'Status atualizado • situação e ação geradas',
  );
}

export async function dupCard(id) {
  const c = S.cards.find((x) => x.id === id);
  if (!c) return;
  await run(api.duplicateCard(id, `Duplicado ${tituloCard(c)}.`), 'Card duplicado');
}

export async function delCard(id) {
  const c = S.cards.find((x) => x.id === id);
  if (!c) return;
  const ok = await confirmar(`Excluir o card ${tituloCard(c)}?`, { titulo: 'Excluir card', ok: 'Excluir', perigo: true });
  if (ok) await run(api.deleteCard(id), 'Card excluído');
}

// ---------- anexos ----------
export function anexarArquivo(id) {
  ui.anexoTarget = id;
  $('fileAnex').click();
}

export async function removerAnexo(id) {
  await run(api.deleteAttachment(id), 'Anexo removido');
}

function lerBase64(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).split(',')[1] || '');
    leitor.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    leitor.readAsDataURL(arquivo);
  });
}

export async function enviarAnexos(input) {
  const id = ui.anexoTarget;
  const arquivos = [...input.files].slice(0, 5);
  input.value = '';
  if (!id || !arquivos.length) return;

  let enviados = 0;
  for (const f of arquivos) {
    if (f.size > MAX_ANEXO_BYTES) {
      toast(`"${f.name}" passa de 4 MB e não foi anexado.`);
      continue;
    }
    try {
      const data = await lerBase64(f);
      if (await run(api.addAttachment(id, { name: f.name, mime: f.type || undefined, data }))) enviados++;
    } catch (erro) {
      toast(erro.message);
    }
  }
  if (enviados) toast(`${enviados} arquivo(s) anexado(s)`);
}

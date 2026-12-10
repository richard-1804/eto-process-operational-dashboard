// "Editar Geral + Abas": renomear abas, criar/excluir abas e editar todos os cards numa tabela.
import { S } from './state.js';
import { api } from './api.js';
import { $, esc, toast } from './utils.js';
import { openDialog, confirmar } from './dialogs.js';
import { run } from './actions.js';
import { SIT_AUTO, ACAO_AUTO } from './constants.js';

const TURMAS = ['A', 'B', 'C', 'D'];
const CAMPOS = ['cr', 'cav', 'med', 'sit', 'acao', 'resp', 'crit'];

// linhas em edição (cards existentes têm id; novos têm tmp)
let linhas = [];
let proximoTmp = 1;

export function openGeral() {
  linhas = S.cards.map((c) => ({ ...c, del: false }));
  desenharAbas();
  desenharTabela();
  openDialog('dlgGeral');
}

// ---------- abas ----------
function desenharAbas() {
  $('abasList').innerHTML = S.areas
    .map((a) => {
      const podeExcluir = S.areas.length > 1;
      const qtd = linhas.filter((l) => l.area === a.id && !l.del).length;
      return `<li>
        <label class="field"><span>Nome da aba</span><input type="text" data-aba="${esc(a.id)}" value="${esc(a.label)}" maxlength="80"></label>
        <span class="hint">${qtd} cards</span>
        ${!podeExcluir ? '' : `<button type="button" class="mini c-red" data-action="del-aba" data-slug="${esc(a.id)}">Excluir aba<span class="sr-only"> ${esc(a.label)}</span></button>`}
      </li>`;
    })
    .join('');
}

export async function addAba() {
  const campo = $('newAbaName');
  const nome = campo.value.trim();
  if (!nome) {
    toast('Digite o nome da nova aba');
    campo.focus();
    return;
  }
  lerLinhas(); // guarda o que já foi digitado na tabela antes de redesenhar
  if (await run(api.createArea(nome), 'Nova aba criada: ' + nome)) {
    campo.value = '';
    desenharAbas();
    desenharTabela();
  }
}

export async function delAba(slug) {
  const label = S.areas.find((a) => a.id === slug)?.label ?? slug;
  const resto = S.areas.find((a) => a.id !== slug);
  if (!resto) {
    toast('Mantenha ao menos 1 área');
    return;
  }
  const ok = await confirmar(`Excluir a aba "${label}"? Os cards dela serão movidos para "${resto.label}".`, {
    titulo: 'Excluir aba',
    ok: 'Excluir',
    perigo: true,
  });
  if (!ok) return;
  lerLinhas();
  if (await run(api.deleteArea(slug), 'Aba excluída')) {
    const destino = S.areas[0]?.id;
    linhas.forEach((l) => {
      if (l.area === slug) l.area = destino;
    });
    desenharAbas();
    desenharTabela();
  }
}

// ---------- tabela ----------
function opcoesStatus(atual) {
  const lista = S.statuses.includes(atual) || !atual ? S.statuses : [atual, ...S.statuses];
  return lista.map((s) => `<option ${s === atual ? 'selected' : ''}>${esc(s)}</option>`).join('');
}

function desenharTabela() {
  const corpo = $('geralBody');
  if (!linhas.length) {
    corpo.innerHTML = '<tr><td colspan="11" class="empty">Sem cards. Use “Adicionar card”.</td></tr>';
    return;
  }
  corpo.innerHTML = linhas
    .map((l, i) => {
      const chave = l.id ?? `new-${l.tmp}`;
      const n = i + 1;
      const rotulo = (campo) => `aria-label="${campo}, linha ${n}"`;
      const inp = (f, nome) =>
        `<td><input type="text" data-f="${f}" value="${esc(l[f] || '')}" ${rotulo(nome)}></td>`;
      const area = S.areas
        .map((a) => `<option value="${esc(a.id)}" ${a.id === l.area ? 'selected' : ''}>${esc(a.label)}</option>`)
        .join('');
      const turma = TURMAS.map((t) => `<option ${t === (l.turma || 'A') ? 'selected' : ''}>${t}</option>`).join('');
      return `<tr data-key="${chave}">
        <td><select data-f="area" ${rotulo('Área')}>${area}</select></td>
        ${inp('cr', 'CR')}${inp('cav', 'Cavidade')}${inp('med', 'Medida')}
        <td><select data-f="status" ${rotulo('Status')}>${opcoesStatus(l.status)}</select></td>
        <td><select data-f="turma" ${rotulo('Turma')}>${turma}</select></td>
        <td><textarea rows="2" data-f="sit" ${rotulo('Situação')}>${esc(l.sit || '')}</textarea></td>
        <td><textarea rows="2" data-f="acao" ${rotulo('Ação')}>${esc(l.acao || '')}</textarea></td>
        ${inp('resp', 'Responsável')}${inp('crit', 'Crítico')}
        <td><input type="checkbox" data-f="del" ${l.del ? 'checked' : ''} ${rotulo('Excluir')}></td>
      </tr>`;
    })
    .join('');
}

// copia o que está digitado na tabela de volta para "linhas"
function lerLinhas() {
  document.querySelectorAll('#geralBody tr[data-key]').forEach((tr) => {
    const chave = tr.dataset.key;
    const l = linhas.find((x) => String(x.id ?? `new-${x.tmp}`) === chave);
    if (!l) return;
    const val = (f) => {
      const el = tr.querySelector(`[data-f="${f}"]`);
      return el ? (el.type === 'checkbox' ? el.checked : el.value) : '';
    };
    l.area = val('area');
    l.status = val('status');
    l.turma = val('turma');
    l.del = val('del');
    CAMPOS.forEach((f) => (l[f] = val(f)));
  });
}

export function addRowGeral() {
  lerLinhas();
  linhas.push({
    tmp: proximoTmp++,
    area: S.areas[0]?.id,
    status: S.statuses.includes('Em andamento') ? 'Em andamento' : S.statuses[0],
    turma: S.turno.turma || 'A',
    cr: '',
    cav: '',
    med: '',
    sit: '',
    acao: '',
    resp: '',
    crit: '',
    del: false,
  });
  desenharTabela();
  $('geralBody').lastElementChild?.querySelector('[data-f="cr"]')?.focus();
}

// devolve true se salvou
export async function saveGeral() {
  lerLinhas();
  const areas = [...document.querySelectorAll('#abasList input[data-aba]')]
    .map((i) => ({ id: i.dataset.aba, label: i.value.trim() }))
    .filter((a) => a.label);

  const cards = [];
  for (const l of linhas) {
    if (l.del) {
      if (l.id) cards.push({ id: l.id, del: true });
      continue;
    }
    cards.push({
      id: l.id ?? null,
      area: l.area,
      status: l.status,
      turma: l.turma,
      cr: l.cr.trim(),
      cav: l.cav.trim(),
      med: l.med.trim(),
      sit: l.sit.trim() || SIT_AUTO[l.status] || '',
      acao: l.acao.trim() || ACAO_AUTO[l.status] || '',
      resp: l.resp.trim(),
      crit: l.crit.trim(),
    });
  }
  const resposta = await run(
    api.saveGeneral({ areas, cards, log: 'Edição geral salva (cards + abas).' }),
    'Tudo salvo',
  );
  return Boolean(resposta);
}

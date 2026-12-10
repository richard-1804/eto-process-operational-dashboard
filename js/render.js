// Desenha a tela a partir do estado (S) e dos filtros.
import { S, ui, areaLabel } from './state.js';
import { api } from './api.js';
import { $, esc, brDate, dataHoraBr } from './utils.js';
import { filtered } from './filters.js';
import { statusTone, STATUS_CRITICOS, STATUS_FINALIZADOS, STATUS_AGUARDO } from './constants.js';

const tabId = (chave) => 'tab-' + chave.replace(/[^a-z0-9]+/gi, '-');
let assinaturaSelects = '';

export function renderAll() {
  if (!ui.loaded) return;

  // guarda onde estava o foco para devolvê-lo depois de redesenhar (quem usa teclado não "perde o lugar")
  const foco = document.activeElement?.dataset?.fk;

  if (ui.tab.startsWith('area:') && !S.areas.some((a) => 'area:' + a.id === ui.tab)) ui.tab = 'geral';

  syncSelects();
  syncNewCardButtons();
  renderHeader();
  const lista = filtered();
  renderTabs();
  renderPanels();
  renderAreas(lista);
  renderKpis(lista);
  renderPendHist(lista);

  if (foco) document.querySelector(`[data-fk="${CSS.escape(foco)}"]`)?.focus();
}

// ---------- listas de status e de áreas nos campos ----------
function syncSelects() {
  const assinatura = JSON.stringify([S.statuses, S.areas]);
  if (assinatura === assinaturaSelects) return;
  assinaturaSelects = assinatura;

  const opcoesStatus = S.statuses.map((s) => `<option>${esc(s)}</option>`).join('');

  const filtro = $('fStatus');
  const atual = filtro.value;
  filtro.innerHTML = '<option value="">Todos os status</option>' + opcoesStatus;
  filtro.value = S.statuses.includes(atual) ? atual : '';

  const cardStatus = $('cStatus');
  const cardAtual = cardStatus.value;
  cardStatus.innerHTML = opcoesStatus;
  if (S.statuses.includes(cardAtual)) cardStatus.value = cardAtual;

  const areaSel = $('cArea');
  const areaAtual = areaSel.value;
  areaSel.innerHTML = S.areas.map((a) => `<option value="${esc(a.id)}">${esc(a.label)}</option>`).join('');
  if (S.areas.some((a) => a.id === areaAtual)) areaSel.value = areaAtual;
}

// Os dois botões "Novo card" seguem o nome das duas primeiras áreas (renomeadas no Editar Geral)
function syncNewCardButtons() {
  const [a1, a2] = S.areas;
  const rotulo = (a) => `<span aria-hidden="true">＋</span> Novo card ${esc(a.label.toLowerCase())}`;
  if (a1) $('btnNewVulc').innerHTML = rotulo(a1);
  $('btnNewConst').hidden = !a2;
  $('btnNewConst').closest('li').hidden = !a2;
  if (a2) $('btnNewConst').innerHTML = rotulo(a2);
}

// ---------- cabeçalho ----------
function renderHeader() {
  const t = S.turno;
  const hData = $('hData');
  hData.textContent = brDate(t.data);
  if (t.data) hData.setAttribute('datetime', t.data);
  else hData.removeAttribute('datetime');
  $('hTurno').textContent = (t.turno || '–') + 'º turno';
  $('hTurma').textContent = t.turma || '–';

  const chip = (icone, rotulo, valor) =>
    `<li class="chip"><span aria-hidden="true">${icone}</span> ${rotulo}: <strong>${esc(valor)}</strong></li>`;
  $('chips').innerHTML =
    chip('🗓️', 'Data', brDate(t.data)) +
    chip('🕒', 'Turno', `${t.turno}º turno`) +
    chip('👥', 'Turma', t.turma || '–') +
    chip('🗓️', 'Semana', t.semana || '–') +
    chip('🗓️', 'Ano', t.ano || '–') +
    chip('👤', 'Vulcanização', t.inspVulc || '—') +
    chip('👤', 'Construção', t.inspConst || '—') +
    chip('✅', 'Passagem', t.pass || '—') +
    (t.obs ? `<li class="chip"><span aria-hidden="true">📝</span> ${esc(t.obs)}</li>` : '');
}

// ---------- abas ----------
function renderTabs() {
  const base = filtered({ ignoreTab: true });
  const abas = [
    { chave: 'geral', rotulo: 'Visão geral', n: 0 },
    ...S.areas.map((a) => ({
      chave: 'area:' + a.id,
      rotulo: a.label,
      n: base.filter((c) => c.area === a.id).length,
    })),
    { chave: 'acoes', rotulo: 'Pendências / Ações', n: 0 },
    { chave: 'hist', rotulo: 'Histórico', n: 0 },
  ];
  $('tabs').innerHTML = abas
    .map((t) => {
      const ativa = t.chave === ui.tab;
      const id = tabId(t.chave);
      const painel = painelDaAba(t.chave);
      return `<li role="presentation"><button type="button" class="tab" role="tab" id="${id}" data-tab="${esc(t.chave)}" data-fk="${id}" aria-selected="${ativa}" aria-controls="${painel}" tabindex="${ativa ? 0 : -1}">${esc(t.rotulo)}${t.n ? ` (${t.n})` : ''}</button></li>`;
    })
    .join('');
}

function painelDaAba(chave) {
  if (chave === 'acoes') return 'painelAcoes';
  if (chave === 'hist') return 'painelHist';
  return 'painelGeral'; // Visão geral e abas de área
}

function renderPanels() {
  const ativo = painelDaAba(ui.tab);
  ['painelGeral', 'painelAcoes', 'painelHist'].forEach((id) => ($(id).hidden = id !== ativo));
  $(ativo).setAttribute('aria-labelledby', tabId(ui.tab));
}

// ---------- áreas e cards ----------
function renderAreas(lista) {
  const visiveis = S.areas.filter((a) => !ui.tab.startsWith('area:') || ui.tab === 'area:' + a.id);
  $('areas').innerHTML = visiveis
    .map((a) => {
      const cards = lista.filter((c) => c.area === a.id);
      const hid = `h-area-${esc(a.id)}`;
      return `<section aria-labelledby="${hid}">
        <header class="section-title">
          <h2 id="${hid}">${esc(a.label)}</h2>
          <span class="count">${cards.length}<span class="sr-only"> cards</span></span>
          <button type="button" class="mini c-blue" data-action="new-card" data-area="${esc(a.id)}" data-fk="add-${esc(a.id)}"><span aria-hidden="true">＋</span> Adicionar<span class="sr-only"> card em ${esc(a.label)}</span></button>
        </header>
        ${
          cards.length
            ? `<ul class="grid">${cards.map((c) => `<li>${cardHTML(c)}</li>`).join('')}</ul>`
            : '<p class="empty">Nenhum card para mostrar.</p>'
        }
      </section>`;
    })
    .join('');
}

function cardHTML(c) {
  const titulo = `${c.cr || '(sem CR)'}${c.cav ? ' • ' + c.cav : ''}`;
  const critico = STATUS_CRITICOS.includes(c.status) || Boolean(c.crit && c.crit.trim());
  const opcoes =
    (S.statuses.includes(c.status) || !c.status ? '' : `<option selected>${esc(c.status)}</option>`) +
    S.statuses.map((s) => `<option ${s === c.status ? 'selected' : ''}>${esc(s)}</option>`).join('');

  const anexos = c.anexos?.length
    ? `<ul class="anexos" aria-label="Anexos">${c.anexos
        .map(
          (a) =>
            `<li><span aria-hidden="true">📄</span><a href="${esc(api.attachmentUrl(a.id))}" download="${esc(a.name)}" title="${esc(a.name)}">${esc(a.name)}</a><button type="button" class="link-danger" data-action="del-anexo" data-id="${a.id}" aria-label="Remover anexo ${esc(a.name)}">✕</button></li>`,
        )
        .join('')}</ul>`
    : '';

  const quando = c.data
    ? `<time datetime="${esc(c.data)}">${brDate(c.data)}</time>`
    : '<span>–</span>';

  return `<article class="card" data-crit="${critico}" aria-labelledby="c${c.id}-t">
    <header class="card__head">
      <span class="pill" data-tone="${statusTone(c.status)}">${esc(c.status)}</span>
      <span class="area-tag" data-area="${esc(c.area)}">${esc(areaLabel(c.area))}</span>
    </header>
    <h3 id="c${c.id}-t">${esc(titulo)}</h3>
    <p class="med">${esc(c.med || '—')}</p>
    <dl class="kv">
      <dt>Situação</dt><dd>${esc(c.sit || '—')}</dd>
      <dt>Pendência</dt><dd class="pend">${esc(c.acao || '—')}</dd>
      <dt>Resp.</dt><dd>${esc(c.resp || '—')}</dd>
      ${c.crit ? `<dt>Crítico</dt><dd>${esc(c.crit)}</dd>` : ''}
    </dl>
    <footer class="card__actions no-print">
      <label class="sr-only" for="st-${c.id}">Status de ${esc(titulo)}</label>
      <select id="st-${c.id}" data-action="quick-status" data-id="${c.id}" data-fk="st-${c.id}">${opcoes}</select>
      <button type="button" class="mini c-blue" data-action="edit" data-id="${c.id}" data-fk="edit-${c.id}">Editar<span class="sr-only"> ${esc(titulo)}</span></button>
      <button type="button" class="mini c-purple" data-action="dup" data-id="${c.id}" data-fk="dup-${c.id}">Duplicar<span class="sr-only"> ${esc(titulo)}</span></button>
      <button type="button" class="mini c-red" data-action="del" data-id="${c.id}" data-fk="del-${c.id}">Excluir<span class="sr-only"> ${esc(titulo)}</span></button>
      <button type="button" class="mini c-amber" data-action="anexar" data-id="${c.id}" data-fk="anx-${c.id}" title="Importar fotos e documentos" aria-label="Anexar arquivos a ${esc(titulo)}"><span aria-hidden="true">📎</span></button>
    </footer>
    ${anexos}
    <p class="meta"><span><span aria-hidden="true">📅</span> ${quando} • ${esc(c.turno)}º turno • Turma ${esc(c.turma || '–')}</span></p>
  </article>`;
}

// ---------- indicadores ----------
function renderKpis(lista) {
  const fin = lista.filter((c) => STATUS_FINALIZADOS.includes(c.status)).length;
  const crit = lista.filter(
    (c) => STATUS_CRITICOS.includes(c.status) || (c.crit && c.crit.trim()),
  ).length;
  const agu = lista.filter((c) => STATUS_AGUARDO.includes(c.status)).length;

  $('kTotal').textContent = lista.length + ' CRs';
  $('kFin').textContent = fin + ' finalizados';
  $('kFinSub').textContent = lista.length ? Math.round((fin / lista.length) * 100) + '% do filtrado' : '–';
  $('kCrit').textContent = crit + ' críticos';
  $('kAgu').textContent = agu + ' no aguardo';
}

// ---------- pendências e histórico ----------
function renderPendHist(lista) {
  const pendentes = lista.filter(
    (c) => c.acao && c.acao !== '—' && c.acao.trim() && !['Finalizado', 'Finalizada'].includes(c.status),
  );
  const pendHtml = pendentes.length
    ? pendentes
        .map(
          (c) =>
            `<li class="pend-item"><strong>${esc(c.cr || '(sem CR)')} ${esc(c.cav || '')}</strong> [${esc(areaLabel(c.area))} • ${esc(c.status)}]<br>${esc(c.acao)}<small>Resp: ${esc(c.resp || '—')} • ${brDate(c.data)} ${esc(c.turno)}º</small></li>`,
        )
        .join('')
    : '<li class="empty">Sem pendências.</li>';

  const histHtml = S.hist.length
    ? S.hist
        .map((h) => `<li class="hist"><time datetime="${esc(h.t)}">${esc(dataHoraBr(h.t))}</time>${esc(h.txt)}</li>`)
        .join('')
    : '<li class="empty">Sem histórico.</li>';

  $('pendList').innerHTML = pendHtml;
  $('histList').innerHTML = histHtml;
}

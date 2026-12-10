// Filtros da barra superior.
import { S, ui } from './state.js';
import { $, weekOf } from './utils.js';

const IDS_FILTROS = ['fData', 'fTurno', 'fTurma', 'fSemana', 'fAno', 'fBusca', 'fStatus'];

// ignoreTab: ignora a aba ativa (usado para contar os cards de cada aba)
export function filtered({ ignoreTab = false } = {}) {
  const busca = ($('fBusca').value || '').trim().toLowerCase();
  const status = $('fStatus').value;
  const semana = $('fSemana').value;
  const ano = $('fAno').value;

  // Data, turno e turma NÃO escondem cards: eles servem para abrir um relatório salvo.
  // Assim o trabalho continuativo continua visível depois da virada de turno ou de dia.
  return S.cards.filter((c) => {
    if (!ignoreTab && ui.tab.startsWith('area:') && c.area !== ui.tab.slice(5)) return false;
    if (status && c.status !== status) return false;
    if (semana && c.data && String(weekOf(new Date(c.data + 'T12:00'))) !== String(semana)) return false;
    if (ano && c.data && !c.data.startsWith(String(ano))) return false;
    if (busca) {
      const texto = `${c.cr} ${c.cav} ${c.med} ${c.sit} ${c.acao} ${c.resp}`.toLowerCase();
      if (!texto.includes(busca)) return false;
    }
    return true;
  });
}

export function syncFiltersFromTurno() {
  $('fData').value = S.turno.data || '';
  // turma, semana e ano ficam vazios: não escondem o trabalho continuativo
  $('fTurma').value = '';
  $('fSemana').value = '';
  $('fAno').value = '';
}

export function clearFilters() {
  IDS_FILTROS.forEach((id) => ($(id).value = ''));
  ui.tab = 'geral';
}

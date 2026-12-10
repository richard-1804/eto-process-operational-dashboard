// Filtros da barra superior.
import { S, ui } from './state.js';
import { $, weekOf } from './utils.js';

const IDS_FILTROS = ['fData', 'fTurno', 'fTurma', 'fSemana', 'fAno', 'fBusca', 'fStatus'];

// ignoreTab: ignora a aba ativa (usado para contar os cards de cada aba)
export function filtered({ ignoreTab = false } = {}) {
  const busca = ($('fBusca').value || '').trim().toLowerCase();
  const status = $('fStatus').value;
  const data = $('fData').value;
  const turno = $('fTurno').value;
  const turma = $('fTurma').value;
  const semana = $('fSemana').value;
  const ano = $('fAno').value;

  return S.cards.filter((c) => {
    if (!ignoreTab && ui.tab.startsWith('area:') && c.area !== ui.tab.slice(5)) return false;
    if (status && c.status !== status) return false;
    if (turno && String(c.turno) !== String(turno)) return false;
    if (turma && c.turma !== turma) return false;
    if (data && c.data !== data) return false;
    if (semana && String(S.turno.semana) !== String(semana)) {
      // cards não têm semana própria: confere pela data do card
      if (c.data && String(weekOf(new Date(c.data + 'T12:00'))) !== String(semana)) return false;
    }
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
  // mantém o filtro de turno vazio para não esconder o trabalho continuativo
  $('fTurma').value = '';
  $('fSemana').value = S.turno.semana || '';
  $('fAno').value = S.turno.ano || '';
}

export function clearFilters() {
  IDS_FILTROS.forEach((id) => ($(id).value = ''));
  ui.tab = 'geral';
}

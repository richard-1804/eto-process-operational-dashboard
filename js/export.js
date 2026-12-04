// Exportação para Excel (a biblioteca SheetJS só é baixada quando o usuário clica em "Exportar").
import { S, areaLabel } from './state.js';
import { brDate, toast } from './utils.js';
import { filtered } from './filters.js';

const URL_XLSX = 'https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js';

function carregarXLSX() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = URL_XLSX;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Não foi possível carregar o gerador de Excel (sem internet?).'));
    document.head.appendChild(s);
  });
}

export async function exportarExcel() {
  try {
    await carregarXLSX();
  } catch (erro) {
    toast(erro.message);
    return;
  }
  const XLSX = window.XLSX;
  const linhas = filtered().map((c) => ({
    Data: brDate(c.data),
    Turno: c.turno + 'º',
    Turma: c.turma,
    Area: areaLabel(c.area),
    Status: c.status,
    CR: c.cr,
    Cavidade: c.cav,
    Medida: c.med,
    Situacao: c.sit,
    Acao: c.acao,
    Responsavel: c.resp,
    Critico: c.crit,
  }));
  const t = S.turno;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(linhas.length ? linhas : [{ Aviso: 'Sem dados no filtro' }]),
    'Turno',
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {
        Data: brDate(t.data),
        Turno: t.turno,
        Turma: t.turma,
        Semana: t.semana,
        Ano: t.ano,
        Vulcanizacao: t.inspVulc,
        Construcao: t.inspConst,
        Passagem: t.pass,
        Obs: t.obs,
      },
    ]),
    'Cabeçalho',
  );
  XLSX.writeFile(wb, `Relatorio_Turno_${t.data}_${t.turno}T_T${t.turma}.xlsx`);
}

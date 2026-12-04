// Estado da tela. Os dados vêm sempre do servidor (applyState); aqui ficam também as escolhas da interface.
export const S = {
  turno: {
    data: '',
    turno: '1',
    turma: 'A',
    semana: '',
    ano: '',
    inspVulc: '',
    inspConst: '',
    pass: '',
    obs: '',
    auto: true,
  },
  areas: [],
  cards: [],
  hist: [],
  statuses: [],
};

export const ui = {
  tab: 'geral', // 'geral' | 'acoes' | 'area:<slug>'
  editingId: null, // id do card aberto no diálogo (null = novo)
  anexoTarget: null, // id do card que vai receber anexos
  loaded: false,
  assinatura: '', // resumo do último estado recebido (evita redesenhar à toa)
  pendentes: 0, // alterações enviadas ao servidor e ainda sem resposta
  versao: 0, // sobe a cada alteração concluída (a atualização automática descarta respostas antigas)
};

// Troca o estado pelo que veio do servidor. Devolve true se algo mudou.
export function applyState(novo) {
  const assinatura = JSON.stringify(novo);
  const mudou = assinatura !== ui.assinatura;
  ui.assinatura = assinatura;
  S.turno = novo.turno;
  S.areas = novo.areas;
  S.cards = novo.cards;
  S.hist = novo.hist;
  S.statuses = novo.statuses;
  ui.loaded = true;
  return mudou;
}

export function areaLabel(slug) {
  return S.areas.find((a) => a.id === slug)?.label ?? slug;
}

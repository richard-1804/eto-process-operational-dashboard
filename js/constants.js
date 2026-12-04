// Textos automáticos gerados pelo status e regras de cores/indicadores.
export const SIT_AUTO = {
  Bloqueado: 'CR bloqueado — verificar motivo e liberar.',
  'Aguardando TSL': 'No aguardo de TSL para arranque / liberação.',
  'Aguardando Ordem': 'No aguardo de ordem.',
  'Aguardando materiais': 'No aguardo de materiais.',
  'Aguardando construção': 'No aguardo da construção.',
  'Em andamento': 'CR em produção / acompanhamento.',
  'Setup concluído': 'Setup concluído, em acompanhamento.',
  'Parcialmente finalizado': 'Parcialmente finalizado — concluir pendências.',
  Finalizado: 'CR finalizado no turno.',
  Finalizada: 'CR finalizada no turno.',
};

export const ACAO_AUTO = {
  Bloqueado: 'Verificar bloqueio e atuar para liberação.',
  'Aguardando TSL': 'Cobrar TSL / confirmar previsão de arranque.',
  'Aguardando Ordem': 'Solicitar emissão da ordem.',
  'Aguardando materiais': 'Solicitar materiais à logística.',
  'Aguardando construção': 'Alinhar com construção.',
  'Parcialmente finalizado': 'Concluir o restante.',
  'Em andamento': '—',
  'Setup concluído': '—',
  Finalizado: '—',
  Finalizada: '—',
};

export const STATUS_CRITICOS = ['Bloqueado', 'Aguardando TSL'];
export const STATUS_FINALIZADOS = ['Finalizado', 'Finalizada', 'Parcialmente finalizado'];
export const STATUS_AGUARDO = [
  'Aguardando construção',
  'Aguardando Ordem',
  'Aguardando materiais',
  'Em andamento',
  'Setup concluído',
];

// Cor do "selo" de status. Status criados pelo usuário caem em azul.
export function statusTone(status = '') {
  const s = status.toLowerCase();
  if (s.includes('bloquead')) return 'red';
  if (s.startsWith('aguardando')) return 'amber';
  if (s.includes('finaliz')) return 'green';
  return 'blue';
}

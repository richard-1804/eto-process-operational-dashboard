// Comunicação com o backend. Quase todas as chamadas devolvem o estado completo atualizado.
import { API_URL } from './config.js';

// O plano grátis do Render "dorme" após alguns minutos parado; a primeira chamada pode demorar ~1 min.
const TIMEOUT_MS = 75000;

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL + path, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controle.signal,
    });
    const dados = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(dados?.message || `Erro ${res.status} no servidor.`, res.status);
    return dados;
  } catch (erro) {
    if (erro instanceof ApiError) throw erro;
    if (erro.name === 'AbortError') {
      throw new ApiError('O servidor demorou para responder. Tente novamente.');
    }
    throw new ApiError('Não foi possível conectar ao servidor.');
  } finally {
    clearTimeout(timer);
  }
}

const post = (path, body = {}) => request(path, { method: 'POST', body });
const put = (path, body = {}) => request(path, { method: 'PUT', body });
const del = (path) => request(path, { method: 'DELETE' });

export const api = {
  state: () => request('/state'),

  saveShift: (dados) => put('/shift', dados),
  advanceShift: (dados) => post('/shift/advance', dados), // { changed, state }

  createArea: (label) => post('/areas', { label }),
  deleteArea: (slug) => del(`/areas/${encodeURIComponent(slug)}`),

  createCard: (dados) => post('/cards', dados),
  updateCard: (id, dados) => put(`/cards/${id}`, dados),
  deleteCard: (id) => del(`/cards/${id}`),
  duplicateCard: (id, log) => post(`/cards/${id}/duplicate`, { log }),
  resetCards: (log) => post('/cards/reset', { log }),
  saveGeneral: (dados) => put('/general', dados),

  addAttachment: (cardId, dados) => post(`/cards/${cardId}/attachments`, dados),
  deleteAttachment: (id) => del(`/attachments/${id}`),
  attachmentUrl: (id) => `${API_URL}/attachments/${id}`,

  clearHistory: () => del('/history'),
  saveStatuses: (list) => put('/statuses', { list }),

  listReports: (data) => request(`/reports?data=${encodeURIComponent(data)}`),
  saveReport: () => post('/reports'),
  copyCards: (dados) => post('/reports/copy', dados), // { report, copied, opened, state } // { report, state }
  restoreReport: (dados) => post('/reports/restore', dados), // { report, state }
};

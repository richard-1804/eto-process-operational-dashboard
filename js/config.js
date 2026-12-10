// Endereço da API.
// Em desenvolvimento usa o backend local; em produção troque PRODUCAO pelo endereço do serviço no Render.
const PRODUCAO = 'https://eto-backend-mcyz.onrender.com';

const emDesenvolvimento = ['localhost', '127.0.0.1', ''].includes(location.hostname);

export const API_URL = (window.ETO_API_URL || (emDesenvolvimento ? 'http://localhost:3000' : PRODUCAO)).replace(/\/$/, '');

// De quanto em quanto tempo o site confere se alguém mudou algo (também mantém o Render "acordado")
export const POLL_MS = 30000;

// Limite de tamanho de cada anexo (igual ao do backend)
export const MAX_ANEXO_BYTES = 4 * 1024 * 1024;

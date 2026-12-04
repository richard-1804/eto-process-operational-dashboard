// Funções pequenas usadas em vários módulos.
export const $ = (id) => document.getElementById(id);

export function esc(valor) {
  return String(valor ?? '').replace(
    /[&<>"']/g,
    (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m],
  );
}

const pad = (n) => String(n).padStart(2, '0');

// Date -> "AAAA-MM-DD" (no fuso local)
export function fmtDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "2026-12-02" -> "02/12/2026"
export function brDate(iso) {
  if (!iso) return '–';
  const p = iso.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
}

export function dataHoraBr(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleString('pt-BR');
}

// Semana ISO do ano
export function weekOf(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dia = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dia + 3);
  const primeira = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  const dp = (primeira.getUTCDay() + 6) % 7;
  primeira.setUTCDate(primeira.getUTCDate() - dp + 3);
  return 1 + Math.round((t - primeira) / (7 * 864e5));
}

// 1º 07:15–15:14 | 2º 15:15–23:14 | 3º 23:15–07:14 (a madrugada pertence ao dia anterior)
export function turnoAutomatico(agora = new Date()) {
  const m = agora.getHours() * 60 + agora.getMinutes();
  const t1 = 7 * 60 + 15;
  const t2 = 15 * 60 + 15;
  const t3 = 23 * 60 + 15;
  if (m >= t1 && m < t2) return { turno: '1', dataReferencia: new Date(agora) };
  if (m >= t2 && m < t3) return { turno: '2', dataReferencia: new Date(agora) };
  const ref = new Date(agora);
  if (m < t1) ref.setDate(ref.getDate() - 1);
  return { turno: '3', dataReferencia: ref };
}

// Aviso rápido no rodapé (leitores de tela anunciam: o elemento é um <output role="status">)
let timerToast;
export function toast(mensagem) {
  const el = $('toast');
  el.textContent = mensagem;
  el.classList.add('is-visible');
  clearTimeout(timerToast);
  timerToast = setTimeout(() => el.classList.remove('is-visible'), 3200);
}

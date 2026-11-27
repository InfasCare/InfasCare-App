// services/validacao.ts
//
// Validações puras (sem Firebase), reutilizadas e testadas isoladamente.

/** E-mail com formato válido (validação simples; a conta real é checada no envio). */
export function emailValido(valor: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor.trim());
}

/**
 * Normaliza um telefone brasileiro para E.164 (+55 + DDD + número).
 * Aceita "(11) 99999-0000", "11999990000", "+55 11 99999-0000".
 * Retorna null se não for um número válido (DDD + 8 ou 9 dígitos).
 */
export function normalizarTelefoneBR(valor: string): string | null {
  let d = valor.replace(/\D/g, '');
  if (valor.trim().startsWith('+') && !d.startsWith('55')) return null; // outro país: não suportado aqui
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.length !== 10 && d.length !== 11) return null;
  const ddd = Number(d.slice(0, 2));
  if (ddd < 11 || ddd > 99) return null;
  if (d.length === 11 && d[2] !== '9') return null; // celular com 9 dígitos começa com 9
  return `+55${d}`;
}

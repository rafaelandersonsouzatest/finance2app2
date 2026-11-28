// Telefones dos contatos de emergência (1.20.2). Na agenda do celular o
// mesmo número aparece salvo de vários jeitos — com operadora (041 31...),
// com 0, com +55, no formato antigo sem o 9 — e virava uma lista confusa.
// Aqui ele vira um só: DDD + número, mostrado como (31) 99442-2732.

// Número brasileiro só com DDD + número (10 ou 11 dígitos), ou null quando
// não dá para ter certeza (sem DDD, de outro país, curto demais).
export function numeroBrasileiro(texto) {
  const bruto = (texto || '').trim();
  let d = bruto.replace(/\D/g, '');
  if (bruto.startsWith('+')) {
    if (!d.startsWith('55')) return null; // outro país: fica como está
    d = d.slice(2);
  } else if (d.startsWith('0')) {
    d = d.slice(1);
    // 0 + operadora (2 dígitos) + DDD + número
    if (d.length === 12 || d.length === 13) d = d.slice(2);
  } else if (d.startsWith('55') && (d.length === 12 || d.length === 13)) {
    d = d.slice(2);
  }
  // Celular antigo, sem o 9 da frente (8 dígitos começando de 6 a 9).
  if (d.length === 10 && /[6-9]/.test(d[2])) d = `${d.slice(0, 2)}9${d.slice(2)}`;
  if (d.length !== 10 && d.length !== 11) return null;
  if (d[0] === '0') return null;
  return d;
}

// (31) 99442-2732 / (31) 3333-4444; o que não for reconhecido fica como veio.
export function telefoneArrumado(texto) {
  const d = numeroBrasileiro(texto);
  if (!d) return (texto || '').trim();
  const meio = d.length === 11 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, meio)}-${d.slice(meio)}`;
}

// Os números de um contato da agenda, sem repetição e arrumados.
export function telefonesSemRepeticao(lista) {
  const vistos = new Set();
  const resultado = [];
  (lista || []).forEach((t) => {
    if (!(t || '').trim()) return;
    const chave = numeroBrasileiro(t) || t.replace(/[^\d+]/g, '');
    if (vistos.has(chave)) return;
    vistos.add(chave);
    resultado.push(telefoneArrumado(t));
  });
  return resultado;
}

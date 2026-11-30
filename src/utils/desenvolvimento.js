// Desenvolvimento da criança (1.20.15, pedido do usuário): os marcos da
// Caderneta da Criança (data/marcosDesenvolvimento.js), marcados pela família.
//   ficha.marcos: { [idDoMarco]: { estado: 'faz' | 'naoFaz', data: 'aaaa-mm-dd' | null } | null }
//   (null = desmarcado; a ficha é gravada com merge, então desmarcar grava null)
// Fases: a da idade de agora é a "atual"; as anteriores, "passada"; as
// próximas, "futura". Marco "Ainda não" numa fase que já passou = vale
// conversar com o pediatra (a caderneta: ao fim da faixa, a criança costuma
// ter todos — pág. 79). Não é diagnóstico.
import { FAIXAS_MARCOS, IDADE_FINAL_MARCOS } from '../data/marcosDesenvolvimento';
import { mesesEntre } from './crescimento';

export const ESTADOS_MARCO = [
  { id: 'faz', rotulo: 'Já faz' },
  { id: 'naoFaz', rotulo: 'Ainda não' },
];

const DIAS_POR_MES = 365.25 / 12;

// Idade (meses, com fração) para os marcos. Prematuro (< 37 semanas): idade
// corrigida — tira o que faltou para 40 semanas —, até 2 anos (3 anos se
// nasceu com menos de 28 semanas), como na caderneta (págs. 18 e 90).
export function idadeParaMarcos(dataNascimento, hoje, nascimento) {
  const real = mesesEntre(dataNascimento, hoje);
  if (real === null || real < 0) return null;
  const semanas = Number(nascimento?.semanas);
  if (!nascimento?.semanas || !Number.isFinite(semanas) || semanas >= 37) return { meses: real, corrigida: false };
  if (real >= (semanas < 28 ? 36 : 24)) return { meses: real, corrigida: false };
  const faltou = 40 * 7 - (semanas * 7 + (Number(nascimento.dias) || 0));
  return { meses: Math.max(0, real - faltou / DIAS_POR_MES), corrigida: true, semanasQueFaltaram: Math.round(faltou / 7) };
}

const temAlgumMarco = (ficha) => Object.values(ficha?.marcos || {}).some(Boolean);

// Mostra o "Desenvolvimento": criança até 6 anos — ou mais velha que já tem
// marcos anotados (até 10 anos, para não perder o registro).
export function mostraDesenvolvimento(dataNascimento, hoje, ficha) {
  const meses = mesesEntre(dataNascimento, hoje);
  if (meses === null || meses < 0) return false;
  return meses < IDADE_FINAL_MARCOS || (meses < 120 && temAlgumMarco(ficha));
}

// "1 mês", "4 meses", "1 ano", "1 ano e meio", "2 anos", "3 anos e meio"
export function textoMeses(m) {
  if (m < 12) return m === 1 ? '1 mês' : `${m} meses`;
  const anos = Math.floor(m / 12);
  const resto = m % 12;
  const a = anos === 1 ? '1 ano' : `${anos} anos`;
  if (resto === 0) return a;
  if (resto === 6) return `${a} e meio`;
  return `${a} e ${textoMeses(resto)}`;
}

// "Até 1 mês", "2 a 4 meses", "9 meses a 1 ano", "1 ano e meio a 2 anos"
export function rotuloDaFaixa(f) {
  if (f.de === 0) return `Até ${textoMeses(f.ate)}`;
  if (f.ate < 12) return `${f.de} a ${f.ate} meses`;
  return `${textoMeses(f.de)} a ${textoMeses(f.ate)}`;
}

// As fases com o estado de cada marco, na ordem da caderneta.
export function fasesDosMarcos(marcos, meses) {
  return FAIXAS_MARCOS.map((f) => {
    const fase = meses === null || meses === undefined ? 'futura' : meses >= f.ate ? 'passada' : meses >= f.de ? 'atual' : 'futura';
    const lista = f.marcos.map((mk) => {
      const registro = marcos?.[mk.id] || null;
      return { ...mk, registro, atencao: fase === 'passada' && registro?.estado === 'naoFaz' };
    });
    return {
      ...f,
      id: `${f.de}-${f.ate}`,
      rotulo: rotuloDaFaixa(f),
      fase,
      marcos: lista,
      feitos: lista.filter((mk) => mk.registro?.estado === 'faz').length,
    };
  });
}

// Linha curta para o card da criança e o botão da Ficha (ou null).
export function resumoDesenvolvimento(ficha, dataNascimento, hoje) {
  if (!mostraDesenvolvimento(dataNascimento, hoje, ficha)) return null;
  const idade = idadeParaMarcos(dataNascimento, hoje, ficha?.nascimento);
  const fases = fasesDosMarcos(ficha?.marcos, idade?.meses ?? null);
  const atencao = fases.flatMap((f) => f.marcos).filter((mk) => mk.atencao).length;
  if (atencao) return atencao === 1 ? '1 marco para falar com o pediatra' : `${atencao} marcos para falar com o pediatra`;
  const atual = fases.find((f) => f.fase === 'atual');
  if (!atual) return null;
  const faltam = atual.marcos.length - atual.feitos;
  if (!faltam) return 'Marcos desta fase: todos ✓';
  return faltam === 1 ? '1 marco para observar' : `${faltam} marcos para observar`;
}

// O que gravar para um marco (null = desmarcar). Data só no "Já faz".
export function registroDoMarco(estado, data) {
  if (!ESTADOS_MARCO.some((e) => e.id === estado)) return null;
  return { estado, data: estado === 'faz' ? data || null : null };
}

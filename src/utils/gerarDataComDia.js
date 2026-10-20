import { dataNoMes } from './datasMensais';
import { normalizarParaISO } from './formatarData';

// ✅ Gera datas em ISO (yyyy-mm-dd) para salvar no Firestore. Dia que não
// existe no mês vira o último dia dele (modelo no dia 31 gerado em
// fevereiro → 28/02; antes transbordava para 03/03 — ver datasMensais.js).
export function gerarDataComDia(dia, mes, ano) {
  try {
    const data = mes && ano ? dataNoMes(ano, mes, dia) : new Date(ano, mes - 1, dia);
    return normalizarParaISO(data);
  } catch (e) {
    console.error('Erro ao gerar data:', e);
    return null;
  }
}

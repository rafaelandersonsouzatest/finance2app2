// Separar lançamentos por pessoa (1.25.3) — usado nas Entradas ("Por pessoa"),
// no Cartão (aba "Por pessoa") e no Resumo (quadro Cartões, sempre por pessoa).
// Funções puras; quem desenha é components/CabecalhoPessoa.js.
//
// De quem é um lançamento:
//   - `membroId` de um membro cadastrado → o membro (rostinho);
//   - senão, o nome guardado (membroNome, pessoa — texto ou {nome} — ou membro):
//     igual ao nome de um membro (lançamentos antigos, sem membroId) → o membro;
//     outro nome ("Outra pessoa…", ex.: cartão emprestado a um amigo) → pessoa
//     de fora, sem rostinho;
//   - nenhum nome → o bloco do fim (rótulo de quem chama: "Sem cadastro" nas
//     Entradas, "Sem nome" no Cartão).
// Ordem dos blocos (decisão do usuário): os membros na ordem da família (a
// lista de useMembros já vem ordenada: o dono primeiro), depois as pessoas de
// fora em ordem alfabética, por último o bloco sem nome. Dentro de cada bloco,
// a ordem em que os lançamentos chegaram (a da tela por data).
import { normalizarTexto } from './mercado';

const nomeGuardado = (item) => {
  const p = item?.pessoa;
  const nome = item?.membroNome || (p && typeof p === 'object' ? p.nome : p) || item?.membro;
  return typeof nome === 'string' ? nome.trim() : '';
};

// O membro cadastrado de um lançamento, ou null (pessoa de fora ou sem nome).
export function membroDoItem(item, membros = []) {
  if (item?.membroId) {
    const porId = membros.find((m) => m.id === item.membroId);
    if (porId) return porId;
  }
  const nome = normalizarTexto(nomeGuardado(item));
  if (!nome) return null;
  return membros.find((m) => normalizarTexto(m.nome || '') === nome) || null;
}

// valorDe / pagoDe: como ler o valor e se já foi pago/recebido.
export function agruparPorPessoa(itens = [], membros = [], { rotuloSemNome = 'Sem cadastro', valorDe, pagoDe } = {}) {
  const valor = valorDe || ((i) => Number(i?.valor) || 0);
  const pago = pagoDe || ((i) => !!i?.pago);
  const grupos = new Map();
  for (const item of itens) {
    const membro = membroDoItem(item, membros);
    const nome = membro ? null : nomeGuardado(item);
    const chave = membro ? `m:${membro.id}` : nome ? `o:${normalizarTexto(nome)}` : 'sem';
    if (!grupos.has(chave)) {
      grupos.set(chave, {
        chave,
        tipo: membro ? 'membro' : nome ? 'outro' : 'sem',
        membro,
        nome: membro ? membro.nome : nome || rotuloSemNome,
        itens: [],
        total: 0,
        aguardando: 0,
      });
    }
    const g = grupos.get(chave);
    const v = valor(item);
    g.itens.push(item);
    g.total += v;
    if (!pago(item)) g.aguardando += v;
  }
  const lista = [...grupos.values()];
  const posicao = (g) => membros.findIndex((m) => m.id === g.membro?.id);
  const ordem = { membro: 0, outro: 1, sem: 2 };
  return lista.sort((a, b) => {
    if (a.tipo !== b.tipo) return ordem[a.tipo] - ordem[b.tipo];
    if (a.tipo === 'membro') return posicao(a) - posicao(b);
    if (a.tipo === 'outro') return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
    return 0;
  });
}

// "1 compra" / "2 compras" (palavra no singular e no plural).
export const contarItens = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

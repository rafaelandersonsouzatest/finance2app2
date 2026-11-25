// src/utils/membros.js
// Única fonte da regra "este membro é o proprietário da conta" — ver
// SPRINT5_DISCOVERY.md seção 12. Centraliza a decisão aqui em vez de
// comparar `ehProprietario` em cada lugar, para que papéis futuros da
// identidade do sistema (administrador, dependente, convidado, responsável,
// etc.) exijam mudar só este arquivo.
export function isMembroProprietario(membro) {
  return membro?.ehProprietario === true;
}

// Ordem dos membros em todo o app (decisão do usuário, 2026-11-25): o dono da
// conta sempre em primeiro; depois, quem tem data de nascimento, do mais
// velho para o mais novo; por fim, quem não tem, na ordem de cadastro.
// `lista` já vem na ordem de cadastro (useMembros ordena por `criadoEm`).
// `dataNascimento` é ISO (yyyy-mm-dd), então comparar o texto basta.
export function ordenarMembros(lista) {
  const grupo = (m) => (isMembroProprietario(m) ? 0 : m.dataNascimento ? 1 : 2);
  return lista
    .map((membro, cadastro) => ({ membro, cadastro }))
    .sort((a, b) => {
      const ga = grupo(a.membro);
      const gb = grupo(b.membro);
      if (ga !== gb) return ga - gb;
      if (ga === 1 && a.membro.dataNascimento !== b.membro.dataNascimento) {
        return a.membro.dataNascimento < b.membro.dataNascimento ? -1 : 1;
      }
      return a.cadastro - b.cadastro;
    })
    .map((x) => x.membro);
}

// Membros que aparecem para escolher (seletores, cards da Saúde): os
// arquivados (`ativo: false`) saem; continuam valendo para mostrar o nome em
// registros antigos (2026-11-25).
export const membrosAtivos = (lista) => lista.filter((m) => m.ativo !== false);

// Dados de Finanças ligados a um membro (`membroId`) — ao excluí-lo, a
// pessoa escolhe o que apaga e o que fica (regra do usuário, 2026-11-25). O
// que fica continua com o nome guardado no próprio lançamento. A Saúde
// (consultas, exames e ficha) sai sempre junto: dado de saúde de alguém que
// não está mais no app não deve ficar para trás (LGPD).
// `porCompra`: no cartão conta compras, não parcelas (todas as parcelas
// de uma compra têm o mesmo `idCompra` e saem juntas).
export const DADOS_DO_MEMBRO = [
  { colecao: 'entradas', singular: 'entrada', plural: 'entradas' },
  { colecao: 'cartoes', singular: 'compra no cartão', plural: 'compras no cartão', porCompra: true },
  { colecao: 'modelosDeEntrada', singular: 'modelo de entrada', plural: 'modelos de entrada' },
];

// Quantos registros de um tipo (documentos já buscados por `membroId`).
export function contarRegistros(tipo, documentos) {
  if (!tipo.porCompra) return documentos.length;
  return new Set(documentos.map((d) => d.idCompra || d.id)).size;
}

export const textoQuantidade = (tipo, n) => `${n} ${n === 1 ? tipo.singular : tipo.plural}`;

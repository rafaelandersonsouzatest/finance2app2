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

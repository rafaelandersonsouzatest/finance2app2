// src/config/recursosEmTeste.js
// Recursos ainda em teste (2026-10-25): só quem tem `testador: true` no
// perfil (users/{uid}) vê. O campo é PROTEGIDO nas regras do Firestore — o
// app não consegue ligá-lo; só o dono do projeto, pelo console do Firebase
// (ver firestore.rules e PROJECT_STATUS.md). Ligou/desligou no console:
// fechar e abrir o app (o perfil é lido ao entrar).
//
// Ao lançar um recurso para todos, é só tirar o nome da lista. Diferente de
// src/config/featureFlags.js (Colaboração), que liga/desliga para TODO mundo
// conforme o servidor existir.
//
// Uso: `recursoLiberado('mercado', profile)`, com o `profile` do useAuth().
// Histórico: 'mercado' (2026-10-26), 'limpeza' e 'malas' (2026-10-27) ficaram
// em teste até a 1.15.0 (2026-11-15), quando foram lançados para todos.
// 'saude' (2026-11-25): entrega 1, consultas e exames.
// 'gestacao' (1.20.0, 2026-11-27): usa os dados e a autorização da Saúde —
// sai da lista junto com ela.
const EM_TESTE = ['saude', 'gestacao'];

export function recursoLiberado(recurso, profile, emTeste = EM_TESTE) {
  if (!emTeste.includes(recurso)) return true;
  return profile?.testador === true;
}

// Está em teste (e o testador o vê)? Usado pelo selo "Teste"
// (components/SeloTestador.js) — some sozinho quando o recurso sai da lista.
export function mostrarSeloTestador(recurso, profile, emTeste = EM_TESTE) {
  return emTeste.includes(recurso) && profile?.testador === true;
}

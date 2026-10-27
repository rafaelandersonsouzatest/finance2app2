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
// 'mercado': módulo Mercado (2026-10-26) — tela inicial (InicioScreen).
// 'limpeza' e 'malas': módulos Limpeza e organização e Malas (2026-10-27).
const EM_TESTE = ['mercado', 'limpeza', 'malas'];

export function recursoLiberado(recurso, profile, emTeste = EM_TESTE) {
  if (!emTeste.includes(recurso)) return true;
  return profile?.testador === true;
}

// Está em teste (e o testador o vê)? Usado pelo selo "Teste"
// (components/SeloTestador.js) — some sozinho quando o recurso sai da lista.
export function mostrarSeloTestador(recurso, profile, emTeste = EM_TESTE) {
  return emTeste.includes(recurso) && profile?.testador === true;
}

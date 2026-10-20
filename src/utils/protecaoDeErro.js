// Regras da rede de proteção contra erros (components/ProtecaoDeErro.js),
// separadas para teste (src/utils/__tests__/protecaoDeErro.test.js).

export const TAMANHO_MAXIMO_MENSAGEM = 500;

// O que o botão do aviso oferece: na 1ª falha, tentar de novo; se falhar de
// novo logo depois, sair dali — o usuário nunca fica preso num ciclo.
// nivel 'tela' → volta à tela inicial (módulos); nivel 'app' → recarrega o app.
export function acaoDoAviso(falhasSeguidas, nivel = 'tela') {
  if (falhasSeguidas <= 1) return 'tentar';
  return nivel === 'app' ? 'recarregar' : 'inicio';
}

// Registro ANÔNIMO do erro (coleção registrosErro): só tela, mensagem técnica
// curta, versão e plataforma — nada que identifique a pessoa. Os campos são
// exatamente os que a regra do Firestore aceita.
export function montarRegistroErro({ erro, tela, versaoApp, plataforma }) {
  const texto = String(erro?.message || erro || 'Erro sem mensagem');
  return {
    tela: String(tela || 'desconhecida').slice(0, 60),
    mensagem: texto.slice(0, TAMANHO_MAXIMO_MENSAGEM),
    versaoApp: String(versaoApp || '').slice(0, 20),
    plataforma: String(plataforma || '').slice(0, 20),
  };
}

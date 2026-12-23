// Notificações locais (1.22.0) — a única parte do app que fala com o
// `expo-notifications` (já no APK desde a 1.11.6). O celular agenda e mostra
// os avisos sozinho, sem servidor e sem internet.
//
// Quem decide O QUE avisar são as funções puras (utils/lembretes.js); aqui só:
//   - a chave liga/desliga (por aparelho — a permissão também é por aparelho);
//   - a permissão do celular (pedida na hora certa, nunca ao abrir o app);
//   - agendar: apaga os avisos de um prefixo (ex.: 'saude:') e agenda a lista
//     nova. Os de outro prefixo (Finanças, depois) não são tocados.
// Na web não há notificação local: tudo vira "não faz nada".
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { assinaturaDosLembretes } from '../utils/lembretes';

// Expo Go no Android (1.25.0): ele não traz uma parte nativa que o
// `expo-notifications` exige ao carregar (ExpoTopicSubscriptionModule) e o app
// fechava com tela vermelha ao abrir. Lá a biblioteca nem é carregada e os
// avisos ficam "indisponíveis" — no APK e no iPhone (Expo Go também) segue igual.
const EXPO_GO_ANDROID = Platform.OS === 'android' && Constants.executionEnvironment === 'storeClient';
let Notifications = null;
if (Platform.OS !== 'web' && !EXPO_GO_ANDROID) {
  try {
    Notifications = require('expo-notifications');
  } catch (e) {
    console.warn('Notificações indisponíveis:', e?.message);
  }
}
const DISPONIVEL = !!Notifications;
const CHAVE_LIGADOS = 'lembretes.ligados';
const CANAL = 'lembretes';

// Aviso que chega com o app aberto também aparece no alto da tela.
if (DISPONIVEL) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch (e) {
    console.warn('Notificações indisponíveis:', e?.message);
  }
}

// ---------- Liga/desliga ----------
const ouvintes = new Set();
const avisarOuvintes = () => ouvintes.forEach((f) => f());

// Quem precisa reagendar quando a chave ou a permissão muda (LembretesContext).
export function ouvirMudancas(funcao) {
  ouvintes.add(funcao);
  return () => ouvintes.delete(funcao);
}

// Começa ligado: quem não quer, desliga no Menu → Notificações.
export async function lembretesLigados() {
  try {
    return (await AsyncStorage.getItem(CHAVE_LIGADOS)) !== 'nao';
  } catch {
    return true;
  }
}

export async function definirLembretesLigados(ligados) {
  await AsyncStorage.setItem(CHAVE_LIGADOS, ligados ? 'sim' : 'nao');
  avisarOuvintes();
}

// ---------- Permissão ----------
const permitido = (p) =>
  !!p && (p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL);

// 'permitida' | 'negada' (precisa ir nos ajustes do celular) | 'nuncaPediu' | 'indisponivel'
export async function situacaoDaPermissao() {
  if (!DISPONIVEL) return 'indisponivel';
  try {
    const p = await Notifications.getPermissionsAsync();
    if (permitido(p)) return 'permitida';
    return p.canAskAgain ? 'nuncaPediu' : 'negada';
  } catch {
    return 'indisponivel';
  }
}

// Pede a permissão do celular (a janela é do sistema). Se já respondeu, não
// pergunta de novo — o celular nem deixaria. Devolve se pode avisar.
export async function pedirPermissao() {
  if (!DISPONIVEL) return false;
  try {
    const atual = await Notifications.getPermissionsAsync();
    if (permitido(atual)) return true;
    if (!atual.canAskAgain) return false;
    await prepararCanal();
    const p = await Notifications.requestPermissionsAsync();
    if (permitido(p)) avisarOuvintes();
    return permitido(p);
  } catch (e) {
    console.warn('Permissão de notificação não pedida:', e?.message);
    return false;
  }
}

// Depois de salvar algo com data: pede só se nunca pediu e se os lembretes
// estão ligados — a pessoa entende na hora por que o app quer avisar.
export async function pedirPermissaoSeNuncaPediu() {
  if ((await situacaoDaPermissao()) !== 'nuncaPediu') return;
  if (!(await lembretesLigados())) return;
  await pedirPermissao();
}

// Android: o canal define som e destaque (no 8+ é obrigatório).
async function prepararCanal() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Lembretes',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

// Botões no aviso do remédio (1.23.0): "Tomei" e "Lembrar em 15 min". Os
// dois abrem o app — é o jeito que funciona igual no Android e no iPhone com
// o app fechado.
export const ACAO_TOMEI = 'tomei';
export const ACAO_ADIAR = 'adiar';
export const ACAO_PAGUEI = 'paguei'; // 1.23.7: aviso de UMA conta
// 1.24.0: hábitos — "Feito" (sim/não), "+1" (quantidade), "Fiz a meta" (tempo).
export const ACAO_FEITO = 'feito';
export const ACAO_MAIS = 'mais';
export const ACAO_META = 'meta';
// 1.24.2: jejum — "Consegui" / "Quebrei o jejum" (dia inteiro) e "Comecei" (horas).
export const ACAO_CONSEGUI = 'consegui';
export const ACAO_QUEBREI = 'quebrei';
export const ACAO_COMECEI = 'comecei';
let categoriasProntas = false;
async function prepararCategorias() {
  if (categoriasProntas) return;
  // 1.23.1: "Tomei" para o dono da conta; "Tomou" para as outras pessoas.
  for (const [id, tomei] of [['remedio', 'Tomei'], ['remedioOutro', 'Tomou']]) {
    await Notifications.setNotificationCategoryAsync(id, [
      { identifier: ACAO_TOMEI, buttonTitle: tomei, options: { opensAppToForeground: true } },
      { identifier: ACAO_ADIAR, buttonTitle: 'Lembrar em 15 min', options: { opensAppToForeground: true } },
    ]);
  }
  await Notifications.setNotificationCategoryAsync('conta', [
    { identifier: ACAO_PAGUEI, buttonTitle: 'Paguei', options: { opensAppToForeground: true } },
  ]);
  for (const [id, acao, titulo] of [
    ['habitoFeito', ACAO_FEITO, 'Feito'],
    ['habitoMais', ACAO_MAIS, '+1'],
    ['habitoMeta', ACAO_META, 'Fiz a meta'],
  ]) {
    await Notifications.setNotificationCategoryAsync(id, [{ identifier: acao, buttonTitle: titulo, options: { opensAppToForeground: true } }]);
  }
  await Notifications.setNotificationCategoryAsync('habitoJejumDia', [
    { identifier: ACAO_CONSEGUI, buttonTitle: 'Consegui', options: { opensAppToForeground: true } },
    { identifier: ACAO_QUEBREI, buttonTitle: 'Quebrei o jejum', options: { opensAppToForeground: true } },
  ]);
  await Notifications.setNotificationCategoryAsync('habitoComecei', [
    { identifier: ACAO_COMECEI, buttonTitle: 'Comecei', options: { opensAppToForeground: true } },
  ]);
  categoriasProntas = true;
}

// "Lembrar em 15 min": aviso solto, fora dos prefixos sincronizados (não é
// apagado quando a lista é refeita).
export async function lembrarDeNovo(notificacao, minutos = 15) {
  if (!DISPONIVEL || !notificacao) return;
  try {
    const c = notificacao.request?.content || {};
    await prepararCategorias();
    await Notifications.scheduleNotificationAsync({
      content: { title: c.title, body: c.body, data: c.data, sound: 'default', categoryIdentifier: c.categoryIdentifier || 'remedio' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + minutos * 60000),
        channelId: CANAL,
      },
    });
  } catch (e) {
    console.warn('Não deu para lembrar de novo:', e?.message);
  }
}

// ---------- Agendar ----------
// Uma sincronização por vez (as mudanças chegam em rajada do Firestore), e a
// mesma lista não é reagendada à toa.
let fila = Promise.resolve();
const assinaturas = {};

async function sincronizar(prefixo, lembretes) {
  const podeAvisar = (await situacaoDaPermissao()) === 'permitida';
  const lista = podeAvisar && (await lembretesLigados()) ? lembretes : [];
  const assinatura = assinaturaDosLembretes(lista);
  if (assinaturas[prefixo] === assinatura) return;
  if (!podeAvisar && assinaturas[prefixo] === undefined) {
    // Sem permissão não há o que apagar nem agendar.
    return;
  }
  await prepararCanal();
  const agendados = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of agendados) {
    if (n.identifier?.startsWith(prefixo)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  if (lista.some((l) => l.categoria)) await prepararCategorias();
  for (const l of lista) {
    await Notifications.scheduleNotificationAsync({
      identifier: l.id,
      content: {
        title: l.titulo,
        body: l.corpo,
        data: l.dados,
        sound: 'default',
        ...(l.categoria ? { categoryIdentifier: l.categoria } : {}),
      },
      // Remédio contínuo (1.23.0): repete todo dia, sozinho.
      trigger: l.diario
        ? { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: l.diario.hora, minute: l.diario.minuto, channelId: CANAL }
        : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: l.quando, channelId: CANAL },
    });
  }
  assinaturas[prefixo] = assinatura;
}

export function agendarLembretes(prefixo, lembretes) {
  if (!DISPONIVEL) return Promise.resolve();
  fila = fila
    .then(() => sincronizar(prefixo, lembretes))
    .catch((e) => console.warn('Lembretes não agendados:', e?.message));
  return fila;
}

// Ao sair da conta: os avisos dela não podem ficar no celular.
export function apagarLembretes(prefixo) {
  if (!DISPONIVEL) return Promise.resolve();
  fila = fila
    .then(async () => {
      const agendados = await Notifications.getAllScheduledNotificationsAsync();
      for (const n of agendados) {
        if (n.identifier?.startsWith(prefixo)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
      }
      delete assinaturas[prefixo];
    })
    .catch((e) => console.warn('Lembretes não apagados:', e?.message));
  return fila;
}

// ---------- Toque no aviso ----------
// Chama `funcao(dados, acao, notificacao)` quando a pessoa toca num aviso ou
// num botão dele (`acao`: null = toque no aviso; ACAO_TOMEI / ACAO_ADIAR / ACAO_PAGUEI / ACAO_FEITO / ACAO_MAIS / ACAO_META) —
// inclusive o que abriu o app fechado (fica guardado até ser tratado).
export function ouvirToques(funcao) {
  if (!DISPONIVEL) return () => {};
  const tratar = (resposta) => {
    if (!resposta) return;
    const acao = resposta.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER ? null : resposta.actionIdentifier;
    if (acao && ![ACAO_TOMEI, ACAO_ADIAR, ACAO_PAGUEI, ACAO_FEITO, ACAO_MAIS, ACAO_META, ACAO_CONSEGUI, ACAO_QUEBREI, ACAO_COMECEI].includes(acao)) return;
    try {
      Notifications.clearLastNotificationResponse();
    } catch {
      // versão sem a função: o pior é abrir a mesma tela de novo na próxima vez
    }
    // Botão tocado: o aviso sai da bandeja (no Android ele fica).
    if (acao) Notifications.dismissNotificationAsync(resposta.notification?.request?.identifier).catch(() => {});
    funcao(resposta.notification?.request?.content?.data || {}, acao, resposta.notification);
  };
  try {
    tratar(Notifications.getLastNotificationResponse());
  } catch {
    // sem resposta guardada
  }
  const assinatura = Notifications.addNotificationResponseReceivedListener(tratar);
  return () => assinatura.remove();
}

import { Platform } from 'react-native';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { CHANGELOG } from '../config/changelog';
import { montarRegistroErro } from './protecaoDeErro';

// Grava o erro de tela na coleção registrosErro (anônima, só gravação — ver
// firestore.rules). Nunca lança: registrar é um extra, não pode criar um
// segundo erro. Só com login (a regra exige) e fora do modo de
// desenvolvimento (no dev o erro já aparece no terminal).
export async function registrarErro(erro, tela) {
  if (__DEV__ || !auth.currentUser) return;
  try {
    await addDoc(collection(db, 'registrosErro'), {
      ...montarRegistroErro({
        erro,
        tela,
        versaoApp: CHANGELOG[0]?.versao,
        plataforma: Platform.OS,
      }),
      criadoEm: serverTimestamp(),
    });
  } catch (e) {
    console.warn('Erro não foi registrado:', e?.message);
  }
}

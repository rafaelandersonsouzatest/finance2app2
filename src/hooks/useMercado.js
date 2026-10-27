import { useState, useEffect } from 'react';
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  limit,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../auth/useAuth';
import { getBasePath } from '../utils/firestorePaths';
import { normalizarParaISO } from '../utils/formatarData';
import { chaveProduto, totalItemCentavos } from '../utils/mercado';

// Módulo Mercado (2026-10-26). Duas coleções em users/{uid}:
//   - listasCompras: cada lista ("Mercado do mês", "Feira"…), com os itens
//     dentro do próprio documento (uma lista raramente passa de 100 itens);
//   - comprasMercado: cada compra finalizada — o que foi comprado, onde, quando
//     e por quanto. É daqui que saem o histórico e a comparação de preço e o
//     autocompletar do que a pessoa já comprou (utils/mercado.js).
// Ao finalizar, o que estava no carrinho vira uma compra e fica na lista como
// "comprado" (para reaproveitar a lista no mês seguinte — "Comprar de novo"
// desmarca); o que não foi pego continua como estava (regras do usuário).
// Registrar a compra em Finanças é feito pela tela, com os hooks de Finanças.

// Quantas compras antigas carregar para comparar preços (as mais recentes).
const LIMITE_COMPRAS = 100;

export const useMercado = () => {
  const { user } = useAuth();
  const [listas, setListas] = useState([]);
  const [compras, setCompras] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setListas([]);
      setCompras([]);
      setLoading(false);
      return;
    }
    const basePath = getBasePath(user);

    const pararListas = onSnapshot(
      collection(db, `${basePath}/listasCompras`),
      (snap) => {
        const dados = snap.docs.map((d) => ({ id: d.id, itens: [], ...d.data() }));
        // Ordem de criação (mais antiga em cima); ordenado aqui para não
        // depender de índice no Firestore.
        dados.sort((a, b) => (a.criadoEm?.seconds ?? Infinity) - (b.criadoEm?.seconds ?? Infinity));
        setListas(dados);
        setLoading(false);
      },
      (err) => {
        console.error('Erro ao carregar listas de compras:', err);
        setLoading(false);
      }
    );

    const pararCompras = onSnapshot(
      query(collection(db, `${basePath}/comprasMercado`), orderBy('data', 'desc'), limit(LIMITE_COMPRAS)),
      (snap) => setCompras(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Erro ao carregar compras do mercado:', err)
    );

    return () => {
      pararListas();
      pararCompras();
    };
  }, [user]);

  const caminho = (colecao) => `${getBasePath(user)}/${colecao}`;

  const criarLista = async (nome) => {
    const ref = await addDoc(collection(db, `${getBasePath(user)}/listasCompras`), {
      nome: nome.trim(),
      mercado: '',
      itens: [],
      criadoEm: serverTimestamp(),
      atualizadoEm: serverTimestamp(),
    });
    return ref.id;
  };

  const atualizarLista = (listaId, dados) =>
    updateDoc(doc(db, caminho('listasCompras'), listaId), { ...dados, atualizadoEm: serverTimestamp() });

  const excluirLista = (listaId) => deleteDoc(doc(db, caminho('listasCompras'), listaId));

  // Finaliza a compra: grava o que estava no carrinho em comprasMercado e
  // marca esses itens como comprados na lista — as duas coisas juntas (lote),
  // para nunca um item ser registrado duas vezes nem ficar sem registro.
  // `lancamento`: onde a compra foi registrada em Finanças ('gasto' |
  // 'cartao' | null = não registrou).
  const finalizarCompra = async (lista, { mercado, lancamento }) => {
    const comprados = lista.itens.filter((i) => i.noCarrinho && !i.comprado);
    // Os comprados continuam na lista, marcados como "comprado", para
    // reaproveitar a lista na próxima compra ("Comprar de novo").
    const itensDepois = lista.itens.map((i) =>
      i.noCarrinho && !i.comprado ? { ...i, noCarrinho: false, comprado: true } : i
    );
    const lote = writeBatch(db);
    const compraRef = doc(collection(db, caminho('comprasMercado')));
    lote.set(compraRef, {
      listaId: lista.id,
      listaNome: lista.nome,
      mercado: (mercado || '').trim(),
      data: normalizarParaISO(new Date()),
      totalCentavos: comprados.reduce((s, i) => s + totalItemCentavos(i), 0),
      lancamento: lancamento || null,
      itens: comprados.map((i) => ({
        chave: chaveProduto(i.nome, i.tamanho),
        nome: i.nome,
        tamanho: i.tamanho || '',
        quantidade: i.quantidade,
        unidade: i.unidade,
        secao: i.secao || 'outros',
        codigoBarras: i.codigoBarras || null,
        precoCentavos: Number.isFinite(i.precoCentavos) ? i.precoCentavos : null,
        totalCentavos: totalItemCentavos(i),
      })),
      criadoEm: serverTimestamp(),
    });
    lote.update(doc(db, caminho('listasCompras'), lista.id), {
      itens: itensDepois,
      mercado: (mercado || '').trim(),
      atualizadoEm: serverTimestamp(),
    });
    await lote.commit();
  };

  return { listas, compras, loading, criarLista, atualizarLista, excluirLista, finalizarCompra };
};

// Testes das regras de segurança do Firestore (firestore.rules, na raiz).
// Rodam contra o emulador local — nunca tocam no banco real:
//   cd functions && npm run test:regras
const fs = require("fs");
const path = require("path");
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require("@firebase/rules-unit-testing");
const {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  writeBatch,
  addDoc,
  serverTimestamp,
  Timestamp,
} = require("firebase/firestore");

const CPF = "12345678909";
const OUTRO_CPF = "98765432100";

let ambiente;

beforeAll(async () => {
  ambiente = await initializeTestEnvironment({
    projectId: "demo-regras",
    firestore: {
      rules: fs.readFileSync(path.join(__dirname, "..", "..", "firestore.rules"), "utf8"),
    },
  });
});

afterAll(async () => {
  await ambiente.cleanup();
});

beforeEach(async () => {
  await ambiente.clearFirestore();
});

const comoUsuario = (uid) => ambiente.authenticatedContext(uid).firestore();
const semLogin = () => ambiente.unauthenticatedContext().firestore();

// Cria dados sem passar pelas regras (estado inicial dos testes).
const prepararDados = (fn) =>
  ambiente.withSecurityRulesDisabled((contexto) => fn(contexto.firestore()));

describe("users/{uid} — dados de cada usuário", () => {
  it("o dono lê e grava o próprio perfil e as subcoleções", async () => {
    const db = comoUsuario("ana");
    await assertSucceeds(setDoc(doc(db, "users/ana"), { apelido: "Ana" }));
    await assertSucceeds(getDoc(doc(db, "users/ana")));
    await assertSucceeds(setDoc(doc(db, "users/ana/gastos/g1"), { valor: 10 }));
    await assertSucceeds(getDocs(collection(db, "users/ana/gastos")));
  });

  it("outro usuário não lê nem grava", async () => {
    await prepararDados((db) => setDoc(doc(db, "users/ana/gastos/g1"), { valor: 10 }));
    const bruno = comoUsuario("bruno");
    await assertFails(getDoc(doc(bruno, "users/ana")));
    await assertFails(getDoc(doc(bruno, "users/ana/gastos/g1")));
    await assertFails(getDocs(collection(bruno, "users/ana/gastos")));
    await assertFails(setDoc(doc(bruno, "users/ana/gastos/g2"), { valor: 99 }));
  });

  it("sem login não acessa nada", async () => {
    await prepararDados((db) => setDoc(doc(db, "users/ana"), { apelido: "Ana" }));
    await assertFails(getDoc(doc(semLogin(), "users/ana")));
    await assertFails(setDoc(doc(semLogin(), "users/ana"), { apelido: "X" }));
  });

  it("o dono exclui o próprio perfil (exclusão de conta)", async () => {
    await prepararDados((db) => setDoc(doc(db, "users/ana"), PERFIL_ANA));
    await assertSucceeds(deleteDoc(doc(comoUsuario("ana"), "users/ana")));
  });
});

// Perfil como o app grava hoje (src/auth/useAuth.js).
const PERFIL_ANA = {
  uid: "ana",
  apelido: "Ana",
  tipoUsuario: "pessoa_fisica",
  plano: "free",
  tenantId: "ana",
  documento: CPF,
  tipoDocumento: "cpf",
  primeiroAcesso: true,
  jaViuOnboarding: false,
};

describe("users/{uid} — campos protegidos (plano, testador, tenantId, documento)", () => {
  it("cadastro de verdade (perfil + reserva do CPF no mesmo lote) continua funcionando", async () => {
    const db = comoUsuario("ana");
    const lote = writeBatch(db);
    lote.set(doc(db, "users/ana"), PERFIL_ANA);
    lote.set(doc(db, `documentosCadastrados/${CPF}`), { reservado: true });
    await assertSucceeds(lote.commit());
  });

  it("perfil criado no primeiro login (criarUserProfileSeNaoExistir) continua funcionando", async () => {
    const { documento, tipoDocumento, ...semDocumento } = PERFIL_ANA;
    await assertSucceeds(setDoc(doc(comoUsuario("ana"), "users/ana"), { ...semDocumento, documento: "" }));
  });

  it("não cria a conta já premium, testadora ou com o tenantId de outra pessoa", async () => {
    const db = comoUsuario("ana");
    await assertFails(setDoc(doc(db, "users/ana"), { ...PERFIL_ANA, plano: "premium" }));
    await assertFails(setDoc(doc(db, "users/ana"), { ...PERFIL_ANA, testador: true }));
    await assertFails(setDoc(doc(db, "users/ana"), { ...PERFIL_ANA, testador: false }));
    await assertFails(setDoc(doc(db, "users/ana"), { ...PERFIL_ANA, tenantId: "bruno" }));
  });

  it("as gravações que o app faz no perfil continuam funcionando", async () => {
    await prepararDados((db) => setDoc(doc(db, "users/ana"), PERFIL_ANA));
    const db = comoUsuario("ana");
    await assertSucceeds(updateDoc(doc(db, "users/ana"), { apelido: "Aninha" })); // Conta, Membros
    await assertSucceeds(updateDoc(doc(db, "users/ana"), { avatarUrl: "seed:ana" })); // avatar
    await assertSucceeds(setDoc(doc(db, "users/ana"), { jaViuOnboarding: true }, { merge: true })); // onboarding
    await assertSucceeds(updateDoc(doc(db, "users/ana"), { codigoConexao: "ABC123" })); // Conexões
  });

  it("não muda nenhum campo protegido depois de criado", async () => {
    await prepararDados((db) => setDoc(doc(db, "users/ana"), PERFIL_ANA));
    const db = comoUsuario("ana");
    await assertFails(updateDoc(doc(db, "users/ana"), { plano: "premium" }));
    await assertFails(updateDoc(doc(db, "users/ana"), { testador: true }));
    await assertFails(updateDoc(doc(db, "users/ana"), { tenantId: "bruno" }));
    await assertFails(updateDoc(doc(db, "users/ana"), { documento: OUTRO_CPF }));
    await assertFails(setDoc(doc(db, "users/ana"), { ...PERFIL_ANA, plano: "premium" }));
  });

  it("testador ligado pelo console continua ligado quando a pessoa edita o resto", async () => {
    await prepararDados((db) => setDoc(doc(db, "users/ana"), { ...PERFIL_ANA, testador: true }));
    const db = comoUsuario("ana");
    await assertSucceeds(updateDoc(doc(db, "users/ana"), { apelido: "Aninha" }));
    await assertFails(updateDoc(doc(db, "users/ana"), { testador: false }));
  });

  it("conta antiga sem os campos protegidos edita o apelido, mas não ganha os campos", async () => {
    await prepararDados((db) => setDoc(doc(db, "users/ana"), { apelido: "Ana" }));
    const db = comoUsuario("ana");
    await assertSucceeds(updateDoc(doc(db, "users/ana"), { apelido: "Aninha" }));
    await assertFails(updateDoc(doc(db, "users/ana"), { plano: "premium" }));
    await assertFails(updateDoc(doc(db, "users/ana"), { testador: true }));
  });

  it("não troca o CPF do perfil para apagar a reserva de outra pessoa", async () => {
    await prepararDados(async (db) => {
      await setDoc(doc(db, "users/ana"), PERFIL_ANA);
      await setDoc(doc(db, `documentosCadastrados/${OUTRO_CPF}`), { reservado: true });
    });
    const db = comoUsuario("ana");
    await assertFails(updateDoc(doc(db, "users/ana"), { documento: OUTRO_CPF }));
    await assertFails(deleteDoc(doc(db, `documentosCadastrados/${OUTRO_CPF}`)));
  });
});

describe("documentosCadastrados — reserva de CPF/CNPJ", () => {
  // Mesmo lote do cadastro em src/auth/useAuth.js (register).
  const cadastrar = (db, uid, cpfDoPerfil, cpfDaReserva) => {
    const lote = writeBatch(db);
    lote.set(doc(db, `users/${uid}`), { documento: cpfDoPerfil });
    lote.set(doc(db, `documentosCadastrados/${cpfDaReserva}`), { reservado: true });
    return lote.commit();
  };

  it("cadastro com o próprio CPF reserva o documento", async () => {
    await assertSucceeds(cadastrar(comoUsuario("ana"), "ana", CPF, CPF));
  });

  it("não reserva um CPF diferente do perfil (CPF de outra pessoa)", async () => {
    await assertFails(cadastrar(comoUsuario("ana"), "ana", CPF, OUTRO_CPF));
  });

  it("não reserva sem criar o perfil no mesmo lote", async () => {
    const db = comoUsuario("ana");
    await assertFails(setDoc(doc(db, `documentosCadastrados/${CPF}`), { reservado: true }));
  });

  it("depois de cadastrado, não reserva outro CPF trocando o do perfil", async () => {
    await prepararDados((db) => setDoc(doc(db, "users/ana"), { documento: CPF }));
    const db = comoUsuario("ana");
    const lote = writeBatch(db);
    lote.update(doc(db, "users/ana"), { documento: OUTRO_CPF });
    lote.set(doc(db, `documentosCadastrados/${OUTRO_CPF}`), { reservado: true });
    await assertFails(lote.commit());
  });

  it("não aceita campos extras na reserva", async () => {
    const db = comoUsuario("ana");
    const lote = writeBatch(db);
    lote.set(doc(db, "users/ana"), { documento: CPF });
    lote.set(doc(db, `documentosCadastrados/${CPF}`), { reservado: true, nome: "Ana" });
    await assertFails(lote.commit());
  });

  it("consulta de um CPF conhecido funciona sem login (é antes da conta existir)", async () => {
    await prepararDados((db) => setDoc(doc(db, `documentosCadastrados/${CPF}`), { reservado: true }));
    await assertSucceeds(getDoc(doc(semLogin(), `documentosCadastrados/${CPF}`)));
  });

  it("ninguém lista nem altera as reservas", async () => {
    await prepararDados((db) => setDoc(doc(db, `documentosCadastrados/${CPF}`), { reservado: true }));
    const db = comoUsuario("ana");
    await assertFails(getDocs(collection(db, "documentosCadastrados")));
    await assertFails(updateDoc(doc(db, `documentosCadastrados/${CPF}`), { reservado: false }));
  });

  it("ao excluir a conta, o dono apaga a reserva do PRÓPRIO CPF", async () => {
    await prepararDados(async (db) => {
      await setDoc(doc(db, "users/ana"), { documento: CPF });
      await setDoc(doc(db, `documentosCadastrados/${CPF}`), { reservado: true });
    });
    await assertSucceeds(deleteDoc(doc(comoUsuario("ana"), `documentosCadastrados/${CPF}`)));
  });

  it("não apaga a reserva do CPF de outra pessoa", async () => {
    await prepararDados(async (db) => {
      await setDoc(doc(db, "users/ana"), { documento: CPF });
      await setDoc(doc(db, `documentosCadastrados/${OUTRO_CPF}`), { reservado: true });
    });
    await assertFails(deleteDoc(doc(comoUsuario("ana"), `documentosCadastrados/${OUTRO_CPF}`)));
    await assertFails(deleteDoc(doc(semLogin(), `documentosCadastrados/${OUTRO_CPF}`)));
  });
});

describe("codigosConexao — código de conexão (Colaboração)", () => {
  it("cria o próprio código, só com o uid", async () => {
    await assertSucceeds(setDoc(doc(comoUsuario("ana"), "codigosConexao/ABC123"), { uid: "ana" }));
  });

  it("não cria código em nome de outra pessoa nem com campos extras", async () => {
    await assertFails(setDoc(doc(comoUsuario("ana"), "codigosConexao/ABC123"), { uid: "bruno" }));
    await assertFails(
      setDoc(doc(comoUsuario("ana"), "codigosConexao/XYZ999"), { uid: "ana", extra: 1 })
    );
  });

  it("consulta exige login; listar nunca", async () => {
    await prepararDados((db) => setDoc(doc(db, "codigosConexao/ABC123"), { uid: "ana" }));
    await assertSucceeds(getDoc(doc(comoUsuario("bruno"), "codigosConexao/ABC123")));
    await assertFails(getDoc(doc(semLogin(), "codigosConexao/ABC123")));
    await assertFails(getDocs(collection(comoUsuario("bruno"), "codigosConexao")));
  });
});

describe("motivosExclusao — motivo (anônimo) ao excluir a conta", () => {
  const motivo = (extra = {}) => ({
    motivo: "nao_uso_mais",
    detalhe: "Faltou X",
    criadoEm: serverTimestamp(),
    versaoApp: "0.9.0",
    plataforma: "ios",
    ...extra,
  });

  it("usuário logado grava um motivo anônimo", async () => {
    await assertSucceeds(addDoc(collection(comoUsuario("ana"), "motivosExclusao"), motivo()));
  });

  it("sem detalhe também vale", async () => {
    const { detalhe, ...semDetalhe } = motivo();
    await assertSucceeds(addDoc(collection(comoUsuario("ana"), "motivosExclusao"), semDetalhe));
  });

  it("não aceita dado que identifique a pessoa (campo extra)", async () => {
    await assertFails(
      addDoc(collection(comoUsuario("ana"), "motivosExclusao"), motivo({ email: "ana@x.com" }))
    );
  });

  it("não aceita texto gigante nem data inventada pelo celular", async () => {
    const db = comoUsuario("ana");
    await assertFails(addDoc(collection(db, "motivosExclusao"), motivo({ detalhe: "x".repeat(1001) })));
    await assertFails(
      addDoc(collection(db, "motivosExclusao"), motivo({ criadoEm: Timestamp.fromDate(new Date(2020, 0, 1)) }))
    );
  });

  it("sem login não grava; ninguém lê, altera ou apaga", async () => {
    await assertFails(addDoc(collection(semLogin(), "motivosExclusao"), motivo()));
    await prepararDados((db) => setDoc(doc(db, "motivosExclusao/m1"), { motivo: "outro" }));
    const db = comoUsuario("ana");
    await assertFails(getDoc(doc(db, "motivosExclusao/m1")));
    await assertFails(getDocs(collection(db, "motivosExclusao")));
    await assertFails(updateDoc(doc(db, "motivosExclusao/m1"), { motivo: "x" }));
    await assertFails(deleteDoc(doc(db, "motivosExclusao/m1")));
  });
});

describe("registrosErro — erro de tela (anônimo) da rede de proteção", () => {
  const registro = (extra = {}) => ({
    tela: "Saidas",
    mensagem: "Cannot read property 'interpolate' of undefined",
    versaoApp: "1.10.3",
    plataforma: "ios",
    criadoEm: serverTimestamp(),
    ...extra,
  });

  it("usuário logado grava um erro anônimo", async () => {
    await assertSucceeds(addDoc(collection(comoUsuario("ana"), "registrosErro"), registro()));
  });

  it("não aceita dado que identifique a pessoa (campo extra)", async () => {
    await assertFails(addDoc(collection(comoUsuario("ana"), "registrosErro"), registro({ uid: "ana" })));
  });

  it("não aceita texto gigante, tipo errado nem data inventada pelo celular", async () => {
    const db = comoUsuario("ana");
    await assertFails(addDoc(collection(db, "registrosErro"), registro({ mensagem: "x".repeat(501) })));
    await assertFails(addDoc(collection(db, "registrosErro"), registro({ tela: "x".repeat(61) })));
    await assertFails(addDoc(collection(db, "registrosErro"), registro({ versaoApp: 1103 })));
    await assertFails(
      addDoc(collection(db, "registrosErro"), registro({ criadoEm: Timestamp.fromDate(new Date(2020, 0, 1)) }))
    );
  });

  it("sem login não grava; ninguém lê, altera ou apaga", async () => {
    await assertFails(addDoc(collection(semLogin(), "registrosErro"), registro()));
    await prepararDados((db) => setDoc(doc(db, "registrosErro/e1"), { tela: "Resumo" }));
    const db = comoUsuario("ana");
    await assertFails(getDoc(doc(db, "registrosErro/e1")));
    await assertFails(getDocs(collection(db, "registrosErro")));
    await assertFails(updateDoc(doc(db, "registrosErro/e1"), { tela: "x" }));
    await assertFails(deleteDoc(doc(db, "registrosErro/e1")));
  });
});

describe("produtosCodigo — catálogo compartilhado de códigos de barras (Mercado)", () => {
  const PRODUTO = { nome: "Arroz Tio João", tamanho: "5 kg", unidade: "pct", secao: "mercearia" };
  const novo = () => ({ ...PRODUTO, criadoEm: serverTimestamp() });

  it("cadastra um código novo, no formato certo", async () => {
    await assertSucceeds(setDoc(doc(comoUsuario("ana"), "produtosCodigo/7891000100103"), novo()));
  });

  it("não edita nem apaga um código já cadastrado (nem quem cadastrou)", async () => {
    await prepararDados((db) => setDoc(doc(db, "produtosCodigo/7891000100103"), { ...PRODUTO, criadoEm: Timestamp.now() }));
    for (const uid of ["ana", "bruno"]) {
      const db = comoUsuario(uid);
      await assertFails(setDoc(doc(db, "produtosCodigo/7891000100103"), { ...novo(), nome: "Outro nome" }));
      await assertFails(updateDoc(doc(db, "produtosCodigo/7891000100103"), { nome: "Outro nome" }));
      await assertFails(deleteDoc(doc(db, "produtosCodigo/7891000100103")));
    }
  });

  it("consulta um código exige login; listar a base inteira nunca", async () => {
    await prepararDados((db) => setDoc(doc(db, "produtosCodigo/7891000100103"), { ...PRODUTO, criadoEm: Timestamp.now() }));
    await assertSucceeds(getDoc(doc(comoUsuario("bruno"), "produtosCodigo/7891000100103")));
    await assertFails(getDoc(doc(semLogin(), "produtosCodigo/7891000100103")));
    await assertFails(getDocs(collection(comoUsuario("bruno"), "produtosCodigo")));
  });

  it("recusa campo extra (ex.: preço), campo faltando, nome vazio ou gigante e data falsa", async () => {
    const db = comoUsuario("ana");
    const ref = doc(db, "produtosCodigo/7891000100103");
    await assertFails(setDoc(ref, { ...novo(), precoCentavos: 2990 }));
    await assertFails(setDoc(ref, { nome: "Arroz", criadoEm: serverTimestamp() }));
    await assertFails(setDoc(ref, { ...novo(), nome: "" }));
    await assertFails(setDoc(ref, { ...novo(), nome: "x".repeat(101) }));
    await assertFails(setDoc(ref, { ...novo(), nome: 123 }));
    await assertFails(setDoc(ref, { ...PRODUTO, criadoEm: Timestamp.fromDate(new Date(2020, 0, 1)) }));
  });

  it("recusa código fora do formato e cadastro sem login", async () => {
    await assertFails(setDoc(doc(comoUsuario("ana"), "produtosCodigo/1234567"), novo()));
    await assertFails(setDoc(doc(comoUsuario("ana"), "produtosCodigo/ABC12345678"), novo()));
    await assertFails(setDoc(doc(semLogin(), "produtosCodigo/7891000100103"), novo()));
  });

  it("o catálogo pessoal fica com o dono (correção de nome só para ele)", async () => {
    await assertSucceeds(setDoc(doc(comoUsuario("ana"), "users/ana/produtosCodigo/7891000100103"), { ...PRODUTO, nome: "Meu arroz" }));
    await assertSucceeds(setDoc(doc(comoUsuario("ana"), "users/ana/produtosCodigo/7891000100103"), { ...PRODUTO, nome: "Corrigido" }));
    await assertFails(getDoc(doc(comoUsuario("bruno"), "users/ana/produtosCodigo/7891000100103")));
  });
});

describe("reportesProduto — aviso (anônimo) de produto errado no catálogo", () => {
  const AVISO = { codigo: "7891000100103", nomeCatalogo: "Arroz", nomeSugerido: "Feijão Carioca" };
  const novo = () => ({ ...AVISO, criadoEm: serverTimestamp() });

  it("envia o aviso logado, no formato certo (nome sugerido pode ser vazio)", async () => {
    await assertSucceeds(addDoc(collection(comoUsuario("ana"), "reportesProduto"), novo()));
    await assertSucceeds(addDoc(collection(comoUsuario("ana"), "reportesProduto"), { ...novo(), nomeSugerido: "" }));
  });

  it("recusa sem login, campo extra, campo faltando, código inválido, nome gigante e data falsa", async () => {
    const col = collection(comoUsuario("ana"), "reportesProduto");
    await assertFails(addDoc(collection(semLogin(), "reportesProduto"), novo()));
    await assertFails(addDoc(col, { ...novo(), uid: "ana" }));
    await assertFails(addDoc(col, { codigo: "7891000100103", criadoEm: serverTimestamp() }));
    await assertFails(addDoc(col, { ...novo(), codigo: "123" }));
    await assertFails(addDoc(col, { ...novo(), nomeSugerido: "x".repeat(101) }));
    await assertFails(addDoc(col, { ...AVISO, criadoEm: Timestamp.fromDate(new Date(2020, 0, 1)) }));
  });

  it("ninguém lê, lista, edita ou apaga pelo app", async () => {
    await prepararDados((db) => setDoc(doc(db, "reportesProduto/r1"), { ...AVISO, criadoEm: Timestamp.now() }));
    const db = comoUsuario("ana");
    await assertFails(getDoc(doc(db, "reportesProduto/r1")));
    await assertFails(getDocs(collection(db, "reportesProduto")));
    await assertFails(updateDoc(doc(db, "reportesProduto/r1"), { nomeSugerido: "x" }));
    await assertFails(deleteDoc(doc(db, "reportesProduto/r1")));
  });
});

describe("qualquer outro caminho", () => {
  it("é bloqueado (ex.: tenants/ do futuro Modo Família)", async () => {
    const db = comoUsuario("ana");
    await assertFails(setDoc(doc(db, "tenants/ana"), { nome: "Família" }));
    await assertFails(getDoc(doc(db, "tenants/ana")));
    await assertFails(setDoc(doc(db, "qualquerCoisa/x"), { a: 1 }));
  });
});

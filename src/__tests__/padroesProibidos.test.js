// Padrões de código que já causaram bug e não devem voltar.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');

function arquivosJs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const caminho = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : arquivosJs(caminho);
    return e.name.endsWith('.js') ? [caminho] : [];
  });
}

function ocorrencias(padrao) {
  return arquivosJs(RAIZ).flatMap((arquivo) =>
    fs
      .readFileSync(arquivo, 'utf8')
      .split(/\r?\n/)
      .flatMap((linha, i) => {
        if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(linha)) return [];
        return padrao.test(linha)
          ? [`${path.relative(RAIZ, arquivo).replace(/\\/g, '/')} linha ${i + 1}`]
          : [];
      })
  );
}

describe('padrões proibidos', () => {
  // `import('react-native')` dinâmico: no iPhone falhava no toque (botões
  // "Valor Total / Valor da Parcela" sem resposta, 2026-10-15) e copiava o
  // react-native inteiro, disparando avisos de componentes descontinuados.
  // Importe no topo do arquivo: import { X } from 'react-native'.
  it("nenhum import('react-native') dinâmico", () => {
    expect(ocorrencias(/import\(\s*['"]react-native['"]\s*\)/)).toEqual([]);
  });

  // Data (yyyy-mm-dd) cortada do toISOString(): é o dia em UTC — no Brasil,
  // das 21h à meia-noite vira o dia seguinte (data de pagamento errada,
  // 2026-10-20). Use normalizarParaISO(data) de utils/formatarData.js, que
  // usa o horário do celular. (toISOString() inteiro, como carimbo de
  // horário, continua permitido.)
  it('nenhuma data cortada do toISOString()', () => {
    expect(ocorrencias(/toISOString\(\)\s*\.\s*(split\(\s*['"]T['"]\s*\)|slice\(\s*0\s*,\s*10\s*\)|substring\(\s*0\s*,\s*10\s*\))/)).toEqual([]);
  });

  // react-native-modal: abandonada e quebrada no React Native 0.88 (usa o
  // InteractionManager, removido) — removida em 2026-10-25. Use a
  // JanelaModal (components/JanelaModal.js).
  it('nenhum import da react-native-modal', () => {
    expect(ocorrencias(/from\s+['"]react-native-modal['"]|require\(\s*['"]react-native-modal['"]\s*\)/)).toEqual([]);
  });
});

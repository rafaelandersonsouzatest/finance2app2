import { View, Text, TextInput } from 'react-native';
import SeletorNumero from '../SeletorNumero';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

// Campos de medida (1.19.4 — saiu do ComoFoiModal para ser usado também no
// AdicionarMedidaModal): peso, altura, cabeça, cintura, gordura, pressão,
// batimentos, saturação, glicemia, altura uterina, batimentos do bebê e grau
// dos óculos. `campos`: quais mostrar ({ peso: true, grau: true, ... } — ver
// camposDaConsulta em utils/saude.js). `valores`: { medidas, sinais, grau }
// em texto (valoresParaFormulario); quem chama converte com valoresParaSalvar.
// Peso, altura, cabeça, cintura e grau são ROLETA (SeletorNumero — pedido do
// usuário: digitar errava a vírgula, 124 em vez de 12,4); `iniciais`
// ({ peso, altura, ... } — valoresIniciais em utils/crescimento.js) é onde
// cada uma abre quando vazia. `bebe`: peso com 3 casas (3,420 kg — 1.20.10). O resto
// (números inteiros, sem vírgula para errar) continua digitado.

const texto = (n) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
const grauTexto = (n) => (n === null || n === undefined ? '' : (n > 0 ? '+' : '') + n.toFixed(2).replace('.', ','));
const olhoVazio = { esferico: '', cilindrico: '', eixo: '' };
const SO_NUMERO = /[^0-9,.]/g;

// Faixas das roletas (contas em utils/roletaNumero.js).
const ROLETA = {
  peso: { min: 0, max: 250, casas: 1 },
  pesoBebe: { min: 0, max: 30, casas: 3, digitos: true }, // 3,420 kg (1.20.10)
  altura: { min: 30, max: 230, casas: 1 },
  perimetroCefalico: { min: 20, max: 65, casas: 1 },
  cintura: { min: 30, max: 200, casas: 1 },
  esferico: { min: -20, max: 20, passo: 0.25, casas: 2, comSinal: true },
  cilindrico: { min: -10, max: 10, passo: 0.25, casas: 2, comSinal: true },
  adicao: { min: 0, max: 4, passo: 0.25, casas: 2, comSinal: true },
  eixo: { min: 0, max: 180, passo: 1, casas: 0 },
};
const INICIAL_GRAU = { esferico: 0, cilindrico: 0, adicao: 1, eixo: 90 };

// Registro salvo (consulta ou avulso) → textos do formulário.
export function valoresParaFormulario(registro) {
  const m = registro?.medidas || {};
  const s = registro?.sinais || {};
  const g = registro?.grau || {};
  const olho = (o) => (o ? { esferico: grauTexto(o.esferico), cilindrico: grauTexto(o.cilindrico), eixo: texto(o.eixo) } : olhoVazio);
  return {
    medidas: {
      peso: texto(m.peso),
      altura: texto(m.altura),
      perimetroCefalico: texto(m.perimetroCefalico),
      cintura: texto(m.cintura),
      gordura: texto(m.gordura),
    },
    sinais: {
      pressaoSistolica: texto(s.pressaoSistolica),
      pressaoDiastolica: texto(s.pressaoDiastolica),
      frequencia: texto(s.frequencia),
      saturacao: texto(s.saturacao),
      glicemia: texto(s.glicemia),
      alturaUterina: texto(s.alturaUterina),
      bcf: texto(s.bcf),
    },
    grau: { od: olho(g.od), oe: olho(g.oe), adicao: grauTexto(g.adicao) },
  };
}

export const temCampoDeMedida = (c) =>
  c.peso || c.altura || c.perimetroCefalico || c.cintura || c.gordura || c.pressao || c.frequencia || c.saturacao || c.glicemia || c.alturaUterina || c.bcf;

export default function CamposMedidas({ campos, valores, setValores, comTitulos = true, iniciais = {}, bebe = false }) {
  const mudar = (grupo, chave, v) => setValores((x) => ({ ...x, [grupo]: { ...x[grupo], [chave]: v } }));

  const roleta = (chave, rotulo, valor, aoMudar, config, inicial, unidade = '') => (
    <View style={{ flex: 1 }} key={chave}>
      <Text style={globalStyles.label} numberOfLines={1}>
        {rotulo}
      </Text>
      <SeletorNumero value={valor || ''} onChange={aoMudar} config={config} inicial={inicial} titulo={rotulo} unidade={unidade} />
    </View>
  );
  const numero = (chave, rotulo, valor, aoMudar, exemplo = '—') => (
    <View style={{ flex: 1 }} key={chave}>
      <Text style={globalStyles.label} numberOfLines={1}>
        {rotulo}
      </Text>
      <TextInput
        style={globalStyles.input}
        value={valor || ''}
        onChangeText={(v) => aoMudar(v.replace(SO_NUMERO, ''))}
        keyboardType="decimal-pad"
        placeholder={exemplo}
        placeholderTextColor={colors.textSecondary}
      />
    </View>
  );
  const medida = (chave, rotulo, exemplo) => numero(chave, rotulo, valores.medidas?.[chave], (v) => mudar('medidas', chave, v), exemplo);
  const medidaRoleta = (chave, rotulo, unidade) =>
    roleta(
      chave,
      rotulo,
      valores.medidas?.[chave],
      (v) => mudar('medidas', chave, v),
      chave === 'peso' && bebe ? ROLETA.pesoBebe : ROLETA[chave],
      iniciais[chave],
      unidade
    );
  const sinal = (chave, rotulo, exemplo) => numero(chave, rotulo, valores.sinais?.[chave], (v) => mudar('sinais', chave, v), exemplo);
  const grau = valores.grau || { od: olhoVazio, oe: olhoVazio, adicao: '' };
  const mudarGrau = (alterar) => setValores((x) => ({ ...x, grau: alterar(x.grau || { od: olhoVazio, oe: olhoVazio, adicao: '' }) }));
  const grauCampo = (olho, chave, rotulo) =>
    roleta(
      `${olho}-${chave}`,
      rotulo,
      grau[olho]?.[chave],
      (v) => mudarGrau((g) => ({ ...g, [olho]: { ...g[olho], [chave]: v } })),
      ROLETA[chave],
      INICIAL_GRAU[chave],
      chave === 'eixo' ? '°' : ''
    );
  const linha = (...filhos) => <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>{filhos.filter(Boolean)}</View>;
  const titulo = (t) => comTitulos && <Text style={[globalStyles.modalSectionTitle, { marginTop: 20 }]}>{t}</Text>;

  return (
    <>
      {temCampoDeMedida(campos) && (
        <>
          {titulo('Medidas (opcional)')}
          {(campos.peso || campos.altura || campos.perimetroCefalico) &&
            linha(
              campos.peso && medidaRoleta('peso', 'Peso', 'kg'),
              campos.altura && medidaRoleta('altura', 'Altura', 'cm'),
              campos.perimetroCefalico && medidaRoleta('perimetroCefalico', 'Cabeça', 'cm')
            )}
          {(campos.cintura || campos.gordura) &&
            linha(
              campos.cintura && medidaRoleta('cintura', 'Cintura', 'cm'),
              campos.gordura && medida('gordura', 'Gordura (%)', 'Ex: 22')
            )}
          {campos.pressao &&
            linha(
              sinal('pressaoSistolica', 'Pressão (máxima)', 'Ex: 12'),
              sinal('pressaoDiastolica', 'Pressão (mínima)', 'Ex: 8')
            )}
          {(campos.frequencia || campos.saturacao || campos.glicemia) &&
            linha(
              campos.frequencia && sinal('frequencia', 'Batimentos (bpm)', 'Ex: 72'),
              campos.saturacao && sinal('saturacao', 'Saturação (%)', 'Ex: 98'),
              campos.glicemia && sinal('glicemia', 'Glicemia (mg/dL)', 'Ex: 95')
            )}
          {(campos.alturaUterina || campos.bcf) &&
            linha(
              campos.alturaUterina && sinal('alturaUterina', 'Altura uterina (cm)', 'Ex: 28'),
              campos.bcf && sinal('bcf', 'Batimentos do bebê', 'Ex: 140')
            )}
        </>
      )}

      {campos.grau && (
        <>
          {titulo('Grau dos óculos (opcional)')}
          <Text style={globalStyles.helperText}>Copie da receita. Ex: -2,50 (miopia), +1,00 (hipermetropia).</Text>
          {[
            ['od', 'Olho direito'],
            ['oe', 'Olho esquerdo'],
          ].map(([olho, nome]) => (
            <View key={olho}>
              <Text style={[globalStyles.label, { marginTop: 8 }]}>{nome}</Text>
              {linha(grauCampo(olho, 'esferico', 'Esférico'), grauCampo(olho, 'cilindrico', 'Cilíndrico'), grauCampo(olho, 'eixo', 'Eixo'))}
            </View>
          ))}
          {linha(
            roleta('adicao', 'Adição (perto)', grau.adicao, (v) => mudarGrau((g) => ({ ...g, adicao: v })), ROLETA.adicao, INICIAL_GRAU.adicao),
            <View key="vazio1" style={{ flex: 1 }} />,
            <View key="vazio2" style={{ flex: 1 }} />
          )}
        </>
      )}
    </>
  );
}

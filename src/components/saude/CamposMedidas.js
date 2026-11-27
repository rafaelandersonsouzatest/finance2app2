import { View, Text, TextInput, Platform } from 'react-native';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

// Campos de medida (1.19.4 — saiu do ComoFoiModal para ser usado também no
// AdicionarMedidaModal): peso, altura, cabeça, cintura, gordura, pressão,
// batimentos, saturação, glicemia, altura uterina, batimentos do bebê e grau
// dos óculos. `campos`: quais mostrar ({ peso: true, grau: true, ... } — ver
// camposDaConsulta em utils/saude.js). `valores`: { medidas, sinais, grau }
// em texto (valoresParaFormulario); quem chama converte com valoresParaSalvar.

const texto = (n) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
const grauTexto = (n) => (n === null || n === undefined ? '' : (n > 0 ? '+' : '') + n.toFixed(2).replace('.', ','));
const olhoVazio = { esferico: '', cilindrico: '', eixo: '' };
// Grau tem sinal de menos: no iPhone o teclado decimal não tem "-".
const TECLADO_GRAU = Platform.select({ ios: 'numbers-and-punctuation', default: 'numeric' });
const SO_NUMERO = /[^0-9,.]/g;
const NUMERO_COM_SINAL = /[^0-9,.+\-−]/g;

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

export default function CamposMedidas({ campos, valores, setValores, comTitulos = true }) {
  const mudar = (grupo, chave, v) => setValores((x) => ({ ...x, [grupo]: { ...x[grupo], [chave]: v } }));

  const numero = (chave, rotulo, valor, aoMudar, opcoes = {}) => {
    const { exemplo = '—', teclado = 'decimal-pad', filtro = SO_NUMERO } = opcoes;
    return (
      <View style={{ flex: 1 }} key={chave}>
        <Text style={globalStyles.label} numberOfLines={1}>
          {rotulo}
        </Text>
        <TextInput
          style={globalStyles.input}
          value={valor || ''}
          onChangeText={(v) => aoMudar(v.replace(filtro, ''))}
          keyboardType={teclado}
          placeholder={exemplo}
          placeholderTextColor={colors.textSecondary}
        />
      </View>
    );
  };
  const medida = (chave, rotulo, exemplo) =>
    numero(chave, rotulo, valores.medidas?.[chave], (v) => mudar('medidas', chave, v), { exemplo });
  const sinal = (chave, rotulo, exemplo) =>
    numero(chave, rotulo, valores.sinais?.[chave], (v) => mudar('sinais', chave, v), { exemplo });
  const comSinal = { teclado: TECLADO_GRAU, filtro: NUMERO_COM_SINAL };
  const grau = valores.grau || { od: olhoVazio, oe: olhoVazio, adicao: '' };
  const grauCampo = (olho, chave, rotulo, exemplo) =>
    numero(
      `${olho}-${chave}`,
      rotulo,
      grau[olho]?.[chave],
      (v) => setValores((x) => ({ ...x, grau: { ...grau, [olho]: { ...grau[olho], [chave]: v } } })),
      chave === 'eixo' ? { exemplo } : { exemplo, ...comSinal }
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
              campos.peso && medida('peso', 'Peso (kg)', 'Ex: 12,4'),
              campos.altura && medida('altura', 'Altura (cm)', 'Ex: 85'),
              campos.perimetroCefalico && medida('perimetroCefalico', 'Cabeça (cm)', 'Ex: 46')
            )}
          {(campos.cintura || campos.gordura) &&
            linha(
              campos.cintura && medida('cintura', 'Cintura (cm)', 'Ex: 82'),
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
              {linha(
                grauCampo(olho, 'esferico', 'Esférico', '-2,50'),
                grauCampo(olho, 'cilindrico', 'Cilíndrico', '-0,75'),
                grauCampo(olho, 'eixo', 'Eixo (°)', '180')
              )}
            </View>
          ))}
          {linha(
            numero('adicao', 'Adição (perto)', grau.adicao, (v) => setValores((x) => ({ ...x, grau: { ...grau, adicao: v } })), {
              exemplo: '+1,50',
              ...comSinal,
            }),
            <View key="vazio1" style={{ flex: 1 }} />,
            <View key="vazio2" style={{ flex: 1 }} />
          )}
        </>
      )}
    </>
  );
}

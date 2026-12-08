import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import SeletorNumero from '../SeletorNumero';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { lerNumero, textoParaRoleta } from '../../utils/roletaNumero';
import { dppDaDum, dumDaDpp, dppDoUltrassom, idadeGestacional, textoIdade } from '../../utils/gestacao';

// Começar ou editar uma gestação (1.20.0; antes, 1.19.0, só a data prevista
// do parto). A data vem de um de 3 jeitos: primeiro dia da última
// menstruação, data prevista que o médico passou, ou um ultrassom (data do
// exame + idade no laudo). Peso de antes e altura: para a faixa de ganho de
// peso (opcionais).
//   `gestacao`: a que está sendo editada (null = nova)
//   `candidatas`: membros que podem ser a gestante (só ao criar)
//   `foraDaLista`: [{ membro, motivo }] quem não aparece e por quê (1.21.1),
//     com "Corrigir" → `aoCorrigir(membro)`; a janela de correção vem como
//     `children` (desenhada DENTRO desta: troca segura no iPhone)
//   `aoSalvar({ membroId, dum, dpp, dppPor, pesoAntes, altura })`
const JEITOS = [
  { id: 'dum', rotulo: 'Última menstruação' },
  { id: 'informada', rotulo: 'Data prevista' },
  { id: 'ultrassom', rotulo: 'Ultrassom' },
];
const ROLETA_PESO = { min: 30, max: 250, casas: 1 };
const ROLETA_ALTURA = { min: 120, max: 220, casas: 0, passo: 1 };
const ROLETA_SEMANAS = { min: 4, max: 42, passo: 1, casas: 0 };
const ROLETA_DIAS = { min: 0, max: 6, passo: 1, casas: 0 };
const exibir = (iso) => formatarDataParaExibicao(iso);

export default function GestacaoModal({
  visivel,
  gestacao = null,
  candidatas = [],
  foraDaLista = [],
  aoCorrigir,
  membroInicial = null,
  hoje,
  ocupado = false,
  aoSalvar,
  aoFechar,
  onDismiss,
  children,
}) {
  const [membroId, setMembroId] = useState(null);
  const [verFora, setVerFora] = useState(false);
  const [jeito, setJeito] = useState('dum');
  const [data, setData] = useState('');
  const [igSemanas, setIgSemanas] = useState('');
  const [igDias, setIgDias] = useState('');
  const [peso, setPeso] = useState('');
  const [altura, setAltura] = useState('');

  useEffect(() => {
    if (!visivel) return;
    setMembroId(gestacao?.membroId || membroInicial || (candidatas.length === 1 ? candidatas[0].id : null));
    const jeitoAtual = gestacao?.dppPor === 'dum' && gestacao?.dum ? 'dum' : gestacao ? 'informada' : 'dum';
    setJeito(jeitoAtual);
    setData(exibir(gestacao ? (jeitoAtual === 'dum' ? gestacao.dum : gestacao.dpp) : hoje));
    setIgSemanas('');
    setIgDias('');
    setPeso(gestacao?.pesoAntes ? textoParaRoleta(gestacao.pesoAntes, 1) : '');
    setAltura(gestacao?.altura ? String(gestacao.altura) : '');
    setVerFora(false);
  }, [visivel]);

  // Corrigiu o cadastro e a pessoa entrou na lista: se é a única, já vem marcada.
  const unicaCandidata = candidatas.length === 1 ? candidatas[0].id : null;
  useEffect(() => {
    if (visivel && !gestacao && !membroId && unicaCandidata) setMembroId(unicaCandidata);
  }, [unicaCandidata]);

  const dataIso = data ? normalizarParaISO(data) : null;
  const semanas = lerNumero(igSemanas);
  const dias = lerNumero(igDias) || 0;
  let dpp = null;
  let dum = null;
  if (dataIso && jeito === 'dum') {
    dum = dataIso;
    dpp = dppDaDum(dataIso);
  } else if (dataIso && jeito === 'informada') {
    dpp = dataIso;
  } else if (dataIso && jeito === 'ultrassom' && semanas) {
    dpp = dppDoUltrassom(dataIso, semanas * 7 + dias);
  }
  const ig = dpp ? idadeGestacional(dpp, hoje) : null;
  const valida = !!dpp && ig.total >= 0 && ig.semanas <= 44;
  const pronto = valida && !!membroId && !ocupado;

  const salvar = () =>
    pronto &&
    aoSalvar({
      membroId,
      dum: jeito === 'dum' ? dum : dumDaDpp(dpp),
      dpp,
      dppPor: jeito,
      pesoAntes: lerNumero(peso),
      altura: lerNumero(altura),
    });

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{gestacao ? 'Dados da gestação' : 'Acompanhar gestação'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              <View />
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]}
                  onPress={salvar}
                  disabled={!pronto}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          {!gestacao && (
            <>
              <Text style={globalStyles.label}>Quem está grávida?</Text>
              {candidatas.length === 0 ? (
                <Text style={globalStyles.helperText}>
                  {foraDaLista.length > 0
                    ? 'Ninguém da família pode ser escolhido ainda. Veja o motivo abaixo e corrija o cadastro, ou cadastre a gestante em Membros.'
                    : 'Cadastre a gestante em Membros (com a data de nascimento) para começar.'}
                </Text>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {candidatas.map((m) => (
                    <TouchableOpacity
                      key={m.id}
                      style={[globalStyles.mercadoChip, membroId === m.id && globalStyles.mercadoChipAtivo, { paddingHorizontal: 14, paddingVertical: 8 }]}
                      onPress={() => setMembroId(m.id)}
                    >
                      <Text style={membroId === m.id ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{m.nome}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {candidatas.length > 0 && foraDaLista.length > 0 && !verFora && (
                <TouchableOpacity onPress={() => setVerFora(true)} style={{ paddingVertical: 8 }}>
                  <Text style={globalStyles.gestacaoLink}>Não achou quem está grávida?</Text>
                </TouchableOpacity>
              )}
              {(candidatas.length === 0 || verFora) &&
                foraDaLista.map(({ membro, motivo }) => (
                  <View key={membro.id} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                    <View style={{ flex: 1, marginRight: 12 }}>
                      <Text style={globalStyles.listItemTitle}>{membro.nome}</Text>
                      <Text style={globalStyles.listItemSubtitle}>{motivo}</Text>
                    </View>
                    <TouchableOpacity onPress={() => aoCorrigir?.(membro)} style={{ paddingVertical: 6 }}>
                      <Text style={globalStyles.gestacaoLink}>Corrigir</Text>
                    </TouchableOpacity>
                  </View>
                ))}
            </>
          )}

          <Text style={globalStyles.label}>Como você sabe a data?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {JEITOS.map((j) => (
              <TouchableOpacity
                key={j.id}
                style={[globalStyles.mercadoChip, jeito === j.id && globalStyles.mercadoChipAtivo, { paddingHorizontal: 14, paddingVertical: 8 }]}
                onPress={() => {
                  setJeito(j.id);
                  if (j.id === 'dum' && gestacao?.dum) setData(exibir(gestacao.dum));
                  else if (j.id === 'informada' && gestacao?.dpp) setData(exibir(gestacao.dpp));
                }}
              >
                <Text style={jeito === j.id ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{j.rotulo}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={globalStyles.label}>
            {jeito === 'dum'
              ? 'Primeiro dia da última menstruação'
              : jeito === 'informada'
                ? 'Data prevista do parto (cartão do pré-natal)'
                : 'Data do ultrassom'}
          </Text>
          <SeletorData value={data} onChangeText={setData} />

          {jeito === 'ultrassom' && (
            <>
              <Text style={globalStyles.label}>Idade da gestação no laudo</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <SeletorNumero value={igSemanas} onChange={setIgSemanas} config={ROLETA_SEMANAS} inicial={12} titulo="Semanas" unidade="sem" />
                </View>
                <View style={{ flex: 1 }}>
                  <SeletorNumero value={igDias} onChange={setIgDias} config={ROLETA_DIAS} inicial={0} titulo="Dias" unidade="dias" />
                </View>
              </View>
            </>
          )}

          {dpp && (
            <Text style={[globalStyles.helperText, { marginTop: 10 }]}>
              {valida
                ? `Hoje: ${textoIdade(ig)}. Parto previsto para ${exibir(dpp).replace(/-/g, '/')}.`
                : 'Confira a data: assim a gestação fica fora do intervalo possível.'}
            </Text>
          )}

          <Text style={[globalStyles.label, { marginTop: 18 }]}>Peso antes da gravidez (opcional)</Text>
          <SeletorNumero value={peso} onChange={setPeso} config={ROLETA_PESO} inicial={60} titulo="Peso antes da gravidez" unidade="kg" />
          <Text style={globalStyles.label}>Altura (opcional)</Text>
          <SeletorNumero value={altura} onChange={setAltura} config={ROLETA_ALTURA} inicial={162} titulo="Altura" unidade="cm" />
          <Text style={globalStyles.helperText}>
            Com o peso de antes e a altura, o app mostra a faixa de ganho de peso recomendada para você.
          </Text>
        </AreaFormulario>
        {children}
      </View>
    </JanelaModal>
  );
}

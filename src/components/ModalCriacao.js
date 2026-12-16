import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import JanelaModal from './JanelaModal';
import AreaFormulario from './AreaFormulario';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { vibrarSucesso } from '../utils/haptics';
import { pedirPermissaoSeNuncaPediu } from '../services/notificacoes';
import { datasPadraoPorDescricao } from '../utils/datasPadrao';
import { gerarDataComDia } from '../utils/gerarDataComDia';
import AlertaModal from './AlertaModal';
import SeletorData from './SeletorData';
import { useCurrencyInput } from '../hooks/useCurrencyInput';
import CategoriaSelect from './CategoriaSelect';
import { MembroSelect } from '../components/MembroSelect';
import { CartaoSelect } from '../components/CartaoSelect';
import OpcaoPersonalizarParcelas from './OpcaoPersonalizarParcelas';
import SeletorModoCalculo from './SeletorModoCalculo';
import { parseBRL, formatarBRL } from '../utils/formatarValor';
import { somarParcelas } from '../utils/parcelamento';


const ModalCriacao = ({
  visivel,
  aoFechar,
  aoSalvar,
  tipo,
  titulo,
  mesSelecionado,
  anoSelecionado,
  // Fatura do mês por cartão (da SaidasScreen), só para mostrar na escolha de cartão.
  faturasPorCartao,
  // Campos já preenchidos ao abrir (ex.: Mercado → gasto com o total da compra)
  // e o modo de cálculo já escolhido (cartão/empréstimo: 'total' | 'parcela').
  valoresIniciais,
  modoCalculoInicial,
}) => {
  const [bloquearFechamento, setBloquearFechamento] = useState(false);
  const [valores, setValores] = useState({});
  const [alerta, setAlerta] = useState({ visivel: false });
  // 🔹 O aviso "Sucesso!" só abre depois que o formulário terminou de sair da
  // tela: no iPhone, abrir os dois juntos travava o app (ver
  // hooks/useTrocaDeModal.js).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const [modoCalculo, setModoCalculo] = useState(null);
  const {
        texto: valorTexto,
        handleChange: handleValorTextoChange,
        setTexto: setValorTexto
      } = useCurrencyInput(valores.valor, (n) => handleChange('valor', n));

      const {
        texto: valorTotalTexto,
        handleChange: handleValorTotalTextoChange,
        setTexto: setValorTotalTexto
      } = useCurrencyInput(valores.valorTotal, (n) => handleChange('valorTotal', n));

      const {
        texto: valorParcelaTexto,
        handleChange: handleValorParcelaTextoChange
      } = useCurrencyInput(valores.valorParcela, (n) => handleChange('valorParcela', n));

      const {
        texto: valorInicialTexto,
        handleChange: handleValorInicialTextoChange
      } = useCurrencyInput(valores.valorInicial, (n) => handleChange('valorInicial', n));

      const {
        texto: metaTexto,
        handleChange: handleMetaTextoChange
      } = useCurrencyInput(valores.meta, (n) => handleChange('meta', n));

useEffect(() => {
  if (!visivel) return;
      handleValorTextoChange(String(valores.valor || ''));
      handleValorTotalTextoChange(String(valores.valorTotal || ''));
      handleValorParcelaTextoChange(String(valores.valorParcela || ''));
      handleValorInicialTextoChange(String(valores.valorInicial || ''));
      handleMetaTextoChange(String(valores.meta || ''));
    }, [visivel]);



  const formatarDataParaExibicao = (data) => {
    if (!data) return '';
    if (/^\d{2}-\d{2}-\d{4}$/.test(data)) return data;
    if (/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      const [ano, mes, dia] = data.split('-');
      return `${dia}-${mes}-${ano}`;
    }
    try {
      const d = new Date(data);
      if (isNaN(d.getTime())) return '';
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}-${mm}-${yyyy}`;
    } catch {
      return String(data);
    }
  };

  const formatarDataParaSalvar = (data) => {
    if (!data) return '';
    if (/^\d{2}-\d{2}-\d{4}$/.test(data)) return data;
    if (/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      const [ano, mes, dia] = data.split('-');
      return `${dia}-${mes}-${ano}`;
    }
    try {
      const d = new Date(data);
      if (isNaN(d.getTime())) return data;
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}-${mm}-${yyyy}`;
    } catch {
      return data;
    }
  };

useEffect(() => {
  if (visivel && !valores?.id) { // só limpa se for novo (sem id)
    setValores({ ...getValoresIniciais(), ...valoresIniciais });
    setModoCalculo(modoCalculoInicial ?? null);
    // Formulário já preenchido por outro módulo (ex.: total da compra do
    // Mercado): o texto dos campos de valor também.
    if (valoresIniciais?.valor) setValorTexto(formatarBRL(valoresIniciais.valor));
    if (valoresIniciais?.valorTotal) setValorTotalTexto(formatarBRL(valoresIniciais.valorTotal));
  }
}, [visivel, tipo]);

  const getValoresIniciais = () => {
    const hoje = new Date();
    const hojeDDMMYYYY = gerarDataComDia(
      hoje.getDate(),
      hoje.getMonth() + 1,
      hoje.getFullYear()
    );

    switch (tipo) {
      case 'entrada':
        return { descricao: '', valor: '', data: formatarDataParaExibicao(hojeDDMMYYYY), categoria: null };
      case 'gasto':
        return { descricao: '', valor: '', dataVencimento: formatarDataParaExibicao(hojeDDMMYYYY), categoria: null };
      case 'emprestimo':
        return { descricao: '', valorTotal: '', valorParcela: '',totalParcelas: '', dataInicio: formatarDataParaExibicao(hojeDDMMYYYY), credor: '', categoria: null };
      case 'cartao':
        return { descricao: '', valor: '', valorParcela: '', dataCompra: formatarDataParaExibicao(hojeDDMMYYYY), categoria: null, parcelas: 1, pessoa: '', cartao: '' };
      case 'investimento':
        return { nome: '', valorInicial: '', instituicao: '', meta: '' };
      default:
        return {};
    }
  };

  const handleChange = (campo, valor) =>
    setValores((prev) => ({ ...prev, [campo]: valor }));

  const handleSalvar = () => {
      if (tipo === 'emprestimo' || tipo === 'cartao') {
        const totalParcelas =
          parseInt(valores.totalParcelas || valores.parcelas || 1, 10);

        if (modoCalculo === 'total' && valores.valorTotal && totalParcelas > 0) {
          valores.valorParcela = Number(valores.valorTotal) / totalParcelas;
        } else if (modoCalculo === 'parcela' && valores.valorParcela && totalParcelas > 0) {
          valores.valorTotal = parseFloat(valores.valorParcela) * totalParcelas;
        } else {
          // impede salvar se nenhum modo foi selecionado
          setAlerta({
            visivel: true,
            titulo: 'Selecione um modo de cálculo',
            mensagem: 'Escolha entre "Valor Total" ou "Valor da Parcela" antes de salvar.',
            icone: 'alert-circle-outline',
            corIcone: colors.pending,
            textoBotao: 'Entendi',
          });
          return;
        }

        // 🔹 Cartão com parcelas personalizadas: o total gravado é sempre a
        // soma das parcelas definidas no editor, nunca o valor calculado
        // automaticamente acima (ver PARCELAMENTO_DISCOVERY.md).
        if (
          tipo === 'cartao' &&
          Array.isArray(valores.parcelasPersonalizadas) &&
          valores.parcelasPersonalizadas.length === totalParcelas
        ) {
          valores.valorTotal = somarParcelas(valores.parcelasPersonalizadas);
        }
      }

    vibrarSucesso();

    const camposObrigatorios = getCamposObrigatorios();
    const camposFaltando = camposObrigatorios.filter((campo) => !valores[campo]);
    if (camposFaltando.length > 0) {
      setAlerta({
        visivel: true,
        titulo: 'Campos obrigatórios',
        mensagem: `Preencha os seguintes campos:\n${camposFaltando.join(', ')}`,
        icone: 'alert-circle-outline',
        corIcone: colors.expense,
        textoBotao: 'Entendi',
      });
      return;
}


    const valoresProcessados = processarValores(valores);
    const descricaoItem =
      valoresProcessados.descricao || valoresProcessados.nome || '';
    const now = new Date();
    const mesAlvo =
      typeof mesSelecionado === 'number' ? mesSelecionado : now.getMonth() + 1;
    const anoAlvo =
      typeof anoSelecionado === 'number' ? anoSelecionado : now.getFullYear();

    const aplicarDataPadraoSeNecessario = (
      campoData,
      chavePadrao = descricaoItem
    ) => {
      if (!chavePadrao) return;
      const diaPadrao = datasPadraoPorDescricao[chavePadrao];
      if (diaPadrao && !valoresProcessados[campoData]) {
        valoresProcessados[campoData] = gerarDataComDia(diaPadrao, mesAlvo, anoAlvo);
      } else if (valoresProcessados[campoData]) {
        valoresProcessados[campoData] = formatarDataParaSalvar(
          valoresProcessados[campoData]
        );
      }
    };

    if (tipo === 'entrada') aplicarDataPadraoSeNecessario('data');
    else if (tipo === 'gasto') aplicarDataPadraoSeNecessario('dataVencimento');
    else if (tipo === 'emprestimo') aplicarDataPadraoSeNecessario('dataInicio');
    else if (tipo === 'cartao') aplicarDataPadraoSeNecessario('dataCompra');
    // 🔹 MembroSelect agora sempre seleciona um objeto {id, nome} (id pode
    // ser null para nome digitado livremente, sem cadastro prévio como
    // Membro) — gravamos membroId/membroNome (referência estável, mesmo
    // padrão de categoriaId abaixo) e mantemos `membro`/`pessoa` como
    // string por compatibilidade com telas de exibição existentes (ver
    // SPRINT5_DISCOVERY.md seção 4.3.3).
    if (valoresProcessados.membro && typeof valoresProcessados.membro === 'object') {
      valoresProcessados.membroId = valoresProcessados.membro.id || null;
      valoresProcessados.membroNome = valoresProcessados.membro.nome;
      valoresProcessados.membro = valoresProcessados.membro.nome;
    }
    if (valoresProcessados.pessoa && typeof valoresProcessados.pessoa === 'object') {
      valoresProcessados.membroId = valoresProcessados.pessoa.id || null;
      valoresProcessados.membroNome = valoresProcessados.pessoa.nome;
      valoresProcessados.pessoa = valoresProcessados.pessoa.nome;
    }
    // 🔹 CategoriaSelect agora seleciona um objeto completo ({id, nome, ...}) —
    // gravamos categoriaId/categoriaNome (referência estável para Metas/
    // Relatórios futuros) e mantemos `categoria` como string por
    // compatibilidade com telas de exibição existentes (decisão registrada em
    // SPRINT4_DISCOVERY.md: sem migração em massa, convivência dos 2 formatos).
    if (valoresProcessados.categoria && typeof valoresProcessados.categoria === 'object') {
      valoresProcessados.categoriaId = valoresProcessados.categoria.id;
      valoresProcessados.categoriaNome = valoresProcessados.categoria.nome;
      valoresProcessados.categoria = valoresProcessados.categoria.nome;
    }
    // 🔹 CartaoSelect seleciona um objeto completo ({id, nome, cor, banco})
    // — id fica null para "Outro cartão..." (informal, sem cadastro prévio).
    // Gravamos cartaoId (referência estável) e mantemos `cartao` como string
    // por compatibilidade com telas de exibição existentes — mesmo padrão de
    // convivência já usado para categoriaId/membroId, sem migração em massa
    // (ver ARQUITETURA.md, Sprint 6 — Entidade Cartões).
    if (valoresProcessados.cartao && typeof valoresProcessados.cartao === 'object') {
      valoresProcessados.cartaoId = valoresProcessados.cartao.id || null;
      valoresProcessados.cartao = valoresProcessados.cartao.nome;
    }



    aoSalvar(valoresProcessados);
    let mensagem = '';
      switch (tipo) {
        case 'entrada':
          mensagem = `Entrada salva com sucesso!\n${valores.descricao} - R$ ${Number(valores.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\nData: ${valores.data || '—'}`;
          break;
        case 'gasto':
          mensagem = `Gasto salvo com sucesso!\n${valores.descricao} - R$ ${Number(valores.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\nVencimento: ${valores.dataVencimento || '—'}`;
          break;
        case 'emprestimo':
          mensagem = `Empréstimo registrado!\n${valores.descricao} - ${valores.totalParcelas}x de R$ ${Number(valores.valorParcela || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\nTotal: R$ ${Number(valores.valorTotal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
          break;
        case 'cartao': {
          const qtdParcelas = parseInt(valores.totalParcelas || valores.parcelas || 1, 10);
          const valorTotalNum = parseFloat(valores.valorTotal || 0);
          const temParcelasPersonalizadasNaMensagem =
            Array.isArray(valores.parcelasPersonalizadas) && valores.parcelasPersonalizadas.length > 0;
          const descricaoParcelas = temParcelasPersonalizadasNaMensagem
            ? `${qtdParcelas}x com valores personalizados`
            : `${qtdParcelas}x de R$ ${parseFloat(valores.valorParcela || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
          const nomeCartaoNaMensagem =
            typeof valores.cartao === 'object' ? valores.cartao?.nome : valores.cartao;
          mensagem = `Compra registrada!\n${valores.descricao} - ${descricaoParcelas}\nTotal: R$ ${valorTotalNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\nCartão: ${nomeCartaoNaMensagem}`;
          break;
        }
        case 'investimento':
          mensagem = `Meta salva!\n${valores.nome} - R$ ${Number(valores.valorInicial).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
          if (Number(valores.meta) > 0) {
            mensagem += `\nMeta: R$ ${Number(valores.meta).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
          }
          break;
        default:
          mensagem = 'Item salvo com sucesso!';
      }

          abrirDepoisDeFechar(() =>
            setAlerta({
              visivel: true,
              titulo: 'Sucesso!',
              mensagem,
              icone: 'check-circle-outline',
              corIcone: colors.balance,
              textoBotao: 'Entendi',
            })
          );

          setValores(getValoresIniciais());
        };

  const processarValores = (vals) => {
    const processados = { ...vals };

    if (processados.valor) processados.valor = Number(processados.valor || 0);
    if (processados.valorInicial) processados.valorInicial = Number(processados.valorInicial || 0);
    if (processados.meta) processados.meta = Number(processados.meta || 0);
    if (processados.valorTotal) processados.valorTotal = Number(processados.valorTotal || 0);
    if (processados.valorParcela) processados.valorParcela = Number(processados.valorParcela || 0);
    if (processados.parcelas) processados.parcelas = parseInt(processados.parcelas, 10) || 1;
    if (processados.data) processados.data = formatarDataParaSalvar(processados.data);
    if (processados.dataVencimento) processados.dataVencimento = formatarDataParaSalvar(processados.dataVencimento);
    if (processados.dataCompra) processados.dataCompra = formatarDataParaSalvar(processados.dataCompra);
    if (processados.dataInicio) processados.dataInicio = formatarDataParaSalvar(processados.dataInicio);

    return processados;
  };

  const getCamposObrigatorios = () => {
    switch (tipo) {
      case 'entrada': return ['descricao', 'valor', 'data'];
      case 'gasto': return ['descricao', 'valor', 'dataVencimento'];
      case 'emprestimo': return ['descricao', 'valorTotal', 'totalParcelas', 'dataInicio'];
      case 'cartao': return ['descricao', 'dataCompra', 'pessoa', 'cartao', modoCalculo === 'total' ? 'valorTotal' : 'valorParcela'];
      case 'investimento': return ['nome', 'valorInicial'];
      default: return [];
    }
  };


  const renderCamposPorTipo = () => {
    switch (tipo) {
      case 'entrada':
        return (
          <>
            <View>
              <Text style={globalStyles.label}>Descrição *</Text>
              <TextInput
                style={globalStyles.input}
                value={valores.descricao || ''}
                onChangeText={(texto) => handleChange('descricao', texto)}
                placeholder="Ex: Salário"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View>
              <MembroSelect
                membroSelecionado={valores.membro}
                onSelecionar={(m) => handleChange('membro', m)}
                label="Membro"
                onBloquearFechamento={setBloquearFechamento}
              />
            </View>

            <View>
              <Text style={globalStyles.label}>Valor *</Text>
              <TextInput
                style={globalStyles.input}
                value={valorTexto}
                onChangeText={handleValorTextoChange}
                placeholder="R$ 0,00"
                keyboardType="numeric"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            {!datasPadraoPorDescricao[valores.descricao] && (
              <View>
                <Text style={globalStyles.label}>Data de Recebimento *</Text>
                <SeletorData
                  value={valores.data || ''}
                  onChangeText={(novaData) => handleChange('data', novaData)}
                />
              </View>
            )}
            <View>
              <CategoriaSelect
                categoria={valores.categoria}
                onSelecionar={(cat) => handleChange('categoria', cat)}
                tipoTransacao="receita"
                onBloquearFechamento={setBloquearFechamento}
              />
            </View>
          </>
        );

      case 'gasto':
        return (
          <>
            <View>
              <Text style={globalStyles.label}>Descrição *</Text>
              <TextInput
                style={globalStyles.input}
                value={valores.descricao || ''}
                onChangeText={(texto) => handleChange('descricao', texto)}
                placeholder="Ex: Aluguel"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View>
              <Text style={globalStyles.label}>Valor *</Text>
              <TextInput
                style={globalStyles.input}
                value={valorTexto}
                onChangeText={handleValorTextoChange}
                placeholder="R$ 0,00"
                keyboardType="numeric"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            {!datasPadraoPorDescricao[valores.descricao] && (
              <View>
                <Text style={globalStyles.label}>Data de Vencimento *</Text>
                <SeletorData
                  value={valores.dataVencimento || ''}
                  onChangeText={(novaData) => handleChange('dataVencimento', novaData)}
                />
              </View>
            )}
            <View>
              <CategoriaSelect
                categoria={valores.categoria}
                onSelecionar={(cat) => handleChange('categoria', cat)}
                tipoTransacao="despesa"
                onBloquearFechamento={setBloquearFechamento}
              />
            </View>
          </>
        );

            case 'emprestimo':
              return (
                <>
                  <View>
                    <Text style={globalStyles.label}>Descrição *</Text>
                    <TextInput
                      style={globalStyles.input}
                      value={valores.descricao || ''}
                      onChangeText={(texto) => handleChange('descricao', texto)}
                      placeholder="Ex: Empréstimo Carro"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>

                  <SeletorModoCalculo modo={modoCalculo} aoMudar={setModoCalculo} />

                  {/* CAMPOS DEPENDENTES */}
                  {modoCalculo === null && (
                    <Text
                      style={globalStyles.seletorModoAviso}
                    >
                      Selecione um modo de cálculo acima
                    </Text>
                  )}

                  {modoCalculo === 'total' && (
                    <>
                      <View>
                        <Text style={globalStyles.label}>Valor Total *</Text>
                        <TextInput
                          style={globalStyles.input}
                          value={valorTotalTexto}
                          onChangeText={handleValorTotalTextoChange}
                          placeholder="R$ 0,00"
                          keyboardType="numeric"
                          placeholderTextColor={colors.textSecondary}
                        />
                      </View>

                      <View>
                        <Text style={globalStyles.label}>Número de Parcelas *</Text>
                        <TextInput
                          style={globalStyles.input}
                          value={valores.totalParcelas?.toString() || ''}
                          onChangeText={(texto) => handleChange('totalParcelas', texto)}
                          placeholder="Ex: 12"
                          keyboardType="numeric"
                          placeholderTextColor={colors.textSecondary}
                        />
                      </View>
                    </>
                  )}

                  {modoCalculo === 'parcela' && (
                    <>
                      <View>
                        <Text style={globalStyles.label}>Valor da Parcela *</Text>
                        <TextInput
                          style={globalStyles.input}
                          value={valorParcelaTexto}
                          onChangeText={handleValorParcelaTextoChange}
                          placeholder="R$ 0,00"
                          keyboardType="numeric"
                          placeholderTextColor={colors.textSecondary}
                        />
                      </View>

                      <View>
                        <Text style={globalStyles.label}>Número de Parcelas *</Text>
                        <TextInput
                          style={globalStyles.input}
                          value={valores.totalParcelas?.toString() || ''}
                          onChangeText={(texto) => handleChange('totalParcelas', texto)}
                          placeholder="Ex: 12"
                          keyboardType="numeric"
                          placeholderTextColor={colors.textSecondary}
                        />
                      </View>
                    </>
                  )}

                  {!datasPadraoPorDescricao[valores.descricao] && (
                    <View>
                      <Text style={globalStyles.label}>Data de Início *</Text>
                      <SeletorData
                        value={valores.dataInicio || ''}
                        onChangeText={(novaData) => handleChange('dataInicio', novaData)}
                      />
                    </View>
                  )}

                  <View>
                    <Text style={globalStyles.label}>Pessoa/Instituição</Text>
                    <TextInput
                      style={globalStyles.input}
                      value={valores.credor || ''}
                      onChangeText={(texto) => handleChange('credor', texto)}
                      placeholder="Ex: Banco XYZ"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>

                <View>
                  <CategoriaSelect
                    categoria={valores.categoria}
                    onSelecionar={(cat) => handleChange('categoria', cat)}
                    tipoTransacao="despesa"
                    onBloquearFechamento={setBloquearFechamento}
                  />
                </View>
                </>
              );

      case 'cartao': {
        const temParcelasPersonalizadas =
          Array.isArray(valores.parcelasPersonalizadas) && valores.parcelasPersonalizadas.length > 0;
        return (
    <>
      <View>
        <Text style={globalStyles.label}>Descrição *</Text>
        <TextInput
          style={globalStyles.input}
          value={valores.descricao || ''}
          onChangeText={(texto) => handleChange('descricao', texto)}
          placeholder="Ex: Empréstimo Carro"
          placeholderTextColor={colors.textSecondary}
        />
      </View>

      <View>
            <MembroSelect
              membroSelecionado={valores.pessoa}
              onSelecionar={(p) => handleChange('pessoa', p)}
              label="Comprador"
              onBloquearFechamento={setBloquearFechamento}
            />
          </View>

            <View>
              <CartaoSelect
                cartaoSelecionado={valores.cartao}
                onSelecionar={(c) => handleChange('cartao', c)}
                label="Cartão *"
                onBloquearFechamento={setBloquearFechamento}
                faturasPorCartao={faturasPorCartao}
              />
            </View>
      <SeletorModoCalculo modo={modoCalculo} aoMudar={setModoCalculo} />
            {/* Renderização condicional dos campos */}
            {modoCalculo === 'total' && (
              <>
                <View>
                  <Text style={globalStyles.label}>Valor Total *</Text>
                  <TextInput
                    style={[globalStyles.input, temParcelasPersonalizadas && { opacity: 0.5 }]}
                    value={valorTotalTexto}
                    onChangeText={handleValorTotalTextoChange}
                    editable={!temParcelasPersonalizadas}
                    placeholder="R$ 0,00"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                <View>
                  <Text style={globalStyles.label}>Número de Parcelas *</Text>
                  <TextInput
                    style={[globalStyles.input, temParcelasPersonalizadas && { opacity: 0.5 }]}
                    value={valores.totalParcelas?.toString() || ''}
                    onChangeText={(texto) => handleChange('totalParcelas', texto)}
                    editable={!temParcelasPersonalizadas}
                    placeholder="Ex: 12"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </>
            )}

            {modoCalculo === 'parcela' && (
              <>
                <View>
                  <Text style={globalStyles.label}>Valor da Parcela *</Text>
                  <TextInput
                    style={[globalStyles.input, temParcelasPersonalizadas && { opacity: 0.5 }]}
                    value={valorParcelaTexto}
                    onChangeText={handleValorParcelaTextoChange}
                    editable={!temParcelasPersonalizadas}
                    placeholder="R$ 0,00"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                <View>
                  <Text style={globalStyles.label}>Número de Parcelas *</Text>
                  <TextInput
                    style={[globalStyles.input, temParcelasPersonalizadas && { opacity: 0.5 }]}
                    value={valores.totalParcelas?.toString() || ''}
                    onChangeText={(texto) => handleChange('totalParcelas', texto)}
                    editable={!temParcelasPersonalizadas}
                    placeholder="Ex: 12"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </>
            )}

            {modoCalculo !== null && (
              <OpcaoPersonalizarParcelas
                totalParcelas={parseInt(valores.totalParcelas || 1, 10)}
                valorBaseParaDivisaoIgual={
                  modoCalculo === 'parcela'
                    ? parseBRL(valores.valorParcela) * parseInt(valores.totalParcelas || 1, 10)
                    : parseBRL(valores.valorTotal)
                }
                parcelasPersonalizadas={valores.parcelasPersonalizadas}
                onChange={(novoValor) => handleChange('parcelasPersonalizadas', novoValor)}
                descricao={valores.descricao}
                onBloquearFechamento={setBloquearFechamento}
              />
            )}

            {!datasPadraoPorDescricao[valores.descricao] && (
              <View>
                <Text style={globalStyles.label}>Data da Compra *</Text>
                <SeletorData
                  value={valores.dataCompra || ''}
                  onChangeText={(novaData) => handleChange('dataCompra', novaData)}
                />
              </View>
            )}

                <View>
                  <CategoriaSelect
                    categoria={valores.categoria}
                    onSelecionar={(cat) => handleChange('categoria', cat)}
                    tipoTransacao="despesa"
                    onBloquearFechamento={setBloquearFechamento}
                  />
                </View>
          </>
        );
      }

case 'investimento':
        return (
          <>
            <View>
              <Text style={globalStyles.label}>Qual sua Meta? *</Text>
              <TextInput
                style={globalStyles.input}
                value={valores.nome || ''}
                onChangeText={(texto) => handleChange('nome', texto)}
                placeholder="Ex: Reserva de Emergência"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View>
              <Text style={globalStyles.label}>Valor Inicial *</Text>
              <TextInput
                style={globalStyles.input}
                value={valorInicialTexto}
                onChangeText={handleValorInicialTextoChange}
                placeholder="R$ 0,00"
                keyboardType="numeric"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View>
              <Text style={globalStyles.label}>Onde está guardado? (Opcional)</Text>
              <TextInput
                style={globalStyles.input}
                value={valores.instituicao || ''}
                onChangeText={(texto) => handleChange('instituicao', texto)}
                placeholder="Ex: Nubank, poupança, em casa"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View>
              <Text style={globalStyles.label}>Quanto quer juntar? (Opcional)</Text>
              <TextInput
                style={globalStyles.input}
                value={metaTexto}
                onChangeText={handleMetaTextoChange}
                placeholder="R$ 0,00"
                keyboardType="numeric"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          </>
        );

      default:
        return (
          <View>
            <Text style={globalStyles.label}>Tipo não suportado</Text>
          </View>
        );
    }
  };

return (
  <>
    <JanelaModal
      visivel={visivel}
      aoFechar={() => { if (!bloquearFechamento) aoFechar(); }}
      onDismiss={aoTerminarDeFechar}
    >
      {/* Teclado tratado só pelo AreaFormulario — antes havia duas proteções
          ao mesmo tempo (`avoidKeyboard` da lib + KeyboardAvoidingView
          "height"), que no Android calculavam o espaço errado.
          Sem fundo escuro próprio: o da JanelaModal já escurece e fecha ao
          toque (um segundo fundo por cima escurecia em dobro e segurava o
          toque, 2026-10-25). */}
      <>
        <View style={globalStyles.modalContainer}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>{titulo || `Novo ${tipo}`}</Text>
            <TouchableOpacity onPress={() => {
              if (bloquearFechamento) return; // protege aqui também
              aoFechar();
            }}>
              <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <AreaFormulario
            rodape={
              <View style={globalStyles.buttonRow}>
                <View style={globalStyles.rightButtons}>
                  <TouchableOpacity
                    style={globalStyles.cancelButton}
                    onPress={() => {
                      if (bloquearFechamento) return;
                      aoFechar();
                    }}
                  >
                    <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={globalStyles.saveButton} onPress={handleSalvar}>
                    <Text style={globalStyles.saveButtonText}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            }
          >
            {renderCamposPorTipo()}
          </AreaFormulario>
        </View>
      </>

      {/* Com o formulário aberto (ex.: "Campos obrigatórios"), o aviso é
          desenhado DENTRO dele — no iPhone, um modal ao lado de outro aberto
          não aparece e trava a tela. */}
      {visivel && (
        <AlertaModal
          visible={alerta.visivel}
          onClose={() => setAlerta({ visivel: false })}
          {...alerta}
        />
      )}
    </JanelaModal>

    {/* Com o formulário fechado (ex.: "Sucesso!" depois de salvar), o aviso
        fica fora dele — senão sumiria junto com o formulário. */}
    {!visivel && (
      <AlertaModal
        visible={alerta.visivel}
        onClose={() => {
          setAlerta({ visivel: false });
          // Lembretes de contas (1.22.4): a permissão do celular é pedida
          // depois do "Sucesso!" de uma conta nova (só se nunca pediu).
          if (['gasto', 'cartao', 'emprestimo'].includes(tipo)) pedirPermissaoSeNuncaPediu();
        }}
        {...alerta}
      />
    )}
  </>
);

}; 

export default ModalCriacao;

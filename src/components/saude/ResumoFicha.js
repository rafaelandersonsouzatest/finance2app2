import { View, Text, TouchableOpacity, Linking } from 'react-native';
import { globalStyles } from '../../styles/globalStyles';
import { formatarDataParaExibicao } from '../../utils/formatarData';
import {
  textoIdade,
  planoPendente,
  telefoneParaDiscar,
  TIPOS_ALERGIA,
  textoMedidas,
  contatosDaFicha,
  medicaoDoNascimento,
  textoNascimento,
} from '../../utils/saude';
import { telefoneArrumado } from '../../utils/telefone';
import { nomeDoEstado } from '../../data/estados';

// O que está na ficha de saúde de um membro (1.19.1). `grande`: a tela
// "Mostrar ficha" (letra grande, para mostrar no pronto-socorro); sem ele, a
// aba Ficha. Mostra só o que foi preenchido; tocar num telefone liga.
// `ultimaMedida`: a medida mais recente anotada numa consulta (1.19.2).
// `estado` (1.21.3, só na aba Ficha): { uf, daFamilia, pendente, aoMudar } — onde mora,
// para as campanhas de vacinação; tocar muda (o "Mostrar ficha" não mostra).
export default function ResumoFicha({ membro, ficha, hoje, ultimaMedida, estado, remediosEmUso, grande = false }) {
  // 1.23.0: os remédios moram na aba Remédios; os da Ficha antiga só até
  // serem copiados para lá.
  const remedios = remediosEmUso && (ficha?.remediosCopiados || remediosEmUso.length) ? remediosEmUso : (ficha?.remedios || []).map((r) => ({ ...r, dose: r.uso }));
  const rotulo = grande ? globalStyles.fichaGrandeRotulo : globalStyles.fichaRotulo;
  const valor = grande ? globalStyles.fichaGrandeValor : globalStyles.fichaValor;

  const linha = (titulo, conteudo, destaque) =>
    !!conteudo && (
      <View key={titulo} style={{ marginTop: 14 }}>
        <Text style={rotulo}>{titulo}</Text>
        {typeof conteudo === 'string' ? <Text style={[valor, destaque]}>{conteudo}</Text> : conteudo}
      </View>
    );

  const telefone = (numero) =>
    !!numero && (
      <TouchableOpacity onPress={() => Linking.openURL(`tel:${telefoneParaDiscar(numero)}`)}>
        <Text style={[valor, globalStyles.fichaTelefone]}>{numero}</Text>
      </TouchableOpacity>
    );

  const tipoAlergia = (id) => TIPOS_ALERGIA.find((t) => t.id === id)?.rotulo;
  const alergias = ficha?.alergias || [];
  const contatos = contatosDaFicha(ficha);
  const plano = ficha?.temPlano && !planoPendente(ficha) ? ficha.plano : null;
  // 1.20.8: medidas do dia do nascimento + dados do parto
  const medidasNascimento = medicaoDoNascimento(ficha, membro.dataNascimento)?.medidas;
  const nascimento = [medidasNascimento && textoMedidas(medidasNascimento), textoNascimento(ficha?.nascimento)].filter(Boolean).join(' · ');

  return (
    <View>
      {grande && <Text style={globalStyles.fichaGrandeNome}>{membro.nome}</Text>}
      {linha(
        'Data de nascimento',
        membro.dataNascimento
          ? `${formatarDataParaExibicao(membro.dataNascimento).replace(/-/g, '/')} · ${textoIdade(membro.dataNascimento, hoje)}`
          : grande
            ? null
            : 'Não informada (só registrar)'
      )}
      {linha('Nascimento', nascimento)}
      {linha(
        'Última medida',
        ultimaMedida &&
          `${textoMedidas(ultimaMedida)} (${formatarDataParaExibicao(ultimaMedida.data).replace(/-/g, '/')})`
      )}
      {linha(
        'Tipo sanguíneo',
        ficha?.tipoSanguineo === 'naoSei' ? 'Não sabe' : ficha?.tipoSanguineo,
        grande && ficha?.tipoSanguineo && ficha.tipoSanguineo !== 'naoSei' ? globalStyles.fichaGrandeSangue : null
      )}
      {linha(
        'Alergias',
        alergias.length > 0 ? (
          alergias.map((a) => (
            <Text key={a.id} style={[valor, globalStyles.fichaAlergia]}>
              {[a.nome, tipoAlergia(a.tipo) && `(${tipoAlergia(a.tipo).toLowerCase()})`, a.reacao && `· ${a.reacao}`]
                .filter(Boolean)
                .join(' ')}
            </Text>
          ))
        ) : ficha?.semAlergias ? (
          'Sem alergias conhecidas'
        ) : null
      )}
      {linha('Condições de saúde', (ficha?.condicoes || []).map((c) => c.nome).join(', '))}
      {linha(
        'Remédios em uso',
        remedios.length > 0 &&
          remedios.map((r) => (
            <Text key={r.id} style={valor}>
              {r.dose ? `${r.nome} · ${r.dose}` : r.nome}
            </Text>
          ))
      )}
      {linha(
        contatos.length > 1 ? 'Contatos de emergência' : 'Contato de emergência',
        contatos.length > 0 &&
          contatos.map((c, i) => (
            <View key={c.id} style={i > 0 ? { marginTop: 8 } : null}>
              <Text style={valor}>{[c.nome, c.relacao && `(${c.relacao})`].filter(Boolean).join(' ')}</Text>
              {telefone(c.telefone && telefoneArrumado(c.telefone))}
            </View>
          ))
      )}
      {linha(
        'Plano de saúde',
        plano && (
          <>
            <Text style={valor}>{[plano.operadora, plano.nome].filter(Boolean).join(' · ')}</Text>
            {!!plano.carteirinha && <Text style={valor}>Carteirinha {plano.carteirinha}</Text>}
          </>
        )
      )}
      {linha(
        'Médico de referência',
        ficha?.medico && (
          <>
            <Text style={valor}>{[ficha.medico.nome, ficha.medico.especialidade].filter(Boolean).join(' · ')}</Text>
            {telefone(ficha.medico.telefone)}
          </>
        )
      )}
      {linha('Outras informações', ficha?.outrasInfos)}
      {!grande &&
        !!estado &&
        linha(
          'Estado onde mora',
          estado.pendente ? (
            // Lembrete (1.21.3): ninguém respondeu — bolinha, como "Falta responder se tem plano".
            <TouchableOpacity onPress={estado.aoMudar} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={globalStyles.pontoPendente} />
              <Text style={globalStyles.fichaAviso}>
                Falta responder · <Text style={globalStyles.textAccent}>Escolher</Text>
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={estado.aoMudar}>
              <Text style={valor}>
                {nomeDoEstado(estado.uf) || 'Prefere não dizer'}
                {/* 1.21.6 (escolha do usuário): só o nome; a exceção ganha o aviso */}
                {!estado.daFamilia && nomeDoEstado(estado.uf) ? ' · diferente da família' : ''} ·{' '}
                <Text style={globalStyles.textAccent}>Mudar</Text>
              </Text>
            </TouchableOpacity>
          )
        )}
    </View>
  );
}

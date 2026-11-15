import { useRef } from 'react';
import { registrarFeita, removerData } from '../utils/limpeza';
import { formatarDataParaExibicao } from '../utils/formatarData';
import { vibrarLeve } from '../utils/haptics';

// Aviso com "Desfazer" ao marcar uma tarefa da Limpeza fora da lista do cômodo
// (aba Hoje e calendário — a lista do cômodo/Casa toda faz o mesmo dentro da
// ListaTarefas). `locais`: cômodos + Casa toda; `trocarTarefa(comodo, editada)`
// grava; `mostrarAviso` vem do useAvisoDesfazer. O "Desfazer" muda a tarefa
// como ela está AGORA, não como estava ao marcar.
const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');

export function useDesfazerFeito({ locais, trocarTarefa, hoje, mostrarAviso }) {
  const locaisRef = useRef(locais);
  locaisRef.current = locais;

  const buscar = (comodoId, tarefaId) => {
    const local = locaisRef.current.find((c) => c.id === comodoId);
    return { local, atual: local?.tarefas?.find((t) => t.id === tarefaId) };
  };

  const mudarDepois = (comodoId, tarefaId, mudar) => {
    const { local, atual } = buscar(comodoId, tarefaId);
    if (!atual) return;
    vibrarLeve();
    trocarTarefa(local, mudar(atual));
  };

  // Marcou uma data que a tarefa ainda não tinha.
  const avisarFeito = (comodo, tarefa, data) => {
    const quando = data === hoje ? 'Feito hoje' : `Feito em ${dataCurta(data)}`;
    mostrarAviso(`${quando}: ${tarefa.nome}`, () => mudarDepois(comodo.id, tarefa.id, (t) => removerData(t, data)));
  };

  // "Desmarcar a última vez" (segurou o círculo).
  const desmarcarUltima = (comodo, tarefa) => {
    const { local, atual } = buscar(comodo.id, tarefa.id);
    if (!atual?.ultimaVez) return;
    const data = atual.ultimaVez;
    vibrarLeve();
    trocarTarefa(local, removerData(atual, data));
    mostrarAviso(`Desmarcado ${dataCurta(data)}: ${atual.nome}`, () =>
      mudarDepois(local.id, atual.id, (t) => registrarFeita(t, data))
    );
  };

  return { avisarFeito, desmarcarUltima };
}

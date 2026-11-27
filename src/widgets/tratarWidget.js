import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { estilosWidget as e } from '../styles/estilosWidget';

// Widgets da tela inicial do Android (APK 1.20.0). Os NOMES ("Atalhos" e
// "Hoje") e tamanhos estão no app.config.js e ficam fixos no APK; o que cada
// um mostra é este código, que muda por atualização (OTA).
// Versão inicial: "Atalhos" abre o app; "Hoje" só convida a abrir. Os dados
// do dia (contas, consultas, semana da gestação) e a ida direto para cada
// formulário (links meuapp://atalho/...) entram depois.
// Registrado no index.js, só no APK (no Expo Go a biblioteca não existe).

const ATALHOS = [
  { rotulo: '+ Gasto', link: 'meuapp://atalho/gasto' },
  { rotulo: '+ Mercado', link: 'meuapp://atalho/mercado' },
  { rotulo: 'Saúde', link: 'meuapp://atalho/saude' },
  { rotulo: 'Agenda', link: 'meuapp://atalho/agenda' },
];

function WidgetAtalhos() {
  return (
    <FlexWidget style={e.fundo}>
      <FlexWidget style={e.linhaBotoes}>
        {ATALHOS.map((a) => (
          <FlexWidget
            key={a.link}
            style={e.botao}
            clickAction="OPEN_URI"
            clickActionData={{ uri: a.link }}
            accessibilityLabel={a.rotulo}
          >
            <TextWidget text={a.rotulo} style={e.botaoTexto} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}

function WidgetHoje() {
  return (
    <FlexWidget style={e.fundo} clickAction="OPEN_APP">
      <TextWidget text="Hoje" style={e.titulo} />
      <TextWidget text="Toque para abrir o app e ver o seu dia." style={e.texto} />
    </FlexWidget>
  );
}

const WIDGETS = { Atalhos: WidgetAtalhos, Hoje: WidgetHoje };

export async function tratarWidget({ widgetInfo, widgetAction, renderWidget }) {
  const Widget = WIDGETS[widgetInfo.widgetName];
  if (!Widget || widgetAction === 'WIDGET_DELETED') return;
  renderWidget(<Widget />);
}

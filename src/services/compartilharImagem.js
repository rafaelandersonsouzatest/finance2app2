// Compartilhar um desenho como imagem (1.24.0: a roda do mês dos Hábitos).
// Sem biblioteca nova: o próprio `react-native-svg` gera o PNG (toDataURL, em
// base64), o `expo-file-system` (parte do Expo, já dentro do app) grava num
// arquivo temporário e o `expo-sharing` abre o "compartilhar" do celular.
import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

const pngDoSvg = (svg, tamanho) =>
  new Promise((resolve, reject) => {
    if (!svg?.toDataURL) {
      reject(new Error('desenho indisponível'));
      return;
    }
    // Dobro do tamanho na tela: a imagem sai nítida no WhatsApp/Instagram.
    svg.toDataURL((base64) => resolve(base64), { width: tamanho * 2, height: tamanho * 2 });
  });

// `svg`: o ref do <Svg>. Devolve false quando o celular não deixa compartilhar.
export async function compartilharSvgComoImagem(svg, { tamanho, nomeArquivo, titulo }) {
  if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) return false;
  const base64 = await pngDoSvg(svg, tamanho);
  const arquivo = new File(Paths.cache, nomeArquivo);
  if (arquivo.exists) arquivo.delete();
  arquivo.create();
  await arquivo.write(base64, { encoding: 'base64' });
  await Sharing.shareAsync(arquivo.uri, { mimeType: 'image/png', dialogTitle: titulo, UTI: 'public.png' });
  return true;
}

// Etiqueta automática do APK do meu-app (runtimeVersion "fingerprint", ver
// app.config.js): o cálculo passa a ignorar os `scripts` do package.json.
// Atalhos de terminal não mudam nada dentro do app — antes, corrigir um deles
// fazia o APK instalado parar de receber atualizações (2026-10-20, 1.10.3).
// O resto continua o padrão do Expo (DEFAULT_SOURCE_SKIPS).
const { DEFAULT_SOURCE_SKIPS, SourceSkips } = require('expo/fingerprint');

/** @type {import('expo/fingerprint').Config} */
module.exports = {
  sourceSkips: DEFAULT_SOURCE_SKIPS | SourceSkips.PackageJsonScriptsAll,
};

const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('sql');
// El metro-config de React Native (0.87.x) aún no reconoce esta opción nueva de
// Expo (valor null = desactivada); se elimina para silenciar el aviso de
// validación hasta alinear versiones de Metro.
delete config.unstable_hedgeCacheReadsAfterMs;
module.exports = config;

import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

// Widgets da tela inicial (APK 1.20.0): só no APK Android. No Expo Go
// (`storeClient`) e no iPhone a parte nativa não existe — carregar a
// biblioteca lá fecharia o app, por isso o `require` fica dentro do `if`.
if (Platform.OS === 'android' && Constants.executionEnvironment !== 'storeClient') {
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  const { tratarWidget } = require('./src/widgets/tratarWidget');
  registerWidgetTaskHandler(tratarWidget);
}

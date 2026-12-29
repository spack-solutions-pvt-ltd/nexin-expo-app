// Firebase's plugin fails an Android prebuild without a Firebase file, so this is iOS only.
import withFirebase from '@react-native-firebase/app/app.plugin.js';
import type { ConfigPlugin, ExportedConfig } from 'expo/config-plugins';

const withFirebaseIosOnly: ConfigPlugin = (config: ExportedConfig) => {
  const android = { ...config.mods?.android };
  const result: ExportedConfig = withFirebase(config, {});
  result.mods = { ...result.mods, android };
  return result;
};

export default withFirebaseIosOnly;

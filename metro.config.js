// Default Expo config. With PRESENCE_PREVIEW=1 (design preview on the web, preview/README.md)
// native-only modules resolve to small stubs so screens can render in a browser.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (process.env.PRESENCE_PREVIEW === '1') {
  const stub = (name) => path.join(__dirname, 'preview', 'stubs', name);
  const aliases = {
    '@maplibre/maplibre-react-native': stub('maplibre.tsx'),
    'expo-sqlite/localStorage/install': stub('noop.ts'),
    'expo-task-manager': stub('task-manager.ts'),
  };
  const upstream = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (aliases[moduleName]) return { type: 'sourceFile', filePath: aliases[moduleName] };
    if (moduleName === './system' && context.originModulePath.endsWith('use-permissions.ts')) {
      return { type: 'sourceFile', filePath: stub('permissions-system.ts') };
    }
    return (upstream ?? context.resolveRequest)(context, moduleName, platform);
  };
}

module.exports = config;

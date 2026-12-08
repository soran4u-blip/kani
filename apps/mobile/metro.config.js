const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Pin React to the copy this app depends on (the workspace root may hold a newer
// one for other apps), so react, react-dom and react-native always match.
const resolvePackageDir = (name) =>
  path.dirname(require.resolve(`${name}/package.json`, { paths: [projectRoot] }));

const pinnedModules = {
  react: resolvePackageDir('react'),
  'react-dom': resolvePackageDir('react-dom'),
};

config.resolver.extraNodeModules = pinnedModules;

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react' || moduleName.startsWith('react/')) {
    const subPath = moduleName === 'react' ? '' : moduleName.slice('react/'.length);
    const target = subPath
      ? path.join(pinnedModules.react, subPath)
      : pinnedModules.react;
    return context.resolveRequest(context, target, platform);
  }
  if (moduleName === 'react-dom' || moduleName.startsWith('react-dom/')) {
    const subPath =
      moduleName === 'react-dom' ? '' : moduleName.slice('react-dom/'.length);
    const target = subPath
      ? path.join(pinnedModules['react-dom'], subPath)
      : pinnedModules['react-dom'];
    return context.resolveRequest(context, target, platform);
  }
  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;

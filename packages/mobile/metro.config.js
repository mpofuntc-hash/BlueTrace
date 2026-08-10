const { getDefaultConfig } = require('@expo/metro-config');

const config = getDefaultConfig(__dirname);

// Monorepo: watch all packages
config.watchFolders = ['../../packages/shared'];
config.resolver.nodeModulesPaths = [
  '../../node_modules',
  './node_modules',
];

module.exports = config;

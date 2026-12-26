const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat/default.js');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*'],
  },
]);

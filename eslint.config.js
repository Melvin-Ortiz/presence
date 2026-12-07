const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  globalIgnores(['dist/*', 'android/*', 'ios/*', 'supabase/functions/*']),
  expoConfig,
  prettierConfig,
]);

import globals from 'globals';

export default [
  { ignores: ['dist/', 'test/.tmp/'] },
  {
    files: ['src/**/*.js'],
    languageOptions: { globals: { ...globals.browser, __VERSION__: 'readonly' } },
    rules: { 'no-undef': 'error', 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] },
  },
  { files: ['scripts/**/*.mjs', 'test/*.mjs'], languageOptions: { globals: globals.node }, rules: { 'no-undef': 'error' } },
];

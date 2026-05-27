const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  js.configs.recommended,

  // Backend — Node.js CommonJS globals
  {
    files: ['server.js', 'eslint.config.js', 'scripts/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
        ...globals.es2021,
      },
    },
    rules: {
      'no-console': 'off', // Express apps log to stdout
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },

  // Tests — ESM (Vitest uses import/export)
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.es2021,
      },
    },
    rules: {
      'no-console': 'off',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },

  // Frontend — browser globals (vanilla JS, CDN React + Firebase)
  {
    files: ['public/**/*.js', 'public-web/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script', // no ES modules — CDN-only, no bundler
      globals: {
        ...globals.browser,
        ...globals.es2021,
        // CDN globals
        React: 'readonly',
        ReactDOM: 'readonly',
        firebase: 'readonly',
        // Firebase sub-modules exposed via CDN compat layer
        auth: 'readonly',
        googleProvider: 'readonly',
        appleProvider: 'readonly',
      },
    },
    rules: {
      'no-console': 'warn',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },

  // Ignored paths
  {
    ignores: [
      'node_modules/',
      'android/',
      'ios/',
      'demo-video/',
      'data/',
      'dist/',
      'build/',
      'coverage/',
    ],
  },
];

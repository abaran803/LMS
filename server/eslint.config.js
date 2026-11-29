import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import n from 'eslint-plugin-n';
import globals from 'globals';

export default [
  {
    ignores: ['node_modules/', 'coverage/', 'src/generated/', 'prisma/generated/'],
  },
  js.configs.recommended,
  n.configs['flat/recommended-module'],
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules: {
      'no-console': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'object-shorthand': ['error', 'always'],
    },
  },
  // Must stay last: turns off rules that conflict with Prettier.
  prettier,
];

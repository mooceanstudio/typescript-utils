/**
 * ESLint configuration for the typescript-utils library.
 *
 * The rule set is intentionally strict: the whole point of this library is
 * to provide fully-typed helpers with no `any` leakage, so the linter is
 * configured to flag exactly the patterns that would erode those guarantees.
 */
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2021,
    sourceType: 'module',
    project: './tsconfig.json',
  },
  plugins: ['@typescript-eslint'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:@typescript-eslint/recommended-requiring-type-checking',
  ],
  env: {
    node: true,
    es2021: true,
  },
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/explicit-module-boundary-types': 'error',
    '@typescript-eslint/consistent-type-imports': 'error',
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/no-non-null-assertion': 'error',
    'no-console': 'warn',
    eqeqeq: ['error', 'always'],
  },
  ignorePatterns: ['dist/**', 'coverage/**', 'node_modules/**', '*.cjs'],
};

// ESLint 9 flat config
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import importPlugin from 'eslint-plugin-import';
import globals from 'globals';

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'ops/backups/**',
      'tools/image_gen/**',
      'src/shared/services/ai/docs/**',
      'docs/**',
      'public/**',
      'src/content/**',
      'src/apps/admin-api/migrations/**',
      'src/apps/mobile-shell/**',
      'scripts/playground/**',
      'scripts/migrations/**',
      '**/*.d.ts',
      '**/*.config.js',
      '**/*.config.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    settings: {
      react: { version: '19' },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      import: importPlugin,
    },
    rules: {
      // React
      'react/jsx-uses-react': 'off',
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      ...reactHooks.configs.recommended.rules,

      // TypeScript - relaxed for legacy code, will tighten in later phases
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-require-imports': 'off',

      // General
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
      'no-debugger': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'prefer-const': 'warn',

      // Historical issues (Phase 2 will fix and re-tighten):
      'no-useless-escape': 'warn',
      'no-case-declarations': 'off',
      '@typescript-eslint/no-unused-expressions': 'warn',

      // Imports
      'import/no-duplicates': 'error',
      'import/order': 'off', // covered by Prettier-friendly conventions
    },
  },
  {
    // Node-side admin-api: allow CommonJS-ish patterns + transitional `@ts-nocheck`
    // until ADR-0011 §C2 incremental TS tightening is complete.
    files: ['src/apps/admin-api/**/*.{js,ts}'],
    languageOptions: { globals: globals.node },
    rules: {
      'no-console': 'off',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-nocheck': 'allow-with-description',
          'ts-expect-error': 'allow-with-description',
          'ts-ignore': true,
          minimumDescriptionLength: 10,
        },
      ],
    },
  },
  {
    // Tools / scripts: looser
    files: ['tools/**/*.{js,ts}', 'scripts/**/*.{js,ts}'],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
];

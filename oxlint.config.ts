import { defineConfig } from 'oxlint'

export default defineConfig({
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'jsdoc'],
  categories: {
    correctness: 'error',
    suspicious: 'error',
  },
  rules: {
    'no-shadow': 'off',
    'no-underscore-dangle': 'off',
    'unicorn/no-array-sort': 'off',
    'import/no-unassigned-import': [
      'error',
      {
        allow: ['virtual:uno.css'],
      },
    ],
    'typescript/no-this-alias': [
      'error',
      {
        allowedNames: ['self', 'node'],
      },
    ],
  },
})

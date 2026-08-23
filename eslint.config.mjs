import { fixupConfigRules } from '@eslint/compat'
import tsParser from '@typescript-eslint/parser'
import nextConfig from 'eslint-config-next'

const eslintConfig = [
  {
    ignores: [
      '.next/**',
      'out/**',
      'build/**',
      'next-env.d.ts',
      'node_modules/**',
    ],
  },
  ...fixupConfigRules(nextConfig),
  {
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
  },
]

export default eslintConfig

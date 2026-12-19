module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'warn',

    // No barrel files: import from the concrete file, never from a folder/index.
    'no-restricted-syntax': [
      'error',
      {
        selector: 'ExportAllDeclaration',
        message: 'Barrel re-exports are banned (`export * from` / `export * as`). Import from the concrete file.',
      },
      {
        selector: 'ExportNamedDeclaration[source]',
        message: 'Re-exporting from another module is banned (barrel pattern). Import from the concrete file.',
      },
      {
        // Bare `.`/`..` (folder) imports and explicit `index` files. A selector, not
        // `no-restricted-imports` patterns: gitignore-style `.` would also match `./foo`,
        // and the `regex` pattern option needs ESLint >= 9.11.
        selector: 'ImportDeclaration[source.value=/^\\.{1,2}\\/?$|(^|\\/)index(\\.(ts|tsx|js|jsx))?$/]',
        message: 'No barrel/index imports. Import from the concrete file.',
      },
    ],
    'no-restricted-imports': [
      'error',
      {
        paths: ['@/types', '@/hooks', '@/components', '@/services', '@/pages', '@/helpers', '@/test', '@/store'].map((name) => ({
          name,
          message: 'Folder import is a barrel import. Import from the concrete file.',
        })),
      },
    ],
    // ECharts only through the wrapper. A separate rule (the TS one supports
    // allowTypeImports) so the Chart.tsx override does not have to repeat the folder list.
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['echarts', 'echarts/*'],
            allowTypeImports: true,
            message: 'ECharts is only used through src/components/Chart.tsx. Render <Chart option={...} />.',
          },
        ],
      },
    ],
  },
  overrides: [
    {
      files: ['src/components/Chart.tsx'],
      rules: { '@typescript-eslint/no-restricted-imports': 'off' },
    },
  ],
}

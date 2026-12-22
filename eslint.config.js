import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // Lint covers ts/tsx only (as `--ext ts,tsx` did with eslint 8); flat config would also lint .js/.cjs/.mjs.
  globalIgnores(['dist', '**/*.{js,cjs,mjs}']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      // Only the two classic hook rules. The React Compiler rules from react-hooks 7 are a separate ticket.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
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
          // `no-restricted-imports` patterns: gitignore-style `.` would also match `./foo`.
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
  },
  {
    files: ['src/components/Chart.tsx'],
    rules: { '@typescript-eslint/no-restricted-imports': 'off' },
  },
]);

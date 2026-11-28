import { defineConfig } from 'vite-plus'

export default defineConfig({
  staged: {
    '*': 'vp check --fix',
  },
  lint: {
    ignorePatterns: ['**/dist/**', '**/.vitepress/cache/**', 'docs/api/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {
    semi: false,
    singleQuote: true,
    arrowParens: 'avoid',
    quoteProps: 'consistent',
    ignorePatterns: ['**/dist/**', '**/.vitepress/cache/**', 'docs/api/**'],
  },
  run: {
    cache: true,
  },
})

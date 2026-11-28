import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: {
    entry: ['src/index.ts', 'src/router/index.ts', 'src/storage/index.ts', 'src/vite/index.ts'],
    dts: {
      generator: 'tsgo',
    },
    exports: {
      customExports(exports: Record<string, unknown>) {
        exports['./client'] = { types: './client.d.ts' }
        return exports
      },
    },
  },
})

import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// 单元测试独立配置：复用 vite.config.ts 的 @ 别名与 react 插件，不影响构建/E2E
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})

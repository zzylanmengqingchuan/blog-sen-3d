import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // 打包后资源用相对路径（dist/index.html 引用 ./assets/...，可放任意子目录/GitHub Pages）
  base: './',
  plugins: [react()],
  server: { host: true, port: 5173 },
})

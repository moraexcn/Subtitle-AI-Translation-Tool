import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [react()],
    server: {
      port: 3000,
      host: '0.0.0.0', // 允许外部访问
      allowedHosts: true, // 允许所有host访问
      // 解决反向代理热更新问题
      hmr: {
        clientPort: env.VITE_HMR_CLIENT_PORT ? parseInt(env.VITE_HMR_CLIENT_PORT) : undefined,
        protocol: env.VITE_HMR_PROTOCOL || 'ws',
        host: env.VITE_HMR_HOST || 'localhost'
      },
      // 配置代理规则，避免页面刷新
      cors: true,
      strictPort: true,
      // 代理配置（如果需要）
      proxy: {
        '/api': {
          target: env.VITE_API_BASE_URL || 'http://localhost:3000',
          changeOrigin: true,
          secure: false
        }
      }
    },
    // 生产环境构建配置
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false,
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: env.VITE_DROP_CONSOLE === 'true', // 根据环境变量控制
        }
      }
    },
    // 基础路径配置，适用于反向代理
    base: env.VITE_BASE_PATH || '/',
    // 定义全局常量
    define: {
      __APP_ENV__: JSON.stringify(env.NODE_ENV || 'development')
    }
  }
})
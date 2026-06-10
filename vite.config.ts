import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/element-plus')) return 'ui-element';
          if (id.includes('node_modules/vant')) return 'ui-vant';
          if (id.includes('node_modules/vue') || id.includes('node_modules/@vue')) return 'vue';
          if (id.includes('node_modules/vue-router') || id.includes('node_modules/pinia')) return 'vue';
          if (id.includes('node_modules/axios')) return 'vue';
          if (id.includes('node_modules/echarts')) return 'echarts';
        },
      },
    },
  },
})
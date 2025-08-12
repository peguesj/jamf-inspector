

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite'; 
import viteReact from '@vitejs/plugin-react';

/**
 * Vite config for Jamf Inspector Dashboard frontend
 * - Uses React and TypeScript
 * - JSX enabled
 * - See /docs/AUTHORITATIVE.md and /.github/instructions/copilot-instructions.md
 */
export default defineConfig({
  plugins: [viteReact()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          ui: ['@heroui/react', '@heroicons/react'],
          query: ['@tanstack/react-query'],
          icons: ['react-icons'],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': '/frontend',
    },
  },
  esbuild: {
    jsx: 'preserve',
  },
})

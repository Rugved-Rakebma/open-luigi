import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    // Pre-bundle heavy dependencies for faster dev startup
    include: [
      'pdfjs-dist',
      'react',
      'react-dom',
      'react-hook-form',
      '@tauri-apps/api',
      'markdown-it',
      'shiki',
    ],
  },
  build: {
    // Faster source maps for development
    sourcemap: process.env.NODE_ENV === 'development' ? 'cheap-module-source-map' : false,
    target: 'es2020',
  },
  // Vite options tailored for Tauri development
  clearScreen: false,
  // tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    hmr: {
      overlay: true,
    },
    watch: {
      // Exclude large directories to reduce file watching overhead
      ignored: [
        '**/node_modules/**',
        '**/src-tauri/target/**', // Don't watch 18GB of Rust build artifacts
        '**/.git/**',
      ],
    },
  },
  // to make use of `TAURI_DEBUG` and other env variables
  // https://tauri.studio/v1/api/config#buildconfig.beforedevcommand
  envPrefix: ['VITE_', 'TAURI_'],
  // Performance optimizations
  cacheDir: 'node_modules/.vite',
})
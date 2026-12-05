import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { visualizer } from 'rollup-plugin-visualizer'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Bundle Analyzer - zeigt Bundle Size Breakdown
    visualizer({
      open: true,
      gzipSize: true,
      brotliSize: true,
      filename: 'dist/stats.html',
    }),
  ],
  
  resolve: {
    // Force a single React runtime instance for all hoisted workspace deps.
    // Without this, Vite may load React 18 from the workspace root and React 19 from frontend/,
    // which crashes the app with invalid hook call errors.
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': path.resolve(__dirname, './src'),
      react: path.resolve(__dirname, './node_modules/react'),
      'react/jsx-runtime': path.resolve(__dirname, './node_modules/react/jsx-runtime.js'),
      'react/jsx-dev-runtime': path.resolve(__dirname, './node_modules/react/jsx-dev-runtime.js'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
      'react-dom/client': path.resolve(__dirname, './node_modules/react-dom/client.js'),
    },
  },

  build: {
    // Source Maps für Production (optional, deaktivieren für kleinere Bundles)
    sourcemap: false,
    
    // Chunk Size Warning erhöhen (optional)
    chunkSizeWarningLimit: 1000,
    
    rollupOptions: {
      output: {
        // Manual Chunks für besseres Code Splitting
        manualChunks: {
          // React Core
          'react-vendor': ['react', 'react-dom'],
          
          // UI Libraries
          'ui-vendor': ['lucide-react'],
          
          // State Management
          'state-vendor': ['zustand', 'immer'],
          
          // Utilities
          'utils-vendor': ['date-fns', 'clsx'],
        },
      },
    },
    
    // Minification
    minify: 'esbuild',
    
    // Target modern browsers for smaller bundles
    target: 'es2020',
  },

  // Dev Server Optimization
  server: {
    port: 5173,
    strictPort: false,
    open: false,
  },

  // Optimize Deps
  optimizeDeps: {
    include: ['react', 'react-dom', 'zustand'],
  },
})
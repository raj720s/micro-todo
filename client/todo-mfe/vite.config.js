import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import federation from '@originjs/vite-plugin-federation'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), federation({
    name: 'todo',
    filename: 'todo.js',
    exposes: {
      './App': './src/App.jsx',
    },
    shared: {
      react: { singleton: true, requiredVersion: false },
      'react-dom': { singleton: true, requiredVersion: false },
      'react-router-dom': { singleton: true, requiredVersion: false },
    },
  })],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
    sourcemap: true,
  },
  server: {
    port: 5174,
    host: true,
    cors: true,
  },
  preview: {
    port: 5174,
    host: true,
    cors: true,
  },
})

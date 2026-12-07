import { defineConfig } from 'vite';

export default defineConfig({
  define: {
    'process.env.NODE_ENV': JSON.stringify('production')
  },
  build: {
    outDir: 'js',
    emptyOutDir: false,
    lib: {
      entry: 'react-src/main.jsx',
      formats: ['iife'],
      name: 'PaceReact',
      fileName: () => 'react-app.js'
    }
  }
});

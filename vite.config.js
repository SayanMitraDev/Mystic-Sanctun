import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: true, // Listen on all local IP addresses (crucial for VR headset testing)
    port: 3000,
    open: true
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true
  }
});

// Vite = the dev server that serves the React app to your browser and reloads it when files change.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // listen on all network interfaces, so Docker can publish the port
    port: 5173,
    // Proxy: the browser asks Vite for /api/..., and Vite forwards it to the api.
    // The browser can't resolve "api" (a Docker service name), but Vite runs inside Docker and can.
    // Outside Docker (plain `npm run dev`) there's no API_PROXY_TARGET, so it falls back to localhost.
    proxy: {
      '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:3000',
    },
    // Windows + Docker: file-change events don't cross the bind mount, so check for changes by polling.
    watch: { usePolling: true },
  },
});

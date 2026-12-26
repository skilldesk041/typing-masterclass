import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'local-competition-clock',
    configureServer(server) {
      server.middlewares.use('/api/competition-clock', (request, response) => {
        response.setHeader('Cache-Control', 'no-store');
        response.setHeader('Content-Type', 'application/json');
        response.end(JSON.stringify({ serverTimeMs: Date.now() }));
      });
    },
  }],
})

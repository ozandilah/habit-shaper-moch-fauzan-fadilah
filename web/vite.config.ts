import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development, proxy API calls to the local api service so the app runs on one origin,
// the same way nginx serves it in the container.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});

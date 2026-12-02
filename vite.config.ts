import { defineConfig } from 'vite';

// `npm run dev` serves the client; run `npm run dev:worker` alongside for the /ws backend.
export default defineConfig({
  server: { proxy: { '/ws': { target: 'ws://localhost:8787', ws: true } } },
});

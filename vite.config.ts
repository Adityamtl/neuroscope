import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative asset paths: the same dist/ works at a domain root and under a
  // sub-path such as GitHub Pages (user.github.io/neuroscope/).
  base: './',
});

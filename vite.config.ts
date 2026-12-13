import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  // Tests read styles.css as text (styles.test.ts); by default Vitest turns CSS into "".
  test: { css: { include: [/styles\.css/] } },
});

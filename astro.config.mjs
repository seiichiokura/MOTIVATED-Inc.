import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { publicFiles } from './scripts/site-output.mjs';

export default defineConfig({
  output: 'static',
  build: { format: 'file' },
  compressHTML: false,
  // The manifest supplies every public file, including assets and redirect rules.
  publicDir: './src/astro-public',
  integrations: [{
    name: 'verify-public-files',
    hooks: {
      async 'astro:build:done'({ dir }) {
        const outputRoot = fileURLToPath(dir);
        const entries = await readdir(outputRoot, { recursive: true, withFileTypes: true });
        const files = entries.filter(entry => !entry.isDirectory())
          .map(entry => relative(outputRoot, join(entry.parentPath, entry.name)));
        assert.deepEqual(files.sort(), [...publicFiles].sort(), 'Unexpected files in Astro output');
      },
    },
  }],
});

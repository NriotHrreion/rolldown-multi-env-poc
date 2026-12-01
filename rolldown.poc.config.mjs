import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'rolldown';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MODES = ['development', 'staging', 'production'];

function readEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};

  return dotenv.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadDefineForMode(mode) {
  const merged = {
    ...readEnvFile(path.join(__dirname, '.env')),
    ...readEnvFile(path.join(__dirname, `.env.${mode}`)),
  };

  const define = {};
  for (const [key, value] of Object.entries(merged)) {
    define[`import.meta.env.${key}`] = JSON.stringify(value);
  }
  return define;
}

const modes = process.env.BUILD_MODE ? process.env.BUILD_MODE.split(',') : DEFAULT_MODES;

/**
 * [PROPOSED / MOCKUP CONFIG — NOT YET IMPLEMENTED IN ROLLDOWN]
 *
 * Compare with `rolldown.config.mjs` (which exports an array of N independent configs,
 * causing N full ScanStage runs from scratch).
 *
 * Proposed execution model for a single-pass multi-env incremental build:
 *   1. Rolldown creates ONE long-lived `Bundler` with `ScanStageCache` enabled.
 *   2. Variant #1 (`development`) runs `ScanMode::Full` and records which modules
 *      actually matched any `define` key (e.g. `src/env.js`).
 *   3. Variants #2..N (`staging`, `production`) reuse the in-memory `ScanStageCache`,
 *      override only `transform.define` and `output`, and run `ScanMode::Partial`
 *      solely on the define-affected modules — skipping 95%+ unaffected modules
 *      (like `src/utils.js` and `node_modules`).
 *   4. Each variant runs its own `LinkStage` + `GenerateStage`, preserving full
 *      env-driven constant folding, tree-shaking (e.g. dropping `src/debug-tools.js`
 *      in production), and per-variant content hashes.
 *
 * Note: Rolldown itself stays `.env`-agnostic; Vite (or user config) translates
 * `.env.<mode>` files into `variants[*].transform.define`.
 */

// 2. Proposed approach: export a single Rolldown config with `experimental.variants` (one shared ScanStageCache across modes).
export default defineConfig({
  input: 'src/main.js',
  output: {
    format: 'esm',
    cleanDir: true,
  },

  // Proposed experimental option: declare build variants sharing one module graph cache.
  experimental: {
    variants: Object.fromEntries(
      modes.map((mode) => [
        mode,
        {
          transform: {
            define: loadDefineForMode(mode),
          },
          output: {
            dir: path.join(__dirname, 'dist', mode),
          },
        },
      ]),
    ),
  },
});

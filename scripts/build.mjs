import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const DEFAULT_MODES = ['development', 'staging', 'production'];

/**
 * Parse a simple .env file into a key-value map.
 */
function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

/**
 * Load `.env` + `.env.<mode>` and convert to Rolldown `transform.define` map.
 */
function loadDefineForMode(mode) {
  const merged = {
    ...parseEnvFile(path.join(rootDir, '.env')),
    ...parseEnvFile(path.join(rootDir, `.env.${mode}`)),
  };

  const define = {};
  for (const [key, value] of Object.entries(merged)) {
    define[`import.meta.env.${key}`] = JSON.stringify(value);
  }
  return define;
}

/**
 * Traditional approach: run a completely separate `rolldown()` build per env mode.
 */
async function buildSingleMode(mode) {
  const start = performance.now();
  const define = loadDefineForMode(mode);
  const outDir = path.join(rootDir, 'dist', mode);

  const bundle = await rolldown({
    input: path.join(rootDir, 'src/main.js'),
    transform: {
      define,
    },
  });

  try {
    await bundle.write({
      dir: outDir,
      format: 'esm',
      cleanDir: fs.existsSync(outDir),
    });
  } finally {
    await bundle.close();
  }

  const durationMs = (performance.now() - start).toFixed(2);
  console.log(`[${mode}] built -> dist/${mode}/main.js (${durationMs} ms)`);
}

async function main() {
  const cliModes = process.argv.slice(2);
  const modes = cliModes.length > 0 ? cliModes : DEFAULT_MODES;

  const totalStart = performance.now();
  for (const mode of modes) {
    await buildSingleMode(mode);
  }
  const totalMs = (performance.now() - totalStart).toFixed(2);
  console.log(`\nAll ${modes.length} builds finished in ${totalMs} ms (traditional separate builds).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

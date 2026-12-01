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

// 1. Traditional approach: export an array of independent Rolldown configs (one full build per mode).
export default defineConfig(
  modes.map((mode) => {
    const outDir = path.join(__dirname, 'dist', mode);

    return {
      input: 'src/main.js',
      transform: {
        define: loadDefineForMode(mode),
      },
      output: {
        dir: outDir,
        format: 'esm',
        cleanDir: fs.existsSync(outDir),
      },
    };
  }),
);

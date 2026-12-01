# rolldown-multi-env-poc

A proof-of-concept (PoC) repository for exploring **single-pass multi-env incremental builds** in the Rolldown / Vite toolchain — producing multiple `.env` build outputs from the same source code in one build session instead of running N separate full builds.

## Motivation

In real-world frontend projects, teams frequently need to build the same source tree against multiple `.env` configurations (e.g., `development`, `staging`, `production`, or multi-region/multi-tenant targets).

Today, this requires running N independent builds (`rolldown()` / `vite build --mode ...`), which repeats the entire `ScanStage` (file I/O, module resolution, plugin transforms, Oxc parsing) for every environment — even though only a tiny fraction of modules actually reference `import.meta.env` / `define` variables.

This PoC serves as a baseline and testbed to:

1. Verify output parity (including env-driven constant folding and tree-shaking) against traditional separate builds.
2. Explore reusing Rolldown's in-memory `ScanStageCache` with partial rescans (`ScanMode::Partial`) for env-affected modules.
3. Benchmark traditional N-pass builds vs. single-pass multi-env incremental builds.

## Project Structure

```text
.
├── .env                  # Shared environment variables
├── .env.development      # VITE_DEBUG=true,  localhost API
├── .env.staging          # VITE_DEBUG=true,  staging API
├── .env.production       # VITE_DEBUG=false, production API
├── src/
│   ├── main.js                # Entry with `if (isDebug)` branch for tree-shaking verification
│   ├── env.js                 # Module reading `import.meta.env.*` (env-affected)
│   ├── debug-tools.js         # Kept in dev/staging, tree-shaken away in production
│   └── utils.js               # Pure module independent of `.env` (cache reuse candidate)
├── rolldown.config.mjs        # 1. Baseline: config array triggering N separate Rolldown builds
└── rolldown.poc.config.mjs    # 2. Proposed (mockup): single config with `experimental.variants`
```

## Approaches

1. **Traditional (`rolldown.config.mjs`)** — Exports an array of N independent configs (`defineConfig([...])`). Each mode runs a full `ScanStage` → `LinkStage` → `GenerateStage` from scratch with no shared module graph cache.
2. **Proposed (`rolldown.poc.config.mjs`)** — *(Mockup, not yet implemented in Rolldown)* Exports a single config with `experimental.variants`. Mode #1 populates an in-memory `ScanStageCache` and tracks `define`-affected modules; modes #2..N reuse the cache and run `ScanMode::Partial` only on those affected modules before running their own `LinkStage` + `GenerateStage`.

## Quick Start

```bash
pnpm install

# Build all 3 environments (development, staging, production) via `rolldown -c`
pnpm run build

# Build a single environment
pnpm run build:dev
pnpm run build:staging
pnpm run build:prod
```

Outputs are written to:

- `dist/development/main.js` (includes `debug-tools.js`)
- `dist/staging/main.js` (includes `debug-tools.js`)
- `dist/production/main.js` (`debug-tools.js` is eliminated via constant folding + tree-shaking)

## License

[MIT](./LICENSE)

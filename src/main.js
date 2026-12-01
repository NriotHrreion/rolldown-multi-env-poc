import { appConfig, isDebug } from './env.js';
import { formatBanner, buildEndpoint } from './utils.js';
import { attachDebugPanel } from './debug-tools.js';

export function bootstrap() {
  const banner = formatBanner(appConfig.title, appConfig.version, appConfig.envName);
  const usersEndpoint = buildEndpoint(appConfig.apiUrl, '/users');

  console.log(banner);
  console.log('Users API:', usersEndpoint);

  // When VITE_DEBUG is 'false' (e.g. production), LinkStage constant folding + tree-shaking
  // should eliminate this branch and drop debug-tools.js from the output bundle.
  if (isDebug) {
    attachDebugPanel(appConfig);
  }

  return { banner, usersEndpoint };
}

bootstrap();

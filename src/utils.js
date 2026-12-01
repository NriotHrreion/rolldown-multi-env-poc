export function formatBanner(title, version, envName) {
  return `[${title} v${version}] running in ${envName}`;
}

export function buildEndpoint(baseUrl, path) {
  return `${baseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

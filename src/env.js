export const appConfig = {
  title: import.meta.env.VITE_APP_TITLE,
  version: import.meta.env.VITE_SHARED_VERSION,
  envName: import.meta.env.VITE_ENV_NAME,
  apiUrl: import.meta.env.VITE_API_URL,
};

export const isDebug = import.meta.env.VITE_DEBUG === 'true';

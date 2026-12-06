const DEFAULT_CLIENT_ORIGIN = 'http://localhost:5173';

export function getClientOrigins(clientUrl = process.env.CLIENT_URL) {
  const origins = (clientUrl || DEFAULT_CLIENT_ORIGIN)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return origins.length > 0 ? origins : [DEFAULT_CLIENT_ORIGIN];
}

export function getPrimaryClientOrigin(clientUrl = process.env.CLIENT_URL) {
  return getClientOrigins(clientUrl)[0];
}

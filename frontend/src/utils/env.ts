const PLACEHOLDER_PATTERN = /YOUR_BACKEND_(DOMAIN|HOST|PORT)/i;
const DEFAULT_PREFIX = '/api/v1';
const DEFAULT_TIMEOUT_MS = 15000;

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function normalizePrefix(raw?: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return DEFAULT_PREFIX;
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}`;
}

function isPlaceholder(value?: string): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return !trimmed || PLACEHOLDER_PATTERN.test(trimmed);
}

function buildOriginFromParts(): string | null {
  const host = process.env.EXPO_PUBLIC_API_HOST?.trim();
  if (isPlaceholder(host)) return null;

  const protocol = (
    process.env.EXPO_PUBLIC_API_PROTOCOL?.trim() || 'https'
  ).replace(/:\/\/$/, '');
  const port = process.env.EXPO_PUBLIC_API_PORT?.trim();

  const isDefaultPort =
    !port ||
    (protocol === 'https' && port === '443') ||
    (protocol === 'http' && port === '80');

  return isDefaultPort
    ? `${protocol}://${host}`
    : `${protocol}://${host}:${port}`;
}

function resolveUrls(): {
  apiBaseUrl: string;
  socketUrl: string;
  isConfigured: boolean;
} {
  const directApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  const directSocketUrl = process.env.EXPO_PUBLIC_SOCKET_URL?.trim();
  const prefix = normalizePrefix(process.env.EXPO_PUBLIC_API_PREFIX);

  // 1. Direct full URL configured (recommended for deployed backends)
  if (directApiUrl && !isPlaceholder(directApiUrl)) {
    const cleanApiUrl = stripTrailingSlash(directApiUrl);
    const derivedSocketUrl =
      directSocketUrl && !isPlaceholder(directSocketUrl)
        ? stripTrailingSlash(directSocketUrl)
        : stripTrailingSlash(cleanApiUrl.replace(/\/api\/v\d+$/i, ''));

    return {
      apiBaseUrl: cleanApiUrl,
      socketUrl: derivedSocketUrl,
      isConfigured: true,
    };
  }

  // 2. Built from protocol + host + port + prefix
  const partsOrigin = buildOriginFromParts();
  if (partsOrigin) {
    const cleanOrigin = stripTrailingSlash(partsOrigin);
    const derivedSocketUrl =
      directSocketUrl && !isPlaceholder(directSocketUrl)
        ? stripTrailingSlash(directSocketUrl)
        : cleanOrigin;

    return {
      apiBaseUrl: `${cleanOrigin}${prefix}`,
      socketUrl: derivedSocketUrl,
      isConfigured: true,
    };
  }

  // 3. Not configured yet (still using placeholders)
  return {
    apiBaseUrl: '',
    socketUrl: '',
    isConfigured: false,
  };
}

function resolveTimeoutMs(): number {
  const raw = Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS);
  if (Number.isFinite(raw) && raw >= 1000) {
    return raw;
  }
  return DEFAULT_TIMEOUT_MS;
}

const resolved = resolveUrls();

export const env = {
  apiBaseUrl: resolved.apiBaseUrl,
  socketUrl: resolved.socketUrl,
  apiTimeoutMs: resolveTimeoutMs(),
  isBackendConfigured: resolved.isConfigured,
} as const;

import { env } from '@/utils/env';

const PROXY_PREFIX = '/api/proxy';

async function forwardRequest(request: Request): Promise<Response> {
  if (!env.isBackendConfigured || !env.apiBaseUrl) {
    return Response.json(
      {
        error: {
          code: 'CONFIG_ERROR',
          message:
            'Backend URL is not configured yet. Set EXPO_PUBLIC_API_URL in frontend/.env and restart Expo.',
        },
      },
      { status: 500 }
    );
  }

  const incomingUrl = new URL(request.url);
  const strippedPath = incomingUrl.pathname.startsWith(PROXY_PREFIX)
    ? incomingUrl.pathname.slice(PROXY_PREFIX.length)
    : incomingUrl.pathname;
  const upstreamPath = strippedPath.startsWith('/')
    ? strippedPath
    : `/${strippedPath}`;
  const targetUrl = `${env.apiBaseUrl}${upstreamPath}${incomingUrl.search}`;

  const forwardHeaders = new Headers();
  const accept = request.headers.get('accept');
  const contentType = request.headers.get('content-type');
  const authorization = request.headers.get('authorization');

  if (accept) forwardHeaders.set('accept', accept);
  if (contentType) forwardHeaders.set('content-type', contentType);
  if (authorization) forwardHeaders.set('authorization', authorization);

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), env.apiTimeoutMs);

  try {
    const upstreamResponse = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders,
      body: body && body.byteLength > 0 ? body : undefined,
      signal: controller.signal,
    });

    if (upstreamResponse.status === 204) {
      return new Response(null, { status: 204 });
    }

    const responseHeaders = new Headers();
    const upstreamContentType = upstreamResponse.headers.get('content-type');
    const upstreamCacheControl = upstreamResponse.headers.get('cache-control');
    if (upstreamContentType) {
      responseHeaders.set('content-type', upstreamContentType);
    }
    if (upstreamCacheControl) {
      responseHeaders.set('cache-control', upstreamCacheControl);
    }

    const responseBody = await upstreamResponse.arrayBuffer();
    return new Response(responseBody, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'AbortError';
    return Response.json(
      {
        error: {
          code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
          message: isTimeout
            ? 'The server took too long to respond. Please try again.'
            : 'Could not reach the deployed backend from the local dev proxy.',
        },
      },
      { status: isTimeout ? 504 : 502 }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export function GET(request: Request) {
  return forwardRequest(request);
}

export function POST(request: Request) {
  return forwardRequest(request);
}

export function PUT(request: Request) {
  return forwardRequest(request);
}

export function PATCH(request: Request) {
  return forwardRequest(request);
}

export function DELETE(request: Request) {
  return forwardRequest(request);
}

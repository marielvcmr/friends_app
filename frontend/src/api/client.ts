import { Platform } from 'react-native';
import { env } from '@/utils/env';
import { getCachedAuthToken } from '@/utils/sessionStorage';

export interface ApiErrorDetail {
  path: string;
  message: string;
}

interface BackendErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: ApiErrorDetail[];
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const API_BASE_URL = env.apiBaseUrl;

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
  token?: string | null;
  timeoutMs?: number;
}

interface RawHttpResponse {
  status: number;
  ok: boolean;
  text: string;
}

function sendNativeFormData(
  url: string,
  method: string,
  headers: Record<string, string>,
  formData: FormData,
  timeoutMs: number
): Promise<RawHttpResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = timeoutMs;

    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === 'content-type') continue;
      xhr.setRequestHeader(key, value);
    }

    xhr.onload = () => {
      resolve({
        status: xhr.status,
        ok: xhr.status >= 200 && xhr.status < 300,
        text: typeof xhr.responseText === 'string' ? xhr.responseText : '',
      });
    };

    xhr.onerror = () => {
      reject(new Error('XHR_NETWORK_ERROR'));
    };

    xhr.ontimeout = () => {
      const err = new Error('XHR_TIMEOUT');
      err.name = 'AbortError';
      reject(err);
    };

    xhr.send(formData as unknown as Document);
  });
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  if (!env.isBackendConfigured || !env.apiBaseUrl) {
    throw new ApiError(
      0,
      'CONFIG_ERROR',
      'Backend URL is not configured yet. Set EXPO_PUBLIC_API_URL (or host/port) in frontend/.env and restart Expo.'
    );
  }

  const {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    token,
    timeoutMs = env.apiTimeoutMs,
  } = options;

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const useWebProxy = Platform.OS === 'web' && typeof window !== 'undefined';
  const url = useWebProxy
    ? `/api/proxy${normalizedPath}`
    : `${env.apiBaseUrl}${normalizedPath}`;

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const authToken = token ?? getCachedAuthToken();
    if (authToken) {
      requestHeaders.Authorization = `Bearer ${authToken}`;
    }
  }

  let status: number;
  let ok: boolean;
  let rawText: string;

  if (isFormData && Platform.OS !== 'web') {
    try {
      const res = await sendNativeFormData(
        url,
        method,
        requestHeaders,
        body as FormData,
        timeoutMs
      );
      status = res.status;
      ok = res.ok;
      rawText = res.text;
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === 'AbortError';
      throw new ApiError(
        0,
        isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
        isTimeout
          ? 'Image upload took too long. Please try again with a smaller photo.'
          : 'Could not upload the image to the backend. Check your connection and try again.'
      );
    }
  } else {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers: requestHeaders,
        body:
          body === undefined
            ? undefined
            : isFormData
              ? (body as FormData)
              : JSON.stringify(body),
        signal: controller.signal,
      });
      status = response.status;
      ok = response.ok;
      rawText = status === 204 ? '' : await response.text();
    } catch (error) {
      clearTimeout(timeoutId);
      const isTimeout = error instanceof Error && error.name === 'AbortError';
      throw new ApiError(
        0,
        isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
        isTimeout
          ? 'The server took too long to respond. Please try again.'
          : 'Could not reach the deployed backend. Check your internet connection and EXPO_PUBLIC_API_URL in frontend/.env.'
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (status === 204) {
    return undefined as T;
  }

  let parsedBody: unknown = null;
  if (rawText) {
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      parsedBody = null;
    }
  }

  if (!ok) {
    const errorPayload = (parsedBody ?? {}) as BackendErrorPayload;
    const code = errorPayload.error?.code ?? 'HTTP_ERROR';
    const message =
      errorPayload.error?.message ??
      `Request failed with status ${status}.`;
    const details = errorPayload.error?.details;
    throw new ApiError(status, code, message, details);
  }

  return parsedBody as T;
}

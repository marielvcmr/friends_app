import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

export interface MediaImageSource {
  uri: string;
  headers?: Record<string, string>;
}

const webBlobUrlCache = new Map<string, string>();

export function useMediaSource(
  mediaId?: string | null,
  fallbackUri?: string | null
): {
  source: MediaImageSource | null;
  isLoading: boolean;
  hasError: boolean;
} {
  const { token } = useAuth();
  const [webUri, setWebUri] = useState<string | null>(() => {
    if (!mediaId || Platform.OS !== 'web') return null;
    return webBlobUrlCache.get(mediaId) ?? null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!mediaId) {
      setWebUri(null);
      setIsLoading(false);
      setHasError(false);
      return;
    }

    if (Platform.OS !== 'web') {
      setIsLoading(false);
      setHasError(false);
      return;
    }

    const cached = webBlobUrlCache.get(mediaId);
    if (cached) {
      setWebUri(cached);
      setIsLoading(false);
      setHasError(false);
      return;
    }

    if (!token) {
      setWebUri(null);
      setIsLoading(false);
      return;
    }

    let active = true;
    const controller = new AbortController();
    setIsLoading(true);
    setHasError(false);

    fetch(`/api/proxy/media/${mediaId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Media load failed (${res.status})`);
        }
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        const objectUrl = URL.createObjectURL(blob);
        webBlobUrlCache.set(mediaId, objectUrl);
        setWebUri(objectUrl);
      })
      .catch(() => {
        if (active) {
          setHasError(true);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [mediaId, token]);

  if (fallbackUri) {
    return { source: { uri: fallbackUri }, isLoading: false, hasError: false };
  }

  if (!mediaId || !token || !env.isBackendConfigured) {
    return { source: null, isLoading: false, hasError };
  }

  if (Platform.OS === 'web') {
    return {
      source: webUri ? { uri: webUri } : null,
      isLoading,
      hasError,
    };
  }

  return {
    source: {
      uri: `${env.apiBaseUrl}/media/${mediaId}`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    isLoading: false,
    hasError: false,
  };
}

import { SPECIAL_BAND_NAME } from './specialBand';

const ORDER_SOURCE_REGEX = /^[a-zA-Z0-9_-]{2,40}$/;

const RESERVED_SOURCES = new Set([
  'api',
  'admin',
  'assets',
  'images',
  'static',
  'public',
  'robots',
  'sitemap',
  'favicon',
  'null',
  'undefined',
  'manage',
  'ordered',
  'order',
  'anorder',
  'answer',
  'billing',
  'cart',
  'join',
  'login',
  'mypage',
  'oauth',
  'password',
  'password_auth',
  'payment',
  'privacy',
  'qna',
  'review',
  'tracking',
  'inquiry',
  'bandwalk',
  'bycompany',
  'confidential',
  // Disabled seller links
  'jamjam',
  'jamjamkitchen1',
]);

const STORAGE_KEY = 'l14_order_source';
const EXPIRY_KEY = 'l14_order_source_expires_at';
const COOKIE_NAME = 'l14_order_source';
const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function normalizeOrderSource(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === SPECIAL_BAND_NAME) return SPECIAL_BAND_NAME;
  if (!ORDER_SOURCE_REGEX.test(trimmed)) return null;
  if (RESERVED_SOURCES.has(trimmed)) return null;
  return trimmed;
}

export function extractOrderSourceFromCookieHeader(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  if (!match || !match[1]) return null;
  try {
    return normalizeOrderSource(decodeURIComponent(match[1]));
  } catch {
    return normalizeOrderSource(match[1]);
  }
}

export function saveOrderSource(raw: unknown): string | null {
  if (typeof window === 'undefined') return null;
  const normalized = normalizeOrderSource(raw);
  if (!normalized) return null;

  try {
    localStorage.setItem(STORAGE_KEY, normalized);
    localStorage.setItem(EXPIRY_KEY, String(Date.now() + TTL_MS));
  } catch {}

  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(normalized)}; path=/; max-age=${Math.floor(TTL_MS / 1000)}; SameSite=Lax`;
  return normalized;
}

export function getActiveOrderSource(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const val = localStorage.getItem(STORAGE_KEY);
    const expStr = localStorage.getItem(EXPIRY_KEY);
    if (val) {
      if (expStr && Number(expStr) > 0 && Date.now() > Number(expStr)) {
        clearOrderSource();
        return null;
      }
      const normalized = normalizeOrderSource(val);
      if (normalized) return normalized;
    }
  } catch {}

  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  if (match && match[1]) {
    try {
      return normalizeOrderSource(decodeURIComponent(match[1]));
    } catch {
      return null;
    }
  }

  return null;
}

export function clearOrderSource(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(EXPIRY_KEY);
  } catch {}
  document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

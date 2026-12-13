import type { CookieConsentPreferences } from '../types/store';

export const KBI_CONSENT_COOKIE = 'kbi_consent';
export const KBI_ESSENTIAL_SESSION_COOKIE = 'kbi_sid';
export const KBI_ESSENTIAL_CHECK_COOKIE = 'kbi_essential';
export const KBI_VISITOR_COOKIE = 'kbi_visitor_id';
export const KBI_ANALYTICS_SID_COOKIE = 'kbi_analytics_sid';
export const KBI_PREF_CURRENCY_COOKIE = 'kbi_pref_currency';
export const KBI_PREF_LAST_SEEN_COOKIE = 'kbi_pref_last_seen';

export const OPTIONAL_COOKIE_NAMES = [
  KBI_VISITOR_COOKIE,
  KBI_ANALYTICS_SID_COOKIE,
  KBI_PREF_CURRENCY_COOKIE,
  KBI_PREF_LAST_SEEN_COOKIE,
] as const;

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

export function parseConsentCookieValue(raw?: string): CookieConsentPreferences | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.preferences !== 'boolean' && typeof parsed.analytics !== 'boolean') {
      return null;
    }
    return {
      decided: true,
      essential: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function serializeConsentCookieValue(input: {
  preferences: boolean;
  analytics: boolean;
  updatedAt?: string;
}): string {
  const payload: CookieConsentPreferences = {
    decided: true,
    essential: true,
    preferences: Boolean(input.preferences),
    analytics: Boolean(input.analytics),
    updatedAt: input.updatedAt ?? new Date().toISOString(),
  };
  return JSON.stringify(payload);
}

export function resolveConsentDecision(input: {
  action?: 'accept_all' | 'decline_optional' | 'custom';
  preferences?: boolean;
  analytics?: boolean;
}): CookieConsentPreferences {
  if (input.action === 'accept_all') {
    return {
      decided: true,
      essential: true,
      preferences: true,
      analytics: true,
      updatedAt: new Date().toISOString(),
    };
  }
  if (input.action === 'decline_optional') {
    return {
      decided: true,
      essential: true,
      preferences: false,
      analytics: false,
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    decided: true,
    essential: true,
    preferences: Boolean(input.preferences),
    analytics: Boolean(input.analytics),
    updatedAt: new Date().toISOString(),
  };
}

import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import type { CookieConsentPreferences } from '../types/store';

interface CookieConsentBannerProps {
  enabled: boolean;
  consent: CookieConsentPreferences;
  activeCookies: string[];
  forceOpen: boolean;
  onCloseManager: () => void;
  onSaveConsent: (payload: {
    action: 'accept_all' | 'decline_optional' | 'custom';
    preferences?: boolean;
    analytics?: boolean;
  }) => Promise<void>;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  enabled,
  consent,
  activeCookies,
  forceOpen,
  onCloseManager,
  onSaveConsent,
}) => {
  const [showDetails, setShowDetails] = useState(forceOpen);
  const [prefEnabled, setPrefEnabled] = useState(consent.preferences);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(consent.analytics);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrefEnabled(consent.preferences);
    setAnalyticsEnabled(consent.analytics);
  }, [consent.preferences, consent.analytics]);

  useEffect(() => {
    if (forceOpen) setShowDetails(true);
  }, [forceOpen]);

  const isVisible = forceOpen || (enabled && !consent.decided);
  if (!isVisible) return null;

  const handleAction = async (
    action: 'accept_all' | 'decline_optional' | 'custom',
  ) => {
    setSaving(true);
    try {
      await onSaveConsent({
        action,
        preferences: action === 'custom' ? prefEnabled : action === 'accept_all',
        analytics: action === 'custom' ? analyticsEnabled : action === 'accept_all',
      });
      setShowDetails(false);
      onCloseManager();
    } finally {
      setSaving(false);
    }
  };

  return (
    <aside
      role="dialog"
      aria-label="Cookie consent and privacy preferences"
      data-testid="cookie-consent-banner"
      className="fixed right-3 bottom-3 left-3 z-50 mx-auto max-h-[calc(100vh-1.5rem)] max-w-[1060px] overflow-y-auto border border-[#111113] bg-white p-5 shadow-2xl sm:right-6 sm:bottom-6 sm:left-6 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center bg-[#0A0A0C] text-[#D4B475]">
            <Cookie className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#78716C] uppercase">
              KBI Outlet · Cookies &amp; Privacy
            </p>
            <h2 className="font-display mt-0.5 text-xl font-semibold text-[#111113] sm:text-2xl">
              Your Cookie Preferences
            </h2>
            <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-[#44403C] sm:text-sm">
              We use essential cookies to keep your basket and account sign-in working securely. With your permission, we also set optional preference and analytics cookies to remember your settings and understand store visits. You can accept all or decline optional cookies at any time.
            </p>
          </div>
        </div>

        {(consent.decided || forceOpen) && (
          <button
            type="button"
            onClick={() => {
              setShowDetails(false);
              onCloseManager();
            }}
            aria-label="Close cookie preferences"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#57534E] hover:text-[#111113]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showDetails && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EFECE6] pt-4 sm:grid-cols-3">
          <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#111113]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#166534]" />
                Essential Cookies
              </span>
              <span className="text-[11px] font-semibold text-[#166534] uppercase">Always Active</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#57534E]">
              Required for sign-in sessions, basket security, bot protection, and saving your cookie consent choice.
            </p>
          </div>

          <label className="flex cursor-pointer flex-col justify-between border border-[#E5E0D8] bg-white p-3.5 hover:border-[#111113]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#111113]">Preference Cookies</span>
                <input
                  type="checkbox"
                  aria-label="Enable preference cookies"
                  checked={prefEnabled}
                  onChange={(e) => setPrefEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#111113]"
                />
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#57534E]">
                Remembers your preferred store currency and recent visit date across sessions.
              </p>
            </div>
          </label>

          <label className="flex cursor-pointer flex-col justify-between border border-[#E5E0D8] bg-white p-3.5 hover:border-[#111113]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#111113]">Analytics Cookies</span>
                <input
                  type="checkbox"
                  aria-label="Enable analytics cookies"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#111113]"
                />
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#57534E]">
                Measures storefront visits so we know which collections customers explore most.
              </p>
            </div>
          </label>

          {activeCookies.length > 0 && (
            <p className="sm:col-span-3 text-[11px] text-[#78716C]">
              Active browser cookies: <span className="font-mono text-[#111113]">{activeCookies.join(', ')}</span>
            </p>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE6] pt-4">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#44403C] underline underline-offset-4 hover:text-[#111113]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{showDetails ? 'Hide Preferences' : 'Manage Preferences'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAction('decline_optional')}
            className="min-h-[40px] border border-[#111113] bg-white px-4 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:bg-[#FAF8F5] disabled:opacity-50"
          >
            Decline Optional
          </button>

          {showDetails && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleAction('custom')}
              className="min-h-[40px] border border-[#111113] bg-white px-4 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:bg-[#111113] hover:text-white disabled:opacity-50"
            >
              Save Preferences
            </button>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAction('accept_all')}
            className="min-h-[40px] bg-[#111113] px-5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524] disabled:opacity-50"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
};

import React, { useEffect, useState } from 'react';
import { Mail, X } from 'lucide-react';
import type { BrandingSettings } from '../types/store';
import { normalizeBrandingSettings, validateAdminLoginInput } from '../utils/storeLogic';
import { BrandLogo, BrandWordmark } from './BrandLogo';
import { PasswordInput } from './PasswordInput';

interface OwnerLoginModalProps {
  open: boolean;
  branding?: Partial<BrandingSettings>;
  onClose: () => void;
  onSuccess: (token: string, openStudio: boolean) => void;
}

export const OwnerLoginModal: React.FC<OwnerLoginModalProps> = ({
  open,
  branding,
  onClose,
  onSuccess,
}) => {
  const resolvedBranding = normalizeBrandingSettings(branding);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [openStudioAfter, setOpenStudioAfter] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    fetch('/api/admin/status')
      .then((r) => (r.ok ? r.json() : { configured: true }))
      .then((data: { configured: boolean }) => setConfigured(Boolean(data.configured)))
      .catch(() => setConfigured(true));
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const check = validateAdminLoginInput({ email, password });
    if (!check.valid) {
      setError(Object.values(check.errors)[0]);
      return;
    }
    if (configured === false && password.trim() !== confirmPassword.trim()) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = configured === false ? '/api/admin/claim' : '/api/admin/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password: password.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      onSuccess(data.token, openStudioAfter);
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-auth-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-8"
    >
      <div className="relative w-full max-w-md border border-[#E5E0D8] bg-white p-7 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign-in dialog"
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center text-[#78716C] hover:text-[#111113]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          {resolvedBranding.logoEnabled && (
            <BrandLogo size="md" variant="light" logoVariant={resolvedBranding.logoVariant} />
          )}
          <div>
            <div className="mb-1">
              <BrandWordmark
                size="preview"
                variant="light"
                nameStyle={resolvedBranding.nameStyleVariant}
              />
            </div>
            <h2 id="owner-auth-heading" className="font-display text-2xl font-semibold text-[#111113]">
              {configured === false ? 'Create Store Owner Access' : 'Store Owner Sign In'}
            </h2>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#57534E]">
          {configured === false
            ? 'Set your store owner email and password to unlock full catalog, user bag, email styling, and order controls.'
            : 'Enter your store owner email and password to enable full studio controls across every page.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div>
            <label htmlFor="owner-modal-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
              Owner Email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                id="owner-modal-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@kbioutlet.com"
                autoComplete="email"
                className="min-h-[44px] w-full border border-[#D6CFC3] bg-white pr-4 pl-10 text-sm text-[#111113] focus:border-[#111113] focus:outline-none"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label htmlFor="owner-modal-passcode" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
              {configured === false ? 'New Password' : 'Password'}
            </label>
            <div className="mt-1.5">
              <PasswordInput
                id="owner-modal-passcode"
                required
                value={password}
                onChange={setPassword}
                placeholder="Enter password"
                autoComplete={configured === false ? 'new-password' : 'current-password'}
                showLeadingIcon
              />
            </div>
          </div>

          {configured === false && (
            <div>
              <label htmlFor="owner-modal-confirm" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                Confirm Password
              </label>
              <div className="mt-1.5">
                <PasswordInput
                  id="owner-modal-confirm"
                  required
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                />
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-[#44403C] cursor-pointer">
            <input
              type="checkbox"
              checked={openStudioAfter}
              onChange={(e) => setOpenStudioAfter(e.target.checked)}
              className="h-4 w-4 accent-[#111113]"
            />
            <span>Open Studio workspace immediately after sign in</span>
          </label>

          {error && (
            <p role="alert" className="border border-[#9E2A2B]/30 bg-[#9E2A2B]/10 px-3 py-2 text-xs font-medium text-[#9E2A2B]">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] flex-1 bg-[#111113] px-5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
            >
              {submitting ? 'Verifying...' : configured === false ? 'Claim & Unlock' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] border border-[#D6CFC3] px-4 text-xs font-semibold text-[#111113] hover:border-[#111113]"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

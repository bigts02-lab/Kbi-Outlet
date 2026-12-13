import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { BrandingSettings, CategoryFilter, SocialEnabledMap, SocialLinks } from '../types/store';
import { getVisibleSocialPlatforms, normalizeBrandingSettings } from '../utils/storeLogic';
import { BrandLogo, BrandWordmark } from './BrandLogo';
import { BotVerification } from './BotVerification';
import { KBI_EASE, RevealBlock } from './MotionPrimitives';
import { SocialBrandIcon } from './SocialBrandIcons';

interface StoreFooterProps {
  brandTagline: string;
  promoCode: string;
  promoBannerEnabled: boolean;
  customOrdersEnabled: boolean;
  botProtectionEnabled?: boolean;
  branding?: Partial<BrandingSettings>;
  socialLinks: SocialLinks;
  socialEnabled?: Partial<SocialEnabledMap>;
  isAdminAuthenticated: boolean;
  onSelectCategory: (cat: CategoryFilter) => void;
  onNavigate: (path: string) => void;
  onRequestOwnerLogin: () => void;
  onOpenCookiePreferences?: () => void;
  onSubscribeNewsletter?: (payload: {
    email: string;
    accepted: boolean;
    humanToken?: string;
  }) => Promise<void>;
}

export const StoreFooter: React.FC<StoreFooterProps> = ({
  brandTagline,
  promoCode,
  promoBannerEnabled,
  customOrdersEnabled,
  botProtectionEnabled = true,
  branding,
  socialLinks,
  socialEnabled,
  isAdminAuthenticated,
  onSelectCategory,
  onNavigate,
  onRequestOwnerLogin,
  onOpenCookiePreferences,
  onSubscribeNewsletter,
}) => {
  const resolvedBranding = normalizeBrandingSettings(branding);
  const showFooterLogo = resolvedBranding.logoEnabled && resolvedBranding.showLogoInFooter;
  const showFooterName = resolvedBranding.nameStyleEnabled && resolvedBranding.showNameInFooter;
  const [email, setEmail] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newsletterHumanToken, setNewsletterHumanToken] = useState('');
  const [newsletterBotReset, setNewsletterBotReset] = useState(0);
  const [error, setError] = useState('');
  const [tapCount, setTapCount] = useState(0);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!accepted) {
      setError('Please accept the KBI Outlet Privacy Policy to subscribe.');
      return;
    }
    if (!onSubscribeNewsletter) {
      setSubscribed(true);
      return;
    }
    setSubmitting(true);
    try {
      await onSubscribeNewsletter({
        email: email.trim(),
        accepted,
        humanToken: newsletterHumanToken || undefined,
      });
      setSubscribed(true);
      setNewsletterHumanToken('');
      setNewsletterBotReset((n) => n + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to subscribe right now.';
      setError(msg);
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setNewsletterHumanToken('');
        setNewsletterBotReset((n) => n + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyrightSecretTap = () => {
    const next = tapCount + 1;
    if (next >= 2) {
      setTapCount(0);
      onRequestOwnerLogin();
    } else {
      setTapCount(next);
    }
  };

  const socialItems = getVisibleSocialPlatforms(socialLinks, socialEnabled);

  return (
    <footer className="mt-8 bg-white">
      {/* Pure White Newsletter & Blended KBI Logo */}
      <section id="newsletter-section" className="border-t border-[#E5E0D8] bg-white px-4 py-14 sm:px-8">
        <RevealBlock>
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="flex items-center gap-6 lg:col-span-6">
              {showFooterLogo && (
                <div className="hidden shrink-0 sm:block">
                  <BrandLogo
                    size="lg"
                    variant="light"
                    logoVariant={resolvedBranding.logoVariant}
                  />
                </div>
              )}
              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-[#78716C] uppercase">
                  Newsletter
                </p>
                <h2 className="font-display mt-1 text-3xl font-semibold text-[#111113]">
                  Stay in the Loop
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#57534E]">
                  Be the first to hear about new arrivals, seasonal updates, popular styles and special offers at KBI Outlet.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <AnimatePresence mode="wait">
                {subscribed ? (
                  <motion.div
                    key="subscribed"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25, ease: KBI_EASE }}
                    className="flex items-center gap-3 border border-[#D6CFC3] bg-white p-5 text-sm text-[#111113]"
                  >
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#166534]" />
                    <div>
                      <p className="font-semibold">Thank You for Signing Up!</p>
                      <p className="mt-0.5 text-xs text-[#57534E]">
                        You’re now subscribed to updates from KBI Outlet.
                        {promoBannerEnabled && promoCode ? (
                          <>
                            {' '}
                            You can also use code <strong className="font-semibold text-[#111113]">{promoCode}</strong> at checkout.
                          </>
                        ) : null}
                      </p>
                    </div>
                  </motion.div>
                ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-3">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Enter your email address
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="min-h-[48px] flex-1 border border-[#D6CFC3] bg-white px-4 text-sm text-[#111113] placeholder-[#78716C] focus:border-[#111113] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#111113] px-7 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <span>{submitting ? 'Signing Up...' : 'Sign Me Up'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <BotVerification
                  enabled={botProtectionEnabled}
                  value={newsletterHumanToken}
                  onVerify={setNewsletterHumanToken}
                  resetSignal={newsletterBotReset}
                  idPrefix="newsletter-bot"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={accepted}
                      onChange={(e) => setAccepted(e.target.checked)}
                      className="h-4 w-4 accent-[#111113]"
                    />
                    <span>
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.preventDefault();
                          onNavigate('/privacy-policy');
                        }}
                        className="underline underline-offset-4 hover:text-[#111113]"
                      >
                        Privacy Policy
                      </button>
                      .
                    </span>
                  </label>
                  <span className="text-[11px] text-[#78716C]">
                    We respect your inbox. Unsubscribe whenever you like.
                  </span>
                </div>

                {error && <p role="alert" className="text-xs font-medium text-[#9E2A2B]">{error}</p>}
              </form>
                )}
              </AnimatePresence>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* Dark Contrast Brand Footer Strip */}
      <div className="bg-[#0A0A0C] px-4 py-12 text-[#E7E5E4] sm:px-8">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            {(showFooterLogo || showFooterName) && (
              <div className="flex flex-wrap items-center gap-3">
                {showFooterLogo && (
                  <BrandLogo
                    size="md"
                    variant="dark"
                    logoVariant={resolvedBranding.logoVariant}
                  />
                )}
                {showFooterName && (
                  <BrandWordmark
                    size="footer"
                    variant="dark"
                    nameStyle={resolvedBranding.nameStyleVariant}
                  />
                )}
              </div>
            )}
            <p className={`${showFooterLogo || showFooterName ? 'mt-4' : ''} max-w-xs text-xs leading-relaxed text-[#A8A29E]`}>
              {brandTagline}
            </p>

            {socialItems.length > 0 && (
              <div className="mt-5">
                <p className="text-[11px] font-semibold tracking-[0.18em] text-[#D4B475] uppercase">
                  Follow KBI Outlet
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2.5">
                  {socialItems.map(({ key, label, url }) => (
                    <a
                      key={key}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit KBI Outlet on ${label}`}
                      className="inline-flex items-center gap-2 py-0.5 text-xs font-medium text-[#E7E5E4] transition-colors hover:text-[#D4B475]"
                    >
                      <SocialBrandIcon platform={key} />
                      <span>{label}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#D4B475] uppercase">
              Explore
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-[#D6D3D1]">
              <li>
                <button type="button" onClick={() => onNavigate('/')} className="hover:text-white">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('All')} className="hover:text-white">
                  Shop All
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('Women')} className="hover:text-white">
                  Women
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('Men')} className="hover:text-white">
                  Men
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('Girls')} className="hover:text-white">
                  Girls
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('Boys')} className="hover:text-white">
                  Boys
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('New Arrivals')} className="hover:text-white">
                  New Arrivals
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('Best Sellers')} className="hover:text-white">
                  Best Sellers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectCategory('Offers')} className="hover:text-white">
                  Sale
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/about')} className="hover:text-white">
                  About KBI
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#D4B475] uppercase">
              Customer Service
            </h3>
            <ul className="mt-4 flex flex-col gap-2 text-sm text-[#D6D3D1]">
              <li>
                <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-white">
                  Contact Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/faq')} className="hover:text-white">
                  FAQ
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/shipping')} className="hover:text-white">
                  Delivery Information
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/returns')} className="hover:text-white">
                  Returns &amp; Refunds
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/cancellation')} className="hover:text-white">
                  Order Cancellation
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/privacy-policy')} className="hover:text-white">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-white">
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/size-guide')} className="hover:text-white">
                  Size Guide
                </button>
              </li>
              {onOpenCookiePreferences && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenCookiePreferences}
                    className="hover:text-white"
                  >
                    Cookie Settings
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#D4B475] uppercase">
              Business Enquiries
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-[#A8A29E]">
              Interested in wholesale orders or bulk purchasing? Contact our team for more details.
            </p>
            <div className="mt-4 flex flex-col items-start gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('/wholesale')}
                className="inline-flex min-h-[38px] items-center gap-2 border border-white/25 px-4 text-xs font-semibold text-[#F8F7F4] transition-colors hover:border-[#D4B475] hover:text-[#D4B475]"
              >
                <span>Wholesale Enquiries</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/account')}
                className="text-xs text-[#D6D3D1] hover:text-white"
              >
                Your Account &amp; Orders
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/bag')}
                className="text-xs text-[#D6D3D1] hover:text-white"
              >
                Basket &amp; Saved Copy
              </button>

              {customOrdersEnabled && (
                <button
                  type="button"
                  onClick={() => onNavigate('/custom-request')}
                  className="text-xs text-[#D6D3D1] hover:text-white"
                >
                  Custom Orders
                </button>
              )}

              {isAdminAuthenticated && (
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="mt-2 inline-flex min-h-[38px] items-center gap-2 border border-[#D4B475]/60 px-4 text-xs font-semibold text-[#D4B475] transition-colors hover:bg-[#D4B475] hover:text-[#0A0A0C]"
                >
                  <span>Open Admin Studio</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-3 pt-6 text-xs text-[#78716C] sm:flex-row sm:items-center">
          <span>KBI Outlet – Clothing for the Whole Family.</span>
          <div className="flex flex-wrap items-center gap-4">
            {onOpenCookiePreferences && (
              <button
                type="button"
                onClick={onOpenCookiePreferences}
                className="text-left text-xs text-[#A8A29E] underline underline-offset-4 hover:text-white focus:outline-none"
              >
                Cookie Settings
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyrightSecretTap}
              onDoubleClick={() => {
                setTapCount(0);
                onRequestOwnerLogin();
              }}
              className="text-left text-xs text-[#78716C] hover:text-[#A8A29E] focus:outline-none"
            >
              © KBI Outlet. All rights reserved.
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

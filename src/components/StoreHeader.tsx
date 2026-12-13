import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { Heart, Menu, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import type { BrandingSettings, CategoryFilter, RegisteredUser } from '../types/store';
import { normalizeBrandingSettings } from '../utils/storeLogic';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import { BrandLogo, BrandWordmark } from './BrandLogo';
import { KBI_EASE } from './MotionPrimitives';

interface StoreHeaderProps {
  announcementText: string;
  promoBannerEnabled: boolean;
  promoCode: string;
  customOrdersEnabled: boolean;
  branding?: Partial<BrandingSettings>;
  isAdminAuthenticated: boolean;
  currentPath: string;
  activeCategory: CategoryFilter;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  wishlistCount: number;
  bagCount: number;
  currentUser: RegisteredUser | null;
  onNavigate: (path: string) => void;
  onSelectCategoryPage: (cat: CategoryFilter) => void;
  onOpenBagDrawer?: () => void;
}

export const StoreHeader: React.FC<StoreHeaderProps> = ({
  announcementText,
  promoBannerEnabled,
  promoCode,
  customOrdersEnabled,
  branding,
  isAdminAuthenticated,
  currentPath,
  activeCategory,
  searchQuery,
  onSearchChange,
  wishlistCount,
  bagCount,
  currentUser,
  onNavigate,
  onSelectCategoryPage,
  onOpenBagDrawer,
}) => {
  const resolvedBranding = normalizeBrandingSettings(branding);
  const showHeaderLogo = resolvedBranding.logoEnabled && resolvedBranding.showLogoInHeader;
  const showHeaderName = resolvedBranding.nameStyleEnabled && resolvedBranding.showNameInHeader;
  const [dismissedBanner, setDismissedBanner] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const headerWrapperRef = useRef<HTMLDivElement | null>(null);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest > 24;
    if (next !== isScrolled) setIsScrolled(next);
  });

  useBodyScrollLock(mobileMenuOpen);

  useEffect(() => {
    const el = headerWrapperRef.current;
    if (!el || typeof document === 'undefined') return;
    const syncStickyOffset = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--kbi-sticky-top', `${h}px`);
      }
    };
    syncStickyOffset();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncStickyOffset);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const showPromoBar = promoBannerEnabled && !dismissedBanner && Boolean(announcementText);

  const isAdminRoute = currentPath.startsWith('/admin');

  const navLinks: Array<{ label: string; path: string; category?: CategoryFilter }> = [
    { label: 'Women', path: '/shop/women', category: 'Women' },
    { label: 'Men', path: '/shop/men', category: 'Men' },
    { label: 'Girls', path: '/shop/girls', category: 'Girls' },
    { label: 'Boys', path: '/shop/boys', category: 'Boys' },
    { label: 'New Arrivals', path: '/shop/new-arrivals', category: 'New Arrivals' },
    { label: 'Wholesale', path: '/wholesale' },
    { label: 'About KBI', path: '/about' },
    ...(customOrdersEnabled ? [{ label: 'Custom Orders', path: '/custom-request' }] : []),
  ];

  const handleLinkClick = (item: (typeof navLinks)[number]) => {
    setMobileMenuOpen(false);
    if (item.category) {
      onSelectCategoryPage(item.category);
    } else {
      onNavigate(item.path);
    }
  };

  return (
    <div ref={headerWrapperRef} className="sticky top-0 z-40 w-full">
      {showPromoBar && (
        <div
          data-testid="promo-announcement-bar"
          className="flex h-9 items-center justify-between bg-[#16161A] px-4 text-xs text-[#E8E2D6] sm:px-8"
        >
          <div className="w-6 shrink-0" aria-hidden="true" />
          <p className="truncate text-center font-medium tracking-wide">
            {announcementText}
            {promoCode && !announcementText.toUpperCase().includes(promoCode.toUpperCase())
              ? ` · Code: ${promoCode}`
              : ''}
          </p>
          <button
            type="button"
            onClick={() => setDismissedBanner(true)}
            aria-label="Dismiss announcement"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center text-[#A8A29E] transition-colors hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <header
        className={`border-b transition-all duration-300 ${
          isScrolled
            ? 'border-[#D6CFC3] bg-white/95 text-[#111113] shadow-[0_8px_28px_-14px_rgba(17,17,19,0.12)] backdrop-blur-md'
            : 'border-[#E5E0D8] bg-white text-[#111113]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-5 sm:px-8">
          {/* Zone 1: Brand Lockup */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center text-[#111113] hover:text-[#78716C] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/')}
              aria-label="KBI OUTLET Home"
              className="flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111113]"
            >
              {showHeaderLogo && (
                <BrandLogo
                  size="sm"
                  variant="light"
                  logoVariant={resolvedBranding.logoVariant}
                />
              )}
              {showHeaderName && (
                <BrandWordmark
                  size="header"
                  variant="light"
                  nameStyle={resolvedBranding.nameStyleVariant}
                />
              )}
              {!showHeaderLogo && !showHeaderName && (
                <span className="font-display text-sm font-semibold tracking-[0.18em] text-[#111113] uppercase">
                  KBI
                </span>
              )}
            </button>
          </div>

          {/* Zone 2: Primary Page Links */}
          <nav aria-label="Primary pages" className="hidden lg:flex items-center gap-5 xl:gap-6">
            {navLinks.map((item) => {
              const isActive = item.category
                ? currentPath.startsWith('/shop') && activeCategory === item.category
                : currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLinkClick(item)}
                  className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive ? 'text-[#111113] font-semibold' : 'text-[#57534E] hover:text-[#111113]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="kbi-nav-underline"
                      transition={{ duration: 0.25, ease: KBI_EASE }}
                      className="absolute right-0 -bottom-0.5 left-0 h-0.5 bg-[#111113]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Customer Utilities + Owner-Gated Studio Control */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle product search"
              aria-expanded={searchOpen}
              className="inline-flex h-9 w-8 sm:h-10 sm:w-9 items-center justify-center text-[#111113] transition-colors hover:text-[#78716C]"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/favourites')}
              aria-label={`Favourites (${wishlistCount})`}
              className={`relative inline-flex h-9 w-8 sm:h-10 sm:w-9 items-center justify-center transition-colors ${
                currentPath === '/favourites'
                  ? 'text-[#9E2A2B]'
                  : 'text-[#111113] hover:text-[#78716C]'
              }`}
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <motion.span
                  key={wishlistCount}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className="tabular-nums absolute top-1 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#111113] px-1 text-[10px] font-bold text-white"
                >
                  {wishlistCount}
                </motion.span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/account')}
              aria-label={currentUser ? `Account (${currentUser.name})` : 'Your Account'}
              className={`relative inline-flex h-9 w-8 sm:h-10 sm:w-9 items-center justify-center transition-colors ${
                currentPath === '/account'
                  ? 'text-[#111113]'
                  : 'text-[#111113] hover:text-[#78716C]'
              }`}
            >
              <User className="h-4 w-4" />
              {currentUser && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1 h-2 w-2 rounded-full bg-[#D4B475]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (onOpenBagDrawer && currentPath !== '/bag') {
                  onOpenBagDrawer();
                } else {
                  onNavigate('/bag');
                }
              }}
              aria-label={`Basket (${bagCount})`}
              className={`relative inline-flex h-9 sm:h-10 items-center gap-1 px-1.5 sm:px-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                currentPath === '/bag'
                  ? 'text-[#111113] font-semibold'
                  : 'text-[#111113] hover:text-[#78716C]'
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Basket</span>
              <motion.span
                key={bagCount}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.2 }}
                className="tabular-nums text-xs font-semibold text-[#78716C]"
              >
                ({bagCount})
              </motion.span>
            </button>

            {isAdminAuthenticated && (
              <button
                type="button"
                onClick={() => onNavigate(isAdminRoute ? '/' : '/admin')}
                aria-label="Admin Studio"
                className={`inline-flex h-9 items-center gap-1.5 border px-2 sm:px-3 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isAdminRoute
                    ? 'border-[#111113] bg-[#111113] text-[#D4B475]'
                    : 'border-[#111113] bg-white text-[#111113] hover:bg-[#111113] hover:text-white'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: KBI_EASE }}
              className="overflow-hidden border-t border-[#EFECE6] bg-white"
            >
              <div className="px-4 py-3 sm:px-8">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onNavigate('/shop');
                  }}
                  className="mx-auto flex max-w-[1440px] items-center gap-3"
                >
                  <Search className="h-4 w-4 shrink-0 text-[#78716C]" />
                  <label htmlFor="store-search-input" className="sr-only">
                    Looking for Something? Search KBI Outlet products
                  </label>
                  <input
                    id="store-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      onSearchChange(e.target.value);
                      if (!currentPath.startsWith('/shop')) {
                        onNavigate('/shop');
                      }
                    }}
                    placeholder="Looking for Something? Search coats, knitwear, sets, women, men, girls or boys..."
                    className="w-full bg-transparent text-sm text-[#111113] placeholder-[#78716C] focus:outline-none"
                    autoFocus
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      className="text-xs font-medium text-[#78716C] hover:text-[#111113] whitespace-nowrap shrink-0"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#78716C] hover:text-[#111113]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Nav Drawer — locks background scroll so scrolling only happens inside menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobileMenuOpen(false)}
                aria-hidden="true"
                className={`fixed inset-x-0 bottom-0 z-30 bg-[#0A0A0C]/40 touch-none overscroll-none lg:hidden ${
                  showPromoBar ? 'top-[6.25rem]' : 'top-16'
                }`}
              />
              <motion.nav
                aria-label="Mobile collections"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: KBI_EASE }}
                className={`relative z-40 overflow-y-auto overscroll-contain border-t border-[#EFECE6] bg-white shadow-xl lg:hidden ${
                  showPromoBar ? 'max-h-[calc(100dvh-6.25rem)]' : 'max-h-[calc(100dvh-4rem)]'
                }`}
              >
                <div className="flex flex-col gap-1.5 px-4 py-4 pb-8">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSelectCategoryPage('All');
                    }}
                    className="flex min-h-[44px] items-center justify-between border-b border-[#EFECE6] px-2 text-left text-base font-medium text-[#111113]"
                  >
                    <span>Shop All</span>
                    <span className="text-xs text-[#78716C]">Collection</span>
                  </button>
                  {navLinks.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => handleLinkClick(item)}
                      className="flex min-h-[44px] items-center justify-between border-b border-[#EFECE6] px-2 text-left text-base font-medium text-[#111113]"
                    >
                      <span>{item.label}</span>
                      <span className="text-xs text-[#78716C]">View</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('/faq');
                    }}
                    className="flex min-h-[44px] items-center justify-between border-b border-[#EFECE6] px-2 text-left text-base font-medium text-[#111113]"
                  >
                    <span>FAQ</span>
                    <span className="text-xs text-[#78716C]">Help</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('/returns');
                    }}
                    className="flex min-h-[44px] items-center justify-between border-b border-[#EFECE6] px-2 text-left text-base font-medium text-[#111113]"
                  >
                    <span>Returns &amp; Cancel Order</span>
                    <span className="text-xs text-[#78716C]">Support</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('/contact');
                    }}
                    className="flex min-h-[44px] items-center justify-between px-2 text-left text-base font-medium text-[#111113]"
                  >
                    <span>Contact Us</span>
                    <span className="text-xs text-[#78716C]">Support</span>
                  </button>
                </div>
              </motion.nav>
            </>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
};

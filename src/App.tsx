import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AccountPage } from './components/AccountPage';
import { AdminStudio, type AdminSection } from './components/AdminStudio';
import { BagPage } from './components/BagPage';
import { BasketDrawer } from './components/BasketDrawer';
import { CatalogSection } from './components/CatalogSection';
import { GirlsAndBoysShowcase, WomenAndMenShowcase } from './components/CategoryHouses';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { CustomRequestPage } from './components/CustomRequestPage';
import { FavouritesPage } from './components/FavouritesPage';
import { HeroSlider } from './components/HeroSlider';
import { HomeBrandIntroSection, HomeWelcomeSection } from './components/HomeSections';
import { HorizontalProductSlider } from './components/HorizontalProductSlider';
import { InfoPages, type InfoPageKind } from './components/InfoPages';
import { KBI_EASE } from './components/MotionPrimitives';
import { OwnerLoginModal } from './components/OwnerLoginModal';
import { ProductDetailPage } from './components/ProductDetailPage';
import { ReturnsPage } from './components/ReturnsPage';
import { StoreFooter } from './components/StoreFooter';
import { StoreHeader } from './components/StoreHeader';
import { createInitialStore } from './data/seedStore';
import type {
  ActivityEvent,
  CartItem,
  CategoryFilter,
  ContactInquiry,
  ContactTopic,
  CookieConsentPreferences,
  CustomProductSample,
  CustomPurchaseRequest,
  EmailLogEntry,
  HeroSlide,
  MediaItem,
  Order,
  Product,
  ProductCategory,
  PublicStoreSnapshot,
  RegisteredUser,
  ReturnRequest,
  SiteSettings,
  SortOption,
} from './types/store';
import { DEFAULT_ADMIN_EMAIL, filterProducts, selectHomepageShowcases } from './utils/storeLogic';

const BAG_STORAGE_KEY = 'kbi_outlet_bag_v2';
const WISHLIST_STORAGE_KEY = 'kbi_outlet_wishlist_v2';

interface AdminOverviewData {
  adminEmail: string;
  products: Product[];
  slides: HeroSlide[];
  customSamples: CustomProductSample[];
  settings: SiteSettings;
  users: RegisteredUser[];
  orders: Order[];
  returns: ReturnRequest[];
  customRequests: CustomPurchaseRequest[];
  contactInquiries: ContactInquiry[];
  events: ActivityEvent[];
  emailLogs: EmailLogEntry[];
}

function parseCategoryFromPath(pathname: string): CategoryFilter | null {
  if (!pathname.startsWith('/shop/')) return null;
  const slug = pathname.slice(6).toLowerCase();
  if (slug === 'women') return 'Women';
  if (slug === 'men') return 'Men';
  if (slug === 'girls') return 'Girls';
  if (slug === 'boys') return 'Boys';
  if (slug === 'new-arrivals') return 'New Arrivals';
  if (slug === 'best-sellers') return 'Best Sellers';
  if (slug === 'featured') return 'Featured';
  if (slug === 'offers') return 'Offers';
  return 'All';
}

function getSeoForRoute(pathname: string): { title: string; description: string } {
  if (pathname === '/about') {
    return {
      title: 'About KBI Outlet | Family Fashion Store',
      description:
        'Learn more about KBI Outlet, a clothing store offering fashion for women, men, girls and boys at great value.',
    };
  }
  if (pathname === '/wholesale') {
    return {
      title: 'Wholesale & Bulk Orders | KBI Outlet',
      description:
        'Looking for bulk clothing or wholesale supply? Get in touch with KBI Outlet to discuss business and wholesale orders.',
    };
  }
  if (pathname === '/contact') {
    return {
      title: 'Contact KBI Outlet | Customer Support',
      description:
        'Need help with an order or product question? Contact the KBI Outlet team for customer support or wholesale enquiries.',
    };
  }
  if (pathname === '/faq') {
    return {
      title: 'Frequently Asked Questions | KBI Outlet',
      description:
        'Find answers to common questions about shopping at KBI Outlet, sizing, delivery, returns, order cancellations and wholesale enquiries.',
    };
  }
  if (pathname === '/shop/women') {
    return {
      title: 'Women’s Clothing | KBI Outlet',
      description:
        'Browse women’s clothing at KBI Outlet. Explore everyday favourites, workwear looks, casual outfits and stylish pieces made to fit your wardrobe.',
    };
  }
  if (pathname === '/shop/men') {
    return {
      title: 'Men’s Clothing | KBI Outlet',
      description:
        'Shop men’s clothing at KBI Outlet. Discover comfortable everyday outfits, casualwear and smart styles for every occasion.',
    };
  }
  if (pathname === '/shop/girls') {
    return {
      title: 'Girls’ Clothing | KBI Outlet',
      description:
        'Find stylish and comfortable girls’ clothing at KBI Outlet. Shop outfits for school days, weekends, family events and everyday wear.',
    };
  }
  if (pathname === '/shop/boys') {
    return {
      title: 'Boys’ Clothing | KBI Outlet',
      description:
        'Explore boys’ clothing at KBI Outlet. Shop practical, comfortable and stylish outfits for playtime, school and family outings.',
    };
  }
  if (pathname === '/shop/new-arrivals') {
    return {
      title: 'New Arrivals | KBI Outlet',
      description:
        'Explore the newest clothing arrivals at KBI Outlet across women’s, men’s, girls’ and boys’ collections.',
    };
  }
  if (pathname === '/shop/best-sellers') {
    return {
      title: 'Best Sellers | KBI Outlet',
      description:
        'Shop popular customer favourites across women’s, men’s, girls’ and boys’ clothing at KBI Outlet.',
    };
  }
  if (pathname === '/shop/featured') {
    return {
      title: 'Featured Products | KBI Outlet',
      description:
        'Explore our featured clothing picks across women’s, men’s, girls’ and boys’ fashion at KBI Outlet.',
    };
  }
  if (pathname === '/shop' || pathname.startsWith('/shop/')) {
    return {
      title: 'Shop Clothing Online | KBI Outlet',
      description:
        'Browse the full KBI Outlet collection of clothing for women, men, girls and boys. Find comfortable, stylish outfits for everyday wear and special occasions.',
    };
  }
  return {
    title: 'KBI Outlet | Clothing for Women, Men, Girls & Boys',
    description:
      'Shop stylish, comfortable clothing for women, men, girls and boys at KBI Outlet. Discover everyday outfits, new arrivals and great-value fashion for the whole family.',
  };
}

const INFO_ROUTES = new Set<string>([
  '/about',
  '/wholesale',
  '/contact',
  '/faq',
  '/shipping',
  '/cancellation',
  '/privacy-policy',
  '/terms',
  '/size-guide',
]);

function parseAdminSection(pathname: string): AdminSection {
  if (pathname === '/admin/products') return 'products';
  if (pathname === '/admin/slides') return 'slides';
  if (pathname === '/admin/users') return 'users';
  if (pathname === '/admin/orders') return 'orders';
  if (pathname === '/admin/requests') return 'requests';
  if (pathname === '/admin/emails') return 'emails';
  if (pathname === '/admin/settings') return 'settings';
  return 'monitor';
}

export default function App() {
  const initialSeed = useMemo(() => createInitialStore(), []);
  const [publicStore, setPublicStore] = useState<PublicStoreSnapshot>(() => {
    const { alerts: _alerts, ...pubSettings } = initialSeed.settings;
    return {
      products: initialSeed.products.filter((p) => p.enabled !== false),
      slides: initialSeed.slides.filter((s) => s.active !== false),
      customSamples: initialSeed.customSamples.filter((s) => s.active !== false),
      settings: pubSettings,
    };
  });
  const [loadingStore, setLoadingStore] = useState(true);

  const [adminOverview, setAdminOverview] = useState<AdminOverviewData>(() => ({
    adminEmail: initialSeed.adminAuth.email || DEFAULT_ADMIN_EMAIL,
    products: initialSeed.products,
    slides: initialSeed.slides,
    customSamples: initialSeed.customSamples,
    settings: initialSeed.settings,
    users: initialSeed.users.map(({ passwordHash: _pw, ...safe }) => safe),
    orders: initialSeed.orders,
    returns: initialSeed.returns,
    customRequests: initialSeed.customRequests,
    contactInquiries: initialSeed.contactInquiries,
    events: initialSeed.events,
    emailLogs: initialSeed.emailLogs,
  }));

  // Tokens held strictly in memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [userToken, setUserToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<RegisteredUser | null>(null);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [userCustomRequests, setUserCustomRequests] = useState<CustomPurchaseRequest[]>([]);

  const [routeLocation, setRouteLocation] = useState<{ pathname: string; search: string }>(() => {
    if (typeof window === 'undefined') return { pathname: '/', search: '' };
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('admin') === '1' || qs.get('owner') === '1' || window.location.hash.toLowerCase() === '#admin') {
      return { pathname: '/admin', search: '' };
    }
    return { pathname: window.location.pathname || '/', search: window.location.search || '' };
  });

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>(() => {
    if (typeof window === 'undefined') return 'All';
    return parseCategoryFromPath(window.location.pathname) ?? 'All';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);

  const [bagItems, setBagItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem(BAG_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [cookieConsentLoaded, setCookieConsentLoaded] = useState(false);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentPreferences>({
    decided: false,
    essential: true,
    preferences: false,
    analytics: false,
  });
  const [activeCookies, setActiveCookies] = useState<string[]>([]);
  const [cookieManagerOpen, setCookieManagerOpen] = useState(false);

  const visitLoggedRef = useRef(false);

  const navigate = useCallback((target: string) => {
    const [rawPath, rawSearch] = target.split('?');
    const pathname = rawPath || '/';
    const search = rawSearch ? `?${rawSearch}` : '';
    const nextUrl = `${pathname}${search}`;
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', nextUrl);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setRouteLocation({ pathname, search });
    const parsedCat = parseCategoryFromPath(pathname);
    if (parsedCat) {
      setActiveCategory(parsedCat);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('admin') === '1' || qs.get('owner') === '1' || window.location.hash.toLowerCase() === '#admin') {
        setRouteLocation({ pathname: '/admin', search: '' });
        return;
      }
      const pathname = window.location.pathname || '/';
      const search = window.location.search || '';
      setRouteLocation({ pathname, search });
      const parsedCat = parseCategoryFromPath(pathname);
      if (parsedCat) {
        setActiveCategory(parsedCat);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  // Dynamic SEO page title & meta description per route
  useEffect(() => {
    const seo = getSeoForRoute(routeLocation.pathname);
    document.title = seo.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', seo.description);
  }, [routeLocation.pathname]);

  // Global keyboard shortcut (Ctrl+Shift+K / Cmd+Shift+K) to open Owner Sign-In Modal from anywhere
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (adminToken) {
          navigate('/admin');
        } else {
          setOwnerModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adminToken, navigate]);

  const refreshPublicStore = useCallback(async () => {
    try {
      const res = await fetch('/api/store/public');
      if (res.ok) {
        const data = (await res.json()) as PublicStoreSnapshot;
        if (data?.products) {
          setPublicStore(data);
        }
      }
    } catch {
      // Keep fallback state if temporarily unavailable
    } finally {
      setLoadingStore(false);
    }
  }, []);

  const refreshAdminOverview = useCallback(async (tokenOverride?: string) => {
    const tok = tokenOverride ?? adminToken;
    if (!tok) return;
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (res.ok) {
      const data = (await res.json()) as AdminOverviewData;
      setAdminOverview(data);
      const { alerts: _alerts, ...pubSettings } = data.settings;
      setPublicStore({
        products: data.products.filter((p) => p.enabled !== false),
        slides: data.slides.filter((s) => s.active !== false),
        customSamples: pubSettings.customOrdersEnabled
          ? data.customSamples.filter((s) => s.active !== false)
          : [],
        settings: pubSettings,
      });
    } else if (res.status === 401) {
      setAdminToken(null);
    }
  }, [adminToken]);

  const refreshCustomerAccount = useCallback(async (tokenOverride?: string) => {
    const tok = tokenOverride ?? userToken;
    if (!tok) return;
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        user: RegisteredUser;
        orders: Order[];
        customRequests: CustomPurchaseRequest[];
      };
      setCurrentUser(data.user);
      setBagItems(data.user.cart);
      setUserOrders(data.orders);
      setUserCustomRequests(data.customRequests);
    } else if (res.status === 401) {
      setUserToken(null);
      setCurrentUser(null);
    }
  }, [userToken]);

  const recordVisitIfPermitted = useCallback((analyticsAllowed: boolean) => {
    if (!analyticsAllowed || visitLoggedRef.current) return;
    visitLoggedRef.current = true;
    void fetch('/api/events/visit', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorName: 'Storefront Visitor' }),
    }).catch(() => undefined);
  }, []);

  // Initial load + HTTP cookie consent status + consent-gated visit event
  useEffect(() => {
    let active = true;
    void refreshPublicStore();
    void fetch('/api/cookies/consent', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            decided?: boolean;
            consent?: CookieConsentPreferences;
            activeCookies?: string[];
          } | null,
        ) => {
          if (!active) return;
          if (data?.consent) {
            setCookieConsent(data.consent);
            setActiveCookies(Array.isArray(data.activeCookies) ? data.activeCookies : []);
            if (data.consent.analytics) {
              recordVisitIfPermitted(true);
            }
          }
        },
      )
      .catch(() => undefined)
      .finally(() => {
        if (active) setCookieConsentLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [refreshPublicStore, recordVisitIfPermitted]);

  // Refresh account when visiting /account or /bag while signed in
  useEffect(() => {
    if (userToken && (routeLocation.pathname === '/account' || routeLocation.pathname === '/bag')) {
      void refreshCustomerAccount();
    }
  }, [routeLocation.pathname, userToken, refreshCustomerAccount]);

  useEffect(() => {
    if (adminToken && routeLocation.pathname.startsWith('/admin')) {
      void refreshAdminOverview();
    }
  }, [routeLocation.pathname, adminToken, refreshAdminOverview]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bagItems));
    } catch {
      // Ignore quota errors
    }
  }, [bagItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore quota errors
    }
  }, [wishlistIds]);

  const syncCartToServer = useCallback(
    async (nextCart: CartItem[]) => {
      if (!userToken) return;
      await fetch('/api/users/cart', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ cart: nextCart }),
      }).catch(() => undefined);
    },
    [userToken],
  );

  const filteredProducts = useMemo(
    () =>
      filterProducts(publicStore.products, {
        category: activeCategory,
        search: searchQuery,
        sortBy,
      }),
    [publicStore.products, activeCategory, searchQuery, sortBy],
  );

  const homepageShowcases = useMemo(
    () => selectHomepageShowcases(publicStore.products, 6),
    [publicStore.products],
  );

  const wishlistProducts = useMemo(
    () => publicStore.products.filter((p) => wishlistIds.includes(p.id)),
    [publicStore.products, wishlistIds],
  );

  const bagCount = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.quantity, 0),
    [bagItems],
  );

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  const handleAddToBag = (product: Product, size: string, quantity: number) => {
    if (!product.inStock) return;
    const cover = product.media[0];
    setBagItems((prev) => {
      const idx = prev.findIndex((it) => it.productId === product.id && it.size === size);
      let next: CartItem[];
      if (idx !== -1) {
        next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
      } else {
        next = [
          ...prev,
          {
            productId: product.id,
            title: product.title,
            category: product.category,
            price: product.price,
            size,
            quantity,
            mediaUrl: cover?.url ?? '',
            mediaType: cover?.type ?? 'image',
          },
        ];
      }
      void syncCartToServer(next);
      return next;
    });

    void fetch('/api/events/cart-add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productTitle: product.title,
        price: product.price,
        actorName: currentUser?.name ?? 'Shopper',
        actorEmail: currentUser?.email,
      }),
    }).catch(() => undefined);
  };

  const handleQuickAdd = (product: Product) => {
    if (!product.inStock) return;
    const defaultSize = product.sizes[0] ?? 'One Size';
    handleAddToBag(product, defaultSize, 1);
    setBagDrawerOpen(true);
  };

  const handleUpdateBagQuantity = (productId: string, size: string, delta: number) => {
    setBagItems((prev) => {
      const next = prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0);
      void syncCartToServer(next);
      return next;
    });
  };

  const handleRemoveBagItem = (productId: string, size: string) => {
    setBagItems((prev) => {
      const next = prev.filter((it) => !(it.productId === productId && it.size === size));
      void syncCartToServer(next);
      return next;
    });
  };

  const handleSaveCookieConsent = async (payload: {
    action: 'accept_all' | 'decline_optional' | 'custom';
    preferences?: boolean;
    analytics?: boolean;
  }) => {
    const res = await fetch('/api/cookies/consent', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      consent?: CookieConsentPreferences;
      activeCookies?: string[];
    };
    if (res.ok && data.consent) {
      setCookieConsent(data.consent);
      setActiveCookies(Array.isArray(data.activeCookies) ? data.activeCookies : []);
      if (data.consent.analytics) {
        recordVisitIfPermitted(true);
      }
    }
  };

  const handleSubscribeNewsletter = async (payload: {
    email: string;
    accepted: boolean;
    humanToken?: string;
  }) => {
    const res = await fetch('/api/newsletter/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Could not complete newsletter sign-up.');
    }
    if (adminToken) {
      void refreshAdminOverview();
    }
  };

  const handleSendCartReminder = async (
    email: string,
    humanToken?: string,
  ): Promise<EmailLogEntry> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (userToken) {
      headers.Authorization = `Bearer ${userToken}`;
    }
    const res = await fetch('/api/cart/reminder', {
      method: 'POST',
      headers,
      body: JSON.stringify({ email, items: bagItems, humanToken }),
    });
    const data = (await res.json().catch(() => ({}))) as { emailLog?: EmailLogEntry; error?: string };
    if (!res.ok || !data.emailLog) {
      throw new Error(data.error || 'Could not send cart reminder copy.');
    }
    return data.emailLog;
  };

  const handlePlaceOrder = async (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
    humanToken?: string;
  }): Promise<Order> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (userToken) {
      headers.Authorization = `Bearer ${userToken}`;
    }
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...payload,
        items: bagItems.map((b) => ({
          productId: b.productId,
          title: b.title,
          size: b.size,
          quantity: b.quantity,
          price: b.price,
        })),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as Order & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Failed to place order');
    }
    setBagItems([]);
    if (userToken) {
      void refreshCustomerAccount();
    }
    return data;
  };

  // Customer & Universal Admin Auth Actions
  const handleCustomerLogin = async (email: string, password: string, humanToken?: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, humanToken }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      role?: 'admin' | 'user';
      user?: RegisteredUser;
      token?: string;
      error?: string;
    };
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Sign in failed.');
    }
    if (data.role === 'admin') {
      setAdminToken(data.token);
      await refreshAdminOverview(data.token);
      navigate('/admin');
      return;
    }
    if (!data.user) {
      throw new Error('Sign in failed.');
    }
    setUserToken(data.token);
    setCurrentUser(data.user);
    if (data.user.cart.length > 0) {
      setBagItems(data.user.cart);
    } else if (bagItems.length > 0) {
      await fetch('/api/users/cart', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${data.token}`,
        },
        body: JSON.stringify({ cart: bagItems }),
      });
    }
    await refreshCustomerAccount(data.token);
  };

  const handleCustomerRegister = async (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    humanToken?: string;
  }) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, cart: bagItems }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      user?: RegisteredUser;
      token?: string;
      error?: string;
    };
    if (!res.ok || !data.token || !data.user) {
      throw new Error(data.error || 'Registration failed.');
    }
    setUserToken(data.token);
    setCurrentUser(data.user);
    await refreshCustomerAccount(data.token);
  };

  const handleCustomerLogout = () => {
    setUserToken(null);
    setCurrentUser(null);
    setUserOrders([]);
    setUserCustomRequests([]);
    void fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => undefined);
  };

  const handleCancelOrder = async (orderIdOrNumber: string, emailOverride?: string) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (userToken) {
      headers.Authorization = `Bearer ${userToken}`;
    }
    const res = await fetch(`/api/orders/${encodeURIComponent(orderIdOrNumber)}/cancel`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ email: emailOverride ?? currentUser?.email ?? '' }),
    });
    const data = (await res.json().catch(() => ({}))) as Order & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to cancel order.');
    }
    if (userToken) {
      await refreshCustomerAccount();
    }
    if (adminToken) {
      await refreshAdminOverview();
    }
  };

  const handleSubmitReturn = async (payload: {
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    reason: string;
    details: string;
    humanToken?: string;
  }): Promise<ReturnRequest> => {
    const res = await fetch('/api/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as ReturnRequest & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to submit return request.');
    }
    if (adminToken) {
      void refreshAdminOverview();
    }
    return data;
  };

  const handleSubmitCustomRequest = async (payload: {
    customerName: string;
    customerEmail: string;
    department: ProductCategory;
    itemTitle: string;
    preferredSize: string;
    targetBudget?: number;
    notes: string;
    referenceUrl?: string;
    sampleMedia?: MediaItem[];
    humanToken?: string;
  }): Promise<CustomPurchaseRequest> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (userToken) {
      headers.Authorization = `Bearer ${userToken}`;
    }
    const res = await fetch('/api/custom-requests', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as CustomPurchaseRequest & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to submit custom request.');
    }
    if (userToken) {
      void refreshCustomerAccount();
    }
    if (adminToken) {
      void refreshAdminOverview();
    }
    return data;
  };

  const handleSubmitContactInquiry = async (payload: {
    topic: ContactTopic;
    orderNumber?: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    businessName?: string;
    country?: string;
    businessType?: string;
    productsOfInterest?: string;
    estimatedQuantity?: string;
    message: string;
    humanToken?: string;
  }): Promise<ContactInquiry> => {
    const res = await fetch('/api/contact-inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as ContactInquiry & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to send enquiry.');
    }
    if (adminToken) {
      void refreshAdminOverview();
    }
    return data;
  };

  // Owner Authenticated Mutations
  const adminHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
    }),
    [adminToken],
  );

  const handleCreateProduct = async (input: Omit<Product, 'id' | 'createdAt'>) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify(input),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleUpdateProduct = async (id: string, patch: Partial<Product>) => {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify(patch),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleBulkEnableProducts = async (enabled: boolean) => {
    const res = await fetch('/api/products/bulk-enable', {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ enabled }),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleCreateSlide = async (input: Omit<HeroSlide, 'id'>) => {
    const res = await fetch('/api/slides', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify(input),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleUpdateSlide = async (id: string, patch: Partial<HeroSlide>) => {
    const res = await fetch(`/api/slides/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify(patch),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleDeleteSlide = async (id: string) => {
    const res = await fetch(`/api/slides/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleCreateCustomSample = async (input: Omit<CustomProductSample, 'id' | 'createdAt'>) => {
    const res = await fetch('/api/custom-samples', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify(input),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleUpdateCustomSample = async (id: string, patch: Partial<CustomProductSample>) => {
    const res = await fetch(`/api/custom-samples/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify(patch),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleDeleteCustomSample = async (id: string) => {
    const res = await fetch(`/api/custom-samples/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleUpdateOrderStatus = async (id: string, status: Order['status']) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ status }),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleUpdateReturnStatus = async (
    id: string,
    status: ReturnRequest['status'],
    adminNote?: string,
  ) => {
    const res = await fetch(`/api/returns/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ status, adminNote }),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleUpdateCustomRequest = async (
    id: string,
    status: CustomPurchaseRequest['status'],
    adminResponse?: string,
  ) => {
    const res = await fetch(`/api/custom-requests/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ status, adminResponse }),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleUpdateContactInquiry = async (
    id: string,
    status: ContactInquiry['status'],
    staffReply?: string,
  ) => {
    const res = await fetch(`/api/contact-inquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ status, staffReply }),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleClearUserCart = async (userId: string) => {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/clear-cart`, {
      method: 'POST',
      headers: adminHeaders,
    });
    if (res.ok) {
      if (currentUser?.id === userId) {
        setBagItems([]);
      }
      await refreshAdminOverview();
    }
  };

  const handleApplyUserCartDiscount = async (
    userId: string,
    discountPercent: number,
    note: string,
    notifyUser: boolean,
  ) => {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/apply-discount`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ discountPercent, note, notifyUser }),
    });
    if (res.ok) {
      if (currentUser?.id === userId) {
        void refreshCustomerAccount();
      }
      await refreshAdminOverview();
    }
  };

  const handleSendUserCartReminder = async (userId: string): Promise<EmailLogEntry> => {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/send-cart-reminder`, {
      method: 'POST',
      headers: adminHeaders,
    });
    const data = (await res.json().catch(() => ({}))) as { emailLog?: EmailLogEntry; error?: string };
    if (!res.ok || !data.emailLog) {
      throw new Error(data.error || 'Could not send reminder email.');
    }
    await refreshAdminOverview();
    return data.emailLog;
  };

  const handleUpdateSettings = async (
    patch: Partial<SiteSettings> & { newAdminPasscode?: string },
  ) => {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify(patch),
    });
    if (res.ok) await refreshAdminOverview();
  };

  const handleChangeAdminCredentials = async (payload: {
    newPassword: string;
    email?: string;
  }) => {
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Could not update admin password.');
    }
    await refreshAdminOverview();
  };

  const handleSendTestAlert = async (): Promise<EmailLogEntry> => {
    const res = await fetch('/api/admin/alerts/test', {
      method: 'POST',
      headers: adminHeaders,
    });
    const data = (await res.json().catch(() => ({}))) as { emailLog?: EmailLogEntry; error?: string };
    if (!res.ok || !data.emailLog) {
      throw new Error(data.error || 'Failed to send test alert.');
    }
    await refreshAdminOverview();
    return data.emailLog;
  };

  const handleSelectCategoryPage = (cat: CategoryFilter) => {
    setActiveCategory(cat);
    if (cat === 'All') {
      navigate('/shop');
    } else if (cat === 'New Arrivals') {
      navigate('/shop/new-arrivals');
    } else if (cat === 'Best Sellers') {
      navigate('/shop/best-sellers');
    } else if (cat === 'Featured') {
      navigate('/shop/featured');
    } else {
      navigate(`/shop/${cat.toLowerCase()}`);
    }
  };

  const isAdminAuthenticated = Boolean(adminToken);
  const isAdminRoute = routeLocation.pathname.startsWith('/admin');
  const productRouteMatch = routeLocation.pathname.startsWith('/product/')
    ? decodeURIComponent(routeLocation.pathname.slice(9))
    : null;
  const searchParams = new URLSearchParams(routeLocation.search);

  const selectedProduct = productRouteMatch
    ? publicStore.products.find((p) => p.id === productRouteMatch)
    : undefined;

  const routePageKey = isAdminRoute ? '/admin' : routeLocation.pathname;

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen overflow-x-clip bg-white text-[#111113]">
        <StoreHeader
          announcementText={publicStore.settings.announcementText}
          promoBannerEnabled={publicStore.settings.promoBannerEnabled}
          promoCode={publicStore.settings.promoCode}
          customOrdersEnabled={publicStore.settings.customOrdersEnabled}
          branding={publicStore.settings.branding}
          isAdminAuthenticated={isAdminAuthenticated}
          currentPath={routeLocation.pathname}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          wishlistCount={wishlistIds.length}
          bagCount={bagCount}
          currentUser={currentUser}
          onNavigate={navigate}
          onSelectCategoryPage={handleSelectCategoryPage}
          onOpenBagDrawer={() => setBagDrawerOpen(true)}
        />

        <main className="bg-white">
          <AnimatePresence mode="wait">
            <motion.div
              key={routePageKey}
              initial={isAdminRoute ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={isAdminRoute ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: KBI_EASE }}
            >
              {isAdminRoute ? (
                <AdminStudio
                  adminToken={adminToken}
                  adminEmail={adminOverview.adminEmail}
                  activeSection={parseAdminSection(routeLocation.pathname)}
                  onNavigate={navigate}
                  onAuthSuccess={(tok) => {
                    setAdminToken(tok);
                    void refreshAdminOverview(tok);
                  }}
                  onAdminLogout={() => setAdminToken(null)}
                  onRefreshOverview={() => refreshAdminOverview()}
                  products={adminOverview.products}
                  slides={adminOverview.slides}
                  customSamples={adminOverview.customSamples}
                  settings={adminOverview.settings}
                  users={adminOverview.users}
                  orders={adminOverview.orders}
                  returns={adminOverview.returns}
                  customRequests={adminOverview.customRequests}
                  contactInquiries={adminOverview.contactInquiries}
                  events={adminOverview.events}
                  emailLogs={adminOverview.emailLogs}
                  onCreateProduct={handleCreateProduct}
                  onUpdateProduct={handleUpdateProduct}
                  onBulkEnableProducts={handleBulkEnableProducts}
                  onDeleteProduct={handleDeleteProduct}
                  onCreateSlide={handleCreateSlide}
                  onUpdateSlide={handleUpdateSlide}
                  onDeleteSlide={handleDeleteSlide}
                  onCreateCustomSample={handleCreateCustomSample}
                  onUpdateCustomSample={handleUpdateCustomSample}
                  onDeleteCustomSample={handleDeleteCustomSample}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                  onUpdateReturnStatus={handleUpdateReturnStatus}
                  onUpdateCustomRequest={handleUpdateCustomRequest}
                  onUpdateContactInquiry={handleUpdateContactInquiry}
                  onClearUserCart={handleClearUserCart}
                  onApplyUserCartDiscount={handleApplyUserCartDiscount}
                  onSendUserCartReminder={handleSendUserCartReminder}
                  onUpdateSettings={handleUpdateSettings}
                  onChangeAdminCredentials={handleChangeAdminCredentials}
                  onSendTestAlert={handleSendTestAlert}
                />
              ) : productRouteMatch !== null ? (
                <ProductDetailPage
                  product={selectedProduct}
                  relatedProducts={
                    selectedProduct
                      ? publicStore.products.filter(
                          (p) => p.category === selectedProduct.category && p.id !== selectedProduct.id,
                        )
                      : []
                  }
                  currency={publicStore.settings.currency}
                  customOrdersEnabled={publicStore.settings.customOrdersEnabled}
                  isSaved={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
                  wishlistIds={wishlistIds}
                  onNavigate={navigate}
                  onToggleWishlist={handleToggleWishlist}
                  onAddToBag={(prod, size, qty) => {
                    handleAddToBag(prod, size, qty);
                    setBagDrawerOpen(true);
                  }}
                  onQuickAdd={handleQuickAdd}
                />
              ) : routeLocation.pathname === '/bag' ? (
                <BagPage
                  items={bagItems}
                  currency={publicStore.settings.currency}
                  activePromoCode={publicStore.settings.promoCode}
                  promoBannerEnabled={publicStore.settings.promoBannerEnabled}
                  promoDiscountPercent={publicStore.settings.promoDiscountPercent}
                  customOrdersEnabled={publicStore.settings.customOrdersEnabled}
                  botProtectionEnabled={publicStore.settings.botProtectionEnabled}
                  emailStyle={publicStore.settings.emailStyle}
                  currentUser={currentUser}
                  onNavigate={navigate}
                  onUpdateQuantity={handleUpdateBagQuantity}
                  onRemoveItem={handleRemoveBagItem}
                  onSendCartReminder={handleSendCartReminder}
                  onPlaceOrder={handlePlaceOrder}
                />
              ) : routeLocation.pathname === '/favourites' ? (
                <FavouritesPage
                  products={wishlistProducts}
                  currency={publicStore.settings.currency}
                  onNavigate={navigate}
                  onRemove={handleToggleWishlist}
                  onAddToBag={handleQuickAdd}
                />
              ) : routeLocation.pathname === '/account' ? (
                <AccountPage
                  currentUser={currentUser}
                  orders={userOrders}
                  customRequests={userCustomRequests}
                  currency={publicStore.settings.currency}
                  preDispatchCancellationEnabled={publicStore.settings.preDispatchCancellationEnabled}
                  customOrdersEnabled={publicStore.settings.customOrdersEnabled}
                  botProtectionEnabled={publicStore.settings.botProtectionEnabled}
                  onNavigate={navigate}
                  onLogin={handleCustomerLogin}
                  onRegister={handleCustomerRegister}
                  onLogout={handleCustomerLogout}
                  onRefreshAccount={() => refreshCustomerAccount()}
                  onCancelOrder={(orderId) => handleCancelOrder(orderId)}
                />
              ) : routeLocation.pathname === '/returns' ? (
                <ReturnsPage
                  currentUser={currentUser}
                  preDispatchCancellationEnabled={publicStore.settings.preDispatchCancellationEnabled}
                  botProtectionEnabled={publicStore.settings.botProtectionEnabled}
                  initialOrderNumber={searchParams.get('order') ?? ''}
                  initialEmail={searchParams.get('email') ?? ''}
                  onNavigate={navigate}
                  onSubmitReturn={handleSubmitReturn}
                  onCancelOrderByNumber={(ordNum, email) => handleCancelOrder(ordNum, email)}
                  onSubmitContactCancel={(payload) => handleSubmitContactInquiry(payload)}
                />
              ) : routeLocation.pathname === '/custom-request' ? (
                <CustomRequestPage
                  currentUser={currentUser}
                  currency={publicStore.settings.currency}
                  customOrdersEnabled={publicStore.settings.customOrdersEnabled}
                  botProtectionEnabled={publicStore.settings.botProtectionEnabled}
                  customSamples={publicStore.customSamples}
                  initialItemTitle={searchParams.get('item') ?? ''}
                  initialDepartment={(searchParams.get('dept') as ProductCategory) || 'Women'}
                  onNavigate={navigate}
                  onSubmitCustomRequest={handleSubmitCustomRequest}
                />
              ) : INFO_ROUTES.has(routeLocation.pathname) ? (
                <InfoPages
                  page={routeLocation.pathname.slice(1) as InfoPageKind}
                  currentUser={currentUser}
                  preDispatchCancellationEnabled={publicStore.settings.preDispatchCancellationEnabled}
                  botProtectionEnabled={publicStore.settings.botProtectionEnabled}
                  cookieConsent={cookieConsent}
                  onOpenCookiePreferences={() => setCookieManagerOpen(true)}
                  initialTopic={(searchParams.get('topic') as ContactTopic) || 'General Enquiries'}
                  initialOrderNumber={searchParams.get('order') ?? ''}
                  onNavigate={navigate}
                  onCancelOrderByNumber={(ordNum, email) => handleCancelOrder(ordNum, email)}
                  onSubmitContact={handleSubmitContactInquiry}
                />
              ) : routeLocation.pathname === '/shop' || routeLocation.pathname.startsWith('/shop/') ? (
                <CatalogSection
                  products={filteredProducts}
                  allActiveProducts={publicStore.products}
                  activeCategory={activeCategory}
                  onSelectCategory={handleSelectCategoryPage}
                  searchQuery={searchQuery}
                  onClearSearch={() => setSearchQuery('')}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  currency={publicStore.settings.currency}
                  customOrdersEnabled={publicStore.settings.customOrdersEnabled}
                  wishlistIds={wishlistIds}
                  onToggleWishlist={handleToggleWishlist}
                  onQuickAdd={handleQuickAdd}
                  onOpenProduct={(product) => navigate(`/product/${encodeURIComponent(product.id)}`)}
                  onNavigate={navigate}
                  standalonePage
                />
              ) : (
                <>
                  {/* Band 1: Fashion Hero Slider */}
                  <HeroSlider
                    slides={publicStore.slides}
                    onSelectCategory={handleSelectCategoryPage}
                  />

                  {/* Band 2: Short Introduction to KBI Outlet */}
                  <HomeWelcomeSection
                    onSelectCategory={handleSelectCategoryPage}
                    onNavigate={navigate}
                  />

                  {loadingStore && publicStore.products.length === 0 ? (
                    <div className="mx-auto max-w-[1440px] bg-white px-8 py-20 text-center text-sm text-[#78716C]">
                      Loading collection...
                    </div>
                  ) : (
                    <>
                      {/* Band 3: Small Featured Collection Slider */}
                      <HorizontalProductSlider
                        id="home-featured-slider"
                        kicker="Featured Collection"
                        heading="Featured Styles"
                        description="A handpicked selection across women’s, men’s, girls’ and boys’ clothing."
                        products={homepageShowcases.featuredProducts}
                        currency={publicStore.settings.currency}
                        wishlistIds={wishlistIds}
                        viewAllLabel="View All Featured"
                        onViewAll={() => handleSelectCategoryPage('Featured')}
                        onToggleWishlist={handleToggleWishlist}
                        onQuickAdd={handleQuickAdd}
                        onOpenProduct={(product) => navigate(`/product/${encodeURIComponent(product.id)}`)}
                      />

                      {/* Band 4: Carefully Selected New Arrivals Slider */}
                      <HorizontalProductSlider
                        id="home-new-arrivals-slider"
                        kicker="New Arrivals"
                        heading="Fresh New Arrivals"
                        description="Recently added outfits and everyday pieces across our family collections."
                        products={homepageShowcases.newArrivalsProducts}
                        currency={publicStore.settings.currency}
                        wishlistIds={wishlistIds}
                        viewAllLabel="View All New Arrivals"
                        onViewAll={() => handleSelectCategoryPage('New Arrivals')}
                        onToggleWishlist={handleToggleWishlist}
                        onQuickAdd={handleQuickAdd}
                        onOpenProduct={(product) => navigate(`/product/${encodeURIComponent(product.id)}`)}
                      />

                      {/* Band 5: Women's & Men's Editorial Showcase */}
                      <WomenAndMenShowcase onSelectCategory={handleSelectCategoryPage} />

                      {/* Band 6: Girls' & Boys' Editorial Showcase */}
                      <GirlsAndBoysShowcase onSelectCategory={handleSelectCategoryPage} />

                      {/* Band 7: Brand Introduction Section */}
                      <HomeBrandIntroSection
                        customOrdersEnabled={publicStore.settings.customOrdersEnabled}
                        onSelectCategory={handleSelectCategoryPage}
                        onNavigate={navigate}
                      />

                      {/* Band 8: Popular Styles & Seasonal Offers Slider */}
                      <HorizontalProductSlider
                        id="home-popular-slider"
                        kicker="Popular & Offers"
                        heading="Customer Favourites & Offers"
                        description="Explore popular everyday pieces and outlet savings across the store."
                        products={homepageShowcases.popularProducts}
                        currency={publicStore.settings.currency}
                        wishlistIds={wishlistIds}
                        viewAllLabel="View All Offers"
                        onViewAll={() => handleSelectCategoryPage('Offers')}
                        onToggleWishlist={handleToggleWishlist}
                        onQuickAdd={handleQuickAdd}
                        onOpenProduct={(product) => navigate(`/product/${encodeURIComponent(product.id)}`)}
                      />
                    </>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Bands 9 & 10: Newsletter Subscription + Clean Footer */}
        {!isAdminRoute && (
          <StoreFooter
            brandTagline={publicStore.settings.brandTagline}
            promoCode={publicStore.settings.promoCode}
            promoBannerEnabled={publicStore.settings.promoBannerEnabled}
            customOrdersEnabled={publicStore.settings.customOrdersEnabled}
            botProtectionEnabled={publicStore.settings.botProtectionEnabled}
            branding={publicStore.settings.branding}
            socialLinks={publicStore.settings.socialLinks}
            socialEnabled={publicStore.settings.socialEnabled}
            isAdminAuthenticated={isAdminAuthenticated}
            onSelectCategory={handleSelectCategoryPage}
            onNavigate={navigate}
            onOpenCookiePreferences={() => setCookieManagerOpen(true)}
            onSubscribeNewsletter={handleSubscribeNewsletter}
            onRequestOwnerLogin={() => {
              if (isAdminAuthenticated) {
                navigate('/admin');
              } else {
                setOwnerModalOpen(true);
              }
            }}
          />
        )}

        <BasketDrawer
          open={bagDrawerOpen}
          items={bagItems}
          currency={publicStore.settings.currency}
          assignedDiscountPercent={currentUser?.cartDiscountPercent ?? 0}
          onClose={() => setBagDrawerOpen(false)}
          onUpdateQuantity={handleUpdateBagQuantity}
          onRemoveItem={handleRemoveBagItem}
          onNavigate={navigate}
        />

        <OwnerLoginModal
          open={ownerModalOpen}
          branding={publicStore.settings.branding}
          onClose={() => setOwnerModalOpen(false)}
          onSuccess={(tok, openStudio) => {
            setAdminToken(tok);
            setOwnerModalOpen(false);
            void refreshAdminOverview(tok);
            if (openStudio) {
              navigate('/admin');
            }
          }}
        />

        <CookieConsentBanner
          enabled={cookieConsentLoaded && publicStore.settings.cookieConsentEnabled}
          consent={cookieConsent}
          activeCookies={activeCookies}
          forceOpen={cookieManagerOpen}
          onCloseManager={() => setCookieManagerOpen(false)}
          onSaveConsent={handleSaveCookieConsent}
        />
      </div>
    </MotionConfig>
  );
}

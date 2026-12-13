import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Bell,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Film,
  Gem,
  Image as ImageIcon,
  Layers,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Package,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  ActivityEvent,
  BrandLogoVariant,
  BrandNameStyle,
  BrandingSettings,
  CategoryFilter,
  ContactInquiry,
  CustomProductSample,
  CustomPurchaseRequest,
  EmailLogEntry,
  EmailTemplateKind,
  HeroSlide,
  MediaItem,
  Order,
  Product,
  ProductCategory,
  RegisteredUser,
  ReturnRequest,
  SiteSettings,
  SlideAnimationStyle,
  SlideLayoutMode,
  SocialEnabledMap,
  SocialLinks,
} from '../types/store';
import {
  SOCIAL_PLATFORMS,
  formatPrice,
  normalizeBrandingSettings,
  validateAdminCredentialUpdate,
  validateAdminLoginInput,
  validateProductInput,
  validateSlideInput,
} from '../utils/storeLogic';
import { AdminMediaPicker } from './AdminMediaPicker';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import { PasswordInput } from './PasswordInput';
import { AdminOrdersTab } from './admin/AdminOrdersTab';
import { AdminRequestsSamplesTab } from './admin/AdminRequestsSamplesTab';
import { AdminUsersTab } from './admin/AdminUsersTab';
import { BrandLogo, BrandWordmark } from './BrandLogo';
import { BrandedEmailPreview } from './BrandedEmailPreview';
import { SocialBrandIcon } from './SocialBrandIcons';
import { StoreMonitorChart } from './StoreMonitorChart';

export type AdminSection =
  | 'monitor'
  | 'products'
  | 'slides'
  | 'users'
  | 'orders'
  | 'requests'
  | 'emails'
  | 'settings';

interface AdminStudioProps {
  adminToken: string | null;
  adminEmail: string;
  activeSection: AdminSection;
  onNavigate: (path: string) => void;
  onAuthSuccess: (token: string) => void;
  onAdminLogout: () => void;
  onRefreshOverview: () => Promise<void>;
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
  onCreateProduct: (input: Omit<Product, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateProduct: (id: string, patch: Partial<Product>) => Promise<void>;
  onBulkEnableProducts: (enabled: boolean) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onCreateSlide: (input: Omit<HeroSlide, 'id'>) => Promise<void>;
  onUpdateSlide: (id: string, patch: Partial<HeroSlide>) => Promise<void>;
  onDeleteSlide: (id: string) => Promise<void>;
  onCreateCustomSample: (input: Omit<CustomProductSample, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateCustomSample: (id: string, patch: Partial<CustomProductSample>) => Promise<void>;
  onDeleteCustomSample: (id: string) => Promise<void>;
  onUpdateOrderStatus: (id: string, status: Order['status']) => Promise<void>;
  onUpdateReturnStatus: (id: string, status: ReturnRequest['status'], adminNote?: string) => Promise<void>;
  onUpdateCustomRequest: (
    id: string,
    status: CustomPurchaseRequest['status'],
    adminResponse?: string,
  ) => Promise<void>;
  onUpdateContactInquiry: (
    id: string,
    status: ContactInquiry['status'],
    staffReply?: string,
  ) => Promise<void>;
  onClearUserCart: (userId: string) => Promise<void>;
  onApplyUserCartDiscount: (
    userId: string,
    discountPercent: number,
    note: string,
    notifyUser: boolean,
  ) => Promise<void>;
  onSendUserCartReminder: (userId: string) => Promise<EmailLogEntry>;
  onUpdateSettings: (patch: Partial<SiteSettings> & { newAdminPasscode?: string }) => Promise<void>;
  onChangeAdminCredentials: (payload: { newPassword: string; email?: string }) => Promise<void>;
  onSendTestAlert: () => Promise<EmailLogEntry>;
}

const DEFAULT_SIZES_BY_CAT: Record<ProductCategory, string[]> = {
  Women: ['XS', 'S', 'M', 'L', 'XL'],
  Men: ['S', 'M', 'L', 'XL', 'XXL'],
  Girls: ['4Y', '6Y', '8Y', '10Y', '12Y'],
  Boys: ['4Y', '6Y', '8Y', '10Y', '12Y'],
};

const SIDEBAR_ITEMS: Array<{
  key: AdminSection;
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'monitor', path: '/admin', label: 'Monitor & Chart', icon: BarChart3 },
  { key: 'products', path: '/admin/products', label: 'Products', icon: Package },
  { key: 'slides', path: '/admin/slides', label: 'Hero Slides', icon: Layers },
  { key: 'users', path: '/admin/users', label: 'Users & Carts', icon: Users },
  { key: 'orders', path: '/admin/orders', label: 'Orders & Returns', icon: ShoppingBag },
  { key: 'requests', path: '/admin/requests', label: 'Custom & Samples', icon: Gem },
  { key: 'emails', path: '/admin/emails', label: 'Branded Emails', icon: Mail },
  { key: 'settings', path: '/admin/settings', label: 'Alerts & Settings', icon: Settings },
];

const EMAIL_TEMPLATE_OPTIONS: Array<{ value: EmailTemplateKind; label: string }> = [
  { value: 'cart_reminder', label: 'Cart Reminder Copy' },
  { value: 'registration_welcome', label: 'New Registration Welcome' },
  { value: 'signin_notice', label: 'Customer Sign-In Notice' },
  { value: 'order_confirmation', label: 'Order Confirmation' },
  { value: 'order_cancelled', label: 'Order Cancelled' },
  { value: 'return_update', label: 'Return Request Update' },
  { value: 'custom_request', label: 'Custom Purchase Request' },
  { value: 'contact_inquiry', label: 'Contact & Cancel Inquiry' },
  { value: 'admin_alert', label: 'Owner Activity Alert' },
];

export const AdminStudio: React.FC<AdminStudioProps> = ({
  adminToken,
  adminEmail,
  activeSection,
  onNavigate,
  onAuthSuccess,
  onAdminLogout,
  onRefreshOverview,
  products,
  slides,
  customSamples,
  settings,
  users,
  orders,
  returns,
  customRequests,
  contactInquiries,
  events,
  emailLogs,
  onCreateProduct,
  onUpdateProduct,
  onBulkEnableProducts,
  onDeleteProduct,
  onCreateSlide,
  onUpdateSlide,
  onDeleteSlide,
  onCreateCustomSample,
  onUpdateCustomSample,
  onDeleteCustomSample,
  onUpdateOrderStatus,
  onUpdateReturnStatus,
  onUpdateCustomRequest,
  onUpdateContactInquiry,
  onClearUserCart,
  onApplyUserCartDiscount,
  onSendUserCartReminder,
  onUpdateSettings,
  onChangeAdminCredentials,
  onSendTestAlert,
}) => {
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [verifying, setVerifying] = useState(false);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');

  // Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodTitle, setProdTitle] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('Women');
  const [prodSubcategory, setProdSubcategory] = useState('Outerwear');
  const [prodPrice, setProdPrice] = useState('');
  const [prodOriginalPrice, setProdOriginalPrice] = useState('');
  const [prodTag, setProdTag] = useState('New In');
  const [prodDescription, setProdDescription] = useState('');
  const [prodSizes, setProdSizes] = useState<string[]>(['XS', 'S', 'M', 'L']);
  const [prodMedia, setProdMedia] = useState<MediaItem[]>([]);
  const [prodFeatured, setProdFeatured] = useState(true);
  const [prodInStock, setProdInStock] = useState(true);
  const [prodEnabled, setProdEnabled] = useState(true);
  const [prodErrors, setProdErrors] = useState<Record<string, string>>({});
  const [savingProduct, setSavingProduct] = useState(false);

  // Slide Form State
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [slideKicker, setSlideKicker] = useState('');
  const [slideHeadline, setSlideHeadline] = useState('');
  const [slideSubtitle, setSlideSubtitle] = useState('');
  const [slideMedia, setSlideMedia] = useState<MediaItem[]>([]);
  const [slideAnim, setSlideAnim] = useState<SlideAnimationStyle>('editorial-lift');
  const [slideLayout, setSlideLayout] = useState<SlideLayoutMode>('full-scrim');
  const [slideCtaLabel, setSlideCtaLabel] = useState('Shop Now');
  const [slideCtaCat, setSlideCtaCat] = useState<CategoryFilter>('All');
  const [slideActive, setSlideActive] = useState(true);
  const [slideErrors, setSlideErrors] = useState<Record<string, string>>({});
  const [savingSlide, setSavingSlide] = useState(false);

  // Branded Email Studio state
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplateKind>('cart_reminder');
  const [selectedEmailLog, setSelectedEmailLog] = useState<EmailLogEntry | null>(null);

  // Settings + Email Style + Alerts Draft
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [draftAdminEmail, setDraftAdminEmail] = useState(adminEmail);
  const [newAdminPasscode, setNewAdminPasscode] = useState('');
  const [savingCredentials, setSavingCredentials] = useState(false);
  const [credentialError, setCredentialError] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [sendingTestAlert, setSendingTestAlert] = useState(false);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    setDraftAdminEmail(adminEmail);
  }, [adminEmail]);

  useBodyScrollLock(mobileSidebarOpen);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSidebarOpen]);

  useEffect(() => {
    if (!adminToken) {
      fetch('/api/admin/status')
        .then((r) => (r.ok ? r.json() : { configured: true }))
        .then((data: { configured: boolean }) => setAdminConfigured(Boolean(data.configured)))
        .catch(() => setAdminConfigured(true));
    }
  }, [adminToken]);

  const flashStatus = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => setStatusBanner(''), 4000);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const check = validateAdminLoginInput({
      email: emailInput,
      password: passcodeInput,
    });
    if (!check.valid) {
      setAuthError(Object.values(check.errors)[0]);
      return;
    }
    if (adminConfigured === false && passcodeInput.trim() !== confirmPasscodeInput.trim()) {
      setAuthError('Passwords do not match.');
      return;
    }
    setVerifying(true);
    try {
      const endpoint = adminConfigured === false ? '/api/admin/claim' : '/api/admin/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.trim(),
          password: passcodeInput.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setEmailInput('');
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      onAuthSuccess(data.token);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setVerifying(false);
    }
  };

  // KPI Metrics for Monitor Dashboard
  const kpis = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');
    const totalRevenue = activeOrders.reduce((s, o) => s + o.total, 0);
    const enabledCount = products.filter((p) => p.enabled !== false).length;
    const soldOutCount = products.filter((p) => !p.inStock).length;
    return {
      totalRevenue,
      activeOrderCount: activeOrders.length,
      cancelledCount: cancelledOrders.length,
      returnsCount: returns.length,
      customReqCount: customRequests.length,
      usersCount: users.length,
      enabledCount,
      soldOutCount,
    };
  }, [orders, returns, customRequests, users, products]);

  // Product Form Handlers
  const resetProductForm = () => {
    setEditingProductId(null);
    setProdTitle('');
    setProdCategory('Women');
    setProdSubcategory('Outerwear');
    setProdPrice('');
    setProdOriginalPrice('');
    setProdTag('New In');
    setProdDescription('');
    setProdSizes(['XS', 'S', 'M', 'L']);
    setProdMedia([]);
    setProdFeatured(true);
    setProdInStock(true);
    setProdEnabled(true);
    setProdErrors({});
  };

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdTitle(p.title);
    setProdCategory(p.category);
    setProdSubcategory(p.subcategory);
    setProdPrice(String(p.price));
    setProdOriginalPrice(p.originalPrice ? String(p.originalPrice) : '');
    setProdTag(p.tag ?? '');
    setProdDescription(p.description);
    setProdSizes(p.sizes);
    setProdMedia(p.media);
    setProdFeatured(p.featured);
    setProdInStock(p.inStock);
    setProdEnabled(p.enabled !== false);
    setProdErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(prodPrice);
    const numericOrig = prodOriginalPrice.trim() ? Number(prodOriginalPrice) : undefined;
    const validation = validateProductInput({
      title: prodTitle,
      category: prodCategory,
      price: numericPrice,
      originalPrice: numericOrig,
      media: prodMedia,
    });
    if (!validation.valid) {
      setProdErrors(validation.errors);
      return;
    }

    setProdErrors({});
    setSavingProduct(true);
    try {
      const payload: Omit<Product, 'id' | 'createdAt'> = {
        title: prodTitle.trim(),
        category: prodCategory,
        subcategory: prodSubcategory.trim() || 'Apparel',
        price: numericPrice,
        originalPrice: numericOrig,
        tag: prodTag.trim() || undefined,
        description: prodDescription.trim() || `${prodTitle.trim()} from the KBI Outlet collection.`,
        sizes: prodSizes.length > 0 ? prodSizes : ['One Size'],
        media: prodMedia,
        featured: prodFeatured,
        inStock: prodInStock,
        enabled: prodEnabled,
      };
      if (editingProductId) {
        await onUpdateProduct(editingProductId, payload);
        flashStatus(`Updated "${payload.title}".`);
      } else {
        await onCreateProduct(payload);
        flashStatus(`Published "${payload.title}" to catalog.`);
      }
      resetProductForm();
    } finally {
      setSavingProduct(false);
    }
  };

  // Slide Form Handlers
  const resetSlideForm = () => {
    setEditingSlideId(null);
    setSlideKicker('');
    setSlideHeadline('');
    setSlideSubtitle('');
    setSlideMedia([]);
    setSlideAnim('editorial-lift');
    setSlideLayout('full-scrim');
    setSlideCtaLabel('Shop Collection');
    setSlideCtaCat('All');
    setSlideActive(true);
    setSlideErrors({});
  };

  const startEditSlide = (s: HeroSlide) => {
    setEditingSlideId(s.id);
    setSlideKicker(s.kicker);
    setSlideHeadline(s.headline);
    setSlideSubtitle(s.subtitle);
    setSlideMedia([
      {
        id: `slide-m-${s.id}`,
        url: s.mediaUrl,
        type: s.mediaType,
        source: 'preset',
        name: s.headline,
      },
    ]);
    setSlideAnim(s.animationStyle);
    setSlideLayout(s.layoutMode);
    setSlideCtaLabel(s.ctaButtons[0]?.label ?? 'Shop Collection');
    setSlideCtaCat(s.ctaButtons[0]?.category ?? 'All');
    setSlideActive(s.active);
    setSlideErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenMedia = slideMedia[0];
    const validation = validateSlideInput({
      headline: slideHeadline,
      subtitle: slideSubtitle,
      mediaUrl: chosenMedia?.url ?? '',
    });
    if (!validation.valid) {
      setSlideErrors(validation.errors);
      return;
    }

    setSlideErrors({});
    setSavingSlide(true);
    try {
      const payload: Omit<HeroSlide, 'id'> = {
        kicker: slideKicker.trim() || 'Featured Campaign',
        headline: slideHeadline.trim(),
        subtitle: slideSubtitle.trim(),
        mediaUrl: chosenMedia.url,
        mediaType: chosenMedia.type,
        animationStyle: slideAnim,
        layoutMode: slideLayout,
        ctaButtons: [
          { label: slideCtaLabel.trim() || 'Shop Collection', category: slideCtaCat },
          { label: 'For Her', category: 'Women' },
          { label: 'For Him', category: 'Men' },
        ],
        active: slideActive,
      };
      if (editingSlideId) {
        await onUpdateSlide(editingSlideId, payload);
        flashStatus(`Updated slide "${payload.headline}".`);
      } else {
        await onCreateSlide(payload);
        flashStatus(`Added slide "${payload.headline}".`);
      }
      resetSlideForm();
    } finally {
      setSavingSlide(false);
    }
  };

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingSettings(true);
    try {
      await onUpdateSettings({
        ...draftSettings,
        ...(newAdminPasscode.trim().length >= 4 ? { newAdminPasscode: newAdminPasscode.trim() } : {}),
      });
      setNewAdminPasscode('');
      flashStatus('Settings, alert preferences, and branded email styling saved.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateAdminCredentials = async () => {
    setCredentialError('');
    const check = validateAdminCredentialUpdate({
      email: draftAdminEmail,
      newPassword: newAdminPasscode,
    });
    if (!check.valid) {
      setCredentialError(Object.values(check.errors)[0]);
      return;
    }
    setSavingCredentials(true);
    try {
      await onChangeAdminCredentials({
        email: draftAdminEmail.trim(),
        newPassword: newAdminPasscode.trim(),
      });
      setNewAdminPasscode('');
      flashStatus('Admin sign-in password updated. Old password was not required.');
    } catch (err) {
      setCredentialError(err instanceof Error ? err.message : 'Unable to update admin password.');
    } finally {
      setSavingCredentials(false);
    }
  };

  // Unauthenticated Gate (Claim Owner Access on First Setup OR Verify Existing Email & Password)
  if (!adminToken) {
    return (
      <section className="mx-auto flex min-h-[75vh] max-w-[1440px] items-center justify-center px-4 py-12">
        <div className="w-full max-w-md border border-[#E5E0D8] bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="bg-[#0A0A0C] p-2">
              <BrandLogo
                size="sm"
                variant="dark"
                logoVariant={normalizeBrandingSettings(settings.branding).logoVariant}
              />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
                KBI OUTLET
              </p>
              <h1 className="font-display text-2xl font-semibold text-[#111113]">
                {adminConfigured === false ? 'Set Up Admin Access' : 'Admin Studio Sign In'}
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#57534E]">
            {adminConfigured === false
              ? 'First-time store owner setup: create your admin email and password to unlock full product, user, alert, email style, and monitor access.'
              : 'Sign in with your admin email and password to access the KBI OUTLET operations dashboard.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 flex flex-col gap-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                Admin Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Enter admin email"
                  autoComplete="email"
                  className="min-h-[44px] w-full border border-[#D6CFC3] bg-[#FAF9F7] pr-4 pl-10 text-sm text-[#111113] focus:border-[#111113] focus:outline-none"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                {adminConfigured === false ? 'Create Admin Password' : 'Password'}
              </label>
              <div className="mt-1.5">
                <PasswordInput
                  id="admin-passcode"
                  required
                  value={passcodeInput}
                  onChange={setPasscodeInput}
                  placeholder="Enter password (min 4 chars)"
                  autoComplete={adminConfigured === false ? 'new-password' : 'current-password'}
                  showLeadingIcon
                  inputClassName="min-h-[44px] w-full border border-[#D6CFC3] bg-[#FAF9F7] text-sm text-[#111113] focus:border-[#111113] focus:outline-none"
                />
              </div>
            </div>

            {adminConfigured === false && (
              <div>
                <label htmlFor="admin-passcode-confirm" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Confirm Admin Password
                </label>
                <div className="mt-1.5">
                  <PasswordInput
                    id="admin-passcode-confirm"
                    required
                    value={confirmPasscodeInput}
                    onChange={setConfirmPasscodeInput}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    inputClassName="min-h-[44px] w-full border border-[#D6CFC3] bg-[#FAF9F7] text-sm text-[#111113] focus:border-[#111113] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {authError && (
              <p role="alert" className="border border-[#9E2A2B]/30 bg-[#9E2A2B]/10 px-3 py-2 text-xs font-medium text-[#9E2A2B]">
                {authError}
              </p>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="submit"
                disabled={verifying}
                className="min-h-[44px] flex-1 bg-[#111113] px-5 text-xs font-semibold tracking-wider text-[#F8F7F4] uppercase hover:bg-[#292524] disabled:opacity-50"
              >
                {verifying
                  ? 'Authenticating...'
                  : adminConfigured === false
                    ? 'Claim & Open Dashboard'
                    : 'Unlock Full Access'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="min-h-[44px] border border-[#D6CFC3] px-5 text-xs font-semibold text-[#111113] hover:border-[#111113]"
              >
                Back to Store
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  const activeNavMeta = SIDEBAR_ITEMS.find((s) => s.key === activeSection) ?? SIDEBAR_ITEMS[0];

  const renderSidebarContent = () => (
    <nav aria-label="Admin sidebar menu" className="flex flex-col gap-1 p-4">
      <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.2em] text-[#78716C] uppercase">
        Admin Menu
      </p>
      {SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              onNavigate(item.path);
              setMobileSidebarOpen(false);
            }}
            className={`flex min-h-[42px] items-center justify-between gap-2 px-3 text-left text-xs font-semibold tracking-wide transition-colors ${
              active
                ? 'bg-[#0A0A0C] text-[#D4B475]'
                : 'text-[#44403C] hover:bg-[#EFECE6] hover:text-[#111113]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.key === 'products' && <span className="tabular-nums opacity-75">{products.length}</span>}
            {item.key === 'users' && <span className="tabular-nums opacity-75">{users.length}</span>}
            {item.key === 'orders' && (
              <span className="tabular-nums opacity-75">
                {orders.length + returns.length + contactInquiries.length}
              </span>
            )}
            {item.key === 'requests' && (
              <span className="tabular-nums opacity-75">
                {customRequests.length + customSamples.length}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <section aria-label="KBI Outlet Admin Studio" className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1440px]">
      {/* Persistent Desktop Sidebar Menu */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E5E0D8] bg-white lg:sticky lg:top-[var(--kbi-sticky-top,64px)] lg:block lg:max-h-[calc(100dvh-var(--kbi-sticky-top,64px))] lg:self-start lg:overflow-y-auto">
        <div className="border-b border-[#EFECE6] p-5">
          <div className="flex items-center gap-3">
            <div className="bg-[#0A0A0C] p-1.5">
              <BrandLogo
                size="sm"
                variant="dark"
                logoVariant={normalizeBrandingSettings(settings.branding).logoVariant}
              />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#78716C] uppercase">
                Full Access
              </p>
              <p className="font-display text-lg font-semibold text-[#111113]">Admin Studio</p>
            </div>
          </div>
        </div>
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Menu Overlay */}
      {mobileSidebarOpen && (
        <div role="dialog" aria-modal="true" aria-label="Admin Menu" className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 touch-none overscroll-none"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 flex-col bg-white shadow-xl">
            <div className="flex shrink-0 items-center justify-between border-b border-[#EFECE6] p-4">
              <span className="font-display text-xl font-semibold text-[#111113]">Admin Menu</span>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Close admin menu"
                className="inline-flex h-8 w-8 items-center justify-center text-[#57534E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain">
              {renderSidebarContent()}
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="min-w-0 flex-1 px-4 pb-6 pt-0 sm:px-8 lg:py-6">
        {/* Sticky Mobile Admin Menu Bar */}
        <div
          data-testid="sticky-admin-menu-bar"
          className="sticky top-[var(--kbi-sticky-top,64px)] z-30 -mx-4 mb-4 flex items-center justify-between gap-2 border-b border-[#E5E0D8] bg-white/95 px-4 py-2.5 backdrop-blur-md sm:-mx-8 sm:px-8 lg:hidden"
        >
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-expanded={mobileSidebarOpen}
            aria-label="Admin Menu"
            className="inline-flex min-h-[38px] items-center gap-2 border border-[#111113] bg-white px-3.5 text-xs font-semibold text-[#111113] transition-colors hover:bg-[#111113] hover:text-white"
          >
            <Menu className="h-4 w-4" />
            <span>Admin Menu</span>
          </button>
          <span className="truncate text-xs font-semibold tracking-wide text-[#57534E]">
            Admin / {activeNavMeta.label}
          </span>
        </div>

        {/* Top Breadcrumb Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4 pt-1 lg:pt-0">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-xs text-[#78716C]">Admin / {activeNavMeta.label}</p>
              <h1 className="font-display text-2xl font-semibold text-[#111113] sm:text-3xl">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void onRefreshOverview().then(() => flashStatus('Live store metrics synced.'));
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#D6CFC3] bg-white px-3.5 text-xs font-semibold text-[#111113] hover:border-[#111113]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#111113] bg-[#0A0A0C] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>View Storefront</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onAdminLogout();
                onNavigate('/');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#9E2A2B]/40 bg-white px-3.5 text-xs font-semibold text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {statusBanner && (
          <div
            role="status"
            className="mb-6 flex items-center gap-2.5 border border-[#166534]/30 bg-[#166534]/10 px-4 py-3 text-sm font-medium text-[#166534]"
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}

        {/* 1. MONITOR & CHART */}
        {activeSection === 'monitor' && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
              <div className="border border-[#E5E0D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Active Revenue
                </p>
                <p className="tabular-nums mt-1 text-2xl font-bold text-[#111113]">
                  {formatPrice(kpis.totalRevenue, settings.currency)}
                </p>
              </div>
              <div className="border border-[#E5E0D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Purchases
                </p>
                <p className="tabular-nums mt-1 text-2xl font-bold text-[#111113]">
                  {kpis.activeOrderCount}
                </p>
              </div>
              <div className="border border-[#E5E0D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Cancelled / Returns
                </p>
                <p className="tabular-nums mt-1 text-2xl font-bold text-[#9E2A2B]">
                  {kpis.cancelledCount} / {kpis.returnsCount}
                </p>
              </div>
              <div className="border border-[#E5E0D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Custom Requests
                </p>
                <p className="tabular-nums mt-1 text-2xl font-bold text-[#1D4ED8]">
                  {kpis.customReqCount}
                </p>
              </div>
              <div className="border border-[#E5E0D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Registered Users
                </p>
                <p className="tabular-nums mt-1 text-2xl font-bold text-[#111113]">
                  {kpis.usersCount}
                </p>
              </div>
              <div className="border border-[#E5E0D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Live / Sold Out
                </p>
                <p className="tabular-nums mt-1 text-2xl font-bold text-[#111113]">
                  {kpis.enabledCount} / {kpis.soldOutCount}
                </p>
              </div>
            </div>

            <StoreMonitorChart
              events={events}
              orders={orders}
              returns={returns}
              customRequests={customRequests}
              currency={settings.currency}
            />

            {/* Real-Time Activity Stream */}
            <div className="border border-[#E5E0D8] bg-white p-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#EFECE6] pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#D4B475]" />
                  <h2 className="font-display text-2xl font-semibold text-[#111113]">
                    Store Activity Feed
                  </h2>
                </div>
                <span className="text-xs text-[#78716C]">{events.length} logged events</span>
              </div>

              <div className="flex max-h-[340px] flex-col divide-y divide-[#EFECE6] overflow-y-auto">
                {events.slice(0, 25).map((ev) => (
                  <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="bg-[#EFECE6] px-2 py-0.5 font-semibold uppercase text-[#111113]">
                        {ev.type.replace(/_/g, ' ')}
                      </span>
                      <span className="font-medium text-[#111113]">{ev.summary}</span>
                      {ev.actorEmail && <span className="text-[#78716C]">({ev.actorEmail})</span>}
                    </div>
                    <div className="flex items-center gap-4 text-[#78716C]">
                      {typeof ev.amount === 'number' && (
                        <span className="tabular-nums font-semibold text-[#111113]">
                          {formatPrice(ev.amount, settings.currency)}
                        </span>
                      )}
                      <span>
                        {new Date(ev.createdAt).toLocaleString('en-GB', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. PRODUCTS MANAGER (ONE-BY-ONE ENABLE/DISABLE + KEEP SOLD OUT IN STORE) */}
        {activeSection === 'products' && (
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
            <div className="border border-[#E5E0D8] bg-white p-6 xl:col-span-5">
              <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                <h2 className="font-display text-2xl font-semibold">
                  {editingProductId ? 'Edit Product' : 'Add New Product'}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-semibold text-[#78716C] underline underline-offset-4 hover:text-[#111113]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveProduct} className="mt-5 flex flex-col gap-4">
                <div>
                  <label htmlFor="prod-title" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Product Title
                  </label>
                  <input
                    id="prod-title"
                    type="text"
                    value={prodTitle}
                    onChange={(e) => setProdTitle(e.target.value)}
                    placeholder="e.g. Belted Trench Coat"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                  {prodErrors.title && <p className="mt-1 text-xs text-[#9E2A2B]">{prodErrors.title}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="prod-cat" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Department
                    </label>
                    <select
                      id="prod-cat"
                      value={prodCategory}
                      onChange={(e) => {
                        const nextCat = e.target.value as ProductCategory;
                        setProdCategory(nextCat);
                        if (!editingProductId) setProdSizes(DEFAULT_SIZES_BY_CAT[nextCat]);
                      }}
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm focus:border-[#111113] focus:outline-none"
                    >
                      <option value="Women">Women</option>
                      <option value="Men">Men</option>
                      <option value="Girls">Girls</option>
                      <option value="Boys">Boys</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="prod-subcat" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Subcategory
                    </label>
                    <input
                      id="prod-subcat"
                      type="text"
                      value={prodSubcategory}
                      onChange={(e) => setProdSubcategory(e.target.value)}
                      placeholder="Outerwear, Knitwear..."
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="prod-price" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Outlet Price ({settings.currency})
                    </label>
                    <input
                      id="prod-price"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="99.99"
                      className="tabular-nums mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm focus:border-[#111113] focus:outline-none"
                    />
                    {prodErrors.price && <p className="mt-1 text-xs text-[#9E2A2B]">{prodErrors.price}</p>}
                  </div>

                  <div>
                    <label htmlFor="prod-orig-price" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Compare-At Price (Optional)
                    </label>
                    <input
                      id="prod-orig-price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={prodOriginalPrice}
                      onChange={(e) => setProdOriginalPrice(e.target.value)}
                      placeholder="149.99"
                      className="tabular-nums mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm focus:border-[#111113] focus:outline-none"
                    />
                    {prodErrors.originalPrice && (
                      <p className="mt-1 text-xs text-[#9E2A2B]">{prodErrors.originalPrice}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="prod-tag" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Editorial Label (Optional)
                  </label>
                  <input
                    id="prod-tag"
                    type="text"
                    value={prodTag}
                    onChange={(e) => setProdTag(e.target.value)}
                    placeholder="New In, Outlet -30%"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Available Sizes
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {DEFAULT_SIZES_BY_CAT[prodCategory].map((sz) => {
                      const active = prodSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setProdSizes((prev) =>
                              prev.includes(sz) ? prev.filter((x) => x !== sz) : [...prev, sz],
                            )
                          }
                          className={`min-h-[34px] min-w-[42px] border px-2.5 text-xs font-semibold ${
                            active
                              ? 'border-[#111113] bg-[#111113] text-white'
                              : 'border-[#D6CFC3] bg-white text-[#57534E]'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="prod-desc" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Description
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={3}
                    value={prodDescription}
                    onChange={(e) => setProdDescription(e.target.value)}
                    placeholder="Fabric composition, fit notes..."
                    className="mt-1.5 w-full border border-[#D6CFC3] bg-[#FAF9F7] p-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <AdminMediaPicker
                  items={prodMedia}
                  onChange={setProdMedia}
                  multiple
                  label="Product Images & Videos"
                  adminToken={adminToken}
                />
                {prodErrors.media && <p className="text-xs font-medium text-[#9E2A2B]">{prodErrors.media}</p>}

                <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-[#111113]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodEnabled}
                      onChange={(e) => setProdEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#111113]"
                    />
                    <span>Enabled on Store</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodInStock}
                      onChange={(e) => setProdInStock(e.target.checked)}
                      className="h-4 w-4 accent-[#111113]"
                    />
                    <span>In Stock (Uncheck = Keep as Sold Out)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodFeatured}
                      onChange={(e) => setProdFeatured(e.target.checked)}
                      className="h-4 w-4 accent-[#111113]"
                    />
                    <span>Featured</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingProduct}
                  className="mt-2 inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#111113] px-6 text-xs font-semibold tracking-wider text-[#F8F7F4] uppercase hover:bg-[#292524] disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {savingProduct
                      ? 'Saving...'
                      : editingProductId
                        ? 'Save Product Changes'
                        : 'Publish Product'}
                  </span>
                </button>
              </form>
            </div>

            <div className="xl:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold">Product Catalog Controls</h2>
                  <p className="text-xs text-[#78716C]">
                    Sold Out keeps the piece visible in store with purchase disabled. Disable hides the piece from the public store.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void onBulkEnableProducts(true).then(() => flashStatus('All products enabled.'))}
                    className="border border-[#D6CFC3] bg-white px-3 py-1.5 text-xs font-semibold text-[#111113] hover:border-[#111113]"
                  >
                    Enable All
                  </button>
                  <button
                    type="button"
                    onClick={() => void onBulkEnableProducts(false).then(() => flashStatus('All products disabled from public store.'))}
                    className="border border-[#D6CFC3] bg-white px-3 py-1.5 text-xs font-semibold text-[#57534E] hover:border-[#9E2A2B] hover:text-[#9E2A2B]"
                  >
                    Disable All
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {products.map((product) => {
                  const cover = product.media[0];
                  const isEnabled = product.enabled !== false;
                  const videoCount = product.media.filter((m) => m.type === 'video').length;
                  const imgCount = product.media.filter((m) => m.type === 'image').length;

                  return (
                    <div
                      key={product.id}
                      className={`flex flex-col gap-4 border p-4 sm:flex-row sm:items-center sm:justify-between ${
                        isEnabled ? 'border-[#E5E0D8] bg-white' : 'border-[#D6CFC3] bg-[#F3F0EA]'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-20 w-16 shrink-0 overflow-hidden bg-[#EFECE6]">
                          {cover?.type === 'video' ? (
                            <video src={cover.url} muted playsInline className="h-full w-full object-cover" />
                          ) : (
                            <img
                              src={cover?.url}
                              alt={product.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          )}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                            <span>
                              {product.category} · {product.subcategory}
                            </span>
                            {!isEnabled && (
                              <span className="bg-[#57534E] px-2 py-0.5 text-[10px] font-semibold text-white uppercase">
                                Disabled (Hidden)
                              </span>
                            )}
                            {!product.inStock && (
                              <span className="bg-[#9E2A2B]/15 px-2 py-0.5 text-[10px] font-semibold text-[#9E2A2B] uppercase">
                                Sold Out (Visible)
                              </span>
                            )}
                          </div>
                          <h3 className="mt-0.5 text-sm font-semibold text-[#111113]">{product.title}</h3>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#57534E]">
                            <span className="tabular-nums font-semibold text-[#111113]">
                              {formatPrice(product.price, settings.currency)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <ImageIcon className="h-3 w-3" /> {imgCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Film className="h-3 w-3" /> {videoCount}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditProduct(product)}
                          className="inline-flex min-h-[36px] items-center gap-1 border border-[#D6CFC3] bg-white px-2.5 text-xs font-semibold text-[#111113] hover:border-[#111113]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateProduct(product.id, { inStock: !product.inStock }).then(() =>
                              flashStatus(
                                product.inStock
                                  ? `"${product.title}" marked Sold Out (kept visible in store).`
                                  : `"${product.title}" restocked.`,
                              ),
                            )
                          }
                          className={`min-h-[36px] border px-2.5 text-xs font-semibold ${
                            product.inStock
                              ? 'border-[#D6CFC3] bg-white text-[#57534E] hover:border-[#9E2A2B] hover:text-[#9E2A2B]'
                              : 'border-[#9E2A2B] bg-[#9E2A2B] text-white'
                          }`}
                        >
                          {product.inStock ? 'Mark Sold Out' : 'Restock'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateProduct(product.id, { enabled: !isEnabled }).then(() =>
                              flashStatus(
                                isEnabled
                                  ? `"${product.title}" disabled from public store.`
                                  : `"${product.title}" enabled on public store.`,
                              ),
                            )
                          }
                          className={`inline-flex min-h-[36px] items-center gap-1 border px-2.5 text-xs font-semibold ${
                            isEnabled
                              ? 'border-[#111113] bg-[#111113] text-[#F8F7F4]'
                              : 'border-[#D6CFC3] bg-white text-[#111113]'
                          }`}
                        >
                          {isEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          <span>{isEnabled ? 'Enabled' : 'Enable'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void onDeleteProduct(product.id).then(() => flashStatus(`Deleted "${product.title}".`))
                          }
                          aria-label={`Delete ${product.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center border border-[#D6CFC3] bg-white text-[#78716C] hover:border-[#9E2A2B] hover:text-[#9E2A2B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3. HERO ANIMATION SLIDES */}
        {activeSection === 'slides' && (
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
            <div className="border border-[#E5E0D8] bg-white p-6 xl:col-span-5">
              <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                <h2 className="font-display text-2xl font-semibold">
                  {editingSlideId ? 'Edit Campaign Slide' : 'Add Animated Slide'}
                </h2>
                {editingSlideId && (
                  <button
                    type="button"
                    onClick={resetSlideForm}
                    className="text-xs font-semibold text-[#78716C] underline underline-offset-4"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveSlide} className="mt-5 flex flex-col gap-4">
                <div>
                  <label htmlFor="slide-kicker" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Kicker Label
                  </label>
                  <input
                    id="slide-kicker"
                    type="text"
                    value={slideKicker}
                    onChange={(e) => setSlideKicker(e.target.value)}
                    placeholder="Winter 2026 Campaign"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="slide-headline" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Slide Headline
                  </label>
                  <input
                    id="slide-headline"
                    type="text"
                    value={slideHeadline}
                    onChange={(e) => setSlideHeadline(e.target.value)}
                    placeholder="Find Your Style. Make It Yours."
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                  />
                  {slideErrors.headline && <p className="mt-1 text-xs text-[#9E2A2B]">{slideErrors.headline}</p>}
                </div>

                <div>
                  <label htmlFor="slide-subtitle" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Slide Subtitle
                  </label>
                  <textarea
                    id="slide-subtitle"
                    rows={2}
                    value={slideSubtitle}
                    onChange={(e) => setSlideSubtitle(e.target.value)}
                    className="mt-1.5 w-full border border-[#D6CFC3] bg-[#FAF9F7] p-3 text-sm"
                  />
                  {slideErrors.subtitle && <p className="mt-1 text-xs text-[#9E2A2B]">{slideErrors.subtitle}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="slide-anim" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Animation Effect
                    </label>
                    <select
                      id="slide-anim"
                      value={slideAnim}
                      onChange={(e) => setSlideAnim(e.target.value as SlideAnimationStyle)}
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                    >
                      <option value="editorial-lift">Smooth Fade &amp; Lift</option>
                      <option value="cinematic-zoom">Slow Zoom</option>
                      <option value="split-reveal">Slide Reveal</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="slide-layout" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Backdrop Style
                    </label>
                    <select
                      id="slide-layout"
                      value={slideLayout}
                      onChange={(e) => setSlideLayout(e.target.value as SlideLayoutMode)}
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                    >
                      <option value="full-scrim">Full Bleed Scrim</option>
                      <option value="obsidian-split">Split Dark Stage</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="slide-cta-label" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Primary CTA Label
                    </label>
                    <input
                      id="slide-cta-label"
                      type="text"
                      value={slideCtaLabel}
                      onChange={(e) => setSlideCtaLabel(e.target.value)}
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="slide-cta-cat" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Target Department
                    </label>
                    <select
                      id="slide-cta-cat"
                      value={slideCtaCat}
                      onChange={(e) => setSlideCtaCat(e.target.value as CategoryFilter)}
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                    >
                      <option value="All">All Clothing</option>
                      <option value="Women">Women</option>
                      <option value="Men">Men</option>
                      <option value="Girls">Girls</option>
                      <option value="Boys">Boys</option>
                      <option value="New Arrivals">New Arrivals</option>
                      <option value="Best Sellers">Best Sellers</option>
                      <option value="Featured">Featured Products</option>
                      <option value="Offers">Sale &amp; Offers</option>
                    </select>
                  </div>
                </div>

                <AdminMediaPicker
                  items={slideMedia}
                  onChange={setSlideMedia}
                  multiple={false}
                  label="Slide Background Image or Video"
                  adminToken={adminToken}
                />
                {slideErrors.mediaUrl && <p className="text-xs text-[#9E2A2B]">{slideErrors.mediaUrl}</p>}

                <label className="flex items-center gap-2 text-xs font-medium text-[#111113]">
                  <input
                    type="checkbox"
                    checked={slideActive}
                    onChange={(e) => setSlideActive(e.target.checked)}
                    className="h-4 w-4 accent-[#111113]"
                  />
                  <span>Show slide on homepage</span>
                </label>

                <button
                  type="submit"
                  disabled={savingSlide}
                  className="min-h-[46px] bg-[#111113] px-6 text-xs font-semibold tracking-wider text-[#F8F7F4] uppercase hover:bg-[#292524]"
                >
                  {savingSlide ? 'Saving...' : editingSlideId ? 'Update Slide' : 'Add Slide'}
                </button>
              </form>
            </div>

            <div className="xl:col-span-7">
              <h2 className="font-display mb-4 text-2xl font-semibold">Campaign Slides</h2>
              <div className="flex flex-col gap-3">
                {slides.map((s) => (
                  <div key={s.id} className="flex flex-col justify-between gap-4 border border-[#E5E0D8] bg-white p-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <div className="h-20 w-32 shrink-0 overflow-hidden bg-[#0A0A0C]">
                        {s.mediaType === 'video' ? (
                          <video src={s.mediaUrl} muted playsInline className="h-full w-full object-cover" />
                        ) : (
                          <img src={s.mediaUrl} alt={s.headline} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                          {s.kicker} · {s.animationStyle}
                        </p>
                        <h3 className="font-display text-xl font-semibold text-[#111113]">{s.headline}</h3>
                        <p className="line-clamp-1 text-xs text-[#57534E]">{s.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditSlide(s)}
                        className="min-h-[36px] border border-[#D6CFC3] px-3 text-xs font-semibold hover:border-[#111113]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void onUpdateSlide(s.id, { active: !s.active })}
                        className="min-h-[36px] border border-[#D6CFC3] px-3 text-xs font-medium"
                      >
                        {s.active ? 'Visible' : 'Hidden'}
                      </button>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => void onDeleteSlide(s.id).then(() => flashStatus('Removed slide.'))}
                          aria-label={`Delete slide ${s.headline}`}
                          className="inline-flex h-9 w-9 items-center justify-center border border-[#D6CFC3] text-[#78716C] hover:border-[#9E2A2B] hover:text-[#9E2A2B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 4. REGISTERED USERS & CART MANAGEMENT */}
        {activeSection === 'users' && (
          <AdminUsersTab
            users={users}
            events={events}
            settings={settings}
            onApplyUserCartDiscount={onApplyUserCartDiscount}
            onSendUserCartReminder={onSendUserCartReminder}
            onClearUserCart={onClearUserCart}
            flashStatus={flashStatus}
          />
        )}

        {/* 5. ORDERS, RETURNS & CANCEL INQUIRIES */}
        {activeSection === 'orders' && (
          <AdminOrdersTab
            orders={orders}
            returns={returns}
            contactInquiries={contactInquiries}
            settings={settings}
            onUpdateOrderStatus={onUpdateOrderStatus}
            onUpdateReturnStatus={onUpdateReturnStatus}
            onUpdateContactInquiry={onUpdateContactInquiry}
            onUpdateSettings={onUpdateSettings}
            flashStatus={flashStatus}
          />
        )}

        {/* 6. CUSTOM PURCHASE REQUESTS & STOREFRONT SAMPLES */}
        {activeSection === 'requests' && (
          <AdminRequestsSamplesTab
            adminToken={adminToken}
            customRequests={customRequests}
            customSamples={customSamples}
            settings={settings}
            onUpdateCustomRequest={onUpdateCustomRequest}
            onCreateCustomSample={onCreateCustomSample}
            onUpdateCustomSample={onUpdateCustomSample}
            onDeleteCustomSample={onDeleteCustomSample}
            onUpdateSettings={onUpdateSettings}
            flashStatus={flashStatus}
          />
        )}

        {/* 7. BRANDED EMAIL STYLE STUDIO & LOGGED OUTBOX */}
        {activeSection === 'emails' && (
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
            {/* Branded Style Customizer + Sent Outbox */}
            <div className="flex flex-col gap-6 xl:col-span-5">
              <div className="border border-[#E5E0D8] bg-white p-6">
                <h2 className="font-display border-b border-[#EFECE6] pb-3 text-2xl font-semibold">
                  Branded Email Styling
                </h2>
                <p className="mt-2 text-xs text-[#57534E]">
                  Customize the KBI OUTLET email identity applied across cart copies, registrations, order updates, returns, and admin alerts.
                </p>

                <div className="mt-5 flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="email-header-bg" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                        Header Colour
                      </label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          id="email-header-bg"
                          type="color"
                          value={draftSettings.emailStyle.headerBg}
                          onChange={(e) =>
                            setDraftSettings({
                              ...draftSettings,
                              emailStyle: { ...draftSettings.emailStyle, headerBg: e.target.value },
                            })
                          }
                          className="h-10 w-12 cursor-pointer border border-[#D6CFC3]"
                        />
                        <span className="text-xs font-mono text-[#57534E]">
                          {draftSettings.emailStyle.headerBg}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="email-accent" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                        Gold Accent
                      </label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          id="email-accent"
                          type="color"
                          value={draftSettings.emailStyle.accentColor}
                          onChange={(e) =>
                            setDraftSettings({
                              ...draftSettings,
                              emailStyle: { ...draftSettings.emailStyle, accentColor: e.target.value },
                            })
                          }
                          className="h-10 w-12 cursor-pointer border border-[#D6CFC3]"
                        />
                        <span className="text-xs font-mono text-[#57534E]">
                          {draftSettings.emailStyle.accentColor}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email-greeting" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Header Banner Heading
                    </label>
                    <input
                      id="email-greeting"
                      type="text"
                      value={draftSettings.emailStyle.greetingHeading}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          emailStyle: { ...draftSettings.emailStyle, greetingHeading: e.target.value },
                        })
                      }
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="email-cta" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Primary Button Label
                    </label>
                    <input
                      id="email-cta"
                      type="text"
                      value={draftSettings.emailStyle.ctaLabel}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          emailStyle: { ...draftSettings.emailStyle, ctaLabel: e.target.value },
                        })
                      }
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="email-footer" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Branded Footer Signature
                    </label>
                    <textarea
                      id="email-footer"
                      rows={2}
                      value={draftSettings.emailStyle.footerSignature}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          emailStyle: { ...draftSettings.emailStyle, footerSignature: e.target.value },
                        })
                      }
                      className="mt-1.5 w-full border border-[#D6CFC3] bg-[#FAF9F7] p-3 text-sm"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => void handleSaveSettings()}
                    className="min-h-[44px] bg-[#111113] px-6 text-xs font-semibold tracking-wider text-[#F8F7F4] uppercase hover:bg-[#292524]"
                  >
                    {savingSettings ? 'Saving Style...' : 'Save Branded Email Style'}
                  </button>
                </div>
              </div>

              {/* Sent & Logged Branded Emails */}
              <div className="border border-[#E5E0D8] bg-white p-6">
                <div className="mb-3 flex items-center justify-between border-b border-[#EFECE6] pb-3">
                  <h3 className="font-display text-xl font-semibold">Dispatched Emails ({emailLogs.length})</h3>
                  {selectedEmailLog && (
                    <button
                      type="button"
                      onClick={() => setSelectedEmailLog(null)}
                      className="text-xs font-semibold text-[#78716C] underline underline-offset-4"
                    >
                      Back to Templates
                    </button>
                  )}
                </div>

                <div className="flex max-h-[300px] flex-col divide-y divide-[#EFECE6] overflow-y-auto">
                  {emailLogs.map((log) => (
                    <button
                      key={log.id}
                      type="button"
                      onClick={() => setSelectedEmailLog(log)}
                      className={`flex flex-col gap-1 py-3 text-left transition-colors hover:bg-[#FAF9F7] ${
                        selectedEmailLog?.id === log.id ? 'bg-[#EFECE6]/70 px-2' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#111113] truncate">{log.to}</span>
                        <span className="text-[11px] text-[#78716C] shrink-0">{log.deliveryStatus}</span>
                      </div>
                      <p className="truncate text-xs text-[#44403C]">{log.subject}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Branded Email Preview Pane */}
            <div className="xl:col-span-7">
              <div className="border border-[#E5E0D8] bg-white p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE6] pb-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#111113]">
                      {selectedEmailLog ? 'Logged Email Dispatch Preview' : 'Live Branded Email Preview'}
                    </h2>
                    <p className="text-xs text-[#78716C]">
                      Every email sent from KBI OUTLET uses this exact branded header, typography, and signature.
                    </p>
                  </div>

                  {!selectedEmailLog && (
                    <select
                      aria-label="Select branded email template"
                      value={previewTemplate}
                      onChange={(e) => setPreviewTemplate(e.target.value as EmailTemplateKind)}
                      className="min-h-[38px] border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-xs font-semibold"
                    >
                      {EMAIL_TEMPLATE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <BrandedEmailPreview
                  style={draftSettings.emailStyle}
                  branding={draftSettings.branding}
                  logEntry={selectedEmailLog ?? undefined}
                  sampleTemplate={previewTemplate}
                  promoCode={draftSettings.promoCode}
                  currency={draftSettings.currency}
                />
              </div>
            </div>
          </div>
        )}

        {/* 8. ACTIVITY ALERT EMAILS & STORE SETTINGS */}
        {activeSection === 'settings' && (
          <form onSubmit={handleSaveSettings} className="grid grid-cols-1 gap-8 xl:grid-cols-12 items-start">
            <div className="flex flex-col gap-6 xl:col-span-6">
              {/* Activity Alert Email Configuration */}
              <div className="border border-[#E5E0D8] bg-white p-6">
                <div className="flex items-center gap-2 border-b border-[#EFECE6] pb-3">
                  <Bell className="h-4 w-4 text-[#D4B475]" />
                  <h2 className="font-display text-2xl font-semibold">Activity Alert Email</h2>
                </div>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                Configure where KBI OUTLET sends instant alerts whenever shoppers visit the site, register, sign in, add products to cart, place orders, cancel orders, request returns, or submit custom purchase requests.
              </p>

              <div className="mt-5 flex flex-col gap-4">
                <div>
                  <label htmlFor="alert-email-input" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Owner Alert Notification Email
                  </label>
                  <input
                    id="alert-email-input"
                    type="email"
                    value={draftSettings.alerts.alertEmail}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        alerts: { ...draftSettings.alerts, alertEmail: e.target.value },
                      })
                    }
                    placeholder="alerts@yourstore.com"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      ['onSignIn', 'Customer Sign-In'],
                      ['onRegister', 'New Account Registration'],
                      ['onSiteVisit', 'New Website Visit'],
                      ['onAddToCart', 'Product Added to Cart'],
                      ['onPurchase', 'Completed Purchase'],
                      ['onCancelledOrder', 'Cancelled Order'],
                      ['onReturnRequest', 'Return Request'],
                      ['onCustomRequest', 'Custom Purchase Request'],
                    ] as const
                  ).map(([field, label]) => (
                    <label
                      key={field}
                      className="flex items-center gap-2.5 border border-[#EFECE6] bg-[#FAF9F7] px-3 py-2.5 text-xs font-medium text-[#111113] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={draftSettings.alerts[field]}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            alerts: { ...draftSettings.alerts, [field]: e.target.checked },
                          })
                        }
                        className="h-4 w-4 accent-[#111113]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    disabled={sendingTestAlert}
                    onClick={() => {
                      setSendingTestAlert(true);
                      void onUpdateSettings({ alerts: draftSettings.alerts })
                        .then(() => onSendTestAlert())
                        .then((log) => flashStatus(`Test alert sent to ${log.to}. Check Branded Emails outbox.`))
                        .catch((err) =>
                          flashStatus(err instanceof Error ? err.message : 'Enter a valid alert email first.'),
                        )
                        .finally(() => setSendingTestAlert(false));
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 border border-[#111113] bg-white px-4 text-xs font-semibold uppercase tracking-wider text-[#111113] hover:bg-[#EFECE6]"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    <span>{sendingTestAlert ? 'Sending Alert...' : 'Send Test Alert Email'}</span>
                  </button>
                </div>
              </div>
              </div>

              {/* Admin Sign-In Access & Password (No Old Password Required) */}
              <div className="border border-[#E5E0D8] bg-white p-6">
                <div className="flex items-center gap-2 border-b border-[#EFECE6] pb-3">
                  <Lock className="h-4 w-4 text-[#111113]" />
                  <h2 className="font-display text-2xl font-semibold">Admin Access &amp; Change Password</h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                  Because you are signed in as admin, you can set a new admin password immediately without entering your old password.
                </p>

                <div className="mt-4 flex flex-col gap-3.5">
                  <div>
                    <label htmlFor="set-admin-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Admin Sign-In Email
                    </label>
                    <input
                      id="set-admin-email"
                      type="email"
                      value={draftAdminEmail}
                      onChange={(e) => setDraftAdminEmail(e.target.value)}
                      placeholder="owner@kbioutlet.com"
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] px-3 text-sm text-[#111113] focus:border-[#111113] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="set-passcode" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      New Admin Password (4+ chars, no old password needed)
                    </label>
                    <div className="mt-1.5">
                      <PasswordInput
                        id="set-passcode"
                        value={newAdminPasscode}
                        onChange={setNewAdminPasscode}
                        placeholder="Enter new admin password"
                        autoComplete="new-password"
                        showLeadingIcon
                        inputClassName="min-h-[42px] w-full border border-[#D6CFC3] bg-[#FAF9F7] text-sm text-[#111113] focus:border-[#111113] focus:outline-none"
                      />
                    </div>
                  </div>

                  {credentialError && (
                    <p role="alert" className="border border-[#9E2A2B]/30 bg-[#9E2A2B]/10 px-3 py-2 text-xs font-medium text-[#9E2A2B]">
                      {credentialError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      disabled={savingCredentials}
                      onClick={() => void handleUpdateAdminCredentials()}
                      className="min-h-[42px] border border-[#111113] bg-[#111113] px-5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
                    >
                      {savingCredentials ? 'Updating...' : 'Update Admin Password'}
                    </button>
                    <span className="text-xs text-[#78716C]">
                      Active email: <strong className="text-[#111113]">{adminEmail}</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Storefront Settings, Feature Toggles & Social Links */}
            <div className="border border-[#E5E0D8] bg-white p-6 xl:col-span-6">
              <h2 className="font-display border-b border-[#EFECE6] pb-3 text-2xl font-semibold">
                Storefront Controls &amp; Social Links
              </h2>

              <div className="mt-5 flex flex-col gap-4">
                {/* Brand Logo & KBI OUTLET Name Style Controls */}
                {(() => {
                  const brandCfg = normalizeBrandingSettings(draftSettings.branding);
                  const updateBranding = (patch: Partial<BrandingSettings>) => {
                    setDraftSettings({
                      ...draftSettings,
                      branding: normalizeBrandingSettings({
                        ...brandCfg,
                        ...patch,
                      }),
                    });
                  };
                  const logoOptions: Array<{
                    key: BrandLogoVariant;
                    title: string;
                    subtitle: string;
                    previewSurface: 'light' | 'dark';
                  }> = [
                    {
                      key: 'monochrome-auto',
                      title: 'Auto Light & Dark KBI',
                      subtitle: 'Black on light header, White on dark footer',
                      previewSurface: 'light',
                    },
                    {
                      key: 'black-on-white',
                      title: 'Black KBI Logo',
                      subtitle: 'Black KBI emblem across site',
                      previewSurface: 'light',
                    },
                    {
                      key: 'white-on-black',
                      title: 'White KBI Logo',
                      subtitle: 'White KBI emblem across site',
                      previewSurface: 'dark',
                    },
                    {
                      key: 'classic-metallic',
                      title: 'Classic Metallic KBI',
                      subtitle: 'Original full silver KBI emblem',
                      previewSurface: 'dark',
                    },
                  ];
                  const nameOptions: Array<{
                    key: BrandNameStyle;
                    title: string;
                    subtitle: string;
                  }> = [
                    {
                      key: 'kbi-inline',
                      title: 'KBI Block Inline Style',
                      subtitle: 'Signature double-line KBI OUTLET letters',
                    },
                    {
                      key: 'editorial',
                      title: 'Classic Editorial Serif',
                      subtitle: 'Clean serif KBI OUTLET lettering',
                    },
                  ];
                  return (
                    <div className="flex flex-col gap-4 border border-[#E5E0D8] bg-white p-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                          KBI Logo &amp; Name Style Controls
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#78716C]">
                          Switch between KBI logos and name styles, enable or disable them, and choose whether they appear in the Header or Footer.
                        </p>
                      </div>

                      {/* Live Header & Footer Lockup Previews */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="border border-[#E5E0D8] bg-white p-3">
                          <p className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#78716C] uppercase">
                            Header Preview
                          </p>
                          <div className="flex min-h-[44px] items-center gap-2.5">
                            {brandCfg.logoEnabled && brandCfg.showLogoInHeader && (
                              <BrandLogo size="sm" variant="light" logoVariant={brandCfg.logoVariant} />
                            )}
                            {brandCfg.nameStyleEnabled && brandCfg.showNameInHeader && (
                              <BrandWordmark
                                size="preview"
                                variant="light"
                                nameStyle={brandCfg.nameStyleVariant}
                              />
                            )}
                            {(!brandCfg.logoEnabled || !brandCfg.showLogoInHeader) &&
                              (!brandCfg.nameStyleEnabled || !brandCfg.showNameInHeader) && (
                                <span className="text-xs font-semibold tracking-[0.18em] text-[#78716C] uppercase">
                                  KBI (Minimal fallback)
                                </span>
                              )}
                          </div>
                        </div>

                        <div className="border border-[#18181B] bg-[#0A0A0C] p-3">
                          <p className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#D4B475] uppercase">
                            Footer Preview
                          </p>
                          <div className="flex min-h-[44px] items-center gap-2.5">
                            {brandCfg.logoEnabled && brandCfg.showLogoInFooter && (
                              <BrandLogo size="sm" variant="dark" logoVariant={brandCfg.logoVariant} />
                            )}
                            {brandCfg.nameStyleEnabled && brandCfg.showNameInFooter && (
                              <BrandWordmark
                                size="preview"
                                variant="dark"
                                nameStyle={brandCfg.nameStyleVariant}
                              />
                            )}
                            {(!brandCfg.logoEnabled || !brandCfg.showLogoInFooter) &&
                              (!brandCfg.nameStyleEnabled || !brandCfg.showNameInFooter) && (
                                <span className="text-[11px] text-[#78716C]">
                                  Hidden in footer
                                </span>
                              )}
                          </div>
                        </div>
                      </div>

                      {/* KBI Logo Controls */}
                      <div className="border-t border-[#EFECE6] pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111113]">
                            <input
                              type="checkbox"
                              aria-label="Enable KBI Logo"
                              checked={brandCfg.logoEnabled}
                              onChange={(e) => updateBranding({ logoEnabled: e.target.checked })}
                              className="h-4 w-4 accent-[#111113]"
                            />
                            <span>Enable KBI Logo</span>
                          </label>
                          <div className="flex items-center gap-4 text-xs text-[#44403C]">
                            <label className="flex cursor-pointer items-center gap-1.5">
                              <input
                                type="checkbox"
                                aria-label="Show KBI Logo in Header"
                                checked={brandCfg.showLogoInHeader}
                                onChange={(e) => updateBranding({ showLogoInHeader: e.target.checked })}
                                className="h-4 w-4 accent-[#111113]"
                              />
                              <span>Show in Header</span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-1.5">
                              <input
                                type="checkbox"
                                aria-label="Show KBI Logo in Footer"
                                checked={brandCfg.showLogoInFooter}
                                onChange={(e) => updateBranding({ showLogoInFooter: e.target.checked })}
                                className="h-4 w-4 accent-[#111113]"
                              />
                              <span>Show in Footer</span>
                            </label>
                          </div>
                        </div>

                        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {logoOptions.map((opt) => {
                            const selected = brandCfg.logoVariant === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => updateBranding({ logoVariant: opt.key })}
                                className={`flex items-center gap-3 border p-2.5 text-left transition-colors ${
                                  selected
                                    ? 'border-[#111113] bg-[#FAF8F5]'
                                    : 'border-[#E5E0D8] bg-white hover:border-[#A8A29E]'
                                }`}
                              >
                                <div
                                  className={`flex h-12 w-12 shrink-0 items-center justify-center ${
                                    opt.previewSurface === 'dark' ? 'bg-[#0A0A0C]' : 'border border-[#EFECE6] bg-white'
                                  }`}
                                >
                                  <BrandLogo size="sm" variant={opt.previewSurface} logoVariant={opt.key} />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#111113]">{opt.title}</p>
                                  <p className="mt-0.5 text-[11px] leading-snug text-[#78716C]">{opt.subtitle}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* KBI OUTLET Name Style Controls */}
                      <div className="border-t border-[#EFECE6] pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111113]">
                            <input
                              type="checkbox"
                              aria-label="Enable KBI OUTLET Name Style"
                              checked={brandCfg.nameStyleEnabled}
                              onChange={(e) => updateBranding({ nameStyleEnabled: e.target.checked })}
                              className="h-4 w-4 accent-[#111113]"
                            />
                            <span>Enable KBI OUTLET Name Style</span>
                          </label>
                          <div className="flex items-center gap-4 text-xs text-[#44403C]">
                            <label className="flex cursor-pointer items-center gap-1.5">
                              <input
                                type="checkbox"
                                aria-label="Show Name Style in Header"
                                checked={brandCfg.showNameInHeader}
                                onChange={(e) => updateBranding({ showNameInHeader: e.target.checked })}
                                className="h-4 w-4 accent-[#111113]"
                              />
                              <span>Show in Header</span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-1.5">
                              <input
                                type="checkbox"
                                aria-label="Show Name Style in Footer"
                                checked={brandCfg.showNameInFooter}
                                onChange={(e) => updateBranding({ showNameInFooter: e.target.checked })}
                                className="h-4 w-4 accent-[#111113]"
                              />
                              <span>Show in Footer</span>
                            </label>
                          </div>
                        </div>

                        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {nameOptions.map((opt) => {
                            const selected = brandCfg.nameStyleVariant === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => updateBranding({ nameStyleVariant: opt.key })}
                                className={`flex flex-col justify-between gap-2 border p-3 text-left transition-colors ${
                                  selected
                                    ? 'border-[#111113] bg-[#FAF8F5]'
                                    : 'border-[#E5E0D8] bg-white hover:border-[#A8A29E]'
                                }`}
                              >
                                <div className="flex h-7 items-center bg-[#0A0A0C] px-2.5">
                                  <BrandWordmark size="preview" variant="dark" nameStyle={opt.key} />
                                </div>
                                <div>
                                  <p className="text-xs font-semibold text-[#111113]">{opt.title}</p>
                                  <p className="mt-0.5 text-[11px] leading-snug text-[#78716C]">{opt.subtitle}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Feature Toggles */}
                <div className="flex flex-col gap-2 border border-[#E5E0D8] bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Live Feature Switches
                  </p>
                  <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs font-medium text-[#111113]">
                    <span>Show Top Promo Code Banner ({draftSettings.promoCode})</span>
                    <input
                      type="checkbox"
                      checked={draftSettings.promoBannerEnabled}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          promoBannerEnabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#111113]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs font-medium text-[#111113]">
                    <span>Enable Custom Orders &amp; Sample Showcase Page</span>
                    <input
                      type="checkbox"
                      checked={draftSettings.customOrdersEnabled}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          customOrdersEnabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#111113]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs font-medium text-[#111113]">
                    <span>Allow Direct Pre-Dispatch Order Cancellation</span>
                    <input
                      type="checkbox"
                      checked={draftSettings.preDispatchCancellationEnabled}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          preDispatchCancellationEnabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#111113]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs font-medium text-[#111113]">
                    <span>Show Cookie Consent Banner (Accept / Decline)</span>
                    <input
                      type="checkbox"
                      checked={draftSettings.cookieConsentEnabled}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          cookieConsentEnabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#111113]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs font-medium text-[#111113]">
                    <span>Require &ldquo;Verify You&rsquo;re Not a Bot&rdquo; Check on Forms</span>
                    <input
                      type="checkbox"
                      checked={draftSettings.botProtectionEnabled}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          botProtectionEnabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#111113]"
                    />
                  </label>
                </div>

                <div>
                  <label htmlFor="set-announcement" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Top Announcement Banner
                  </label>
                  <input
                    id="set-announcement"
                    type="text"
                    value={draftSettings.announcementText}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, announcementText: e.target.value })
                    }
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="set-promo" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Active Promo Code
                    </label>
                    <input
                      id="set-promo"
                      type="text"
                      value={draftSettings.promoCode}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, promoCode: e.target.value.toUpperCase() })
                      }
                      className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm uppercase"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-discount" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Discount %
                    </label>
                    <input
                      id="set-discount"
                      type="number"
                      min="0"
                      max="90"
                      value={draftSettings.promoDiscountPercent}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          promoDiscountPercent: Number(e.target.value),
                        })
                      }
                      className="tabular-nums mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm"
                    />
                  </div>
                </div>

                {/* Social Media URLs & Enable/Disable Controls */}
                <div className="border-t border-[#EFECE6] pt-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                        Footer Social Media Channels ({SOCIAL_PLATFORMS.filter((p) => draftSettings.socialEnabled?.[p.key] !== false).length}/{SOCIAL_PLATFORMS.length} Enabled)
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#78716C]">
                        Toggle each platform on or off and edit its destination link below.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const allOn = Object.fromEntries(
                            SOCIAL_PLATFORMS.map((p) => [p.key, true]),
                          ) as SocialEnabledMap;
                          setDraftSettings({ ...draftSettings, socialEnabled: allOn });
                        }}
                        className="border border-[#D6CFC3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111113] transition-colors hover:border-[#111113]"
                      >
                        Enable All
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const allOff = Object.fromEntries(
                            SOCIAL_PLATFORMS.map((p) => [p.key, false]),
                          ) as SocialEnabledMap;
                          setDraftSettings({ ...draftSettings, socialEnabled: allOff });
                        }}
                        className="border border-[#D6CFC3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#57534E] transition-colors hover:border-[#111113] hover:text-[#111113]"
                      >
                        Disable All
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {SOCIAL_PLATFORMS.map((platform) => {
                      const isEnabled = draftSettings.socialEnabled?.[platform.key] !== false;
                      const currentUrl = draftSettings.socialLinks?.[platform.key] ?? '';
                      return (
                        <div
                          key={platform.key}
                          className={`border p-3 transition-colors ${
                            isEnabled
                              ? 'border-[#D6CFC3] bg-white'
                              : 'border-[#EFECE6] bg-[#FAF8F5] opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <SocialBrandIcon platform={platform.key} />
                              <label
                                htmlFor={`set-social-${platform.key}`}
                                className="text-xs font-semibold text-[#111113]"
                              >
                                {platform.label}
                              </label>
                            </div>
                            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#44403C]">
                              <input
                                type="checkbox"
                                aria-label={`Enable ${platform.label} in footer`}
                                checked={isEnabled}
                                onChange={(e) => {
                                  const nextEnabled: SocialEnabledMap = {
                                    ...(Object.fromEntries(
                                      SOCIAL_PLATFORMS.map((p) => [
                                        p.key,
                                        draftSettings.socialEnabled?.[p.key] !== false,
                                      ]),
                                    ) as SocialEnabledMap),
                                    [platform.key]: e.target.checked,
                                  };
                                  setDraftSettings({
                                    ...draftSettings,
                                    socialEnabled: nextEnabled,
                                  });
                                }}
                                className="h-4 w-4 accent-[#111113]"
                              />
                              <span>{isEnabled ? 'Enabled' : 'Disabled'}</span>
                            </label>
                          </div>
                          <input
                            id={`set-social-${platform.key}`}
                            type="url"
                            value={currentUrl}
                            onChange={(e) => {
                              const nextLinks: SocialLinks = {
                                ...(Object.fromEntries(
                                  SOCIAL_PLATFORMS.map((p) => [
                                    p.key,
                                    draftSettings.socialLinks?.[p.key] ?? '',
                                  ]),
                                ) as SocialLinks),
                                [platform.key]: e.target.value,
                              };
                              setDraftSettings({
                                ...draftSettings,
                                socialLinks: nextLinks,
                              });
                            }}
                            placeholder={platform.placeholder}
                            className="mt-2 min-h-[36px] w-full border border-[#D6CFC3] bg-white px-2.5 text-xs text-[#111113] placeholder-[#78716C] focus:border-[#111113] focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="set-currency" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Store Currency
                  </label>
                  <select
                    id="set-currency"
                    value={draftSettings.currency}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        currency: e.target.value as SiteSettings['currency'],
                      })
                    }
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm"
                  >
                    <option value="GBP">GBP (£)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="set-tagline" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Footer Brand Tagline
                  </label>
                  <textarea
                    id="set-tagline"
                    rows={2}
                    value={draftSettings.brandTagline}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, brandTagline: e.target.value })
                    }
                    className="mt-1.5 w-full border border-[#D6CFC3] bg-white p-3 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="mt-2 min-h-[46px] bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
                >
                  {savingSettings ? 'Saving Settings...' : 'Save All Website Settings'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};

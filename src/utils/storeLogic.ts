import type {
  ActivityEvent,
  BrandLogoVariant,
  BrandNameStyle,
  BrandingSettings,
  CartItem,
  CategoryFilter,
  CurrencyCode,
  CustomPurchaseRequest,
  HeroSlide,
  MediaKind,
  Order,
  Product,
  ReturnRequest,
  SocialEnabledMap,
  SocialLinks,
  SocialPlatformKey,
  SortOption,
} from '../types/store';

export const DEFAULT_BRANDING_SETTINGS: BrandingSettings = {
  logoEnabled: true,
  logoVariant: 'monochrome-auto',
  showLogoInHeader: true,
  showLogoInFooter: true,
  nameStyleEnabled: true,
  nameStyleVariant: 'kbi-inline',
  showNameInHeader: true,
  showNameInFooter: true,
};

const VALID_LOGO_VARIANTS: ReadonlyArray<BrandLogoVariant> = [
  'monochrome-auto',
  'black-on-white',
  'white-on-black',
  'classic-metallic',
];

const VALID_NAME_STYLES: ReadonlyArray<BrandNameStyle> = ['kbi-inline', 'editorial'];

export function normalizeBrandingSettings(
  input?: Partial<BrandingSettings>,
): BrandingSettings {
  const raw = input ?? {};
  const logoVariant = VALID_LOGO_VARIANTS.includes(raw.logoVariant as BrandLogoVariant)
    ? (raw.logoVariant as BrandLogoVariant)
    : DEFAULT_BRANDING_SETTINGS.logoVariant;
  const nameStyleVariant = VALID_NAME_STYLES.includes(raw.nameStyleVariant as BrandNameStyle)
    ? (raw.nameStyleVariant as BrandNameStyle)
    : DEFAULT_BRANDING_SETTINGS.nameStyleVariant;

  return {
    logoEnabled:
      typeof raw.logoEnabled === 'boolean' ? raw.logoEnabled : DEFAULT_BRANDING_SETTINGS.logoEnabled,
    logoVariant,
    showLogoInHeader:
      typeof raw.showLogoInHeader === 'boolean'
        ? raw.showLogoInHeader
        : DEFAULT_BRANDING_SETTINGS.showLogoInHeader,
    showLogoInFooter:
      typeof raw.showLogoInFooter === 'boolean'
        ? raw.showLogoInFooter
        : DEFAULT_BRANDING_SETTINGS.showLogoInFooter,
    nameStyleEnabled:
      typeof raw.nameStyleEnabled === 'boolean'
        ? raw.nameStyleEnabled
        : DEFAULT_BRANDING_SETTINGS.nameStyleEnabled,
    nameStyleVariant,
    showNameInHeader:
      typeof raw.showNameInHeader === 'boolean'
        ? raw.showNameInHeader
        : DEFAULT_BRANDING_SETTINGS.showNameInHeader,
    showNameInFooter:
      typeof raw.showNameInFooter === 'boolean'
        ? raw.showNameInFooter
        : DEFAULT_BRANDING_SETTINGS.showNameInFooter,
  };
}

export interface SocialPlatformMeta {
  key: SocialPlatformKey;
  label: string;
  placeholder: string;
}

export const SOCIAL_PLATFORMS: SocialPlatformMeta[] = [
  { key: 'instagram', label: 'Instagram', placeholder: 'https://www.instagram.com/kbioutlet' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://www.tiktok.com/@kbioutlet' },
  { key: 'facebook', label: 'Facebook', placeholder: 'https://www.facebook.com/kbioutlet' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://www.youtube.com/@kbioutlet' },
  { key: 'x', label: 'X', placeholder: 'https://x.com/kbioutlet' },
  { key: 'pinterest', label: 'Pinterest', placeholder: 'https://www.pinterest.com/kbioutlet' },
  { key: 'snapchat', label: 'Snapchat', placeholder: 'https://www.snapchat.com/add/kbioutlet' },
  { key: 'whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/447700900182' },
  { key: 'threads', label: 'Threads', placeholder: 'https://www.threads.net/@kbioutlet' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://www.linkedin.com/company/kbioutlet' },
  { key: 'telegram', label: 'Telegram', placeholder: 'https://t.me/kbioutlet' },
  { key: 'reddit', label: 'Reddit', placeholder: 'https://www.reddit.com/r/kbioutlet' },
];

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  GBP: '£',
  USD: '$',
  EUR: '€',
};

export function formatPrice(amount: number, currency: CurrencyCode = 'GBP'): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const symbol = CURRENCY_SYMBOLS[currency] ?? '£';
  return `${symbol}${safeAmount.toFixed(2)}`;
}

export function calculateDiscountPercent(price: number, originalPrice?: number): number | null {
  if (!originalPrice || originalPrice <= price || price <= 0) {
    return null;
  }
  const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
  return pct > 0 ? pct : null;
}

export function detectMediaTypeFromUrl(url: string, mimeType?: string): MediaKind {
  if (mimeType && mimeType.toLowerCase().startsWith('video/')) {
    return 'video';
  }
  const cleanUrl = url.split('?')[0].split('#')[0].toLowerCase();
  if (/\.(mp4|webm|mov|m4v|ogg|ogv)$/.test(cleanUrl) || cleanUrl.startsWith('data:video/')) {
    return 'video';
  }
  return 'image';
}

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getVisibleSocialPlatforms(
  socialLinks: Partial<SocialLinks> | undefined,
  socialEnabled?: Partial<SocialEnabledMap>,
): Array<SocialPlatformMeta & { url: string }> {
  if (!socialLinks) return [];
  return SOCIAL_PLATFORMS.flatMap((platform) => {
    const isEnabled = socialEnabled ? socialEnabled[platform.key] !== false : true;
    const url = socialLinks[platform.key]?.trim() ?? '';
    if (!isEnabled || !isSafeHttpUrl(url)) {
      return [];
    }
    return [{ ...platform, url }];
  });
}

export function isProductMatchForCategory(item: Product, category: CategoryFilter): boolean {
  if (category === 'All') return true;
  if (category === 'Offers') {
    const hasDiscount = calculateDiscountPercent(item.price, item.originalPrice) !== null;
    const tagLower = (item.tag ?? '').toLowerCase();
    return (
      hasDiscount ||
      tagLower.includes('off') ||
      tagLower.includes('sale') ||
      tagLower.includes('outlet')
    );
  }
  if (category === 'New Arrivals') {
    const tagLower = (item.tag ?? '').toLowerCase();
    return tagLower.includes('new');
  }
  if (category === 'Best Sellers') {
    const tagLower = (item.tag ?? '').toLowerCase();
    return item.featured || tagLower.includes('best seller') || tagLower.includes('popular') || tagLower.includes('favourite');
  }
  if (category === 'Featured') {
    return item.featured;
  }
  return item.category === category;
}

export function filterProducts(
  products: Product[],
  options: {
    category?: CategoryFilter;
    search?: string;
    sortBy?: SortOption;
    includeDisabled?: boolean;
  },
): Product[] {
  const { category = 'All', search = '', sortBy = 'featured', includeDisabled = false } = options;
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = products.filter((item) => {
    if (!includeDisabled && item.enabled === false) {
      return false;
    }

    if (!isProductMatchForCategory(item, category)) {
      return false;
    }

    if (normalizedSearch) {
      const haystack = `${item.title} ${item.category} ${item.subcategory} ${item.description} ${item.tag ?? ''}`.toLowerCase();
      if (!haystack.includes(normalizedSearch)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  if (sortBy === 'price-asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'newest' || category === 'New Arrivals') {
    sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } else {
    sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.createdAt.localeCompare(a.createdAt));
  }

  return sorted;
}

export interface HomepageShowcases {
  featuredProducts: Product[];
  newArrivalsProducts: Product[];
  popularProducts: Product[];
}

export function selectHomepageShowcases(
  products: Product[],
  maxPerSection = 6,
): HomepageShowcases {
  const active = products.filter((p) => p.enabled !== false);
  const used = new Set<string>();

  const takeUnique = (candidates: Product[], limit: number): Product[] => {
    const picked: Product[] = [];
    for (const item of candidates) {
      if (picked.length >= limit) break;
      if (used.has(item.id)) continue;
      used.add(item.id);
      picked.push(item);
    }
    return picked;
  };

  const featuredCandidates = filterProducts(active, { category: 'Featured', sortBy: 'featured' });
  const featuredProducts = takeUnique(featuredCandidates, Math.min(maxPerSection, 6));

  const newArrivalsCandidates = filterProducts(active, {
    category: 'New Arrivals',
    sortBy: 'newest',
  });
  const newArrivalsProducts = takeUnique(newArrivalsCandidates, Math.min(maxPerSection, 6));

  const popularCandidates = [
    ...filterProducts(active, { category: 'Best Sellers', sortBy: 'featured' }),
    ...filterProducts(active, { category: 'Offers', sortBy: 'featured' }),
    ...filterProducts(active, { category: 'All', sortBy: 'featured' }),
  ];
  const popularProducts = takeUnique(popularCandidates, Math.min(maxPerSection, 6));

  return {
    featuredProducts,
    newArrivalsProducts,
    popularProducts,
  };
}

export function calculateCartTotals(
  items: CartItem[],
  promoCodeInput?: string,
  activePromoCode = 'KBI30',
  promoDiscountPercent = 30,
  assignedDiscountPercent = 0,
): {
  subtotal: number;
  discountAmount: number;
  shipping: number;
  total: number;
  appliedPromo: string | null;
  effectiveDiscountPercent: number;
} {
  const subtotal = items.reduce((sum, item) => sum + item.price * Math.max(1, item.quantity), 0);
  const normalizedInput = (promoCodeInput ?? '').trim().toUpperCase();
  const normalizedActive = activePromoCode.trim().toUpperCase();

  const promoMatch =
    subtotal > 0 && normalizedInput && normalizedActive && normalizedInput === normalizedActive;
  const promoPct = promoMatch ? Math.min(90, Math.max(0, promoDiscountPercent)) : 0;
  const assignedPct = subtotal > 0 ? Math.min(90, Math.max(0, assignedDiscountPercent)) : 0;

  let discountAmount = 0;
  let appliedPromo: string | null = null;
  let effectiveDiscountPercent = 0;

  if (assignedPct > 0 || promoPct > 0) {
    effectiveDiscountPercent = Math.max(assignedPct, promoPct);
    discountAmount = Number(((subtotal * effectiveDiscountPercent) / 100).toFixed(2));
    appliedPromo =
      assignedPct > promoPct ? `PERSONAL DISCOUNT (${assignedPct}%)` : normalizedActive;
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shipping = afterDiscount === 0 || afterDiscount >= 120 ? 0 : 8.5;
  const total = Number((afterDiscount + shipping).toFixed(2));

  return {
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount,
    shipping,
    total,
    appliedPromo,
    effectiveDiscountPercent,
  };
}

export function validateProductInput(input: Partial<Product>): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!input.title || input.title.trim().length < 2) {
    errors.title = 'Product name must be at least 2 characters.';
  }
  if (!input.category || !['Women', 'Men', 'Girls', 'Boys'].includes(input.category)) {
    errors.category = 'Select a valid department (Women, Men, Girls, or Boys).';
  }
  if (typeof input.price !== 'number' || Number.isNaN(input.price) || input.price <= 0) {
    errors.price = 'Enter a valid price greater than 0.';
  }
  if (
    input.originalPrice !== undefined &&
    input.originalPrice !== null &&
    (Number.isNaN(input.originalPrice) || (typeof input.price === 'number' && input.originalPrice <= input.price))
  ) {
    errors.originalPrice = 'Original outlet compare-at price must be higher than current price.';
  }
  if (!input.media || input.media.length === 0) {
    errors.media = 'Attach at least one image or video from your device or by link.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSlideInput(input: Partial<HeroSlide>): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!input.headline || input.headline.trim().length < 2) {
    errors.headline = 'Slide headline is required.';
  }
  if (!input.subtitle || input.subtitle.trim().length < 4) {
    errors.subtitle = 'Slide subtitle is required.';
  }
  if (!input.mediaUrl || input.mediaUrl.trim().length === 0) {
    errors.mediaUrl = 'Provide a slide image or video from your device or by link.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateReturnInput(input: Partial<ReturnRequest>): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  if (!input.orderNumber || input.orderNumber.trim().length < 3) {
    errors.orderNumber = 'Order number is required.';
  }
  if (!input.customerEmail || !input.customerEmail.includes('@')) {
    errors.customerEmail = 'Valid email address is required.';
  }
  if (!input.reason || input.reason.trim().length < 3) {
    errors.reason = 'Please select or enter a return reason.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCustomRequestInput(input: Partial<CustomPurchaseRequest>): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  if (!input.customerName || input.customerName.trim().length < 2) {
    errors.customerName = 'Your name is required.';
  }
  if (!input.customerEmail || !input.customerEmail.includes('@')) {
    errors.customerEmail = 'Valid email address is required.';
  }
  if (!input.itemTitle || input.itemTitle.trim().length < 3) {
    errors.itemTitle = 'Describe the piece or custom item you are requesting.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export const DEFAULT_ADMIN_EMAIL = 'rawmarket360@gmail.com';

export function normalizeAdminEmail(raw?: string): string {
  return (raw ?? '').trim().toLowerCase();
}

export function validateAdminLoginInput(input: { email: string; password: string }): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const email = normalizeAdminEmail(input.email);
  if (!email || !email.includes('@') || !email.includes('.')) {
    errors.email = 'Enter a valid admin email address.';
  }
  if (!input.password || input.password.trim().length < 4) {
    errors.password = 'Enter your admin password.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateAdminCredentialUpdate(input: {
  email?: string;
  newPassword: string;
}): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const trimmedEmail = normalizeAdminEmail(input.email);
  if (input.email !== undefined && trimmedEmail.length > 0) {
    if (!trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      errors.email = 'Enter a valid admin email address.';
    }
  }
  const trimmedPass = input.newPassword.trim();
  if (trimmedPass.length < 4) {
    errors.newPassword = 'New admin password must be at least 4 characters.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface AnalyticsDayBucket {
  dateKey: string;
  label: string;
  purchases: number;
  cancellations: number;
  returns: number;
  customRequests: number;
  cartAdds: number;
  visits: number;
  revenue: number;
}

export function buildStoreAnalyticsSeries(
  events: ActivityEvent[],
  orders: Order[],
  returns: ReturnRequest[],
  customRequests: CustomPurchaseRequest[],
  days = 7,
  now = new Date(),
): AnalyticsDayBucket[] {
  const buckets: AnalyticsDayBucket[] = [];
  const map = new Map<string, AnalyticsDayBucket>();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const bucket: AnalyticsDayBucket = {
      dateKey: key,
      label,
      purchases: 0,
      cancellations: 0,
      returns: 0,
      customRequests: 0,
      cartAdds: 0,
      visits: 0,
      revenue: 0,
    };
    buckets.push(bucket);
    map.set(key, bucket);
  }

  for (const ord of orders) {
    const key = ord.createdAt.slice(0, 10);
    const bucket = map.get(key);
    if (!bucket) continue;
    if (ord.status === 'Cancelled') {
      bucket.cancellations += 1;
    } else {
      bucket.purchases += 1;
      bucket.revenue = Number((bucket.revenue + ord.total).toFixed(2));
    }
  }

  for (const ret of returns) {
    const key = ret.createdAt.slice(0, 10);
    const bucket = map.get(key);
    if (bucket) bucket.returns += 1;
  }

  for (const req of customRequests) {
    const key = req.createdAt.slice(0, 10);
    const bucket = map.get(key);
    if (bucket) bucket.customRequests += 1;
  }

  for (const ev of events) {
    const key = ev.createdAt.slice(0, 10);
    const bucket = map.get(key);
    if (!bucket) continue;
    if (ev.type === 'visit') bucket.visits += 1;
    if (ev.type === 'add_to_cart') bucket.cartAdds += 1;
  }

  return buckets;
}

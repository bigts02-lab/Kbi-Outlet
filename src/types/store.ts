export type ProductCategory = 'Women' | 'Men' | 'Girls' | 'Boys';

export type CategoryFilter =
  | 'All'
  | ProductCategory
  | 'New Arrivals'
  | 'Best Sellers'
  | 'Featured'
  | 'Offers';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';

export type CurrencyCode = 'GBP' | 'USD' | 'EUR';

export type MediaKind = 'image' | 'video';

export interface MediaItem {
  id: string;
  url: string;
  type: MediaKind;
  source: 'device' | 'link' | 'preset';
  name?: string;
}

export interface Product {
  id: string;
  title: string;
  category: ProductCategory;
  subcategory: string;
  price: number;
  originalPrice?: number;
  tag?: string;
  description: string;
  sizes: string[];
  media: MediaItem[];
  featured: boolean;
  inStock: boolean;
  enabled: boolean;
  createdAt: string;
}

export interface CustomProductSample {
  id: string;
  title: string;
  department: ProductCategory;
  fabricNote: string;
  turnaround: string;
  startingPrice?: number;
  media: MediaItem[];
  active: boolean;
  createdAt: string;
}

export type SlideAnimationStyle = 'editorial-lift' | 'cinematic-zoom' | 'split-reveal';

export type SlideLayoutMode = 'full-scrim' | 'obsidian-split';

export interface SlideCtaButton {
  label: string;
  category: CategoryFilter;
}

export interface HeroSlide {
  id: string;
  kicker: string;
  headline: string;
  subtitle: string;
  mediaUrl: string;
  mediaType: MediaKind;
  animationStyle: SlideAnimationStyle;
  layoutMode: SlideLayoutMode;
  ctaButtons: SlideCtaButton[];
  active: boolean;
}

export interface EmailBrandStyle {
  headerBg: string;
  accentColor: string;
  greetingHeading: string;
  footerSignature: string;
  ctaLabel: string;
}

export interface AlertPreferences {
  alertEmail: string;
  onSignIn: boolean;
  onRegister: boolean;
  onSiteVisit: boolean;
  onAddToCart: boolean;
  onPurchase: boolean;
  onCancelledOrder: boolean;
  onReturnRequest: boolean;
  onCustomRequest: boolean;
}

export type SocialPlatformKey =
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'youtube'
  | 'x'
  | 'pinterest'
  | 'snapchat'
  | 'whatsapp'
  | 'threads'
  | 'linkedin'
  | 'telegram'
  | 'reddit';

export type SocialLinks = Record<SocialPlatformKey, string>;

export type SocialEnabledMap = Record<SocialPlatformKey, boolean>;

export type BrandLogoVariant =
  | 'monochrome-auto'
  | 'black-on-white'
  | 'white-on-black'
  | 'classic-metallic';

export type BrandNameStyle = 'kbi-inline' | 'editorial';

export interface BrandingSettings {
  logoEnabled: boolean;
  logoVariant: BrandLogoVariant;
  showLogoInHeader: boolean;
  showLogoInFooter: boolean;
  nameStyleEnabled: boolean;
  nameStyleVariant: BrandNameStyle;
  showNameInHeader: boolean;
  showNameInFooter: boolean;
}

export interface CookieConsentPreferences {
  decided: boolean;
  essential: true;
  preferences: boolean;
  analytics: boolean;
  updatedAt?: string;
}

export interface SiteSettings {
  announcementText: string;
  promoBannerEnabled: boolean;
  promoCode: string;
  promoDiscountPercent: number;
  customOrdersEnabled: boolean;
  preDispatchCancellationEnabled: boolean;
  cookieConsentEnabled: boolean;
  botProtectionEnabled: boolean;
  currency: CurrencyCode;
  brandTagline: string;
  branding: BrandingSettings;
  socialLinks: SocialLinks;
  socialEnabled: SocialEnabledMap;
  emailStyle: EmailBrandStyle;
  alerts: AlertPreferences;
}

export interface CartItem {
  productId: string;
  title: string;
  category: ProductCategory;
  price: number;
  size: string;
  quantity: number;
  mediaUrl: string;
  mediaType: MediaKind;
}

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  cart: CartItem[];
  cartDiscountPercent?: number;
  cartDiscountNote?: string;
  createdAt: string;
  lastSignInAt: string;
}

export interface StoredUserRecord extends RegisteredUser {
  passwordHash: string;
}

export interface OrderItem {
  productId: string;
  title: string;
  size: string;
  quantity: number;
  price: number;
}

export type OrderStatus = 'Confirmed' | 'Preparing Shipment' | 'Dispatched' | 'Cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export type ReturnStatus = 'Requested' | 'Approved' | 'Refunded' | 'Declined';

export interface ReturnRequest {
  id: string;
  returnNumber: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  reason: string;
  details: string;
  status: ReturnStatus;
  adminNote?: string;
  createdAt: string;
}

export type CustomRequestStatus = 'Pending Review' | 'Sourcing' | 'Quoted' | 'Fulfilled' | 'Declined';

export interface CustomPurchaseRequest {
  id: string;
  requestNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  department: ProductCategory;
  itemTitle: string;
  preferredSize: string;
  targetBudget?: number;
  notes: string;
  referenceUrl?: string;
  sampleMedia?: MediaItem[];
  status: CustomRequestStatus;
  adminResponse?: string;
  createdAt: string;
}

export type ContactTopic =
  | 'General Enquiries'
  | 'Product Information'
  | 'Order Support'
  | 'Delivery Questions'
  | 'Returns and Refunds'
  | 'Wholesale and Business Enquiries'
  | 'Order Cancellation'
  | 'Custom Orders'
  | 'Other Questions';

export interface ContactInquiry {
  id: string;
  inquiryNumber: string;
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
  status: 'Open' | 'Resolved';
  staffReply?: string;
  createdAt: string;
}

export type ActivityEventType =
  | 'visit'
  | 'register'
  | 'signin'
  | 'add_to_cart'
  | 'purchase'
  | 'order_cancelled'
  | 'return_request'
  | 'custom_request';

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  actorName: string;
  actorEmail?: string;
  summary: string;
  amount?: number;
  createdAt: string;
}

export type EmailTemplateKind =
  | 'cart_reminder'
  | 'registration_welcome'
  | 'signin_notice'
  | 'order_confirmation'
  | 'order_cancelled'
  | 'return_update'
  | 'custom_request'
  | 'contact_inquiry'
  | 'admin_alert';

export interface EmailLogEntry {
  id: string;
  template: EmailTemplateKind;
  to: string;
  subject: string;
  heading: string;
  bodyText: string;
  items?: Array<{ label: string; meta: string; price?: string }>;
  ctaText?: string;
  deliveryStatus: 'Sent' | 'Branded Preview Logged';
  createdAt: string;
}

export interface AdminAuthRecord {
  email?: string;
  passcodeHash?: string;
}

export interface StoreDatabase {
  products: Product[];
  slides: HeroSlide[];
  customSamples: CustomProductSample[];
  settings: SiteSettings;
  adminAuth: AdminAuthRecord;
  users: StoredUserRecord[];
  orders: Order[];
  returns: ReturnRequest[];
  customRequests: CustomPurchaseRequest[];
  contactInquiries: ContactInquiry[];
  events: ActivityEvent[];
  emailLogs: EmailLogEntry[];
}

export interface PublicStoreSnapshot {
  products: Product[];
  slides: HeroSlide[];
  customSamples: CustomProductSample[];
  settings: Omit<SiteSettings, 'alerts'> & { promoCode: string };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStoreAnalyticsSeries,
  calculateCartTotals,
  calculateDiscountPercent,
  detectMediaTypeFromUrl,
  escapeHtml,
  filterProducts,
  formatPrice,
  getVisibleSocialPlatforms,
  isSafeHttpUrl,
  normalizeAdminEmail,
  normalizeBrandingSettings,
  selectHomepageShowcases,
  validateAdminCredentialUpdate,
  validateAdminLoginInput,
  validateCustomRequestInput,
  validateProductInput,
  validateReturnInput,
  validateSlideInput,
} from './storeLogic';
import {
  KBI_CONSENT_COOKIE,
  parseConsentCookieValue,
  parseCookieHeader,
  resolveConsentDecision,
  serializeConsentCookieValue,
} from './cookieUtils';
import {
  generateBotArithmeticChallenge,
  hashChallengeAnswer,
  verifyChallengeAnswerHash,
} from './botChallenge';
import type { Product } from '../types/store';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    title: 'Belted Cashmere Wool Trench',
    category: 'Women',
    subcategory: 'Outerwear',
    price: 139.99,
    originalPrice: 210,
    tag: 'Outlet -33%',
    description: 'Double-faced wool trench coat.',
    sizes: ['XS', 'S', 'M', 'L'],
    media: [{ id: 'm1', url: '/img1.jpg', type: 'image', source: 'preset' }],
    featured: true,
    inStock: true,
    enabled: true,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'p2',
    title: 'Charcoal Tailored Overcoat',
    category: 'Men',
    subcategory: 'Tailoring',
    price: 159.99,
    tag: 'New In',
    description: 'Structured Italian wool overcoat.',
    sizes: ['S', 'M', 'L', 'XL'],
    media: [{ id: 'm2', url: '/img2.jpg', type: 'image', source: 'preset' }],
    featured: false,
    inStock: false,
    enabled: true,
    createdAt: '2026-12-05T10:00:00.000Z',
  },
  {
    id: 'p3',
    title: 'Disabled Archive Jacket',
    category: 'Girls',
    subcategory: 'Evening',
    price: 49.99,
    originalPrice: 70,
    tag: 'Limited Run',
    description: 'Velvet cropped blazer.',
    sizes: ['6Y', '8Y', '10Y'],
    media: [{ id: 'm3', url: '/clip.mp4', type: 'video', source: 'device' }],
    featured: true,
    inStock: true,
    enabled: false,
    createdAt: '2026-12-03T10:00:00.000Z',
  },
];

test('formatPrice formats currency symbols and decimals', () => {
  assert.equal(formatPrice(139.99, 'GBP'), '£139.99');
  assert.equal(formatPrice(85, 'USD'), '$85.00');
  assert.equal(formatPrice(-10, 'EUR'), '€0.00');
});

test('calculateDiscountPercent returns rounded discount only when originalPrice exceeds price', () => {
  assert.equal(calculateDiscountPercent(140, 200), 30);
  assert.equal(calculateDiscountPercent(100, 100), null);
  assert.equal(calculateDiscountPercent(100, undefined), null);
});

test('detectMediaTypeFromUrl recognizes video extensions, mime types, and data URLs', () => {
  assert.equal(detectMediaTypeFromUrl('https://example.com/runway.mp4?v=1'), 'video');
  assert.equal(detectMediaTypeFromUrl('/uploads/clip.webm'), 'video');
  assert.equal(detectMediaTypeFromUrl('/uploads/blob', 'video/quicktime'), 'video');
  assert.equal(detectMediaTypeFromUrl('/assets/coat.jpg'), 'image');
});

test('isSafeHttpUrl rejects javascript and data URLs while accepting https URLs', () => {
  assert.equal(isSafeHttpUrl('https://instagram.com/kbioutlet'), true);
  assert.equal(isSafeHttpUrl('http://tiktok.com/@kbioutlet'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl(''), false);
});

test('filterProducts hides disabled products on storefront while keeping sold-out products', () => {
  const storefront = filterProducts(sampleProducts, {});
  assert.equal(storefront.length, 2);
  assert.equal(storefront.some((p) => p.id === 'p2' && !p.inStock), true);
  assert.equal(storefront.some((p) => p.id === 'p3'), false);

  const newArrivals = filterProducts(sampleProducts, { category: 'New Arrivals' });
  assert.equal(newArrivals.length, 1);
  assert.equal(newArrivals[0].id, 'p2');

  const featured = filterProducts(sampleProducts, { category: 'Featured' });
  assert.equal(featured.length, 1);
  assert.equal(featured[0].id, 'p1');

  const adminAll = filterProducts(sampleProducts, { includeDisabled: true });
  assert.equal(adminAll.length, 3);
});

test('calculateCartTotals computes subtotal, promo discount, assigned client discount, and shipping', () => {
  const promoResult = calculateCartTotals(
    [
      {
        productId: 'p1',
        title: 'Trench',
        category: 'Women',
        price: 100,
        size: 'M',
        quantity: 1,
        mediaUrl: '/img1.jpg',
        mediaType: 'image',
      },
    ],
    'kbi30',
    'KBI30',
    30,
  );
  assert.equal(promoResult.subtotal, 100);
  assert.equal(promoResult.discountAmount, 30);
  assert.equal(promoResult.shipping, 8.5);
  assert.equal(promoResult.total, 78.5);
  assert.equal(promoResult.appliedPromo, 'KBI30');

  const assignedResult = calculateCartTotals(
    [
      {
        productId: 'p1',
        title: 'Trench',
        category: 'Women',
        price: 200,
        size: 'M',
        quantity: 1,
        mediaUrl: '/img1.jpg',
        mediaType: 'image',
      },
    ],
    '',
    'KBI30',
    30,
    25,
  );
  assert.equal(assignedResult.discountAmount, 50);
  assert.equal(assignedResult.shipping, 0);
  assert.equal(assignedResult.total, 150);
  assert.equal(assignedResult.effectiveDiscountPercent, 25);
});

test('validation helpers and escapeHtml enforce required fields and sanitize HTML', () => {
  assert.equal(validateProductInput({ title: '', price: 0, media: [] }).valid, false);
  assert.equal(validateSlideInput({ headline: '', subtitle: 'Hi', mediaUrl: '' }).valid, false);
  assert.equal(validateReturnInput({ orderNumber: '', customerEmail: 'bad', reason: '' }).valid, false);
  assert.equal(validateCustomRequestInput({ customerName: 'A', customerEmail: 'a@b.com', itemTitle: 'Coat' }).valid, false);
  assert.equal(escapeHtml('<script>"alert"</script>'), '&lt;script&gt;&quot;alert&quot;&lt;/script&gt;');
});

test('buildStoreAnalyticsSeries aggregates purchases, cancellations, returns, custom requests, visits, and cart adds', () => {
  const now = new Date('2026-12-10T12:00:00.000Z');
  const series = buildStoreAnalyticsSeries(
    [
      { id: 'e1', type: 'visit', actorName: 'Guest', summary: 'Visited', createdAt: '2026-12-10T09:00:00.000Z' },
      { id: 'e2', type: 'add_to_cart', actorName: 'Guest', summary: 'Added Trench', createdAt: '2026-12-10T10:00:00.000Z' },
    ],
    [
      {
        id: 'o1',
        orderNumber: 'KBI-1001',
        customerName: 'Sam',
        customerEmail: 'sam@example.com',
        customerPhone: '123',
        shippingAddress: 'London',
        items: [],
        subtotal: 120,
        discount: 0,
        shipping: 0,
        total: 120,
        status: 'Confirmed',
        createdAt: '2026-12-10T11:00:00.000Z',
      },
      {
        id: 'o2',
        orderNumber: 'KBI-1002',
        customerName: 'Lee',
        customerEmail: 'lee@example.com',
        customerPhone: '123',
        shippingAddress: 'London',
        items: [],
        subtotal: 80,
        discount: 0,
        shipping: 8.5,
        total: 88.5,
        status: 'Cancelled',
        createdAt: '2026-12-09T11:00:00.000Z',
      },
    ],
    [
      {
        id: 'r1',
        returnNumber: 'RET-101',
        orderNumber: 'KBI-1001',
        customerName: 'Sam',
        customerEmail: 'sam@example.com',
        reason: 'Size exchange',
        details: 'Need L',
        status: 'Requested',
        createdAt: '2026-12-10T11:30:00.000Z',
      },
    ],
    [
      {
        id: 'c1',
        requestNumber: 'REQ-201',
        customerName: 'Maya',
        customerEmail: 'maya@example.com',
        department: 'Women',
        itemTitle: 'Silk Blazer',
        preferredSize: 'M',
        notes: 'Ivory',
        status: 'Pending Review',
        createdAt: '2026-12-10T11:45:00.000Z',
      },
    ],
    7,
    now,
  );

  assert.equal(series.length, 7);
  const dec10 = series[6];
  const dec09 = series[5];
  assert.equal(dec10.visits, 1);
  assert.equal(dec10.cartAdds, 1);
  assert.equal(dec10.purchases, 1);
  assert.equal(dec10.revenue, 120);
  assert.equal(dec10.returns, 1);
  assert.equal(dec10.customRequests, 1);
  assert.equal(dec09.cancellations, 1);
});

test('selectHomepageShowcases distributes unique non-overlapping products per section and ignores disabled products', () => {
  const catalog: Product[] = Array.from({ length: 12 }, (_, idx) => ({
    id: `item-${idx + 1}`,
    title: `Piece ${idx + 1}`,
    category: (['Women', 'Men', 'Girls', 'Boys'] as const)[idx % 4],
    subcategory: 'Essentials',
    price: 55 + idx * 5,
    originalPrice: 90 + idx * 5,
    tag: idx < 4 ? 'Featured' : idx < 8 ? 'New Arrivals' : idx % 2 === 0 ? 'Best Seller' : 'Sale',
    description: 'Studio garment.',
    sizes: ['S', 'M', 'L'],
    media: [{ id: `m-${idx}`, url: `/img-${idx}.jpg`, type: 'image', source: 'preset' }],
    featured: idx < 4,
    inStock: true,
    enabled: idx !== 11,
    createdAt: `2026-12-${String(idx + 1).padStart(2, '0')}T12:00:00.000Z`,
  }));

  const showcases = selectHomepageShowcases(catalog, 4);
  assert.equal(showcases.featuredProducts.length, 4);
  assert.equal(showcases.newArrivalsProducts.length, 4);
  assert.equal(showcases.popularProducts.length, 3);

  const allShownIds = [
    ...showcases.featuredProducts,
    ...showcases.newArrivalsProducts,
    ...showcases.popularProducts,
  ].map((p) => p.id);

  assert.equal(new Set(allShownIds).size, allShownIds.length);
  assert.equal(allShownIds.includes('item-12'), false);
});

test('getVisibleSocialPlatforms respects per-platform enable flags and safe URLs', () => {
  const result = getVisibleSocialPlatforms(
    {
      instagram: 'https://www.instagram.com/kbioutlet',
      tiktok: 'https://www.tiktok.com/@kbioutlet',
      youtube: 'javascript:alert(1)',
      whatsapp: 'https://wa.me/447700900182',
      x: '',
    },
    {
      instagram: true,
      tiktok: false,
      youtube: true,
      whatsapp: true,
    },
  );
  assert.deepEqual(
    result.map((r) => r.key),
    ['instagram', 'whatsapp'],
  );
});

test('normalizeBrandingSettings fills defaults and validates logo/name variants and placement toggles', () => {
  const defaults = normalizeBrandingSettings(undefined);
  assert.equal(defaults.logoVariant, 'monochrome-auto');
  assert.equal(defaults.nameStyleVariant, 'kbi-inline');
  assert.equal(defaults.showLogoInHeader, true);
  assert.equal(defaults.showNameInFooter, true);

  const custom = normalizeBrandingSettings({
    logoVariant: 'classic-metallic',
    nameStyleVariant: 'editorial',
    showLogoInHeader: false,
    showNameInFooter: false,
    nameStyleEnabled: false,
  });
  assert.equal(custom.logoVariant, 'classic-metallic');
  assert.equal(custom.nameStyleVariant, 'editorial');
  assert.equal(custom.showLogoInHeader, false);
  assert.equal(custom.showLogoInFooter, true);
  assert.equal(custom.nameStyleEnabled, false);
  assert.equal(custom.showNameInFooter, false);
});

test('admin credential helpers normalize email and validate login and password rotation without old password', () => {
  assert.equal(normalizeAdminEmail('  Rawmarket360@gmail.com '), 'rawmarket360@gmail.com');

  const validLogin = validateAdminLoginInput({
    email: 'Rawmarket360@gmail.com',
    password: '123456',
  });
  assert.equal(validLogin.valid, true);

  const invalidLogin = validateAdminLoginInput({
    email: 'not-an-email',
    password: '',
  });
  assert.equal(invalidLogin.valid, false);
  assert.ok(invalidLogin.errors.email);
  assert.ok(invalidLogin.errors.password);

  const validUpdate = validateAdminCredentialUpdate({
    email: 'Rawmarket360@gmail.com',
    newPassword: 'newpassword99',
  });
  assert.equal(validUpdate.valid, true);

  const shortUpdate = validateAdminCredentialUpdate({
    email: 'Rawmarket360@gmail.com',
    newPassword: '12',
  });
  assert.equal(shortUpdate.valid, false);
  assert.ok(shortUpdate.errors.newPassword);
});

test('cookieUtils parses Cookie headers, serializes consent, and enforces decline vs accept decisions', () => {
  const serialized = serializeConsentCookieValue({
    preferences: false,
    analytics: true,
    updatedAt: '2026-12-13T00:00:00.000Z',
  });
  const header = `${KBI_CONSENT_COOKIE}=${encodeURIComponent(serialized)}; kbi_visitor_id=v_123`;
  const parsedMap = parseCookieHeader(header);
  assert.equal(parsedMap.kbi_visitor_id, 'v_123');

  const consent = parseConsentCookieValue(parsedMap[KBI_CONSENT_COOKIE]);
  assert.ok(consent);
  assert.equal(consent.decided, true);
  assert.equal(consent.essential, true);
  assert.equal(consent.preferences, false);
  assert.equal(consent.analytics, true);
  assert.equal(parseConsentCookieValue('not-json'), null);

  const declined = resolveConsentDecision({ action: 'decline_optional', preferences: true, analytics: true });
  assert.equal(declined.essential, true);
  assert.equal(declined.preferences, false);
  assert.equal(declined.analytics, false);

  const accepted = resolveConsentDecision({ action: 'accept_all', preferences: false, analytics: false });
  assert.equal(accepted.preferences, true);
  assert.equal(accepted.analytics, true);
});

test('botChallenge generates valid arithmetic SVG challenges and verifies HMAC-hashed answers', () => {
  const challenge = generateBotArithmeticChallenge();
  assert.ok(challenge.challengeId.length >= 16);
  assert.ok(challenge.svgDataUri.startsWith('data:image/svg+xml;base64,'));
  const svgXml = Buffer.from(challenge.svgDataUri.split(',')[1] || '', 'base64').toString('utf-8');
  assert.ok(svgXml.includes('<svg'));

  const secret = 'test-session-secret';
  const expectedHash = hashChallengeAnswer(challenge.answer, challenge.challengeId, secret);
  assert.equal(verifyChallengeAnswerHash(` ${challenge.answer} `, challenge.challengeId, expectedHash, secret), true);
  assert.equal(verifyChallengeAnswerHash('9999', challenge.challengeId, expectedHash, secret), false);
});

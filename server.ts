import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createInitialStore } from './src/data/seedStore.ts';
import type {
  ActivityEvent,
  ActivityEventType,
  AlertPreferences,
  CartItem,
  ContactInquiry,
  ContactTopic,
  CustomProductSample,
  CustomPurchaseRequest,
  EmailBrandStyle,
  EmailLogEntry,
  EmailTemplateKind,
  HeroSlide,
  MediaItem,
  Order,
  Product,
  RegisteredUser,
  ReturnRequest,
  SiteSettings,
  SocialEnabledMap,
  SocialLinks,
  StoreDatabase,
  StoredUserRecord,
} from './src/types/store.ts';
import {
  DEFAULT_ADMIN_EMAIL,
  SOCIAL_PLATFORMS,
  escapeHtml,
  formatPrice,
  isSafeHttpUrl,
  normalizeAdminEmail,
  normalizeBrandingSettings,
  validateAdminCredentialUpdate,
} from './src/utils/storeLogic.ts';
import {
  KBI_ANALYTICS_SID_COOKIE,
  KBI_CONSENT_COOKIE,
  KBI_ESSENTIAL_CHECK_COOKIE,
  KBI_ESSENTIAL_SESSION_COOKIE,
  KBI_PREF_CURRENCY_COOKIE,
  KBI_PREF_LAST_SEEN_COOKIE,
  KBI_VISITOR_COOKIE,
  parseConsentCookieValue,
  parseCookieHeader,
  resolveConsentDecision,
  serializeConsentCookieValue,
} from './src/utils/cookieUtils.ts';
import {
  generateBotArithmeticChallenge,
  hashChallengeAnswer,
  verifyChallengeAnswerHash,
} from './src/utils/botChallenge.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'kbi-store.json');
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

// In-memory HMAC signing secret fallback if SESSION_SECRET is not provided in env
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  role: 'admin' | 'user' | 'human';
  sub: string;
  jti?: string;
  exp: number;
}

interface BotChallengeTokenPayload {
  id: string;
  answerHash: string;
  iat: number;
  exp: number;
}

const usedBotChallengeIds = new Map<string, number>();
const usedHumanTokenIds = new Map<string, number>();

function pruneReplayMap(map: Map<string, number>): void {
  const now = Date.now();
  if (map.size < 500) return;
  for (const [k, exp] of map.entries()) {
    if (exp < now) map.delete(k);
  }
}

function signBotChallengeToken(payload: BotChallengeTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`bot:${encoded}`).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyBotChallengeToken(token: string): BotChallengeTokenPayload | null {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(`bot:${encoded}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as BotChallengeTokenPayload;
    if (!parsed?.id || !parsed?.answerHash || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function buildCookieOpts(
  req: express.Request,
  maxAgeMs: number,
  httpOnly = false,
): express.CookieOptions {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  return {
    httpOnly,
    path: '/',
    maxAge: maxAgeMs,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
  };
}

function clearStoreCookie(req: express.Request, res: express.Response, name: string, httpOnly = false): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(name, {
    httpOnly,
    path: '/',
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
  });
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlMs = 1000 * 60 * 60 * 24 * 7): string {
  const full: TokenPayload = { ...payload, exp: Date.now() + ttlMs };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyHashedSecret(plain: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(plain, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

function timingSafeMatchString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function readStore(): StoreDatabase {
  ensureDirs();
  const seed = createInitialStore();
  if (!fs.existsSync(STORE_FILE)) {
    fs.writeFileSync(STORE_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase> & {
      settings?: Partial<SiteSettings> & { adminPasscode?: string };
    };

    const rawSettings: Partial<SiteSettings> & { adminPasscode?: string } = parsed.settings ?? {};
    // Strip any legacy plaintext adminPasscode field from disk settings
    const { adminPasscode: _legacyPasscode, ...restSettings } = rawSettings;

    const mergedSettings: SiteSettings = {
      ...seed.settings,
      ...restSettings,
      promoBannerEnabled:
        typeof restSettings.promoBannerEnabled === 'boolean'
          ? restSettings.promoBannerEnabled
          : seed.settings.promoBannerEnabled,
      customOrdersEnabled:
        typeof restSettings.customOrdersEnabled === 'boolean'
          ? restSettings.customOrdersEnabled
          : seed.settings.customOrdersEnabled,
      preDispatchCancellationEnabled:
        typeof restSettings.preDispatchCancellationEnabled === 'boolean'
          ? restSettings.preDispatchCancellationEnabled
          : seed.settings.preDispatchCancellationEnabled,
      cookieConsentEnabled:
        typeof restSettings.cookieConsentEnabled === 'boolean'
          ? restSettings.cookieConsentEnabled
          : seed.settings.cookieConsentEnabled,
      botProtectionEnabled:
        typeof restSettings.botProtectionEnabled === 'boolean'
          ? restSettings.botProtectionEnabled
          : seed.settings.botProtectionEnabled,
      branding: normalizeBrandingSettings(rawSettings.branding),
      socialLinks: {
        ...seed.settings.socialLinks,
        ...(rawSettings.socialLinks ?? {}),
      },
      socialEnabled: {
        ...seed.settings.socialEnabled,
        ...(rawSettings.socialEnabled ?? {}),
      },
      emailStyle: {
        ...seed.settings.emailStyle,
        ...(rawSettings.emailStyle ?? {}),
      },
      alerts: {
        ...seed.settings.alerts,
        ...(rawSettings.alerts ?? {}),
      },
    };

    const migratedProducts: Product[] = Array.isArray(parsed.products)
      ? parsed.products.map((p) => ({
          ...p,
          enabled: typeof p.enabled === 'boolean' ? p.enabled : true,
          inStock: typeof p.inStock === 'boolean' ? p.inStock : true,
        }))
      : seed.products;

    const db: StoreDatabase = {
      products: migratedProducts,
      slides: Array.isArray(parsed.slides) ? parsed.slides : seed.slides,
      customSamples: Array.isArray(parsed.customSamples) ? parsed.customSamples : seed.customSamples,
      settings: mergedSettings,
      adminAuth: {
        email: normalizeAdminEmail(parsed.adminAuth?.email) || seed.adminAuth.email || DEFAULT_ADMIN_EMAIL,
        passcodeHash: parsed.adminAuth?.passcodeHash || seed.adminAuth.passcodeHash,
      },
      users: Array.isArray(parsed.users) ? parsed.users : seed.users,
      orders: Array.isArray(parsed.orders) ? parsed.orders : seed.orders,
      returns: Array.isArray(parsed.returns) ? parsed.returns : seed.returns,
      customRequests: Array.isArray(parsed.customRequests) ? parsed.customRequests : seed.customRequests,
      contactInquiries: Array.isArray(parsed.contactInquiries) ? parsed.contactInquiries : seed.contactInquiries,
      events: Array.isArray(parsed.events) ? parsed.events : seed.events,
      emailLogs: Array.isArray(parsed.emailLogs) ? parsed.emailLogs : seed.emailLogs,
    };

    return db;
  } catch {
    fs.writeFileSync(STORE_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function writeStore(store: StoreDatabase): void {
  ensureDirs();
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function sanitizeUser(u: StoredUserRecord): RegisteredUser {
  const { passwordHash: _pw, ...safe } = u;
  return safe;
}

function buildBrandedEmailHtml(entry: Omit<EmailLogEntry, 'id' | 'deliveryStatus' | 'createdAt'>, style: EmailBrandStyle): string {
  const safeHeaderBg = /^#[0-9a-fA-F]{3,8}$/.test(style.headerBg) ? style.headerBg : '#0A0A0C';
  const safeAccent = /^#[0-9a-fA-F]{3,8}$/.test(style.accentColor) ? style.accentColor : '#D4B475';
  const rows = (entry.items ?? [])
    .map(
      (it) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #ece8e0;font-size:14px;color:#111113;"><strong>${escapeHtml(
          it.label,
        )}</strong><br/><span style="color:#78716C;font-size:12px;">${escapeHtml(
          it.meta,
        )}</span></td><td style="padding:10px 0;border-bottom:1px solid #ece8e0;text-align:right;font-size:14px;font-weight:600;color:#111113;">${escapeHtml(
          it.price ?? '',
        )}</td></tr>`,
    )
    .join('');

  return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#F8F7F4;font-family:'Helvetica Neue',Arial,sans-serif;color:#111113;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E0D8;">
    <div style="background:${safeHeaderBg};padding:24px 28px;border-bottom:2px solid ${safeAccent};">
      <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${safeAccent};font-weight:700;">KBI OUTLET</div>
      <div style="font-size:20px;color:#F8F7F4;margin-top:4px;font-weight:600;">${escapeHtml(style.greetingHeading)}</div>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 12px 0;font-size:22px;color:#111113;">${escapeHtml(entry.heading)}</h1>
      <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#44403C;">${escapeHtml(entry.bodyText)}</p>
      ${rows ? `<table style="width:100%;border-collapse:collapse;margin-bottom:20px;">${rows}</table>` : ''}
      ${
        entry.ctaText
          ? `<div style="margin:24px 0;"><span style="display:inline-block;background:${safeHeaderBg};color:#F8F7F4;padding:12px 24px;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">${escapeHtml(
              entry.ctaText,
            )}</span></div>`
          : ''
      }
      <p style="margin:24px 0 0 0;padding-top:16px;border-top:1px solid #EFECE6;font-size:12px;color:#78716C;">${escapeHtml(
        style.footerSignature,
      )}</p>
    </div>
  </div>
</body>
</html>`;
}

async function dispatchBrandedEmail(
  store: StoreDatabase,
  payload: {
    template: EmailTemplateKind;
    to: string;
    subject: string;
    heading: string;
    bodyText: string;
    items?: Array<{ label: string; meta: string; price?: string }>;
    ctaText?: string;
  },
): Promise<EmailLogEntry> {
  let deliveryStatus: EmailLogEntry['deliveryStatus'] = 'Branded Preview Logged';
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey && payload.to.includes('@')) {
    try {
      const html = buildBrandedEmailHtml(payload, store.settings.emailStyle);
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || 'KBI OUTLET <onboarding@resend.dev>',
          to: [payload.to],
          subject: payload.subject,
          html,
        }),
      });
      if (res.ok) {
        deliveryStatus = 'Sent';
      }
    } catch {
      // Fall back cleanly to logged branded preview
    }
  }

  const entry: EmailLogEntry = {
    id: `em-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...payload,
    deliveryStatus,
    createdAt: new Date().toISOString(),
  };

  store.emailLogs.unshift(entry);
  if (store.emailLogs.length > 120) {
    store.emailLogs = store.emailLogs.slice(0, 120);
  }
  return entry;
}

const ALERT_FLAG_BY_EVENT: Record<ActivityEventType, keyof AlertPreferences> = {
  visit: 'onSiteVisit',
  register: 'onRegister',
  signin: 'onSignIn',
  add_to_cart: 'onAddToCart',
  purchase: 'onPurchase',
  order_cancelled: 'onCancelledOrder',
  return_request: 'onReturnRequest',
  custom_request: 'onCustomRequest',
};

async function logActivityAndAlert(
  store: StoreDatabase,
  eventInput: Omit<ActivityEvent, 'id' | 'createdAt'>,
  emailItems?: Array<{ label: string; meta: string; price?: string }>,
): Promise<void> {
  const event: ActivityEvent = {
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...eventInput,
    createdAt: new Date().toISOString(),
  };
  store.events.unshift(event);
  if (store.events.length > 300) {
    store.events = store.events.slice(0, 300);
  }

  const alerts = store.settings.alerts;
  const flagKey = ALERT_FLAG_BY_EVENT[event.type];
  if (alerts.alertEmail && alerts.alertEmail.includes('@') && alerts[flagKey]) {
    await dispatchBrandedEmail(store, {
      template: 'admin_alert',
      to: alerts.alertEmail,
      subject: `KBI OUTLET Alert · ${event.summary}`,
      heading: `Store Activity Alert: ${event.type.replace(/_/g, ' ').toUpperCase()}`,
      bodyText: `${event.summary}${event.actorName ? ` · Actor: ${event.actorName}` : ''}${
        event.actorEmail ? ` (${event.actorEmail})` : ''
      }.`,
      items:
        emailItems && emailItems.length > 0
          ? emailItems
          : typeof event.amount === 'number'
            ? [
                {
                  label: event.summary,
                  meta: new Date(event.createdAt).toLocaleString('en-GB'),
                  price: formatPrice(event.amount, store.settings.currency),
                },
              ]
            : undefined,
      ctaText: 'Open Studio Monitor',
    });
  }
}

function sanitizeFileName(rawName: string): string {
  const base = path.basename(rawName || 'media');
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.slice(0, 80) || 'media.bin';
}

function inferExtensionFromMime(mimeType: string): string {
  const map: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/avif': '.avif',
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/quicktime': '.mov',
    'video/ogg': '.ogv',
  };
  return map[mimeType.toLowerCase()] ?? '';
}

function extractBearer(req: express.Request): TokenPayload | null {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const payload = extractBearer(req);
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

function requireUser(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const payload = extractBearer(req);
  if (!payload || payload.role !== 'user') {
    res.status(401).json({ error: 'Customer sign-in required.' });
    return;
  }
  (req as express.Request & { authUserId?: string }).authUserId = payload.sub;
  next();
}

async function startServer(): Promise<void> {
  ensureDirs();
  readStore();

  const app = express();
  app.set('trust proxy', 1);
  const port = Number(process.env.PORT) || 3000;

  app.use('/uploads', express.static(UPLOADS_DIR));

  // Binary device photo/video upload (Admin only)
  app.post(
    '/api/upload',
    requireAdmin,
    express.raw({
      type: ['image/*', 'video/*', 'application/octet-stream'],
      limit: '60mb',
    }),
    (req, res) => {
      try {
        const buffer = req.body as Buffer;
        if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
          res.status(400).json({ error: 'No media file received.' });
          return;
        }
        const rawHeaderName = String(req.headers['x-file-name'] ?? 'upload');
        let decodedName = rawHeaderName;
        try {
          decodedName = decodeURIComponent(rawHeaderName);
        } catch {
          decodedName = rawHeaderName;
        }
        const contentType = String(req.headers['content-type'] ?? 'application/octet-stream');
        let safeName = sanitizeFileName(decodedName);
        if (!path.extname(safeName)) {
          safeName += inferExtensionFromMime(contentType);
        }
        const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;
        const destPath = path.resolve(UPLOADS_DIR, uniqueName);
        if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid upload path.' });
          return;
        }
        fs.writeFileSync(destPath, buffer);

        const isVideo =
          contentType.toLowerCase().startsWith('video/') ||
          /\.(mp4|webm|mov|m4v|ogv)$/i.test(safeName);

        res.json({
          url: `/uploads/${uniqueName}`,
          type: isVideo ? 'video' : 'image',
          name: decodedName,
          size: buffer.length,
        });
      } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ error: 'Failed to save uploaded media.' });
      }
    },
  );

  // Public custom order sample photo/video upload (strict image/* or video/*, max 25MB)
  app.post(
    '/api/public/upload-sample',
    express.raw({
      type: ['image/*', 'video/*'],
      limit: '25mb',
    }),
    (req, res) => {
      try {
        const buffer = req.body as Buffer;
        if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
          res.status(400).json({ error: 'No sample file received.' });
          return;
        }
        const rawHeaderName = String(req.headers['x-file-name'] ?? 'sample');
        let decodedName = rawHeaderName;
        try {
          decodedName = decodeURIComponent(rawHeaderName);
        } catch {
          decodedName = rawHeaderName;
        }
        const contentType = String(req.headers['content-type'] ?? 'application/octet-stream');
        if (!contentType.toLowerCase().startsWith('image/') && !contentType.toLowerCase().startsWith('video/')) {
          res.status(400).json({ error: 'Only image or video sample files are allowed.' });
          return;
        }
        let safeName = sanitizeFileName(decodedName);
        if (!path.extname(safeName)) {
          safeName += inferExtensionFromMime(contentType);
        }
        const uniqueName = `sample-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;
        const destPath = path.resolve(UPLOADS_DIR, uniqueName);
        if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid upload path.' });
          return;
        }
        fs.writeFileSync(destPath, buffer);

        const isVideo =
          contentType.toLowerCase().startsWith('video/') ||
          /\.(mp4|webm|mov|m4v|ogv)$/i.test(safeName);

        res.json({
          url: `/uploads/${uniqueName}`,
          type: isVideo ? 'video' : 'image',
          name: decodedName,
          size: buffer.length,
        });
      } catch (err) {
        console.error('Public sample upload error:', err);
        res.status(500).json({ error: 'Failed to upload custom sample.' });
      }
    },
  );

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Real HTTP Cookie Consent & Cookie Collection Endpoints
  app.get('/api/cookies/consent', (req, res) => {
    const cookies = parseCookieHeader(req.headers.cookie);
    const parsed = parseConsentCookieValue(cookies[KBI_CONSENT_COOKIE]);
    res.json({
      decided: Boolean(parsed),
      consent: parsed ?? {
        decided: false,
        essential: true,
        preferences: false,
        analytics: false,
      },
      activeCookies: Object.keys(cookies),
    });
  });

  app.post('/api/cookies/consent', (req, res) => {
    const store = readStore();
    const cookies = parseCookieHeader(req.headers.cookie);
    const action = req.body?.action as 'accept_all' | 'decline_optional' | 'custom' | undefined;
    const decision = resolveConsentDecision({
      action,
      preferences: Boolean(req.body?.preferences),
      analytics: Boolean(req.body?.analytics),
    });

    const sixMonthsMs = 1000 * 60 * 60 * 24 * 180;
    const serialized = serializeConsentCookieValue(decision);

    // Essential cookies: consent preference + security continuity marker
    res.cookie(KBI_CONSENT_COOKIE, serialized, buildCookieOpts(req, sixMonthsMs, false));
    res.cookie(KBI_ESSENTIAL_CHECK_COOKIE, '1', buildCookieOpts(req, sixMonthsMs, true));

    const activeCookies: string[] = [KBI_CONSENT_COOKIE, KBI_ESSENTIAL_CHECK_COOKIE];
    if (cookies[KBI_ESSENTIAL_SESSION_COOKIE]) {
      activeCookies.push(KBI_ESSENTIAL_SESSION_COOKIE);
    }

    if (decision.preferences) {
      res.cookie(KBI_PREF_CURRENCY_COOKIE, store.settings.currency, buildCookieOpts(req, sixMonthsMs, false));
      res.cookie(
        KBI_PREF_LAST_SEEN_COOKIE,
        new Date().toISOString().slice(0, 10),
        buildCookieOpts(req, sixMonthsMs, false),
      );
      activeCookies.push(KBI_PREF_CURRENCY_COOKIE, KBI_PREF_LAST_SEEN_COOKIE);
    } else {
      clearStoreCookie(req, res, KBI_PREF_CURRENCY_COOKIE, false);
      clearStoreCookie(req, res, KBI_PREF_LAST_SEEN_COOKIE, false);
    }

    if (decision.analytics) {
      const visitorId = cookies[KBI_VISITOR_COOKIE] || `kbi_v_${crypto.randomUUID().slice(0, 12)}`;
      const sessionId = cookies[KBI_ANALYTICS_SID_COOKIE] || `kbi_s_${crypto.randomUUID().slice(0, 10)}`;
      res.cookie(KBI_VISITOR_COOKIE, visitorId, buildCookieOpts(req, sixMonthsMs, false));
      res.cookie(KBI_ANALYTICS_SID_COOKIE, sessionId, buildCookieOpts(req, 1000 * 60 * 30, false));
      activeCookies.push(KBI_VISITOR_COOKIE, KBI_ANALYTICS_SID_COOKIE);
    } else {
      clearStoreCookie(req, res, KBI_VISITOR_COOKIE, false);
      clearStoreCookie(req, res, KBI_ANALYTICS_SID_COOKIE, false);
    }

    res.json({
      decided: true,
      consent: decision,
      activeCookies,
    });
  });

  // Real Server-Signed Human ("Verify you're not a bot") Challenge & Verification
  app.get('/api/security/challenge', (_req, res) => {
    pruneReplayMap(usedBotChallengeIds);
    const challenge = generateBotArithmeticChallenge();
    const now = Date.now();
    const challengeToken = signBotChallengeToken({
      id: challenge.challengeId,
      answerHash: hashChallengeAnswer(challenge.answer, challenge.challengeId, SESSION_SECRET),
      iat: now,
      exp: now + 1000 * 60 * 10,
    });
    res.json({
      challengeToken,
      svgDataUri: challenge.svgDataUri,
      promptLabel: 'Solve the security question shown in the image',
    });
  });

  app.post('/api/security/verify', (req, res) => {
    pruneReplayMap(usedBotChallengeIds);
    const honeypot = String(req.body?.honeypot ?? '').trim();
    if (honeypot.length > 0) {
      res.status(400).json({ error: 'Verification failed. Please reload and try again.' });
      return;
    }

    const challengeToken = String(req.body?.challengeToken ?? '');
    const answer = String(req.body?.answer ?? '').trim();
    const payload = verifyBotChallengeToken(challengeToken);
    if (!payload) {
      res.status(400).json({ error: 'Security challenge expired. Please request a new check.' });
      return;
    }
    if (usedBotChallengeIds.has(payload.id)) {
      res.status(400).json({ error: 'Security challenge already used. Please request a new check.' });
      return;
    }
    if (Date.now() - payload.iat < 200) {
      res.status(400).json({ error: 'Verification submitted too quickly. Please try again.' });
      return;
    }
    if (!answer || !verifyChallengeAnswerHash(answer, payload.id, payload.answerHash, SESSION_SECRET)) {
      res.status(400).json({ error: 'Incorrect answer. Please solve the updated challenge.' });
      return;
    }

    usedBotChallengeIds.set(payload.id, payload.exp);
    const jti = crypto.randomUUID();
    const exp = Date.now() + 1000 * 60 * 10;
    const humanToken = signToken({ role: 'human', sub: 'verified-human', jti }, 1000 * 60 * 10);
    res.json({ ok: true, humanToken, expiresAt: exp });
  });

  const checkHumanVerification = (
    store: StoreDatabase,
    req: express.Request,
    res: express.Response,
  ): { ok: true; consume: () => void } | { ok: false } => {
    if (!store.settings.botProtectionEnabled) {
      return { ok: true, consume: () => undefined };
    }
    const rawToken = String(req.body?.humanToken ?? '').trim();
    const payload = rawToken ? verifyToken(rawToken) : null;
    if (!payload || payload.role !== 'human' || !payload.jti || usedHumanTokenIds.has(payload.jti)) {
      res.status(400).json({
        error: 'Please complete the "Verify you are not a bot" check before submitting.',
        code: 'BOT_VERIFICATION_REQUIRED',
      });
      return { ok: false };
    }
    return {
      ok: true,
      consume: () => {
        pruneReplayMap(usedHumanTokenIds);
        if (payload.jti) usedHumanTokenIds.set(payload.jti, payload.exp);
      },
    };
  };

  // Public Storefront Snapshot (only enabled products, active slides, active bespoke samples, public settings)
  app.get('/api/store/public', (_req, res) => {
    const store = readStore();
    const { alerts: _alerts, ...publicSettings } = store.settings;
    res.json({
      products: store.products.filter((p) => p.enabled !== false),
      slides: store.slides.filter((s) => s.active !== false),
      customSamples: publicSettings.customOrdersEnabled
        ? store.customSamples.filter((s) => s.active !== false)
        : [],
      settings: publicSettings,
    });
  });

  // Admin Auth Status, First-Run Claim & Login
  const verifyAdminCredentials = (
    store: StoreDatabase,
    emailInput: string,
    passwordInput: string,
  ): boolean => {
    const expectedEmail = normalizeAdminEmail(store.adminAuth?.email) || DEFAULT_ADMIN_EMAIL;
    const suppliedEmail = normalizeAdminEmail(emailInput);
    if (!suppliedEmail || !timingSafeMatchString(suppliedEmail, expectedEmail)) {
      return false;
    }
    if (store.adminAuth?.passcodeHash) {
      return verifyHashedSecret(passwordInput, store.adminAuth.passcodeHash);
    }
    const envPasscode = process.env.ADMIN_PASSCODE;
    if (envPasscode) {
      return timingSafeMatchString(passwordInput, envPasscode);
    }
    return false;
  };

  app.get('/api/admin/status', (_req, res) => {
    const store = readStore();
    const configured = Boolean(store.adminAuth?.passcodeHash || process.env.ADMIN_PASSCODE);
    res.json({ configured });
  });

  app.post('/api/admin/claim', (req, res) => {
    const store = readStore();
    if (store.adminAuth?.passcodeHash || process.env.ADMIN_PASSCODE) {
      res.status(409).json({ error: 'Admin access is already configured.' });
      return;
    }
    const email = normalizeAdminEmail(req.body?.email) || DEFAULT_ADMIN_EMAIL;
    const password = String(req.body?.password ?? req.body?.passcode ?? '').trim();
    const check = validateAdminCredentialUpdate({ email, newPassword: password });
    if (!check.valid) {
      res.status(400).json({ error: Object.values(check.errors)[0] });
      return;
    }
    store.adminAuth = { email, passcodeHash: hashSecret(password) };
    writeStore(store);
    const token = signToken({ role: 'admin', sub: 'owner' });
    res.status(201).json({ ok: true, token, adminEmail: email });
  });

  app.post('/api/admin/verify', (req, res) => {
    const store = readStore();
    const email = String(req.body?.email ?? '');
    const password = String(req.body?.password ?? req.body?.passcode ?? '');

    if (!verifyAdminCredentials(store, email, password)) {
      res.status(401).json({ ok: false, error: 'Incorrect admin email or password.' });
      return;
    }

    const token = signToken({ role: 'admin', sub: 'owner' });
    res.cookie(KBI_ESSENTIAL_SESSION_COOKIE, token, buildCookieOpts(req, 1000 * 60 * 60 * 24 * 7, true));
    res.json({
      ok: true,
      token,
      adminEmail: normalizeAdminEmail(store.adminAuth?.email) || DEFAULT_ADMIN_EMAIL,
    });
  });

  // Customer Registration & Sign-In (Admin credentials also work from Account login)
  app.post('/api/auth/register', async (req, res) => {
    const store = readStore();
    const botCheck = checkHumanVerification(store, req, res);
    if (!botCheck.ok) return;

    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const phone = String(req.body?.phone ?? '').trim();
    const password = String(req.body?.password ?? '');
    const initialCart = Array.isArray(req.body?.cart) ? (req.body.cart as CartItem[]) : [];

    if (name.length < 2 || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Name, valid email, and password (6+ characters) are required.' });
      return;
    }

    const reservedAdminEmail = normalizeAdminEmail(store.adminAuth?.email) || DEFAULT_ADMIN_EMAIL;
    if (email === reservedAdminEmail) {
      res.status(409).json({ error: 'This email is reserved for store administration. Sign in directly instead.' });
      return;
    }

    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    botCheck.consume();
    const nowIso = new Date().toISOString();
    const userRecord: StoredUserRecord = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      email,
      phone: phone || undefined,
      passwordHash: hashSecret(password),
      cart: initialCart,
      createdAt: nowIso,
      lastSignInAt: nowIso,
    };
    store.users.unshift(userRecord);

    await dispatchBrandedEmail(store, {
      template: 'registration_welcome',
      to: email,
      subject: 'Welcome to KBI Outlet · Your Account Is Ready',
      heading: `Welcome to KBI Outlet, ${name}`,
      bodyText: `Your account is now active. Enjoy saved baskets, faster checkout, and code ${store.settings.promoCode} on eligible items.`,
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    await logActivityAndAlert(store, {
      type: 'register',
      actorName: name,
      actorEmail: email,
      summary: `New customer registered: ${name}`,
    });

    writeStore(store);
    const token = signToken({ role: 'user', sub: userRecord.id });
    res.cookie(KBI_ESSENTIAL_SESSION_COOKIE, token, buildCookieOpts(req, 1000 * 60 * 60 * 24 * 7, true));
    res.status(201).json({ user: sanitizeUser(userRecord), token });
  });

  app.post('/api/auth/login', async (req, res) => {
    const store = readStore();
    const botCheck = checkHumanVerification(store, req, res);
    if (!botCheck.ok) return;

    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (verifyAdminCredentials(store, email, password)) {
      botCheck.consume();
      const adminToken = signToken({ role: 'admin', sub: 'owner' });
      res.cookie(KBI_ESSENTIAL_SESSION_COOKIE, adminToken, buildCookieOpts(req, 1000 * 60 * 60 * 24 * 7, true));
      res.json({
        role: 'admin',
        token: adminToken,
        adminEmail: normalizeAdminEmail(store.adminAuth?.email) || DEFAULT_ADMIN_EMAIL,
      });
      return;
    }

    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !user.passwordHash || !verifyHashedSecret(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    botCheck.consume();
    user.lastSignInAt = new Date().toISOString();

    await dispatchBrandedEmail(store, {
      template: 'signin_notice',
      to: user.email,
      subject: 'KBI Outlet · Account Sign-In Notification',
      heading: `Signed in as ${user.name}`,
      bodyText: 'You signed into your KBI Outlet account. Your shopping basket and order history are synced.',
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    await logActivityAndAlert(store, {
      type: 'signin',
      actorName: user.name,
      actorEmail: user.email,
      summary: `Customer signed in: ${user.name}`,
    });

    writeStore(store);
    const token = signToken({ role: 'user', sub: user.id });
    res.cookie(KBI_ESSENTIAL_SESSION_COOKIE, token, buildCookieOpts(req, 1000 * 60 * 60 * 24 * 7, true));
    res.json({ role: 'user', user: sanitizeUser(user), token });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearStoreCookie(req, res, KBI_ESSENTIAL_SESSION_COOKIE, true);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireUser, (req, res) => {
    const store = readStore();
    const userId = (req as express.Request & { authUserId?: string }).authUserId;
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const myOrders = store.orders.filter(
      (o) => o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase(),
    );
    const myRequests = store.customRequests.filter(
      (r) => r.userId === user.id || r.customerEmail.toLowerCase() === user.email.toLowerCase(),
    );
    res.json({ user: sanitizeUser(user), orders: myOrders, customRequests: myRequests });
  });

  app.put('/api/users/cart', requireUser, (req, res) => {
    const store = readStore();
    const userId = (req as express.Request & { authUserId?: string }).authUserId;
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const nextCart = Array.isArray(req.body?.cart) ? (req.body.cart as CartItem[]) : [];
    user.cart = nextCart;
    writeStore(store);
    res.json({ cart: user.cart });
  });

  // Activity tracking (website visit gated by analytics cookie consent)
  app.post('/api/events/visit', async (req, res) => {
    const store = readStore();
    const cookies = parseCookieHeader(req.headers.cookie);
    const consent = parseConsentCookieValue(cookies[KBI_CONSENT_COOKIE]);
    if (store.settings.cookieConsentEnabled && !consent?.analytics) {
      res.json({ ok: true, skippedByConsent: true });
      return;
    }
    const visitorId = cookies[KBI_VISITOR_COOKIE];
    const actorName = String(req.body?.actorName ?? 'Guest Visitor').slice(0, 80);
    const actorEmail = req.body?.actorEmail ? String(req.body.actorEmail).slice(0, 120) : undefined;
    await logActivityAndAlert(store, {
      type: 'visit',
      actorName: visitorId ? `${actorName} (${visitorId.slice(-6)})` : actorName,
      actorEmail,
      summary: `Website visit by ${actorName}`,
    });
    writeStore(store);
    res.json({ ok: true, skippedByConsent: false });
  });

  app.post('/api/events/cart-add', async (req, res) => {
    const store = readStore();
    const productTitle = String(req.body?.productTitle ?? 'Product').slice(0, 120);
    const actorName = String(req.body?.actorName ?? 'Shopper').slice(0, 80);
    const actorEmail = req.body?.actorEmail ? String(req.body.actorEmail).slice(0, 120) : undefined;
    const price = typeof req.body?.price === 'number' ? req.body.price : undefined;

    await logActivityAndAlert(store, {
      type: 'add_to_cart',
      actorName,
      actorEmail,
      summary: `Added to basket: ${productTitle}`,
      amount: price,
    });
    writeStore(store);
    res.json({ ok: true });
  });

  // Customer Newsletter Subscription
  app.post('/api/newsletter/subscribe', async (req, res) => {
    const store = readStore();
    const botCheck = checkHumanVerification(store, req, res);
    if (!botCheck.ok) return;

    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const accepted = Boolean(req.body?.accepted);
    if (!email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!accepted) {
      res.status(400).json({ error: 'Please accept the KBI Outlet Privacy Policy to subscribe.' });
      return;
    }

    botCheck.consume();
    await dispatchBrandedEmail(store, {
      template: 'registration_welcome',
      to: email,
      subject: 'KBI Outlet · Newsletter Subscription Confirmed',
      heading: 'Thank You for Signing Up to KBI Outlet',
      bodyText: `You are now subscribed to updates on new arrivals, seasonal collections and special offers.${
        store.settings.promoBannerEnabled && store.settings.promoCode
          ? ` Use code ${store.settings.promoCode} at checkout on eligible items.`
          : ''
      }`,
      ctaText: store.settings.emailStyle.ctaLabel,
    });
    writeStore(store);
    res.status(201).json({ ok: true });
  });

  // Customer Basket Reminder Copy Email
  app.post('/api/cart/reminder', async (req, res) => {
    const store = readStore();
    const botCheck = checkHumanVerification(store, req, res);
    if (!botCheck.ok) return;

    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const items = Array.isArray(req.body?.items) ? (req.body.items as CartItem[]) : [];

    if (!email.includes('@')) {
      res.status(400).json({ error: 'Enter a valid email address to receive your basket copy.' });
      return;
    }
    if (items.length === 0) {
      res.status(400).json({ error: 'Your shopping basket is currently empty.' });
      return;
    }

    botCheck.consume();
    const log = await dispatchBrandedEmail(store, {
      template: 'cart_reminder',
      to: email,
      subject: 'KBI Outlet · Your Basket Reminder Copy',
      heading: 'Here Is a Copy of Your KBI Outlet Basket',
      bodyText: `We saved a branded summary of the ${items.length} item(s) currently in your basket. Use code ${store.settings.promoCode} at checkout if eligible.`,
      items: items.map((it) => ({
        label: it.title,
        meta: `${it.category} · Size ${it.size} · Qty ${it.quantity}`,
        price: formatPrice(it.price * it.quantity, store.settings.currency),
      })),
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    writeStore(store);
    res.status(201).json({ ok: true, emailLog: log });
  });

  // Orders, Cancellations, Returns & Custom Purchase Requests
  app.post('/api/orders', async (req, res) => {
    const store = readStore();
    const botCheck = checkHumanVerification(store, req, res);
    if (!botCheck.ok) return;

    const tokenPayload = extractBearer(req);
    const body = req.body as Omit<Order, 'id' | 'orderNumber' | 'status' | 'createdAt'>;
    if (!body?.customerName || !body?.customerEmail || !body?.shippingAddress || !Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Customer details and bag items are required.' });
      return;
    }

    // Verify every ordered item is enabled and in stock
    for (const item of body.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (prod && (!prod.enabled || !prod.inStock)) {
        res.status(400).json({ error: `"${prod.title}" is currently unavailable or sold out.` });
        return;
      }
    }

    botCheck.consume();

    const orderNum = `KBI-${1043 + store.orders.length}`;
    const created: Order = {
      ...body,
      userId: tokenPayload?.role === 'user' ? tokenPayload.sub : undefined,
      id: `ord-${Date.now()}`,
      orderNumber: orderNum,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    };
    store.orders.unshift(created);

    // Clear logged-in user's server cart after order placement
    if (tokenPayload?.role === 'user') {
      const u = store.users.find((x) => x.id === tokenPayload.sub);
      if (u) u.cart = [];
    }

    const orderItemsFormatted = created.items.map((it) => ({
      label: it.title,
      meta: `Size ${it.size} · Qty ${it.quantity}`,
      price: formatPrice(it.price * it.quantity, store.settings.currency),
    }));

    await dispatchBrandedEmail(store, {
      template: 'order_confirmation',
      to: created.customerEmail,
      subject: `KBI OUTLET · Order #${created.orderNumber} Confirmed`,
      heading: `Thank you for your order, ${created.customerName}`,
      bodyText: `Your KBI OUTLET order #${created.orderNumber} (${orderItemsFormatted.length} item(s)) is confirmed and queued for dispatch to ${created.shippingAddress}.`,
      items: orderItemsFormatted,
      ctaText: 'View Order in Account',
    });

    await logActivityAndAlert(
      store,
      {
        type: 'purchase',
        actorName: created.customerName,
        actorEmail: created.customerEmail,
        summary: `Order #${created.orderNumber} placed (${created.items.map((it) => it.title).join(', ')})`,
        amount: created.total,
      },
      orderItemsFormatted,
    );

    writeStore(store);
    res.status(201).json(created);
  });

  app.post('/api/orders/:id/cancel', async (req, res) => {
    const store = readStore();
    const tokenPayload = extractBearer(req);
    const order = store.orders.find((o) => o.id === req.params.id || o.orderNumber === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (tokenPayload?.role !== 'admin' && !store.settings.preDispatchCancellationEnabled) {
      res.status(403).json({
        error: 'Direct pre-dispatch cancellation is currently paused. Please submit the Contact Us to Cancel Order form.',
      });
      return;
    }

    const emailMatch = String(req.body?.email ?? '').trim().toLowerCase() === order.customerEmail.toLowerCase();
    const ownerMatch = tokenPayload?.role === 'admin' || (tokenPayload?.role === 'user' && order.userId === tokenPayload.sub);
    if (!ownerMatch && !emailMatch) {
      res.status(403).json({ error: 'Verify your order email or sign in to cancel this order.' });
      return;
    }

    if (order.status === 'Dispatched') {
      res.status(400).json({ error: 'Dispatched orders must go through Returns.' });
      return;
    }

    order.status = 'Cancelled';
    const orderItemsFormatted = order.items.map((it) => ({
      label: it.title,
      meta: `Size ${it.size} · Qty ${it.quantity}`,
      price: formatPrice(it.price * it.quantity, store.settings.currency),
    }));

    await dispatchBrandedEmail(store, {
      template: 'order_cancelled',
      to: order.customerEmail,
      subject: `KBI OUTLET · Order #${order.orderNumber} Cancelled`,
      heading: `Order #${order.orderNumber} Has Been Cancelled`,
      bodyText: 'Your order cancellation has been processed for the purchased pieces listed below. Any applicable hold or payment will be released automatically.',
      items: orderItemsFormatted,
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    await logActivityAndAlert(
      store,
      {
        type: 'order_cancelled',
        actorName: order.customerName,
        actorEmail: order.customerEmail,
        summary: `Order #${order.orderNumber} cancelled`,
        amount: order.total,
      },
      orderItemsFormatted,
    );

    writeStore(store);
    res.json(order);
  });

  app.post('/api/returns', async (req, res) => {
    const store = readStore();
    const botCheck = checkHumanVerification(store, req, res);
    if (!botCheck.ok) return;

    const orderNumber = String(req.body?.orderNumber ?? '').trim().toUpperCase();
    const customerName = String(req.body?.customerName ?? '').trim();
    const customerEmail = String(req.body?.customerEmail ?? '').trim().toLowerCase();
    const reason = String(req.body?.reason ?? '').trim();
    const details = String(req.body?.details ?? '').trim();

    if (!orderNumber || !customerEmail.includes('@') || !reason) {
      res.status(400).json({ error: 'Order number, email, and reason are required.' });
      return;
    }

    botCheck.consume();

    const created: ReturnRequest = {
      id: `ret-${Date.now()}`,
      returnNumber: `RET-${205 + store.returns.length}`,
      orderNumber,
      customerName: customerName || 'KBI Client',
      customerEmail,
      reason,
      details: details || 'Standard outlet return request.',
      status: 'Requested',
      createdAt: new Date().toISOString(),
    };
    store.returns.unshift(created);

    const matchedOrder = store.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
    const matchedItems = matchedOrder
      ? matchedOrder.items.map((it) => ({
          label: it.title,
          meta: `Order #${matchedOrder.orderNumber} · Size ${it.size} · Qty ${it.quantity}`,
          price: formatPrice(it.price * it.quantity, store.settings.currency),
        }))
      : undefined;

    await dispatchBrandedEmail(store, {
      template: 'return_update',
      to: created.customerEmail,
      subject: `KBI Outlet · Return #${created.returnNumber} Received`,
      heading: `Return Request #${created.returnNumber} Logged`,
      bodyText: `We received your return request for Order #${created.orderNumber} (${created.reason}). Our customer support team will confirm return instructions shortly.`,
      items: matchedItems,
      ctaText: 'Track Return Status',
    });

    await logActivityAndAlert(
      store,
      {
        type: 'return_request',
        actorName: created.customerName,
        actorEmail: created.customerEmail,
        summary: `Return #${created.returnNumber} for ${created.orderNumber}`,
      },
      matchedItems,
    );

    writeStore(store);
    res.status(201).json(created);
  });

  app.post('/api/custom-requests', async (req, res) => {
    const store = readStore();
    if (!store.settings.customOrdersEnabled) {
      res.status(403).json({ error: 'Custom orders are currently paused by KBI Outlet.' });
      return;
    }
    const botCheck = checkHumanVerification(store, req, res);
    if (!botCheck.ok) return;

    const tokenPayload = extractBearer(req);
    const customerName = String(req.body?.customerName ?? '').trim();
    const customerEmail = String(req.body?.customerEmail ?? '').trim().toLowerCase();
    const department = req.body?.department || 'Women';
    const itemTitle = String(req.body?.itemTitle ?? '').trim();
    const preferredSize = String(req.body?.preferredSize ?? 'M').trim();
    const targetBudget = req.body?.targetBudget ? Number(req.body.targetBudget) : undefined;
    const notes = String(req.body?.notes ?? '').trim();
    const rawRefUrl = String(req.body?.referenceUrl ?? '').trim();
    const referenceUrl = rawRefUrl && isSafeHttpUrl(rawRefUrl) ? rawRefUrl : undefined;

    const rawMedia = Array.isArray(req.body?.sampleMedia) ? (req.body.sampleMedia as MediaItem[]) : [];
    const sampleMedia: MediaItem[] = rawMedia
      .filter(
        (m) =>
          m &&
          typeof m.url === 'string' &&
          (m.url.startsWith('/uploads/') || m.url.startsWith('/src/assets/') || isSafeHttpUrl(m.url)),
      )
      .slice(0, 8)
      .map((m, idx) => ({
        id: String(m.id || `sm-${Date.now()}-${idx}`),
        url: m.url,
        type: m.type === 'video' ? 'video' : 'image',
        source: m.source === 'device' ? 'device' : m.source === 'preset' ? 'preset' : 'link',
        name: m.name ? String(m.name).slice(0, 80) : undefined,
      }));

    if (!customerName || !customerEmail.includes('@') || !itemTitle) {
      res.status(400).json({ error: 'Name, email, and requested item description are required.' });
      return;
    }

    botCheck.consume();

    const created: CustomPurchaseRequest = {
      id: `req-${Date.now()}`,
      requestNumber: `REQ-${309 + store.customRequests.length}`,
      userId: tokenPayload?.role === 'user' ? tokenPayload.sub : undefined,
      customerName,
      customerEmail,
      department,
      itemTitle,
      preferredSize,
      targetBudget: targetBudget && Number.isFinite(targetBudget) ? targetBudget : undefined,
      notes: notes || 'Custom order request.',
      referenceUrl,
      sampleMedia: sampleMedia.length > 0 ? sampleMedia : undefined,
      status: 'Pending Review',
      createdAt: new Date().toISOString(),
    };
    store.customRequests.unshift(created);

    await dispatchBrandedEmail(store, {
      template: 'custom_request',
      to: created.customerEmail,
      subject: `KBI Outlet · Custom Order Request #${created.requestNumber}`,
      heading: `We Received Your Custom Order Request`,
      bodyText: `Our team logged request #${created.requestNumber} for "${created.itemTitle}" (${created.department}, size ${created.preferredSize})${
        sampleMedia.length > 0 ? ` with ${sampleMedia.length} attached sample(s)` : ''
      }.`,
      items: [
        {
          label: created.itemTitle,
          meta: `${created.department} · Preferred Size ${created.preferredSize}${
            sampleMedia.length > 0 ? ` · ${sampleMedia.length} sample(s) attached` : ''
          }`,
          price: created.targetBudget ? formatPrice(created.targetBudget, store.settings.currency) : 'Quote Pending',
        },
      ],
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    await logActivityAndAlert(store, {
      type: 'custom_request',
      actorName: created.customerName,
      actorEmail: created.customerEmail,
      summary: `Custom request #${created.requestNumber}: ${created.itemTitle}`,
      amount: created.targetBudget,
    });

    writeStore(store);
    res.status(201).json(created);
  });

  // Public Contact, Wholesale & Order Cancellation Enquiries
  app.post('/api/contact-inquiries', async (req, res) => {
    const store = readStore();
    const botCheck = checkHumanVerification(store, req, res);
    if (!botCheck.ok) return;

    const topic = (req.body?.topic as ContactTopic) || 'General Enquiries';
    const orderNumber = String(req.body?.orderNumber ?? '').trim().toUpperCase() || undefined;
    const customerName = String(req.body?.customerName ?? '').trim();
    const customerEmail = String(req.body?.customerEmail ?? '').trim().toLowerCase();
    const customerPhone = String(req.body?.customerPhone ?? '').trim() || undefined;
    const businessName = String(req.body?.businessName ?? '').trim() || undefined;
    const country = String(req.body?.country ?? '').trim() || undefined;
    const businessType = String(req.body?.businessType ?? '').trim() || undefined;
    const productsOfInterest = String(req.body?.productsOfInterest ?? '').trim() || undefined;
    const estimatedQuantity = String(req.body?.estimatedQuantity ?? '').trim() || undefined;
    const message = String(req.body?.message ?? '').trim();

    if (customerName.length < 2 || !customerEmail.includes('@') || message.length < 4) {
      res.status(400).json({ error: 'Name, valid email, and a short message are required.' });
      return;
    }

    botCheck.consume();

    const created: ContactInquiry = {
      id: `inq-${Date.now()}`,
      inquiryNumber: `INQ-${402 + store.contactInquiries.length}`,
      topic,
      orderNumber,
      customerName,
      customerEmail,
      customerPhone,
      businessName,
      country,
      businessType,
      productsOfInterest,
      estimatedQuantity,
      message,
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    store.contactInquiries.unshift(created);

    const matchedOrder = orderNumber
      ? store.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber)
      : undefined;
    const orderItems = matchedOrder
      ? matchedOrder.items.map((it) => ({
          label: it.title,
          meta: `Order #${matchedOrder.orderNumber} · Size ${it.size} · Qty ${it.quantity}`,
          price: formatPrice(it.price * it.quantity, store.settings.currency),
        }))
      : undefined;

    await dispatchBrandedEmail(store, {
      template: 'contact_inquiry',
      to: created.customerEmail,
      subject: `KBI Outlet · ${created.topic} (#${created.inquiryNumber})`,
      heading: `We Received Your Message (#${created.inquiryNumber})`,
      bodyText: `Thank you, ${created.customerName}. Our KBI Outlet customer support team has received your ${created.topic.toLowerCase()} message${
        created.orderNumber ? ` regarding Order #${created.orderNumber}` : ''
      } and will reply shortly.`,
      items: orderItems,
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    if (store.settings.alerts.alertEmail && store.settings.alerts.alertEmail.includes('@')) {
      await dispatchBrandedEmail(store, {
        template: 'admin_alert',
        to: store.settings.alerts.alertEmail,
        subject: `KBI Outlet · New ${created.topic} (#${created.inquiryNumber})`,
        heading: `${created.topic} from ${created.customerName}`,
        bodyText: `${created.message}${created.businessName ? ` · Business: ${created.businessName}` : ''}${
          created.orderNumber ? ` · Order #${created.orderNumber}` : ''
        } · Reply to: ${created.customerEmail}`,
        items: orderItems,
        ctaText: 'Open Orders & Enquiries',
      });
    }

    writeStore(store);
    res.status(201).json(created);
  });

  // ADMIN PROTECTED ROUTES
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const store = readStore();
    res.json({
      adminEmail: normalizeAdminEmail(store.adminAuth?.email) || DEFAULT_ADMIN_EMAIL,
      products: store.products,
      slides: store.slides,
      customSamples: store.customSamples,
      settings: store.settings,
      users: store.users.map(sanitizeUser),
      orders: store.orders,
      returns: store.returns,
      customRequests: store.customRequests,
      contactInquiries: store.contactInquiries,
      events: store.events,
      emailLogs: store.emailLogs,
    });
  });

  // Change Admin Password (and optionally Admin Email) without requiring old password when signed in
  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const store = readStore();
    const newPassword = String(req.body?.newPassword ?? req.body?.newPasscode ?? '').trim();
    const rawEmail = req.body?.email !== undefined ? String(req.body.email) : undefined;
    const validation = validateAdminCredentialUpdate({
      email: rawEmail,
      newPassword,
    });
    if (!validation.valid) {
      res.status(400).json({ error: Object.values(validation.errors)[0] });
      return;
    }

    const nextEmail =
      rawEmail !== undefined && normalizeAdminEmail(rawEmail).length > 0
        ? normalizeAdminEmail(rawEmail)
        : normalizeAdminEmail(store.adminAuth?.email) || DEFAULT_ADMIN_EMAIL;

    store.adminAuth = {
      email: nextEmail,
      passcodeHash: hashSecret(newPassword),
    };
    writeStore(store);
    res.json({ ok: true, adminEmail: nextEmail });
  });

  // Products CRUD + Enable/Disable + Sold Out
  app.post('/api/products', requireAdmin, (req, res) => {
    const store = readStore();
    const incoming = req.body as Omit<Product, 'id' | 'createdAt'>;
    if (!incoming || !incoming.title || typeof incoming.price !== 'number') {
      res.status(400).json({ error: 'Invalid product payload.' });
      return;
    }
    const created: Product = {
      ...incoming,
      enabled: typeof incoming.enabled === 'boolean' ? incoming.enabled : true,
      inStock: typeof incoming.inStock === 'boolean' ? incoming.inStock : true,
      id: `kbi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    store.products.unshift(created);
    writeStore(store);
    res.status(201).json(created);
  });

  app.put('/api/products/:id', requireAdmin, (req, res) => {
    const store = readStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const updated: Product = {
      ...store.products[idx],
      ...(req.body as Partial<Product>),
      id: store.products[idx].id,
    };
    store.products[idx] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.patch('/api/products/bulk-enable', requireAdmin, (req, res) => {
    const store = readStore();
    const enabled = Boolean(req.body?.enabled);
    const ids = Array.isArray(req.body?.ids) ? (req.body.ids as string[]) : null;
    store.products = store.products.map((p) =>
      ids === null || ids.includes(p.id) ? { ...p, enabled } : p,
    );
    writeStore(store);
    res.json({ products: store.products });
  });

  app.delete('/api/products/:id', requireAdmin, (req, res) => {
    const store = readStore();
    const nextProducts = store.products.filter((p) => p.id !== req.params.id);
    if (nextProducts.length === store.products.length) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.products = nextProducts;
    writeStore(store);
    res.json({ deleted: req.params.id });
  });

  // Slides CRUD
  app.post('/api/slides', requireAdmin, (req, res) => {
    const store = readStore();
    const incoming = req.body as Omit<HeroSlide, 'id'>;
    if (!incoming || !incoming.headline || !incoming.mediaUrl) {
      res.status(400).json({ error: 'Invalid slide payload.' });
      return;
    }
    const created: HeroSlide = {
      ...incoming,
      id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    store.slides.unshift(created);
    writeStore(store);
    res.status(201).json(created);
  });

  app.put('/api/slides/:id', requireAdmin, (req, res) => {
    const store = readStore();
    const idx = store.slides.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Slide not found.' });
      return;
    }
    const updated: HeroSlide = {
      ...store.slides[idx],
      ...(req.body as Partial<HeroSlide>),
      id: store.slides[idx].id,
    };
    store.slides[idx] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/slides/:id', requireAdmin, (req, res) => {
    const store = readStore();
    const nextSlides = store.slides.filter((s) => s.id !== req.params.id);
    if (nextSlides.length === store.slides.length) {
      res.status(404).json({ error: 'Slide not found.' });
      return;
    }
    store.slides = nextSlides;
    writeStore(store);
    res.json({ deleted: req.params.id });
  });

  // Storefront Bespoke Samples CRUD (Admin only)
  app.post('/api/custom-samples', requireAdmin, (req, res) => {
    const store = readStore();
    const incoming = req.body as Omit<CustomProductSample, 'id' | 'createdAt'>;
    if (!incoming || !incoming.title || !Array.isArray(incoming.media) || incoming.media.length === 0) {
      res.status(400).json({ error: 'Sample title and at least one image or video are required.' });
      return;
    }
    const created: CustomProductSample = {
      ...incoming,
      id: `cs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      active: typeof incoming.active === 'boolean' ? incoming.active : true,
      createdAt: new Date().toISOString(),
    };
    store.customSamples.unshift(created);
    writeStore(store);
    res.status(201).json(created);
  });

  app.put('/api/custom-samples/:id', requireAdmin, (req, res) => {
    const store = readStore();
    const idx = store.customSamples.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Sample not found.' });
      return;
    }
    store.customSamples[idx] = {
      ...store.customSamples[idx],
      ...(req.body as Partial<CustomProductSample>),
      id: store.customSamples[idx].id,
    };
    writeStore(store);
    res.json(store.customSamples[idx]);
  });

  app.delete('/api/custom-samples/:id', requireAdmin, (req, res) => {
    const store = readStore();
    const nextSamples = store.customSamples.filter((s) => s.id !== req.params.id);
    if (nextSamples.length === store.customSamples.length) {
      res.status(404).json({ error: 'Sample not found.' });
      return;
    }
    store.customSamples = nextSamples;
    writeStore(store);
    res.json({ deleted: req.params.id });
  });

  // Admin Orders, Returns, Contact Inquiries & Custom Requests Updates
  app.patch('/api/orders/:id', requireAdmin, async (req, res) => {
    const store = readStore();
    const idx = store.orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const nextStatus = req.body?.status as Order['status'];
    if (!['Confirmed', 'Preparing Shipment', 'Dispatched', 'Cancelled'].includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    store.orders[idx].status = nextStatus;

    const targetOrder = store.orders[idx];
    const itemizedProducts = targetOrder.items.map((it) => ({
      label: it.title,
      meta: `Size ${it.size} · Qty ${it.quantity}`,
      price: formatPrice(it.price * it.quantity, store.settings.currency),
    }));

    if (nextStatus === 'Cancelled') {
      await dispatchBrandedEmail(store, {
        template: 'order_cancelled',
        to: targetOrder.customerEmail,
        subject: `KBI Outlet · Order #${targetOrder.orderNumber} Cancelled`,
        heading: `Order #${targetOrder.orderNumber} Has Been Cancelled`,
        bodyText: 'Your order for the items listed below has been cancelled by KBI Outlet Customer Support.',
        items: itemizedProducts,
        ctaText: store.settings.emailStyle.ctaLabel,
      });
      await logActivityAndAlert(
        store,
        {
          type: 'order_cancelled',
          actorName: targetOrder.customerName,
          actorEmail: targetOrder.customerEmail,
          summary: `Order #${targetOrder.orderNumber} marked Cancelled`,
          amount: targetOrder.total,
        },
        itemizedProducts,
      );
    } else {
      await dispatchBrandedEmail(store, {
        template: 'order_confirmation',
        to: targetOrder.customerEmail,
        subject: `KBI OUTLET · Order #${targetOrder.orderNumber} (${nextStatus})`,
        heading: `Order #${targetOrder.orderNumber}: ${nextStatus}`,
        bodyText: `Your KBI OUTLET parcel status has updated to "${nextStatus}" for the purchased pieces itemized below.`,
        items: itemizedProducts,
        ctaText: 'View Order in Account',
      });
    }

    writeStore(store);
    res.json(store.orders[idx]);
  });

  app.patch('/api/returns/:id', requireAdmin, async (req, res) => {
    const store = readStore();
    const idx = store.returns.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Return request not found.' });
      return;
    }
    const nextStatus = req.body?.status as ReturnRequest['status'];
    const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim() : undefined;
    if (nextStatus) store.returns[idx].status = nextStatus;
    if (adminNote !== undefined) store.returns[idx].adminNote = adminNote;

    const matchedOrder = store.orders.find(
      (o) => o.orderNumber.toUpperCase() === store.returns[idx].orderNumber.toUpperCase(),
    );
    const matchedItems = matchedOrder
      ? matchedOrder.items.map((it) => ({
          label: it.title,
          meta: `Order #${matchedOrder.orderNumber} · Size ${it.size} · Qty ${it.quantity}`,
          price: formatPrice(it.price * it.quantity, store.settings.currency),
        }))
      : undefined;

    await dispatchBrandedEmail(store, {
      template: 'return_update',
      to: store.returns[idx].customerEmail,
      subject: `KBI OUTLET · Return #${store.returns[idx].returnNumber} ${store.returns[idx].status}`,
      heading: `Return #${store.returns[idx].returnNumber} Updated: ${store.returns[idx].status}`,
      bodyText:
        store.returns[idx].adminNote ||
        `Your return for Order #${store.returns[idx].orderNumber} is now ${store.returns[idx].status}.`,
      items: matchedItems,
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    writeStore(store);
    res.json(store.returns[idx]);
  });

  app.patch('/api/custom-requests/:id', requireAdmin, async (req, res) => {
    const store = readStore();
    const idx = store.customRequests.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Custom request not found.' });
      return;
    }
    if (req.body?.status) store.customRequests[idx].status = req.body.status;
    if (typeof req.body?.adminResponse === 'string') {
      store.customRequests[idx].adminResponse = req.body.adminResponse.trim();
    }

    const reqItem = store.customRequests[idx];
    await dispatchBrandedEmail(store, {
      template: 'custom_request',
      to: reqItem.customerEmail,
      subject: `KBI OUTLET · Custom Request #${reqItem.requestNumber} (${reqItem.status})`,
      heading: `Update on Your Custom Request #${reqItem.requestNumber}`,
      bodyText:
        reqItem.adminResponse ||
        `Your sourcing request for "${reqItem.itemTitle}" has moved to status: ${reqItem.status}.`,
      items: [
        {
          label: reqItem.itemTitle,
          meta: `${reqItem.department} · Preferred Size ${reqItem.preferredSize}`,
          price: reqItem.targetBudget
            ? formatPrice(reqItem.targetBudget, store.settings.currency)
            : reqItem.status,
        },
      ],
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    writeStore(store);
    res.json(reqItem);
  });

  app.patch('/api/contact-inquiries/:id', requireAdmin, async (req, res) => {
    const store = readStore();
    const idx = store.contactInquiries.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    if (req.body?.status === 'Open' || req.body?.status === 'Resolved') {
      store.contactInquiries[idx].status = req.body.status;
    }
    if (typeof req.body?.staffReply === 'string') {
      store.contactInquiries[idx].staffReply = req.body.staffReply.trim();
    }

    const inquiry = store.contactInquiries[idx];
    const matchedOrder = inquiry.orderNumber
      ? store.orders.find((o) => o.orderNumber.toUpperCase() === inquiry.orderNumber?.toUpperCase())
      : undefined;

    await dispatchBrandedEmail(store, {
      template: 'contact_inquiry',
      to: inquiry.customerEmail,
      subject: `KBI Outlet · Support Update on #${inquiry.inquiryNumber}`,
      heading: `Update on Enquiry #${inquiry.inquiryNumber} (${inquiry.status})`,
      bodyText:
        inquiry.staffReply ||
        `Your ${inquiry.topic.toLowerCase()} enquiry has been updated to: ${inquiry.status}.`,
      items: matchedOrder
        ? matchedOrder.items.map((it) => ({
            label: it.title,
            meta: `Order #${matchedOrder.orderNumber} · Size ${it.size} · Qty ${it.quantity}`,
            price: formatPrice(it.price * it.quantity, store.settings.currency),
          }))
        : undefined,
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    writeStore(store);
    res.json(inquiry);
  });

  // Admin User Management: Clear Cart, Apply Custom Cart Discount & Send Branded Cart Reminder
  app.post('/api/admin/users/:id/clear-cart', requireAdmin, (req, res) => {
    const store = readStore();
    const user = store.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.cart = [];
    writeStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/admin/users/:id/apply-discount', requireAdmin, async (req, res) => {
    const store = readStore();
    const user = store.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const rawPct = Number(req.body?.discountPercent ?? 0);
    const discountPercent = Number.isFinite(rawPct) ? Math.min(90, Math.max(0, Math.round(rawPct))) : 0;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 140) : '';
    const notifyUser = Boolean(req.body?.notifyUser);

    user.cartDiscountPercent = discountPercent;
    user.cartDiscountNote = note || undefined;

    if (notifyUser && user.email.includes('@')) {
      await dispatchBrandedEmail(store, {
        template: 'cart_reminder',
        to: user.email,
        subject:
          discountPercent > 0
            ? `KBI Outlet · ${discountPercent}% Personal Basket Discount Applied`
            : `KBI Outlet · Shopping Basket Update`,
        heading:
          discountPercent > 0
            ? `A ${discountPercent}% Personal Discount Has Been Applied to Your Basket`
            : `Your Shopping Basket Discount Update`,
        bodyText:
          discountPercent > 0
            ? `${note ? `${note}. ` : ''}Sign in to your KBI Outlet account and open your basket to check out with your ${discountPercent}% discount applied automatically.`
            : 'Your shopping basket discount setting was updated by KBI Outlet Customer Support.',
        items:
          user.cart.length > 0
            ? user.cart.map((it) => ({
                label: it.title,
                meta: `${it.category} · Size ${it.size} · Qty ${it.quantity}`,
                price: formatPrice(it.price * it.quantity, store.settings.currency),
              }))
            : undefined,
        ctaText: store.settings.emailStyle.ctaLabel,
      });
    }

    writeStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/admin/users/:id/send-cart-reminder', requireAdmin, async (req, res) => {
    const store = readStore();
    const user = store.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.cart.length === 0) {
      res.status(400).json({ error: 'This shopper has no items in their basket.' });
      return;
    }

    const discountText =
      user.cartDiscountPercent && user.cartDiscountPercent > 0
        ? `Your personal ${user.cartDiscountPercent}% basket discount applies automatically when signed in.`
        : `Complete checkout with code ${store.settings.promoCode} while outlet stock remains.`;

    const log = await dispatchBrandedEmail(store, {
      template: 'cart_reminder',
      to: user.email,
      subject: `KBI Outlet · Items Saved in Your Basket, ${user.name}`,
      heading: `Your KBI Outlet Items Are Waiting`,
      bodyText: `You left ${user.cart.length} item(s) in your shopping basket. ${discountText}`,
      items: user.cart.map((it) => ({
        label: it.title,
        meta: `${it.category} · Size ${it.size} · Qty ${it.quantity}`,
        price: formatPrice(it.price * it.quantity, store.settings.currency),
      })),
      ctaText: store.settings.emailStyle.ctaLabel,
    });

    writeStore(store);
    res.status(201).json({ ok: true, emailLog: log });
  });

  // Admin Settings & Branded Email Test
  app.put('/api/settings', requireAdmin, (req, res) => {
    const store = readStore();
    const body = req.body as Partial<SiteSettings> & { newAdminPasscode?: string };
    const { newAdminPasscode, ...settingsPatch } = body;

    if (typeof newAdminPasscode === 'string' && newAdminPasscode.trim().length >= 4) {
      store.adminAuth = {
        email: normalizeAdminEmail(store.adminAuth?.email) || DEFAULT_ADMIN_EMAIL,
        passcodeHash: hashSecret(newAdminPasscode.trim()),
      };
    }

    const nextSocial: SocialLinks = {
      ...store.settings.socialLinks,
      ...(settingsPatch.socialLinks ?? {}),
    };
    const nextSocialEnabled: SocialEnabledMap = {
      ...store.settings.socialEnabled,
      ...(settingsPatch.socialEnabled ?? {}),
    };
    for (const platform of SOCIAL_PLATFORMS) {
      const rawUrl = nextSocial[platform.key];
      nextSocial[platform.key] = isSafeHttpUrl(rawUrl) ? rawUrl.trim() : '';
      nextSocialEnabled[platform.key] = nextSocialEnabled[platform.key] !== false;
    }

    const nextBranding = normalizeBrandingSettings({
      ...store.settings.branding,
      ...(settingsPatch.branding ?? {}),
    });

    store.settings = {
      ...store.settings,
      ...settingsPatch,
      branding: nextBranding,
      socialLinks: nextSocial,
      socialEnabled: nextSocialEnabled,
      emailStyle: {
        ...store.settings.emailStyle,
        ...(settingsPatch.emailStyle ?? {}),
      },
      alerts: {
        ...store.settings.alerts,
        ...(settingsPatch.alerts ?? {}),
      },
    };
    writeStore(store);
    res.json(store.settings);
  });

  app.post('/api/admin/alerts/test', requireAdmin, async (_req, res) => {
    const store = readStore();
    const target = store.settings.alerts.alertEmail;
    if (!target || !target.includes('@')) {
      res.status(400).json({ error: 'Save a valid Alert Notification Email first.' });
      return;
    }
    const log = await dispatchBrandedEmail(store, {
      template: 'admin_alert',
      to: target,
      subject: 'KBI OUTLET · Activity Alert Channel Verified',
      heading: 'Admin Activity Alerts Are Active',
      bodyText:
        'This branded confirmation confirms that sign-ins, registrations, cart adds, purchases, cancellations, returns, and custom requests will notify this address.',
      ctaText: 'Open Admin Monitor',
    });
    writeStore(store);
    res.json({ ok: true, emailLog: log });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`KBI OUTLET server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

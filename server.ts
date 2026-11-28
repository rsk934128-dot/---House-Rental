import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral fallback secret per process when PAYMENT_WEBHOOK_SECRET is unset (never hardcoded)
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const configured = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SESSION_SECRET;
}

function getAppBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured) && !configured.includes('MY_APP_URL')) {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

type GatewayProvider = 'sslcommerz' | 'bkash';
type GatewaySessionStatus = 'initiated' | 'verified' | 'failed' | 'cancelled';

interface GatewaySession {
  sessionId: string;
  tranId: string;
  paymentId: string;
  listingId: string;
  listingTitle: string;
  inquiryId?: string;
  provider: GatewayProvider;
  method: 'bKash' | 'Nagad' | 'Rocket' | 'Card';
  paymentType: 'advance_booking' | 'monthly_rent';
  amount: number;
  payerName: string;
  payerPhone: string;
  payerEmail: string;
  gatewayMode: 'live' | 'sandbox';
  status: GatewaySessionStatus;
  trxId?: string;
  valId?: string;
  bankTranId?: string;
  gatewayPaymentId?: string;
  createdAt: string;
  verifiedAt?: string;
  expiresAt: number;
}

const MAX_SESSIONS = 2000;
const gatewaySessions = new Map<string, GatewaySession>();
const tranIdIndex = new Map<string, string>();

function pruneSessionsIfNeeded() {
  const now = Date.now();
  for (const [id, session] of gatewaySessions.entries()) {
    if (session.expiresAt < now || gatewaySessions.size > MAX_SESSIONS) {
      gatewaySessions.delete(id);
      tranIdIndex.delete(session.tranId);
    } else if (gatewaySessions.size <= MAX_SESSIONS * 0.8) {
      break;
    }
  }
}

function signSessionPayload(sessionId: string, tranId: string, amount: number): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${sessionId}:${tranId}:${amount}`)
    .digest('hex');
}

function timingSafeHexCompare(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

function hasSslCommerzCredentials(): boolean {
  return Boolean(
    process.env.SSLCOMMERZ_STORE_ID?.trim() &&
      process.env.SSLCOMMERZ_STORE_PASSWORD?.trim()
  );
}

function hasBkashCredentials(): boolean {
  return Boolean(
    process.env.BKASH_APP_KEY?.trim() &&
      process.env.BKASH_APP_SECRET?.trim() &&
      process.env.BKASH_USERNAME?.trim() &&
      process.env.BKASH_PASSWORD?.trim()
  );
}

function getSslCommerzBaseUrl(): string {
  const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX !== 'false';
  return isSandbox ? 'https://sandbox.sslcommerz.com' : 'https://securepay.sslcommerz.com';
}

function getBkashBaseUrl(): string {
  return (
    process.env.BKASH_BASE_URL?.trim().replace(/\/+$/, '') ||
    'https://tokenized.sandbox.bka.sh/v1.2.0-beta'
  );
}

function sanitizeShortText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function isSafeHttpsGatewayUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function initiateSslCommerzLive(
  session: GatewaySession,
  baseUrl: string
): Promise<{ gatewayUrl: string; sessionKey?: string }> {
  const sslBase = getSslCommerzBaseUrl();
  const form = new URLSearchParams({
    store_id: process.env.SSLCOMMERZ_STORE_ID!.trim(),
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD!.trim(),
    total_amount: String(session.amount),
    currency: 'BDT',
    tran_id: session.tranId,
    success_url: `${baseUrl}/api/payments/callback/sslcommerz?outcome=success`,
    fail_url: `${baseUrl}/api/payments/callback/sslcommerz?outcome=fail`,
    cancel_url: `${baseUrl}/api/payments/callback/sslcommerz?outcome=cancel`,
    ipn_url: `${baseUrl}/api/payments/webhook/sslcommerz`,
    shipping_method: 'NO',
    product_name: session.listingTitle || 'House Rental Payment',
    product_category: 'RealEstate',
    product_profile: 'general',
    cus_name: session.payerName,
    cus_email: session.payerEmail || 'tenant@basabari.local',
    cus_add1: 'Dhaka, Bangladesh',
    cus_city: 'Dhaka',
    cus_country: 'Bangladesh',
    cus_phone: session.payerPhone,
    value_a: session.paymentId,
    value_b: session.listingId,
    value_c: session.inquiryId || '',
  });

  const resp = await fetch(`${sslBase}/gwprocess/v4/api.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  if (!resp.ok) {
    throw new Error(`SSLCommerz gateway HTTP ${resp.status}`);
  }

  const data = (await resp.json()) as {
    status?: string;
    GatewayPageURL?: string;
    sessionkey?: string;
    failedreason?: string;
  };

  if (data.status !== 'SUCCESS' || !isSafeHttpsGatewayUrl(data.GatewayPageURL)) {
    throw new Error(data.failedreason || 'SSLCommerz session initiation failed');
  }

  return { gatewayUrl: data.GatewayPageURL, sessionKey: data.sessionkey };
}

async function validateSslCommerzOrder(valId: string): Promise<{
  valid: boolean;
  tranId?: string;
  bankTranId?: string;
  amount?: number;
}> {
  const sslBase = getSslCommerzBaseUrl();
  const params = new URLSearchParams({
    val_id: valId,
    store_id: process.env.SSLCOMMERZ_STORE_ID!.trim(),
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD!.trim(),
    format: 'json',
  });

  const resp = await fetch(
    `${sslBase}/validator/api/validationserverAPI.php?${params.toString()}`
  );
  if (!resp.ok) return { valid: false };
  const data = (await resp.json()) as {
    status?: string;
    tran_id?: string;
    bank_tran_id?: string;
    amount?: string;
  };

  const valid = data.status === 'VALID' || data.status === 'VALIDATED';
  return {
    valid,
    tranId: data.tran_id,
    bankTranId: data.bank_tran_id,
    amount: data.amount ? Number(data.amount) : undefined,
  };
}

async function getBkashGrantToken(): Promise<string> {
  const bkashBase = getBkashBaseUrl();
  const resp = await fetch(`${bkashBase}/tokenized/checkout/token/grant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      username: process.env.BKASH_USERNAME!.trim(),
      password: process.env.BKASH_PASSWORD!.trim(),
    },
    body: JSON.stringify({
      app_key: process.env.BKASH_APP_KEY!.trim(),
      app_secret: process.env.BKASH_APP_SECRET!.trim(),
    }),
  });

  if (!resp.ok) {
    throw new Error(`bKash token grant HTTP ${resp.status}`);
  }

  const data = (await resp.json()) as { id_token?: string; statusMessage?: string };
  if (!data.id_token) {
    throw new Error(data.statusMessage || 'bKash token grant failed');
  }
  return data.id_token;
}

async function initiateBkashLive(
  session: GatewaySession,
  baseUrl: string
): Promise<{ gatewayUrl: string; paymentID: string }> {
  const bkashBase = getBkashBaseUrl();
  const idToken = await getBkashGrantToken();
  const resp = await fetch(`${bkashBase}/tokenized/checkout/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: idToken,
      'X-APP-Key': process.env.BKASH_APP_KEY!.trim(),
    },
    body: JSON.stringify({
      mode: '0011',
      payerReference: session.payerPhone,
      callbackURL: `${baseUrl}/api/payments/callback/bkash?tran_id=${encodeURIComponent(session.tranId)}`,
      amount: String(session.amount),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: session.tranId,
    }),
  });

  if (!resp.ok) {
    throw new Error(`bKash create payment HTTP ${resp.status}`);
  }

  const data = (await resp.json()) as {
    bkashURL?: string;
    paymentID?: string;
    statusMessage?: string;
  };

  if (!data.paymentID || !isSafeHttpsGatewayUrl(data.bkashURL)) {
    throw new Error(data.statusMessage || 'bKash payment session failed');
  }

  return { gatewayUrl: data.bkashURL, paymentID: data.paymentID };
}

async function executeBkashLive(paymentID: string): Promise<{
  completed: boolean;
  trxID?: string;
  amount?: number;
}> {
  const bkashBase = getBkashBaseUrl();
  const idToken = await getBkashGrantToken();
  const resp = await fetch(`${bkashBase}/tokenized/checkout/execute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: idToken,
      'X-APP-Key': process.env.BKASH_APP_KEY!.trim(),
    },
    body: JSON.stringify({ paymentID }),
  });
  if (!resp.ok) return { completed: false };
  const data = (await resp.json()) as {
    transactionStatus?: string;
    trxID?: string;
    amount?: string;
  };
  return {
    completed: data.transactionStatus === 'Completed',
    trxID: data.trxID,
    amount: data.amount ? Number(data.amount) : undefined,
  };
}

function verifyWebhookHmacHeader(req: Request, rawBodyPayload: string): boolean {
  const configuredSecret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!configuredSecret || configuredSecret.length < 16) {
    return false;
  }
  const providedSig = sanitizeShortText(req.headers['x-webhook-signature'], 128);
  if (!providedSig) return false;
  const expectedSig = crypto
    .createHmac('sha256', configuredSecret)
    .update(rawBodyPayload)
    .digest('hex');
  return timingSafeHexCompare(providedSig.toLowerCase(), expectedSig.toLowerCase());
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Healthcheck
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'house-rental-api', timestamp: new Date().toISOString() });
  });

  // Public gateway capabilities (never exposes keys/passwords/secrets)
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const sslLive = hasSslCommerzCredentials();
    const bkashLive = hasBkashCredentials();
    res.json({
      sslcommerzConfigured: sslLive,
      bkashConfigured: bkashLive,
      isSandbox:
        (!sslLive && !bkashLive) || process.env.SSLCOMMERZ_IS_SANDBOX !== 'false',
      providers: [
        {
          id: 'sslcommerz',
          label: 'SSLCommerz Checkout (bKash / Nagad / Rocket / Cards)',
          mode: sslLive ? 'live' : 'sandbox',
        },
        {
          id: 'bkash',
          label: 'bKash Tokenized Checkout',
          mode: bkashLive ? 'live' : 'sandbox',
        },
      ],
    });
  });

  // Initiate automated gateway checkout session
  app.post('/api/payments/initiate', async (req: Request, res: Response) => {
    try {
      pruneSessionsIfNeeded();

      const body = (req.body || {}) as Record<string, unknown>;
      const listingId = sanitizeShortText(body.listingId, 128);
      const listingTitle = sanitizeShortText(body.listingTitle, 200) || 'বাসা ভাড়া পেমেন্ট';
      const inquiryId = sanitizeShortText(body.inquiryId, 128) || undefined;
      const payerName = sanitizeShortText(body.payerName, 100);
      const payerPhone = sanitizeShortText(body.payerPhone, 30);
      const payerEmail = sanitizeShortText(body.payerEmail, 120) || 'tenant@basabari.local';

      const method = sanitizeShortText(body.method, 20) as GatewaySession['method'];
      const paymentType = sanitizeShortText(body.paymentType, 30) as GatewaySession['paymentType'];
      const providerInput = sanitizeShortText(body.provider, 20);
      const provider: GatewayProvider = providerInput === 'bkash' ? 'bkash' : 'sslcommerz';

      const amount = Math.round(Number(body.amount));

      if (!listingId) {
        res.status(400).json({ error: 'সঠিক বাসার আইডি (listingId) প্রয়োজন।' });
        return;
      }
      if (!payerName || payerPhone.length < 6) {
        res.status(400).json({ error: 'ভাড়াটিয়ার নাম এবং সঠিক মোবাইল নম্বর দিন।' });
        return;
      }
      if (!Number.isFinite(amount) || amount < 10 || amount > 5000000) {
        res.status(400).json({ error: 'পেমেন্টের পরিমাণ ১০ থেকে ৫০,০০,০০০ টাকার মধ্যে হতে হবে।' });
        return;
      }
      if (!['bKash', 'Nagad', 'Rocket', 'Card'].includes(method)) {
        res.status(400).json({ error: 'অসমর্থিত পেমেন্ট মাধ্যম।' });
        return;
      }
      if (!['advance_booking', 'monthly_rent'].includes(paymentType)) {
        res.status(400).json({ error: 'অসমর্থিত পেমেন্ট ধরন।' });
        return;
      }

      const sessionId = `gws-${crypto.randomUUID()}`;
      const tranId = `BBV-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;
      const paymentId =
        sanitizeShortText(body.paymentId, 128) ||
        `pay-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

      const useLiveSsl = provider === 'sslcommerz' && hasSslCommerzCredentials();
      const useLiveBkash = provider === 'bkash' && hasBkashCredentials();
      const gatewayMode: 'live' | 'sandbox' = useLiveSsl || useLiveBkash ? 'live' : 'sandbox';

      const session: GatewaySession = {
        sessionId,
        tranId,
        paymentId,
        listingId,
        listingTitle,
        inquiryId,
        provider,
        method,
        paymentType,
        amount,
        payerName,
        payerPhone,
        payerEmail,
        gatewayMode,
        status: 'initiated',
        createdAt: new Date().toISOString(),
        expiresAt: Date.now() + 30 * 60 * 1000, // 30 minutes
      };

      const baseUrl = getAppBaseUrl(req);
      let gatewayUrl: string | null = null;

      if (useLiveSsl) {
        const sslResult = await initiateSslCommerzLive(session, baseUrl);
        gatewayUrl = sslResult.gatewayUrl;
      } else if (useLiveBkash) {
        const bkashResult = await initiateBkashLive(session, baseUrl);
        gatewayUrl = bkashResult.gatewayUrl;
        session.gatewayPaymentId = bkashResult.paymentID;
      }

      gatewaySessions.set(sessionId, session);
      tranIdIndex.set(tranId, sessionId);

      const signature = signSessionPayload(sessionId, tranId, amount);

      res.status(201).json({
        sessionId,
        tranId,
        paymentId,
        provider,
        gatewayMode,
        amount,
        signature,
        gatewayUrl,
        expiresAt: session.expiresAt,
      });
    } catch (error) {
      console.error('Payment initiate error:', error);
      res.status(502).json({
        error: 'পেমেন্ট গেটওয়ে সেশন শুরু করা যায়নি। অনুগ্রহ করে পরে চেষ্টা করুন।',
      });
    }
  });

  // Complete a signed Sandbox Checkout Session (simulates gateway + webhook callback safely)
  app.post('/api/payments/sandbox/complete', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const sessionId = sanitizeShortText(body.sessionId, 128);
    const tranId = sanitizeShortText(body.tranId, 128);
    const signature = sanitizeShortText(body.signature, 128);
    const action = sanitizeShortText(body.action, 20) || 'approve';

    const session = gatewaySessions.get(sessionId);
    if (!session || session.tranId !== tranId) {
      res.status(404).json({ error: 'গেটওয়ে সেশন খুঁজে পাওয়া যায়নি বা মেয়াদ শেষ হয়েছে।' });
      return;
    }

    if (session.expiresAt < Date.now()) {
      res.status(410).json({ error: 'পেমেন্ট সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় শুরু করুন।' });
      return;
    }

    if (session.gatewayMode !== 'sandbox') {
      res.status(403).json({ error: 'লাইভ গেটওয়ে সেশন স্যান্ডবক্স এন্ডপয়েন্ট দিয়ে সম্পন্ন করা যাবে না।' });
      return;
    }

    const expectedSignature = signSessionPayload(session.sessionId, session.tranId, session.amount);
    if (!timingSafeHexCompare(signature, expectedSignature)) {
      res.status(403).json({ error: 'অবৈধ সেশন সিগনেচার।' });
      return;
    }

    if (action === 'cancel') {
      session.status = 'cancelled';
      res.json({ status: 'cancelled', tranId: session.tranId });
      return;
    }

    if (session.status === 'verified') {
      res.json({
        status: 'verified',
        tranId: session.tranId,
        trxId: session.trxId,
        valId: session.valId,
        provider: session.provider,
        gatewayMode: session.gatewayMode,
        amount: session.amount,
        verifiedAt: session.verifiedAt,
      });
      return;
    }

    const prefix = session.provider === 'bkash' ? 'BKH' : 'SSL';
    session.status = 'verified';
    session.trxId = `${prefix}${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    session.valId = `VAL${Date.now().toString().slice(-6)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    session.verifiedAt = new Date().toISOString();

    res.json({
      status: 'verified',
      tranId: session.tranId,
      trxId: session.trxId,
      valId: session.valId,
      provider: session.provider,
      gatewayMode: session.gatewayMode,
      amount: session.amount,
      verifiedAt: session.verifiedAt,
    });
  });

  // SSLCommerz IPN / Webhook Receiver (verifies via SSLCommerz Order Validation API or HMAC secret)
  app.post('/api/payments/webhook/sslcommerz', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const tranId = sanitizeShortText(body.tran_id, 128);
      const valId = sanitizeShortText(body.val_id, 128);
      const status = sanitizeShortText(body.status, 30);

      if (!tranId) {
        res.status(400).json({ error: 'Missing tran_id' });
        return;
      }

      const sessionId = tranIdIndex.get(tranId);
      const session = sessionId ? gatewaySessions.get(sessionId) : undefined;

      if (hasSslCommerzCredentials() && valId) {
        const validation = await validateSslCommerzOrder(valId);
        if (!validation.valid) {
          if (session) session.status = 'failed';
          res.status(400).json({ error: 'SSLCommerz order validation failed' });
          return;
        }
        if (session) {
          if (validation.amount && Math.round(validation.amount) !== session.amount) {
            res.status(400).json({ error: 'Amount mismatch' });
            return;
          }
          session.status = 'verified';
          session.valId = valId;
          session.bankTranId = validation.bankTranId;
          session.trxId = validation.bankTranId || valId;
          session.verifiedAt = new Date().toISOString();
        }
        res.json({ received: true, verified: true, tranId, valId });
        return;
      }

      // Custom/Sandbox webhook calls MUST carry a valid HMAC signature
      const rawPayload = JSON.stringify({ tran_id: tranId, val_id: valId, status });
      if (!verifyWebhookHmacHeader(req, rawPayload)) {
        res.status(401).json({ error: 'Unauthorized webhook signature' });
        return;
      }

      if (session && (status === 'VALID' || status === 'VALIDATED')) {
        session.status = 'verified';
        session.valId = valId || `VAL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        session.trxId = sanitizeShortText(body.bank_tran_id, 60) || session.valId;
        session.verifiedAt = new Date().toISOString();
      } else if (session) {
        session.status = 'failed';
      }

      res.json({ received: true, verified: session?.status === 'verified', tranId });
    } catch (error) {
      console.error('SSLCommerz webhook error:', error);
      res.status(500).json({ error: 'Webhook processing error' });
    }
  });

  // SSLCommerz Browser Redirect Callback (POST from SSLCommerz gateway -> safe relative redirect)
  app.all('/api/payments/callback/sslcommerz', async (req: Request, res: Response) => {
    const outcome = sanitizeShortText(req.query.outcome, 20);
    const body = (req.body || {}) as Record<string, unknown>;
    const tranId =
      sanitizeShortText(body.tran_id, 128) || sanitizeShortText(req.query.tran_id, 128);
    const valId = sanitizeShortText(body.val_id, 128);

    const sessionId = tranId ? tranIdIndex.get(tranId) : undefined;
    const session = sessionId ? gatewaySessions.get(sessionId) : undefined;

    let finalStatus = outcome === 'success' ? 'pending_validation' : outcome || 'failed';

    if (outcome === 'success' && valId && hasSslCommerzCredentials()) {
      try {
        const validation = await validateSslCommerzOrder(valId);
        if (validation.valid && session) {
          session.status = 'verified';
          session.valId = valId;
          session.bankTranId = validation.bankTranId;
          session.trxId = validation.bankTranId || valId;
          session.verifiedAt = new Date().toISOString();
          finalStatus = 'success';
        } else {
          finalStatus = 'failed';
        }
      } catch {
        finalStatus = 'failed';
      }
    } else if (session && (outcome === 'fail' || outcome === 'cancel')) {
      session.status = outcome === 'cancel' ? 'cancelled' : 'failed';
    }

    const safeQuery = new URLSearchParams({
      payment_status: finalStatus,
      ...(tranId ? { tran_id: tranId } : {}),
    });
    res.redirect(303, `/?${safeQuery.toString()}`);
  });

  // bKash Tokenized Checkout Webhook Receiver
  app.post('/api/payments/webhook/bkash', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const paymentID = sanitizeShortText(body.paymentID, 128);
      const tranId = sanitizeShortText(body.merchantInvoiceNumber || body.tran_id, 128);
      const sessionId = tranId ? tranIdIndex.get(tranId) : undefined;
      const session = sessionId ? gatewaySessions.get(sessionId) : undefined;

      if (hasBkashCredentials() && paymentID) {
        const executed = await executeBkashLive(paymentID);
        if (!executed.completed) {
          if (session) session.status = 'failed';
          res.status(400).json({ error: 'bKash payment execution not completed' });
          return;
        }
        if (session) {
          session.status = 'verified';
          session.gatewayPaymentId = paymentID;
          session.trxId = executed.trxID || paymentID;
          session.verifiedAt = new Date().toISOString();
        }
        res.json({ received: true, verified: true, paymentID, trxID: executed.trxID });
        return;
      }

      const rawPayload = JSON.stringify({ paymentID, tran_id: tranId });
      if (!verifyWebhookHmacHeader(req, rawPayload)) {
        res.status(401).json({ error: 'Unauthorized webhook signature' });
        return;
      }

      if (session) {
        session.status = 'verified';
        session.trxId =
          sanitizeShortText(body.trxID, 60) ||
          `BKH${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        session.verifiedAt = new Date().toISOString();
      }
      res.json({ received: true, verified: Boolean(session), tranId });
    } catch (error) {
      console.error('bKash webhook error:', error);
      res.status(500).json({ error: 'bKash webhook error' });
    }
  });

  // bKash Browser Callback
  app.get('/api/payments/callback/bkash', async (req: Request, res: Response) => {
    const paymentID = sanitizeShortText(req.query.paymentID, 128);
    const status = sanitizeShortText(req.query.status, 30);
    const tranId = sanitizeShortText(req.query.tran_id, 128);
    const sessionId = tranId ? tranIdIndex.get(tranId) : undefined;
    const session = sessionId ? gatewaySessions.get(sessionId) : undefined;

    let finalStatus = 'failed';
    if (status === 'success' && paymentID && hasBkashCredentials()) {
      try {
        const executed = await executeBkashLive(paymentID);
        if (executed.completed && session) {
          session.status = 'verified';
          session.gatewayPaymentId = paymentID;
          session.trxId = executed.trxID || paymentID;
          session.verifiedAt = new Date().toISOString();
          finalStatus = 'success';
        }
      } catch {
        finalStatus = 'failed';
      }
    } else if (status === 'cancel' && session) {
      session.status = 'cancelled';
      finalStatus = 'cancel';
    }

    const safeQuery = new URLSearchParams({
      payment_status: finalStatus,
      ...(tranId ? { tran_id: tranId } : {}),
    });
    res.redirect(303, `/?${safeQuery.toString()}`);
  });

  // Verify transaction status from server store
  app.get('/api/payments/verify/:tranId', (req: Request, res: Response) => {
    const tranId = sanitizeShortText(req.params.tranId, 128);
    const sessionId = tranIdIndex.get(tranId);
    const session = sessionId ? gatewaySessions.get(sessionId) : undefined;

    if (!session) {
      res.status(404).json({ error: 'ট্রানজাকশন পাওয়া যায়নি।' });
      return;
    }

    res.json({
      status: session.status,
      tranId: session.tranId,
      paymentId: session.paymentId,
      listingId: session.listingId,
      inquiryId: session.inquiryId,
      provider: session.provider,
      method: session.method,
      paymentType: session.paymentType,
      gatewayMode: session.gatewayMode,
      amount: session.amount,
      trxId: session.trxId,
      valId: session.valId,
      verifiedAt: session.verifiedAt,
    });
  });

  // Ensure unmatched API routes return JSON 404 instead of index.html
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`House Rental server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

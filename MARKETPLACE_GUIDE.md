# বাণিজ্যিক ডিপ্লয়মেন্ট ও মার্কেটপ্লেস সেটআপ গাইড (`---House-Rental`)

এই গাইডটি PropTech উদ্যোক্তা, রিয়েল-এস্টেট এজেন্সি এবং কোড ক্রেতাদের জন্য তৈরি করা হয়েছে—যাতে প্রজেক্টটি **১-ক্লিকে নিজস্ব ব্র্যান্ডে** সেটআপ, কাস্টমাইজ এবং প্রোডাকশনে লাইভ করা যায়।

---

## ১. আর্কিটেকচার ওভারভিউ

| স্তর | প্রযুক্তি ও দায়িত্ব |
| :--- | :--- |
| **Frontend SPA** | React 19, TypeScript, Tailwind CSS 4, Vite 6, PWA + Capacitor 8 Android APK |
| **Backend API & Gateway** | Express (`server.ts`, Port 3000) — পেমেন্ট সেশন তৈরি, ওয়েব-হুক ভেরিফিকেশন ও SPA সার্ভিং |
| **Database & Auth** | Firebase Firestore (`listings`, `inquiries`, `messages`, `payments`, `notifications`, `users`, `admins`) + Google Auth |
| **Payment Flow** | ডুয়াল-মোড: **অটোমেটেড গেটওয়ে** (SSLCommerz / bKash Tokenized API + Sandbox) ও **ম্যানুয়াল TrxID ভেরিফিকেশন** |

---

## ২. লোকাল ডেভেলপমেন্ট সেটআপ

```bash
# ১. প্রজেক্ট ডিপেন্ডেন্সি ইনস্টল করুন
npm install

# ২. এনভায়রনমেন্ট টেমপ্লেট কপি করুন
cp .env.example .env

# ৩. ডেভেলপমেন্ট সার্ভার (Express + Vite Middleware) চালু করুন
npm run dev
```

ডিফল্টভাবে সার্ভার `http://localhost:3000`-এ চালু হবে।

---

## ৩. এনভায়রনমেন্ট ভেরিয়েবল কনফিগারেশন (`.env`)

সব ভেরিয়েবলের বিস্তারিত টেমপ্লেট `.env.example`-এ দেওয়া আছে:

### ক. পাবলিক ক্লায়েন্ট কনফিগ (`VITE_` প্রিফিক্স)
- `VITE_GOOGLE_MAPS_API_KEY`: ইন্টারঅ্যাক্টিভ Google Maps পিনের জন্য।
- `VITE_FIREBASE_*`: নতুন Firebase প্রজেক্টে মাইগ্রেট করার জন্য (অথবা সরাসরি `firebase-applet-config.json` আপডেট করুন)।

### খ. সার্ভার-অনলি গোপন ক্রেডেনশিয়াল (কখনও `VITE_` ব্যবহার করবেন না)
| ভেরিয়েবল | ব্যবহার |
| :--- | :--- |
| `APP_URL` | আপনার লাইভ ডোমেইন (`https://yourdomain.com`) — গেটওয়ে রিডাইরেক্ট ও IPN URL তৈরিতে ব্যবহৃত হয় |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz মার্চেন্ট স্টোর আইডি |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz স্টোর পাসওয়ার্ড (শুধুমাত্র `server.ts`-এ ব্যবহৃত) |
| `SSLCOMMERZ_IS_SANDBOX` | পরীক্ষার জন্য `true`, লাইভ পেমেন্টের জন্য `false` |
| `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD` | bKash Tokenized Checkout API ক্রেডেনশিয়াল |
| `BKASH_BASE_URL` | স্যান্ডবক্স: `https://tokenized.sandbox.bka.sh/v1.2.0-beta`, প্রোডাকশন: `https://tokenized.pay.bka.sh/v1.2.0-beta` |
| `PAYMENT_WEBHOOK_SECRET` | কাস্টম ওয়েব-হুক HMAC-SHA256 সিগনেচার যাচাইয়ের গোপন কী (`openssl rand -hex 32`) |

> **সিকিউরিটি সতর্কতা:** `.env` ফাইল কখনই Git-এ কমিট করবেন না এবং কোনো গেটওয়ে পাসওয়ার্ড বা অ্যাপ সিক্রেট ফ্রন্টএন্ড কোডে (`VITE_`) রাখবেন না।

---

## ৪. অটোমেটেড পেমেন্ট গেটওয়ে ও ওয়েব-হুক ফ্লো

`server.ts`-এ নিচের এন্ডপয়েন্টগুলো বিল্ট-ইন রয়েছে:

1. `GET /api/payments/config` — কোন কোন গেটওয়ে লাইভ/স্যান্ডবক্স মোডে আছে তা নিরাপদভাবে জানায় (কোনো সিক্রেট ছাড়াই)।
2. `POST /api/payments/initiate` — ভাড়াটিয়ার তথ্য ও টাকার পরিমাণ যাচাই করে SSLCommerz বা bKash সেশন শুরু করে। ক্রেডেনশিয়াল না থাকলে সার্ভার-সাইনড **Sandbox Checkout** তৈরি করে।
3. `POST /api/payments/sandbox/complete` — HMAC সিগনেচার যাচাই করে স্যান্ডবক্স পেমেন্ট অনুমোদন ও ভেরিফিকেশন সম্পন্ন করে।
4. `POST /api/payments/webhook/sslcommerz` — SSLCommerz IPN রিসিভ করে এবং `validationserverAPI.php` কল করে অথবা `x-webhook-signature` যাচাই করে।
5. `POST /api/payments/webhook/bkash` — bKash কলব্যাক রিসিভ করে `tokenized/checkout/execute` এর মাধ্যমে আসল পেমেন্ট কনফার্ম করে।
6. `GET /api/payments/verify/:tranId` — সার্ভার মেমোরি থেকে যাচাইকৃত ট্রানজাকশন স্টেটাস রিটার্ন করে।

### গেটওয়ে ড্যাশবোর্ডে সেট করার ওয়েব-হুক URL:
- **SSLCommerz IPN URL:** `https://YOUR_DOMAIN/api/payments/webhook/sslcommerz`
- **bKash Callback URL:** `https://YOUR_DOMAIN/api/payments/callback/bkash`

---

## ৫. Firebase ও হোস্টিং ডিপ্লয়মেন্ট

### ক. Firebase সেটআপ
1. **Firebase Console**-এ আপনার প্রজেক্ট তৈরি করে **Firestore Database** ও **Google Authentication** চালু করুন।
2. **Authentication → Settings → Authorized domains**-এ আপনার প্রোডাকশন ডোমেইন (যেমন `yourdomain.com`, `*.vercel.app`) যোগ করুন।
3. **Security Rules:** `firestore.rules` ডিপ্লয় করুন যাতে পেমেন্ট স্ট্যাটাস কেবল অনুমোদিত অ্যাডমিন ও বাড়িওয়ালা পরিবর্তন করতে পারেন।
4. **সুপার অ্যাডমিন ইমেইল:** `src/utils/adminConfig.ts` ও `firestore.rules`-এ ডিফল্ট সুপার অ্যাডমিন ইমেইলটি আপনার ক্লায়েন্টের ইমেইলে পরিবর্তন করুন।

### খ. Node.js প্রোডাকশন বিল্ড (Cloud Run / Railway / Render / VPS)
```bash
npm run lint
npm run build
NODE_ENV=production npm start
```
(`npm start` কমান্ড `node server.ts` চালায়, যা `dist/` ফোল্ডার এবং `/api/*` রুট একসাথে পোর্ট `3000`-এ সার্ভ করে।)

---

## ৬. ক্রেতা / হোয়াইট-লেবেল হ্যান্ডওভার চেকলিস্ট

- [ ] `metadata.json` ও `index.html`-এ কোম্পানির নাম, লোগো ও বর্ণনা আপডেট করুন
- [ ] `public/logo.jpg`, `icon-192.png`, `icon-512.png` পরিবর্তন করুন
- [ ] `src/utils/adminConfig.ts` ও `firestore.rules`-এ অ্যাডমিন ইমেইল আপডেট করুন
- [ ] `.env`-এ লাইভ `SSLCOMMERZ_*` বা `BKASH_*` ও `PAYMENT_WEBHOOK_SECRET` বসান
- [ ] `npm run cap:build` চালিয়ে ক্লায়েন্টের ব্র্যান্ডেড Android APK জেনারেট করুন (`README_ANDROID_RELEASE.md` দেখুন)

<div align="center">
  <img src="public/logo.jpg" alt="বাসা বাড়ি ভাড়া লোগো" width="96" height="96" style="border-radius: 20px;" />
  <h1>বাসা বাড়ি ভাড়া — House Rental Platform (---House-Rental)</h1>
  <p><strong>বাড়িওয়ালা ও ভাড়াটিয়াদের জন্য রিয়েল-টাইম চ্যাট, ক্লাস্টার ম্যাপ ভিউ, উইশলিস্ট, এডমিন প্যানেল, PDF রিপোর্ট ও Android APK সাপোর্টসহ পূর্ণাঙ্গ আধুনিক বাড়ি ভাড়া প্ল্যাটফর্ম</strong></p>

  <p>
    <img src="https://img.shields.io/badge/React-19-059669?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-0f172a?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-0ea5e9?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Firebase-Firestore_%26_Auth-f59e0b?style=for-the-badge&logo=firebase&logoColor=white" alt="Firebase" />
    <img src="https://img.shields.io/badge/PWA_%26_Android-Capacitor_8-10b981?style=for-the-badge&logo=android&logoColor=white" alt="Capacitor Android" />
    <img src="https://img.shields.io/badge/Vercel-Ready-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel Ready" />
  </p>
</div>

<p align="center">
  <img src="src/assets/images/readme_hero_banner_1795850266317.jpg" alt="বাসা বাড়ি ভাড়া হিরো ব্যানার" width="100%" />
</p>

---

## 🛠️ Tech Stack & Architecture

- **Frontend:** React 19, TypeScript, Tailwind CSS
- **Backend & Payment Server:** Express (`server.ts`, Port 3000) + Automated bKash & SSLCommerz Webhook Architecture
- **Database & Auth:** Firebase Firestore (Real-time DB), Firebase Authentication
- **Maps & Location:** Interactive Cluster Map View (`@vis.gl/react-google-maps` + offline spatial clustering)
- **Communication:** Real-time Inquiry Chat (`inquiries/{id}/messages`) & In-App Notifications (`notifications`)
- **Saved Listings:** Wishlist & Favorite System with LocalStorage + Firestore profile sync
- **Platform Support:** PWA (Progressive Web App) & Android APK Build Support (Capacitor 8)
- **Management:** Role-Based Admin Control Panel (Listing verification, Featured moderation, Payment audit, Inquiry & User management)

---

## ✨ অ্যাপ প্রিভিউ ও ইন্টারফেস

<p align="center">
  <img src="src/assets/images/readme_app_showcase_1795850266418.jpg" alt="ডেস্কটপ ও মোবাইল অ্যাপ প্রিভিউ" width="100%" />
</p>

মোবাইল এবং ডেস্কটপ—উভয় স্ক্রিনের জন্যই নিখুঁতভাবে অপ্টিমাইজ করা। মোবাইলে থাকছে **সাইডবার ড্রয়ার** এবং বটম নেভিগেশন বার, যাতে কোনো বাটন স্ক্রিনের বাইরে চলে না যায়।

---

## 🚀 মূল ফিচারসমূহ (Core Features)

<p align="center">
  <img src="src/assets/images/readme_features_banner_1795850266097.jpg" alt="বাসা বাড়ি ভাড়া মূল সুবিধাসমূহ" width="100%" />
</p>

| ফিচার | বিবরণ |
| :--- | :--- |
| 🏠 **স্মার্ট বাসা খোঁজা ও ফিল্টার** | এলাকা, ভাড়ার সীমা, বেডরুম সংখ্যা, গ্যাস সুবিধা, লিফট ও পার্কিং অনুযায়ী দ্রুত ফিল্টার |
| 🗺️ **ক্লাস্টার ম্যাপ ভিউ (Cluster Map)** | জনপ্রিয় এলাকায় একাধিক বাসা থাকলে স্বয়ংক্রিয় ক্লাস্টার ব্যাজ ও জুম-ইন পিন এক্সপ্লোরার |
| 💳 **অটোমেটেড ও ম্যানুয়াল পেমেন্ট** | SSLCommerz / bKash Tokenized Checkout ওয়েব-হুক (স্যান্ডবক্স + লাইভ) ও ম্যানুয়াল TrxID ভেরিফিকেশন |
| 🔔 **রিয়েল-টাইম নোটিফিকেশন** | নতুন আবেদন, পেমেন্ট ভেরিফিকেশন, বুকিং স্ট্যাটাস ও চ্যাট বার্তার তাৎক্ষণিক অ্যালার্ট |
| ❤️ **উইশলিস্ট ও পছন্দের তালিকা** | ১-ক্লিকে পছন্দের বাসা সেভ করা এবং ব্রাউজার + ক্লাউড প্রোফাইলে সিঙ্ক রাখা |
| 📸 **ছবি ও লোকেশনসহ বিজ্ঞাপন** | ক্যামেরা বা গ্যালারি থেকে ছবি আপলোড ও লোকেশন পিনসহ বাসা পোস্ট |
| 💬 **রিয়েল-টাইম চ্যাট (Firestore)** | প্রতিটি আবেদনপত্রে (Inquiry) বাড়িওয়ালা ও ভাড়াটিয়ার মধ্যে তাৎক্ষণিক লাইভ চ্যাট |
| 🛡️ **এডমিন কন্ট্রোল প্যানেল** | অনুমোদিত এডমিনদের জন্য বিজ্ঞাপন যাচাই, পেমেন্ট অনুমোদন, আবেদন ও ব্যবহারকারী ম্যানেজমেন্ট |
| 📄 **PDF আবেদন সারসংক্ষেপ** | বাড়িওয়ালাদের রেকর্ড সংরক্ষণের জন্য ১-ক্লিকে বাংলা সাপোর্টেড PDF রিপোর্ট ডাউনলোড |
| 🔐 **সকল Google একাউন্ট লগইন** | যেকোনো Gmail / Google Workspace একাউন্ট দিয়ে পপআপ বা মোবাইল Redirect লগইন ও মাল্টি-একাউন্ট সুইচ |
| ✉️ **Gmail ও দৈনিক ইমেইল ডাইজেস্ট** | ভাড়াটিয়াদের আবেদন সরাসরি Gmail-এ পাঠানো এবং প্রোফাইলে দৈনিক ইমেইল সারসংক্ষেপ টগল |
| 👥 **Google Contacts ইন্টিগ্রেশন** | People API ব্যবহার করে ভাড়াটিয়া ও বাড়িওয়ালাদের ফোন নম্বর সরাসরি সেভ ও সিঙ্ক |
| 🔗 **সোশ্যাল শেয়ার (Web Share API)** | WhatsApp, Messenger ও অন্যান্য অ্যাপে সরাসরি বাসা ভাড়ার লিংক ও ডিপ-লিংক শেয়ার |
| 📱 **PWA ও Android APK বিল্ড** | PWABuilder-রেডি অফলাইন PWA এবং GitHub Actions-এ স্বয়ংক্রিয় `BashaBariVara.apk` রিলিজ |

---

## 👨‍💻 Creator & Software Architect

- **Lead Software Architect:** **Sheikh Farid** (Sirajganj, Bangladesh)
- **GitHub Repository:** [rsk934128-dot/---House-Rental](https://github.com/rsk934128-dot/---House-Rental)
- **GitHub Profile:** [rsk934128-dot](https://github.com/rsk934128-dot)

---

## 🚀 Getting Started

প্রজেক্টটি লোকালে রান করতে নিচের ধাপগুলো অনুসরণ করুন:

```bash
# ১. রিপোজিটরি ক্লোন করুন
git clone https://github.com/rsk934128-dot/---House-Rental.git

# ২. প্রজেক্ট ফোল্ডারে প্রবেশ করুন
cd ---House-Rental

# ৩. ডিপেন্ডেন্সি ইনস্টল করুন
npm install

# ৪. এনভায়রনমেন্ট ও গেটওয়ে কনফিগারেশন তৈরি করুন (.env.example দেখুন)
cp .env.example .env

# ৫. ডেভেলপমেন্ট সার্ভার (Express API + Vite) চালু করুন
npm run dev

# প্রোডাকশন বিল্ড, টাইপ চেক ও সার্ভার রান করতে:
npm run lint
npm run build
NODE_ENV=production npm start
```

---

## 🌐 বাণিজ্যিক সেটআপ, পেমেন্ট ওয়েব-হুক ও ডিপ্লয়মেন্ট

- **বাণিজ্যিক ডিপ্লয়মেন্ট ও হ্যান্ডওভার গাইড:** [.env ও পেমেন্ট গেটওয়ে সেটআপ গাইড](MARKETPLACE_GUIDE.md) দেখুন।
- **Vercel / Node.js হোস্টিং:**
  1. আপনার রিপোজিটরি ডিপ্লয় করে `.env.example` অনুযায়ী এনভায়রনমেন্ট ভেরিয়েবল যুক্ত করুন (গোপন গেটওয়ে পাসওয়ার্ড কখনো `VITE_` প্রিফিক্সে রাখবেন না)।
  2. ডিপ্লয় সম্পন্ন হলে Google লগইন সচল রাখতে **Firebase Console → Authentication → Settings → Authorized domains**-এ আপনার লাইভ ডোমেইন যুক্ত করুন।
- **Android APK রিলিজ (GitHub Actions + Capacitor):** বিস্তারিত নির্দেশিকার জন্য [README_ANDROID_RELEASE.md](README_ANDROID_RELEASE.md) দেখুন।

---

## 📄 License

This project is open-source and available under the **MIT License**.

<p align="center">
  <sub>বাংলাদেশি বাড়িওয়ালা ও ভাড়াটিয়াদের জন্য নির্মিত • ❤️ <strong>বাসা বাড়ি ভাড়া (---House-Rental)</strong></sub>
</p>

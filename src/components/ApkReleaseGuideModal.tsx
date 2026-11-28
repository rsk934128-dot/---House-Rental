import React, { useState } from 'react';
import { 
  X, Smartphone, GitBranch, Download, CheckCircle2, Copy, 
  Check, ArrowRight, ShieldCheck, Terminal, Sparkles, AlertCircle, Globe, ExternalLink, Cloud 
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';

interface ApkReleaseGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApkReleaseGuideModal: React.FC<ApkReleaseGuideModalProps> = ({ isOpen, onClose }) => {
  const { bi } = useLanguage();
  const [activeTab, setActiveTab] = useState<'github' | 'phone_install' | 'pwa' | 'vercel'>('github');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (!isOpen) return null;

  const copyText = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden my-6 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-5 sm:p-6 shrink-0 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    {bi('GitHub থেকে Android APK রিলিজ গাইড', 'Android APK Release Guide via GitHub')}
                  </h2>
                  <span className="text-[10px] bg-emerald-500/30 text-emerald-300 font-semibold px-2 py-0.5 rounded-full border border-emerald-400/30">
                    {bi('অটোমেটেড CI/CD', 'Automated CI/CD')}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  {bi(
                    'GitHub Actions এর মাধ্যমে স্বয়ংক্রিয়ভাবে অ্যান্ড্রয়েড APK তৈরি ও রিলিজের সম্পূর্ণ নির্দেশিকা',
                    'Complete guide to automatically building and releasing the Android APK with GitHub Actions'
                  )}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 mt-5 border-t border-white/10 pt-3">
            <button
              onClick={() => setActiveTab('github')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                activeTab === 'github'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>{bi('১. GitHub এ APK রিলিজ', '1. GitHub APK Release')}</span>
            </button>
            <button
              onClick={() => setActiveTab('phone_install')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                activeTab === 'phone_install'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{bi('২. মোবাইলে APK ইনস্টল', '2. Mobile APK Install')}</span>
            </button>
            <button
              onClick={() => setActiveTab('pwa')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                activeTab === 'pwa'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{bi('৩. ব্রাউজার থেকে PWA', '3. Browser PWA')}</span>
            </button>
            <button
              id="tab-vercel-hosting"
              onClick={() => setActiveTab('vercel')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                activeTab === 'vercel'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{bi('৪. Vercel হোস্টিং', '4. Vercel Hosting')}</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-slate-700 text-xs sm:text-sm">
          
          {/* TAB 1: GitHub Release Workflow */}
          {activeTab === 'github' && (
            <div className="space-y-4">
              <div className="bg-emerald-50/80 border border-emerald-200 p-4 rounded-2xl flex items-start space-x-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 space-y-1">
                  <span className="font-bold text-emerald-900 block">
                    {bi('GitHub Actions স্বয়ংক্রিয় বিল্ড ফাইল প্রস্তুত!', 'GitHub Actions automated build workflow is ready!')}
                  </span>
                  <p>
                    {bi(
                      'আপনার প্রজেক্টে ',
                      'Your project already includes '
                    )}
                    <code className="bg-emerald-100 text-emerald-800 px-1 py-0.5 rounded font-mono">.github/workflows/build-apk.yml</code>
                    {bi(
                      ' ফাইলটি সফলভাবে যুক্ত করা হয়েছে। যখনই কোড গিটহাবে পুশ করবেন অথবা ভার্সন ট্যাগ দেবেন, GitHub স্বয়ংক্রিয়ভাবে অ্যান্ড্রয়েড APK কম্পাইল করে রিলিজ তৈরি করে দেবে।',
                      '. Whenever you push code to GitHub or create a version tag, GitHub automatically compiles and releases the Android APK.'
                    )}
                  </p>
                </div>
              </div>

              {/* Step 1 */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-white shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs">{bi('১', '1')}</span>
                    <h4 className="font-bold text-slate-900">{bi('গিটহাবে কোড পুশ করুন বা ট্যাগ তৈরি করুন', 'Push code to GitHub or create a tag')}</h4>
                  </div>
                  <button
                    onClick={() => copyText('git add .\ngit commit -m "Release Basha Bari Vara Android APK"\ngit tag v1.0.0\ngit push origin main --tags', 1)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-slate-100 transition-colors flex items-center space-x-1 text-xs"
                    title={bi('কপি করুন', 'Copy')}
                  >
                    {copiedIndex === 1 ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedIndex === 1 ? bi('কপি হয়েছে!', 'Copied!') : bi('কমান্ড কপি', 'Copy Command')}</span>
                  </button>
                </div>
                <pre className="bg-slate-900 text-slate-100 p-3 rounded-xl text-xs font-mono overflow-x-auto">
{`${bi('# আপনার কোড গিটহাবে পুশ ও রিলিজ ট্যাগ দিন:', '# Push your code to GitHub with a release tag:')}
git add .
git commit -m "Release Basha Bari Vara Android APK"
git tag v1.0.0
git push origin main --tags`}
                </pre>
              </div>

              {/* Step 2 */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-white shadow-xs space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs">{bi('২', '2')}</span>
                  <h4 className="font-bold text-slate-900">{bi('GitHub Actions এ স্বয়ংক্রিয় বিল্ড ও রিলিজ', 'Automated Build & Release in GitHub Actions')}</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {bi('গিটহাবে পুশ করার পর আপনার রিপোজিটরির ', 'After pushing to GitHub, open the ')}
                  <strong>Actions</strong>
                  {bi(' ট্যাবে যান:', ' tab of your repository:')}
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 pl-1">
                  <li>{bi('GitHub Actions স্বয়ংক্রিয়ভাবে Node.js 22 (LTS) ও Java JDK 21 সেটআপ করবে।', 'GitHub Actions automatically sets up Node.js 22 (LTS) and Java JDK 21.')}</li>
                  <li>{bi('Capacitor এর মাধ্যমে Android Gradle প্রজেক্ট সিঙ্ক করবে।', 'Syncs the Android Gradle project via Capacitor.')}</li>
                  <li>
                    <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">./gradlew assembleDebug</code>{' '}
                    {bi('রান করে ', 'runs to build ')}
                    <strong>BashaBariVara.apk</strong>
                    {bi(' তৈরি করবে।', '.')}
                  </li>
                  <li>
                    {bi(
                      'এটি স্বয়ংক্রিয়ভাবে Workflow Artifacts এবং GitHub Releases উভয় জায়গায় আপলোড করে দেয়।',
                      'Automatically uploads the APK to both Workflow Artifacts and GitHub Releases.'
                    )}
                  </li>
                </ul>
              </div>

              {/* Step 3: Where to find & download the APK */}
              <div className="border border-emerald-300 rounded-2xl p-4 bg-emerald-50/50 shadow-xs space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-xs">{bi('৩', '3')}</span>
                  <h4 className="font-bold text-slate-900">{bi('গিটহাব থেকে সরাসরি APK ডাউনলোড করার নিয়ম:', 'How to download the APK directly from GitHub:')}</h4>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-emerald-200 text-xs space-y-2 text-slate-700">
                  <div className="font-bold text-emerald-900 flex items-center space-x-1.5">
                    <span>📌 {bi('উপায় ১: আপনার সফল রান (Actions Artifacts) থেকে ডাউনলোড করুন (তাত্ক্ষণিক)', 'Option 1: Download from a completed run (Actions Artifacts — instant)')}</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 pl-1 text-slate-600">
                    <li>{bi('GitHub-এর Actions ট্যাবে ক্লিক করুন।', 'Click the Actions tab on GitHub.')}</li>
                    <li>{bi('যে বিল্ডটিতে সবুজ টিক চিহ্ন (✔️) এসেছে সেটির নামের উপর ক্লিক করুন।', 'Open the workflow run marked with a green checkmark (✔️).')}</li>
                    <li>{bi('পেজের একেবারে নিচের দিকে স্ক্রোল করুন — সেখানে "Artifacts" সেকশন দেখতে পাবেন।', 'Scroll down to the bottom of the page to find the "Artifacts" section.')}</li>
                    <li>{bi('সেখানে থাকা BashaBariVara-Android-APK ফাইলে ক্লিক করলেই APK ডাউনলোড হয়ে যাবে!', 'Click BashaBariVara-Android-APK to download the APK!')}</li>
                  </ol>
                  
                  <div className="pt-2 border-t border-slate-100">
                    <span className="font-bold text-emerald-900 block mb-1">📌 {bi('উপায় ২: GitHub Releases পেজ থেকে', 'Option 2: From the GitHub Releases page')}</span>
                    <p className="text-slate-600">
                      {bi(
                        'আপনার রিপোজিটরির হোমপেজের ডানপাশে থাকা "Releases" সেকশনে ক্লিক করুন। সেখানে সরাসরি BashaBariVara.apk ডাউনলোড লিংক দেখতে পাবেন।',
                        'Click "Releases" on the right side of your repository home page for the direct BashaBariVara.apk download link.'
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: How to install APK on mobile phone */}
          {activeTab === 'phone_install' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                <h4 className="font-bold text-slate-900 text-sm mb-1 flex items-center space-x-2">
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>{bi('অ্যান্ড্রয়েড মোবাইলে APK ইনস্টল করার সহজ নিয়ম', 'Easy Steps to Install APK on Android')}</span>
                </h4>
                <p className="text-xs text-slate-600">
                  {bi(
                    'যেকোনো অ্যান্ড্রয়েড ফোনে (Samsung, Xiaomi, Vivo, Oppo, Realme, ইত্যাদি) নিচের ধাপগুলো অনুসরণ করুন:',
                    'Follow these steps on any Android phone (Samsung, Xiaomi, Vivo, Oppo, Realme, etc.):'
                  )}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start space-x-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs shrink-0">
                    {bi('১', '1')}
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">{bi('APK ডাউনলোড করুন', 'Download the APK')}</span>
                    <p className="text-slate-600 mt-0.5">
                      {bi(
                        'GitHub Releases পেজ অথবা হোয়াটসঅ্যাপ/ড্রাইভের লিংক থেকে BashaBariVara.apk ফাইলটি ডাউনলোড করুন।',
                        'Download BashaBariVara.apk from GitHub Releases or a shared Drive/WhatsApp link.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs shrink-0">
                    {bi('২', '2')}
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">{bi('ফাইলটি ওপেন করে ইনস্টল চাপুন', 'Open the file and tap Install')}</span>
                    <p className="text-slate-600 mt-0.5">
                      {bi(
                        'ফোনের নোটিফিকেশন বার অথবা Downloads ফোল্ডার থেকে ফাইলটিতে ক্লিক করুন এবং Install (ইনস্টল) বাটনে চাপুন।',
                        'Open the file from your notification bar or Downloads folder and tap Install.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs shrink-0">
                    {bi('৩', '3')}
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">{bi('অনুমতি দিন (Install Unknown Apps)', 'Grant Permission (Install Unknown Apps)')}</span>
                    <p className="text-slate-600 mt-0.5">
                      {bi(
                        'যদি ফোন "Install unknown apps" বা "অজানা উৎস থেকে ইনস্টল" নিরাপত্তা সতর্কবার্তা দেয়, তবে Settings এ গিয়ে "Allow from this source" টিকমার্ক চালু করে দিন।',
                        'If prompted with an "Install unknown apps" warning, open Settings and enable "Allow from this source".'
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 bg-emerald-50/80 p-3.5 rounded-2xl border border-emerald-200 shadow-2xs">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <span className="font-bold text-emerald-900 block">{bi('১০০% নিরাপদ ও বিজ্ঞাপনমুক্ত', '100% Safe & Ad-Free')}</span>
                    <p className="text-slate-600 mt-0.5">
                      {bi(
                        'আমাদের অ্যাপের সোর্স কোড সম্পূর্ণ নিজস্ব এবং কোনো ক্ষতিকর কোড বা থার্ড-পার্টি ট্র্যাকিং নেই।',
                        'Our app source code is fully original with no malicious code or third-party ad tracking.'
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PWA & PWABuilder Option */}
          {activeTab === 'pwa' && (
            <div className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="font-bold text-emerald-900 text-sm flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>{bi('PWABuilder প্রস্তুত ও সরাসরি অ্যাপ ইনস্টল', 'PWABuilder Ready & Direct App Install')}</span>
                  </h4>
                  {isInstallable && !isInstalled && (
                    <button
                      type="button"
                      id="btn-modal-pwa-install"
                      onClick={install}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{bi('এখনই ইনস্টল করুন', 'Install Now')}</span>
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  {bi(
                    'আমাদের অ্যাপটি সর্বাধুনিক Progressive Web App (PWA) ও Workbox অফলাইন ক্যাশিং প্রযুক্তি সাপোর্ট করে — যা PWABuilder.com থেকে সরাসরি Google Play Store (AAB/APK) ও Windows অ্যাপ প্যাকেজ তৈরির জন্য সম্পূর্ণ প্রস্তুত।',
                    'Our app supports modern Progressive Web App (PWA) and Workbox offline caching — fully ready to package for Google Play Store (AAB/APK) and Windows via PWABuilder.com.'
                  )}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                  <div className="bg-white/90 px-2.5 py-1.5 rounded-xl border border-emerald-200 flex items-center space-x-1.5 text-emerald-900 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Web Manifest</span>
                  </div>
                  <div className="bg-white/90 px-2.5 py-1.5 rounded-xl border border-emerald-200 flex items-center space-x-1.5 text-emerald-900 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Service Worker</span>
                  </div>
                  <div className="bg-white/90 px-2.5 py-1.5 rounded-xl border border-emerald-200 flex items-center space-x-1.5 text-emerald-900 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Maskable 512px</span>
                  </div>
                  <div className="bg-white/90 px-2.5 py-1.5 rounded-xl border border-emerald-200 flex items-center space-x-1.5 text-emerald-900 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Offline Cache</span>
                  </div>
                </div>
              </div>

              {/* PWABuilder Packaging Card */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center space-x-1.5">
                    <Globe className="w-4 h-4 text-emerald-600" />
                    <span>{bi('PWABuilder দিয়ে Android APK / Play Store প্যাকেজ তৈরি', 'Build Android APK / Play Store Package with PWABuilder')}</span>
                  </h5>
                  <a
                    href="https://www.pwabuilder.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
                  >
                    <span>pwabuilder.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {bi('১. আপনার অ্যাপের লাইভ URL কপি করে ', '1. Copy your live app URL, paste it into ')}
                  <strong>pwabuilder.com</strong>
                  {bi('-এ পেস্ট করে Start চাপুন।', ', and click Start.')}
                  <br />
                  {bi(
                    '২. Manifest ও Service Worker ভ্যালিডেশন সবুজ হলে Package For Stores → Android সিলেক্ট করে APK/AAB ডাউনলোড করুন।',
                    '2. Once Manifest & Service Worker checks pass, click Package For Stores → Android to download the APK/AAB.'
                  )}
                </p>
                {typeof window !== 'undefined' && (
                  <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
                    <span className="font-mono text-slate-700 truncate mr-2">{window.location.origin}</span>
                    <button
                      type="button"
                      onClick={() => copyText(window.location.origin, 99)}
                      className="shrink-0 inline-flex items-center space-x-1 text-emerald-700 font-semibold hover:text-emerald-900 cursor-pointer"
                    >
                      {copiedIndex === 99 ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedIndex === 99 ? bi('কপি হয়েছে', 'Copied') : bi('URL কপি', 'Copy URL')}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
                  <h5 className="font-bold text-slate-900 text-xs flex items-center space-x-1.5">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <span>{bi('Android Chrome ব্রাউজারে', 'On Android Chrome')}</span>
                  </h5>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {bi('১. Chrome ব্রাউজারে সাইটটি ওপেন করুন।', '1. Open the site in Chrome.')}
                    <br />
                    {bi(
                      '২. উপরে থাকা "অ্যাপ ইনস্টল" ব্যানার বাটনে চাপুন অথবা Chrome এর ৩-ডট মেনুতে গিয়ে "Add to Home screen" / "Install app" এ ট্যাপ করুন।',
                      '2. Tap the "Install App" banner or open Chrome’s 3-dot menu → "Add to Home screen" / "Install app".'
                    )}
                    <br />
                    {bi('৩. নিমেষেই মোবাইলে অ্যাপ আইকন চলে আসবে!', '3. The app icon appears on your home screen right away!')}
                  </p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
                  <h5 className="font-bold text-slate-900 text-xs flex items-center space-x-1.5">
                    <Smartphone className="w-4 h-4 text-blue-600" />
                    <span>Apple iPhone / iPad (Safari)</span>
                  </h5>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {bi('১. Safari ব্রাউজারে লিংকটি খুলুন।', '1. Open the link in Safari.')}
                    <br />
                    {bi('২. নিচের শেয়ার বাটনে (Share icon) চাপুন।', '2. Tap the Share icon at the bottom.')}
                    <br />
                    {bi('৩. "Add to Home Screen" নির্বাচন করুন।', '3. Choose "Add to Home Screen".')}
                    <br />
                    {bi('৪. হোমস্ক্রিনে অ্যাপ আইকন তৈরি হয়ে যাবে!', '4. The app icon is added to your home screen!')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Vercel Hosting */}
          {activeTab === 'vercel' && (
            <div className="space-y-4">
              <div className="bg-emerald-50/80 border border-emerald-200 p-4 rounded-2xl flex items-start space-x-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 space-y-1">
                  <span className="font-bold text-emerald-900 block">
                    {bi('Vercel (ভার্সেল) হোস্টিং-এর জন্য সম্পূর্ণ প্রস্তুত!', 'Fully Ready for Vercel Hosting!')}
                  </span>
                  <p>
                    {bi('প্রজেক্টের রুটে ', 'The project root includes ')}
                    <code className="bg-emerald-100 text-emerald-800 px-1 py-0.5 rounded font-mono">vercel.json</code>
                    {bi(' এবং ', ' and ')}
                    <code className="bg-emerald-100 text-emerald-800 px-1 py-0.5 rounded font-mono">.vercelignore</code>
                    {bi(
                      ' কনফিগারেশন যুক্ত করা হয়েছে — যাতে Vite SPA রাউটিং, PWA Service Worker ও Google Login পপআপ নির্বিঘ্নে কাজ করে।',
                      ' so Vite SPA routing, PWA Service Worker, and Google Login popups work seamlessly.'
                    )}
                  </p>
                </div>
              </div>

              {/* Method 1: GitHub + Vercel Dashboard */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-white shadow-xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs">{bi('১', '1')}</span>
                    <h4 className="font-bold text-slate-900">{bi('GitHub থেকে ১-ক্লিকে Vercel-এ হোস্ট করুন', '1-Click Deploy to Vercel from GitHub')}</h4>
                  </div>
                  <a
                    href="https://vercel.com/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
                  >
                    <span>vercel.com/new</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600 pl-1 leading-relaxed">
                  <li>{bi('আপনার কোড GitHub রিপোজিটরিতে পুশ করুন।', 'Push your code to a GitHub repository.')}</li>
                  <li>{bi('vercel.com/new ওপেন করে GitHub রিপোজিটরিটি Import করুন।', 'Open vercel.com/new and Import your GitHub repository.')}</li>
                  <li>
                    {bi('Framework Preset হিসেবে ', 'Vite (Build: ')}
                    <code className="bg-slate-100 px-1 rounded font-mono">npm run build</code>, Output:{' '}
                    <code className="bg-slate-100 px-1 rounded font-mono">dist</code>
                    {bi(' স্বয়ংক্রিয়ভাবে নির্বাচিত হবে।', ') is auto-detected as Framework Preset.')}
                  </li>
                  <li>
                    {bi('Deploy বাটনে ক্লিক করলেই আপনার লাইভ ', 'Click Deploy to launch your live ')}
                    <code className="bg-slate-100 px-1 rounded font-mono">.vercel.app</code>
                    {bi(' ওয়েবসাইট চালু হয়ে যাবে!', ' site!')}
                  </li>
                </ol>
              </div>

              {/* Method 2: Vercel CLI */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-white shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs">{bi('২', '2')}</span>
                    <h4 className="font-bold text-slate-900">{bi('অথবা টার্মিনাল / Vercel CLI দিয়ে ডিপ্লয় করুন', 'Or Deploy via Terminal / Vercel CLI')}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText('npx vercel --prod', 201)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-slate-100 transition-colors flex items-center space-x-1 text-xs cursor-pointer"
                  >
                    {copiedIndex === 201 ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedIndex === 201 ? bi('কপি হয়েছে!', 'Copied!') : bi('কমান্ড কপি', 'Copy Command')}</span>
                  </button>
                </div>
                <pre className="bg-slate-900 text-slate-100 p-3 rounded-xl text-xs font-mono overflow-x-auto">
{`npx vercel login
npx vercel --prod`}
                </pre>
              </div>

              {/* Step 3: Firebase Authorized Domain */}
              <div className="border border-amber-300 rounded-2xl p-4 bg-amber-50/70 shadow-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <h4 className="font-bold text-amber-950 text-xs sm:text-sm">
                      {bi('গুরুত্বপূর্ণ: Firebase-এ আপনার Vercel ডোমেইন যোগ করুন', 'Important: Add Your Vercel Domain in Firebase')}
                    </h4>
                  </div>
                  <a
                    href="https://console.firebase.google.com/project/gen-lang-client-0064086288/authentication/settings"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 text-[11px] font-bold text-amber-900 bg-white px-2.5 py-1 rounded-lg border border-amber-300 hover:bg-amber-100 shrink-0"
                  >
                    <span>Firebase Auth</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-xs text-amber-900 leading-relaxed">
                  {bi('Vercel-এ ডিপ্লয় করার পর আপনার লাইভ ', 'After deploying to Vercel, add your live ')}
                  <code className="bg-white/80 px-1 rounded font-mono">*.vercel.app</code>
                  {bi(
                    ' ডোমেইনটিতে Google লগইন সচল রাখতে Firebase Console → Authentication → Settings → Authorized domains-এ গিয়ে আপনার Vercel ডোমেইনটি যোগ করুন।',
                    ' domain under Firebase Console → Authentication → Settings → Authorized domains so Google Sign-In works properly.'
                  )}
                </p>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{bi('অ্যান্ড্রয়েড রেডি • GitHub Actions সক্রিয়', 'Android Ready • GitHub Actions Active')}</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
          >
            {bi('ঠিক আছে', 'OK')}
          </button>
        </div>

      </div>
    </div>
  );
};

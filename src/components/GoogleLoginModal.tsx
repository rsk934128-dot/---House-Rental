import React, { useState, useEffect } from 'react';
import {
  X, ShieldCheck, CheckCircle2, Sparkles, RefreshCw,
  ArrowRight, Globe, Smartphone, AlertCircle, UserPlus
} from 'lucide-react';
import {
  googleSignIn,
  googleSignInWithRedirect,
  getSavedGoogleAccounts
} from '../services/auth';
import { SavedGoogleAccount } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface GoogleLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess?: (email?: string | null) => void;
}

const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" className={`${className} shrink-0`}>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export const GoogleLoginModal: React.FC<GoogleLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess
}) => {
  const { bi, formatNumber } = useLanguage();
  const [savedAccounts, setSavedAccounts] = useState<SavedGoogleAccount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSavedAccounts(getSavedGoogleAccounts());
      setNotice(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleAuthNotice = (e: Event) => {
      const detail = (e as CustomEvent<{ message?: string }>).detail;
      if (detail?.message) {
        setNotice(detail.message);
      }
    };
    window.addEventListener('auth-mobile-notice', handleAuthNotice);
    return () => window.removeEventListener('auth-mobile-notice', handleAuthNotice);
  }, []);

  if (!isOpen) return null;

  const handlePopupLogin = async (loginHint?: string) => {
    setIsLoading(true);
    setNotice(null);
    try {
      const res = await googleSignIn({
        forceAccountSelect: true,
        includeWorkspaceScopes: false,
        loginHint
      });
      if (res?.user) {
        if (onLoginSuccess) onLoginSuccess(res.user.email);
        onClose();
      }
    } catch {
      setNotice(bi('লগইন করতে সমস্যা হয়েছে। নিচের Redirect বাটনে ক্লিক করে চেষ্টা করুন।', 'Sign-in failed. Please try the Redirect option below.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRedirectLogin = async () => {
    setIsRedirecting(true);
    setNotice(null);
    try {
      await googleSignInWithRedirect();
    } catch {
      setIsRedirecting(false);
      setNotice(bi('Redirect লগইন শুরু করতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করুন।', 'Could not start Redirect sign-in. Please check your internet connection.'));
    }
  };

  return (
    <div
      id="google-login-modal-backdrop"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <div
        id="google-login-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col"
      >
        {/* Top Hero Header */}
        <div className="bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 p-6 text-white relative">
          <button
            id="btn-close-google-login-modal"
            type="button"
            onClick={onClose}
            aria-label={bi('লগইন মডাল বন্ধ করুন', 'Close login modal')}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center space-x-3.5">
            <div className="w-13 h-13 rounded-2xl bg-white p-1 shadow-lg shrink-0">
              <img
                src="/logo.jpg"
                alt={bi('বাসা বাড়ি ভাড়া', 'House Rental BD')}
                className="w-full h-full object-cover rounded-xl"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/favicon.svg';
                }}
              />
            </div>
            <div>
              <div className="inline-flex items-center space-x-1.5 text-[11px] bg-emerald-500/25 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-400/30 font-semibold mb-1">
                <ShieldCheck className="w-3 h-3" />
                <span>{bi('সকল Google একাউন্ট সাপোর্টেড', 'All Google Accounts Supported')}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
                {bi('সহজে গুগল দিয়ে লগইন করুন', 'Easy Sign-In with Google')}
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {notice && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{notice}</span>
            </div>
          )}

          {/* Primary Universal Google Sign-In CTA */}
          <div className="space-y-2.5">
            <button
              id="btn-universal-google-login"
              type="button"
              onClick={() => handlePopupLogin()}
              disabled={isLoading || isRedirecting}
              className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-emerald-500 text-slate-800 shadow-sm hover:shadow-md transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                  {isLoading ? (
                    <RefreshCw className="w-5 h-5 text-emerald-600 animate-spin" />
                  ) : (
                    <GoogleIcon className="w-5 h-5" />
                  )}
                </div>
                <div className="text-left">
                  <div className="font-bold text-sm text-slate-900 group-hover:text-emerald-800">
                    {isLoading
                      ? bi('Google একাউন্ট খোলা হচ্ছে...', 'Opening Google Account...')
                      : bi('যেকোনো Google একাউন্ট দিয়ে লগইন', 'Sign in with any Google Account')}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {bi('যেকোনো Gmail বা Google Workspace একাউন্ট বেছে নিন', 'Choose any Gmail or Google Workspace account')}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            <button
              id="btn-redirect-google-login"
              type="button"
              onClick={handleRedirectLogin}
              disabled={isLoading || isRedirecting}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-900 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>
                {isRedirecting
                  ? bi('Google পেজে নেওয়া হচ্ছে...', 'Redirecting to Google...')
                  : bi('পপআপ ব্লক হলে: মোবাইল Redirect দিয়ে লগইন করুন', 'If popup is blocked: Sign in via Mobile Redirect')}
              </span>
            </button>
          </div>

          {/* Saved Accounts Quick Switch on this device */}
          {savedAccounts.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span>
                  {bi(
                    `আগে লগইন করা একাউন্ট (${formatNumber(savedAccounts.length)})`,
                    `Previously Used Accounts (${formatNumber(savedAccounts.length)})`
                  )}
                </span>
                <span className="text-emerald-700 font-medium normal-case">
                  {bi('১-ট্যাপে প্রবেশ', '1-Tap Sign In')}
                </span>
              </div>

              <div className="space-y-2 max-h-44 overflow-y-auto pr-0.5">
                {savedAccounts.map((acc) => (
                  <button
                    key={acc.uid}
                    type="button"
                    onClick={() => handlePopupLogin(acc.email)}
                    disabled={isLoading || isRedirecting}
                    className="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 flex items-center justify-between gap-3 transition-all text-left cursor-pointer group"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      {acc.photoURL ? (
                        <img
                          src={acc.photoURL}
                          alt={acc.displayName}
                          className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white font-bold flex items-center justify-center text-xs shrink-0">
                          {acc.displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-slate-900 truncate">{acc.displayName}</p>
                        <p className="text-[11px] text-slate-500 truncate">{acc.email}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-lg shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      {bi('প্রবেশ করুন', 'Sign In')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Highlights Box */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>{bi('নিরাপদ ও ঝামেলামুক্ত গুগল লগইন', 'Safe & Seamless Google Login')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600">
              <div className="flex items-center space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{bi('যেকোনো @gmail.com গ্রহণযোগ্য', 'Any @gmail.com supported')}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{bi('বাড়িওয়ালা ও ভাড়াটিয়া উভয় সুবিধা', 'For both Landlords & Tenants')}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{bi('একাধিক একাউন্ট অদলবদল সুবিধা', 'Multi-account switching')}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{bi('পাসওয়ার্ড মনে রাখার ঝামেলা নেই', 'No password hassle')}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <span className="flex items-center space-x-1">
              <Globe className="w-3 h-3" />
              <span>Firebase Secure Auth</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
            >
              {bi('লগইন ছাড়াই দেখুন', 'Browse without login')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

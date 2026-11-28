import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, Trash2, AlertTriangle } from 'lucide-react';
import { getStoredLanguage } from '../context/LanguageContext';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: ErrorBoundaryProps;
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const isBn = getStoredLanguage() === 'bn';
    return {
      hasError: true,
      errorMessage:
        error?.message ||
        (isBn
          ? 'অ্যাপ লোড করার সময় একটি অপ্রত্যাশিত ত্রুটি ঘটেছে।'
          : 'An unexpected error occurred while loading the app.'),
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetCacheAndReload = async () => {
    try {
      const keysToClear = [
        'bd_house_rental_listings_v2',
        'bd_house_rental_listings_v1',
        'bd_house_rental_inquiries_v1',
        'bd_house_rental_payments_v1',
        'bd_house_rental_notifications_v1',
        'bd_house_rental_google_accounts_v1',
        'bd_house_rental_google_contacts_cache_v1',
        'user_wishlist',
      ];
      keysToClear.forEach((key) => {
        try {
          localStorage.removeItem(key);
        } catch {
          // ignore storage errors
        }
      });

      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));
      }

      if ('caches' in window) {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((key) => caches.delete(key)));
      }
    } catch (e) {
      console.warn('Cache reset note:', e);
    } finally {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      const isBn = getStoredLanguage() === 'bn';
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7 text-amber-600" />
            </div>
            <h1 className="text-lg font-bold text-slate-900">
              {isBn ? 'অ্যাপ লোড করতে সাময়িক সমস্যা হয়েছে' : 'Temporary Issue Loading App'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isBn
                ? 'পুরনো ব্রাউজার ক্যাশ বা সংরক্ষিত ডেটার কারণে পৃষ্ঠাটি সঠিকভাবে দেখানো যায়নি। নিচের বাটনে ক্লিক করে ক্যাশ পরিষ্কার করে আবার চালু করুন।'
                : 'Stale browser cache or saved data prevented the page from rendering properly. Clear cache and reload below.'}
            </p>
            {this.state.errorMessage && (
              <div className="text-[11px] font-mono bg-slate-100 text-slate-700 px-3 py-2 rounded-xl break-words">
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleResetCacheAndReload}
                className="flex-1 inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isBn ? 'ক্যাশ পরিষ্কার করে রিলোড' : 'Clear Cache & Reload'}</span>
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{isBn ? 'রিলোড করুন' : 'Reload'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

export type AppLanguage = 'bn' | 'en';

export const LANGUAGE_STORAGE_KEY = 'app_language';

const AREA_TRANSLATIONS: Record<string, string> = {
  'সব এলাকা': 'All Areas',
  'মিরপুর-১০': 'Mirpur-10',
  'মিরপুর-১': 'Mirpur-1',
  'মিরপুর-২': 'Mirpur-2',
  'ধানমন্ডি': 'Dhanmondi',
  'মোহাম্মদপুর': 'Mohammadpur',
  'উত্তরা': 'Uttara',
  'গুলশান': 'Gulshan',
  'বনানী': 'Banani',
  'বসুন্ধরা আ/এ': 'Bashundhara R/A',
  'মতিঝিল': 'Motijheel',
  'মালিবাগ': 'Malibagh',
  'রামপুরা': 'Rampura',
  'খিলগাঁও': 'Khilgaon',
  'লালমাটিয়া': 'Lalmatia',
  'যাত্রাবাড়ী': 'Jatrabari',
  'চট্টগ্রাম': 'Chattogram',
  'সিলেট': 'Sylhet',
  'ঢাকা': 'Dhaka',
  'রাজশাহী': 'Rajshahi',
  'খুলনা': 'Khulna',
  'বরিশাল': 'Barishal',
};

export function getStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'bn';
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'bn') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'bn';
}

interface LanguageContextValue {
  language: AppLanguage;
  isBn: boolean;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  bi: (bnText: string, enText: string) => string;
  formatNumber: (value: number | string) => string;
  formatCurrency: (value: number) => string;
  formatDate: (value: string | Date, options?: Intl.DateTimeFormatOptions) => string;
  translateArea: (area: string) => string;
  translatePropertyType: (type: string) => string;
  translateGas: (gas: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => getStoredLanguage());

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // ignore storage quota/privacy errors
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: AppLanguage = prev === 'bn' ? 'en' : 'bn';
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = language;
    document.title =
      language === 'en'
        ? 'House Rental BD - Find & Rent Homes Directly'
        : 'বাসা বাড়ি ভাড়া - House Rental';

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        language === 'en'
          ? 'Direct house rental platform for landlords and tenants in Bangladesh with photo uploads, maps, chat, and secure booking payments.'
          : 'বাড়িওয়ালা ও ভাড়াটিয়াদের জন্য বাড়ি ভাড়া দেওয়া ও নেওয়ার প্ল্যাটফর্ম। ছবি আপলোড, লোকেশন ও যোগাযোগের সম্পূর্ণ সমাধান।'
      );
    }
  }, [language]);

  const bi = useCallback(
    (bnText: string, enText: string) => (language === 'bn' ? bnText : enText),
    [language]
  );

  const formatNumber = useCallback(
    (value: number | string) => {
      const num = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(num)) return String(value);
      return num.toLocaleString(language === 'en' ? 'en-US' : 'bn-BD');
    },
    [language]
  );

  const formatCurrency = useCallback(
    (value: number) => {
      const num = Number.isFinite(Number(value)) ? Number(value) : 0;
      return `৳ ${num.toLocaleString(language === 'en' ? 'en-US' : 'bn-BD')}`;
    },
    [language]
  );

  const formatDate = useCallback(
    (value: string | Date, options?: Intl.DateTimeFormatOptions) => {
      try {
        const d = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(d.getTime())) return String(value);
        return d.toLocaleString(
          language === 'en' ? 'en-US' : 'bn-BD',
          options || { month: 'short', day: 'numeric', year: 'numeric' }
        );
      } catch {
        return String(value);
      }
    },
    [language]
  );

  const translateArea = useCallback(
    (area: string) => {
      if (language === 'bn') return area;
      const nearbySuffix = ' ও আশপাশ';
      if (area.endsWith(nearbySuffix)) {
        const base = area.slice(0, -nearbySuffix.length);
        return `${AREA_TRANSLATIONS[base] || base} & Nearby`;
      }
      return AREA_TRANSLATIONS[area] || area;
    },
    [language]
  );

  const translatePropertyType = useCallback(
    (type: string) => {
      const bnMap: Record<string, string> = {
        family: 'পরিবার (Family)',
        bachelor: 'ব্যাচেলর (Bachelor)',
        sublet: 'সাবলেট (Sublet)',
        office: 'অফিস স্পেস (Office)',
        hostel: 'হোস্টেল (Hostel)',
      };
      const enMap: Record<string, string> = {
        family: 'Family',
        bachelor: 'Bachelor',
        sublet: 'Sublet',
        office: 'Office Space',
        hostel: 'Hostel',
      };
      return language === 'en' ? enMap[type] || type : bnMap[type] || type;
    },
    [language]
  );

  const translateGas = useCallback(
    (gas: string) => {
      const bnMap: Record<string, string> = {
        line: 'লাইন গ্যাস',
        cylinder: 'সিলিন্ডার',
        none: 'গ্যাস নেই',
      };
      const enMap: Record<string, string> = {
        line: 'Line Gas',
        cylinder: 'Cylinder Gas',
        none: 'No Gas',
      };
      return language === 'en' ? enMap[gas] || gas : bnMap[gas] || gas;
    },
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isBn: language === 'bn',
      setLanguage,
      toggleLanguage,
      bi,
      formatNumber,
      formatCurrency,
      formatDate,
      translateArea,
      translatePropertyType,
      translateGas,
    }),
    [
      language,
      setLanguage,
      toggleLanguage,
      bi,
      formatNumber,
      formatCurrency,
      formatDate,
      translateArea,
      translatePropertyType,
      translateGas,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

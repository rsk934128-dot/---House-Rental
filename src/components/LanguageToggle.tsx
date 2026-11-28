import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface LanguageToggleProps {
  idPrefix?: string;
  compact?: boolean;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  idPrefix = 'language-toggle',
  compact = false,
}) => {
  const { language, setLanguage, bi } = useLanguage();

  return (
    <div
      id={idPrefix}
      role="group"
      aria-label={bi('ভাষা নির্বাচন করুন', 'Select language')}
      title={bi('বাংলা / English ভাষা পরিবর্তন করুন', 'Switch between Bengali and English')}
      className="inline-flex items-center p-0.5 rounded-xl border border-slate-200/90 bg-slate-100/90 shrink-0 whitespace-nowrap"
    >
      {!compact && (
        <Globe className="hidden xl:block w-3.5 h-3.5 text-emerald-700 ml-1.5 mr-1 shrink-0" />
      )}
      <button
        id={`${idPrefix}-bn`}
        type="button"
        onClick={() => setLanguage('bn')}
        aria-pressed={language === 'bn'}
        className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          language === 'bn'
            ? 'bg-emerald-600 text-white shadow-2xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        বাংলা
      </button>
      <button
        id={`${idPrefix}-en`}
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          language === 'en'
            ? 'bg-emerald-600 text-white shadow-2xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
};

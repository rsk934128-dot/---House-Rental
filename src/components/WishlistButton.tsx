import React from 'react';
import { Heart } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface WishlistButtonProps {
  listingId: string;
  isSaved: boolean;
  onToggle: (listingId: string) => void;
  variant?: 'icon' | 'pill';
  className?: string;
}

export const WishlistButton: React.FC<WishlistButtonProps> = ({
  listingId,
  isSaved,
  onToggle,
  variant = 'icon',
  className = '',
}) => {
  const { bi } = useLanguage();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onToggle(listingId);
  };

  const label = isSaved
    ? bi('পছন্দের তালিকা থেকে সরান', 'Remove from saved')
    : bi('পছন্দের তালিকায় সংরক্ষণ করুন', 'Save to wishlist');

  if (variant === 'pill') {
    return (
      <button
        id={`btn-wishlist-${listingId}`}
        type="button"
        onClick={handleClick}
        aria-pressed={isSaved}
        aria-label={label}
        title={label}
        className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
          isSaved
            ? 'bg-rose-500 text-white border-rose-500 shadow-xs hover:bg-rose-600'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200'
        } ${className}`}
      >
        <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
        <span>{isSaved ? bi('পছন্দ তালিকায় আছে', 'Saved') : bi('সেভ করুন', 'Save')}</span>
      </button>
    );
  }

  return (
    <button
      id={`btn-wishlist-${listingId}`}
      type="button"
      onClick={handleClick}
      aria-pressed={isSaved}
      aria-label={label}
      title={label}
      className={`p-2 rounded-full backdrop-blur-xs transition-all active:scale-90 cursor-pointer shadow-xs ${
        isSaved
          ? 'bg-rose-500 text-white hover:bg-rose-600 ring-2 ring-white/60'
          : 'bg-white/90 text-slate-700 hover:bg-white hover:text-rose-600'
      } ${className}`}
    >
      <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
    </button>
  );
};

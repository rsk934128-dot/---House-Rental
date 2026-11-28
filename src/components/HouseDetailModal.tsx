import React, { useState } from 'react';
import { HouseRentalListing } from '../types';
import { 
  X, MapPin, Bed, Bath, Maximize2, Check, Flame, Shield, 
  Car, Wifi, Phone, Mail, Clock, Calendar, ExternalLink, Send, Eye, Users, Sparkles, Share2, CreditCard 
} from 'lucide-react';
import { HouseLocationMap } from './HouseLocationMap';
import { isFeaturedListing } from './HouseCard';
import { WishlistButton } from './WishlistButton';
import { useLanguage } from '../context/LanguageContext';

interface HouseDetailModalProps {
  listing: HouseRentalListing | null;
  onClose: () => void;
  onOpenInquiry: (listing: HouseRentalListing) => void;
  onOpenPayment?: (listing: HouseRentalListing) => void;
  onSaveLandlordToContacts?: (contact: { name: string; phone: string; email?: string; notes?: string }) => void;
  onShareFeedback?: (message: string) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (listingId: string) => void;
}

export const HouseDetailModal: React.FC<HouseDetailModalProps> = ({
  listing,
  onClose,
  onOpenInquiry,
  onOpenPayment,
  onSaveLandlordToContacts,
  onShareFeedback,
  isWishlisted = false,
  onToggleWishlist
}) => {
  const { bi, formatNumber, formatCurrency, translatePropertyType } = useLanguage();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [shareState, setShareState] = useState<'idle' | 'shared' | 'copied'>('idle');
  const [showFallbackBar, setShowFallbackBar] = useState(false);

  React.useEffect(() => {
    setActiveImageIndex(0);
    setShareState('idle');
    setShowFallbackBar(false);
  }, [listing?.id]);

  if (!listing) return null;

  const gasLabel: Record<string, string> = {
    line: bi('সরকারি লাইন গ্যাস (সার্বক্ষণিক)', 'Govt. Line Gas (24/7)'),
    cylinder: bi('সিলিন্ডার গ্যাস সুবিধা', 'Cylinder Gas Facility'),
    none: bi('গ্যাস সংযোগ নেই', 'No Gas Connection')
  };

  const parkingLabel: Record<string, string> = {
    car: bi('গাড়ি পার্কিং সুবিধা', 'Car Parking Available'),
    bike: bi('মোটরসাইকেল পার্কিং', 'Bike Parking Available'),
    both: bi('গাড়ি ও বাইক উভয় পার্কিং', 'Car & Bike Parking'),
    none: bi('পার্কিং সুবিধা নেই', 'No Parking Available')
  };

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?listing=${encodeURIComponent(listing.id)}`
      : '';
  const shareTitle = `${listing.title} - ${formatCurrency(listing.rentAmount)}${bi('/মাস', '/mo')}`;
  const shareText = `${listing.title}\n${bi('লোকেশন:', 'Location:')} ${listing.fullAddress}\n${bi('মাসিক ভাড়া:', 'Monthly Rent:')} ${formatCurrency(listing.rentAmount)} (${formatNumber(listing.bedrooms)} ${bi('বেড', 'Beds')}, ${formatNumber(listing.sizeSqFt)} ${bi('বর্গফুট', 'sq ft')})`;

  const copyFallbackLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      }
      setShareState('copied');
      setShowFallbackBar(true);
      onShareFeedback?.(bi('বিজ্ঞাপনের লিংক কপি হয়েছে — WhatsApp বা Messenger-এ শেয়ার করুন!', 'Listing link copied — share on WhatsApp or Messenger!'));
      setTimeout(() => setShareState('idle'), 3000);
    } catch {
      setShowFallbackBar(true);
    }
  };

  const handleShareListing = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl
        });
        setShareState('shared');
        onShareFeedback?.(bi('বিজ্ঞাপনটি সফলভাবে শেয়ার করা হয়েছে!', 'Listing shared successfully!'));
        setTimeout(() => setShareState('idle'), 3000);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return;
        }
      }
    }

    await copyFallbackLink();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs overflow-y-auto animate-fadeIn">
      <div 
        id="house-detail-modal"
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[90vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {isFeaturedListing(listing) && (
              <span className="bg-gradient-to-r from-amber-500 via-amber-600 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center space-x-1 shadow-sm ring-1 ring-amber-400/40">
                <Sparkles className="w-3.5 h-3.5 text-amber-100 fill-amber-100 animate-pulse" />
                <span>{bi('ফিচার্ড লিস্টিং', 'Featured Listing')}</span>
              </span>
            )}
            <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full">
              {translatePropertyType(listing.propertyType)}
            </span>
            <span className="text-slate-500 text-xs sm:text-sm">{bi('আইডি:', 'ID:')} #{listing.id}</span>
            {listing.viewCount !== undefined && (
              <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center space-x-1 border border-slate-200">
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                <span>{formatNumber(listing.viewCount)} {bi('বার দেখা হয়েছে', 'views')}</span>
              </span>
            )}
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            {onToggleWishlist && (
              <WishlistButton
                listingId={listing.id}
                isSaved={isWishlisted}
                onToggle={onToggleWishlist}
                variant="pill"
              />
            )}
            <button
              id="btn-share-listing"
              type="button"
              onClick={handleShareListing}
              title={bi('WhatsApp, Messenger বা অন্যান্য সোশ্যাল অ্যাপে বাসার লিংক শেয়ার করুন', 'Share this listing on WhatsApp, Messenger, or social apps')}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-all active:scale-95 cursor-pointer"
            >
              {shareState === 'idle' ? (
                <Share2 className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Check className="w-3.5 h-3.5 text-emerald-700" />
              )}
              <span>
                {shareState === 'copied'
                  ? bi('লিংক কপি হয়েছে', 'Link Copied')
                  : shareState === 'shared'
                    ? bi('শেয়ার সম্পন্ন', 'Shared')
                    : bi('শেয়ার করুন', 'Share')}
              </span>
            </button>
            <button
              id="btn-close-modal"
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Fallback quick-share bar for browsers without native Web Share API */}
        {showFallbackBar && (
          <div className="bg-emerald-50/90 border-b border-emerald-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-emerald-900 font-medium">
              {bi('লিংক কপি হয়েছে! সরাসরি WhatsApp-এ শেয়ার করতে পারেন:', 'Link copied! Share directly on WhatsApp:')}
            </span>
            <div className="flex items-center space-x-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors"
              >
                <span>{bi('WhatsApp-এ শেয়ার', 'Share on WhatsApp')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => setShowFallbackBar(false)}
                className="text-slate-500 hover:text-slate-800 px-1.5 py-1 cursor-pointer"
              >
                {bi('বন্ধ', 'Dismiss')}
              </button>
            </div>
          </div>
        )}

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          
          {/* Main Photo & Thumbnails */}
          <div className="space-y-3">
            <div className="relative h-64 sm:h-96 rounded-2xl overflow-hidden bg-slate-950">
              <img
                src={listing.images[activeImageIndex] || listing.images[0]}
                alt={listing.title}
                className="w-full h-full object-contain sm:object-cover"
              />
              <div className="absolute top-4 right-4 bg-black/60 text-white text-xs px-3 py-1 rounded-full backdrop-blur-xs">
                {bi('ছবি', 'Photo')} {formatNumber(activeImageIndex + 1)} / {formatNumber(listing.images.length)}
              </div>
            </div>

            {/* Thumbnail previews */}
            {listing.images.length > 1 && (
              <div className="flex items-center space-x-2 overflow-x-auto pb-1">
                {listing.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                      activeImageIndex === idx ? 'border-emerald-600 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title and Price */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                {listing.title}
              </h2>
              <div className="flex items-center text-slate-500 text-sm mt-1.5">
                <MapPin className="w-4 h-4 text-rose-500 mr-1 shrink-0" />
                <span>{listing.fullAddress}</span>
              </div>
            </div>

            <div className="bg-emerald-50/80 border border-emerald-100 p-4 rounded-2xl text-left md:text-right shrink-0">
              <div className="text-xs text-emerald-800 font-medium">{bi('মাসিক ভাড়া', 'Monthly Rent')}</div>
              <div className="text-2xl sm:text-3xl font-bold text-emerald-700">
                {formatCurrency(listing.rentAmount)}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {listing.serviceCharge
                  ? `${bi('+ সার্ভিস চার্জ', '+ Service Charge')} ${formatCurrency(listing.serviceCharge)}`
                  : bi('কোন সার্ভিস চার্জ নেই', 'No service charge')}
              </div>
            </div>
          </div>

          {/* Key Specs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 flex items-center space-x-3">
              <div className="p-2 bg-white rounded-lg text-emerald-600 shadow-2xs">
                <Bed className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">{bi('বেডরুম', 'Bedrooms')}</p>
                <p className="text-sm font-bold text-slate-800">{formatNumber(listing.bedrooms)} {bi('টি শোবার ঘর', 'Bedrooms')}</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 flex items-center space-x-3">
              <div className="p-2 bg-white rounded-lg text-emerald-600 shadow-2xs">
                <Bath className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">{bi('বাথরুম', 'Bathrooms')}</p>
                <p className="text-sm font-bold text-slate-800">{formatNumber(listing.bathrooms)} {bi('টি বাথরুম', 'Bathrooms')}</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 flex items-center space-x-3">
              <div className="p-2 bg-white rounded-lg text-emerald-600 shadow-2xs">
                <Maximize2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">{bi('আয়তন', 'Floor Area')}</p>
                <p className="text-sm font-bold text-slate-800">{formatNumber(listing.sizeSqFt)} {bi('বর্গফুট', 'sq ft')}</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 flex items-center space-x-3">
              <div className="p-2 bg-white rounded-lg text-emerald-600 shadow-2xs">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">{bi('ভাড়া দেওয়া হবে', 'Available From')}</p>
                <p className="text-sm font-bold text-slate-800">{listing.availableFrom}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h3 className="font-bold text-base text-slate-900">{bi('বাসার বিবরণ:', 'Property Description:')}</h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50/70 p-4 rounded-xl border border-slate-100">
              {listing.description}
            </p>
          </div>

          {/* Amenities & Features */}
          <div className="space-y-3">
            <h3 className="font-bold text-base text-slate-900">{bi('সুবিধাসমূহ ও সুযোগ-সুবিধা:', 'Amenities & Facilities:')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{gasLabel[listing.gasFacility]}</span>
              </div>
              <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                <Car className="w-4 h-4 text-blue-500 shrink-0" />
                <span>{parkingLabel[listing.parking]}</span>
              </div>
              {listing.lift && (
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{bi('লিফট সুবিধা (Lift)', 'Elevator / Lift')}</span>
                </div>
              )}
              {listing.generator && (
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{bi('জেনারেটর ব্যাকআপ (বিদ্যুৎ)', 'Backup Generator')}</span>
                </div>
              )}
              {listing.securityGuard && (
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                  <Shield className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{bi('২৪ ঘণ্টা সার্বক্ষণিক নিরাপত্তা প্রহরী', '24/7 Security Guard')}</span>
                </div>
              )}
              {listing.cctv && (
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{bi('সিসিটিভি ক্যামেরা সার্ভেইল্যান্স', 'CCTV Surveillance')}</span>
                </div>
              )}
              {listing.wifi && (
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                  <Wifi className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{bi('হাই-স্পিড ইন্টারনেট/ওয়াইফাই রেডি', 'High-Speed Wi-Fi Ready')}</span>
                </div>
              )}
              <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{bi('অবস্থান:', 'Floor:')} {listing.floor} {listing.totalFloors ? `(${listing.totalFloors})` : ''}</span>
              </div>
              {listing.advanceDeposit ? (
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl font-medium">
                  <span className="text-emerald-700 font-bold">{bi('অগ্রিম জামানত:', 'Advance Deposit:')}</span>
                  <span>{formatCurrency(listing.advanceDeposit)}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Location Details & Interactive Google Maps Preview */}
          <div className="space-y-3">
            <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-100">
              <h4 className="font-bold text-sm text-slate-900 flex items-center space-x-1.5 mb-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>{bi('লোকেশন ও আশপাশের সুবিধা:', 'Location & Nearby Landmarks:')}</span>
              </h4>
              <p className="text-xs sm:text-sm text-slate-700">
                <strong>{bi('ঠিকানা:', 'Address:')}</strong> {listing.fullAddress}
              </p>
              {listing.landmark && (
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  <strong>{bi('ল্যান্ডমার্ক:', 'Landmark:')}</strong> {listing.landmark}
                </p>
              )}
            </div>

            {/* Google Maps Visual Preview Component */}
            <HouseLocationMap
              latitude={listing.latitude}
              longitude={listing.longitude}
              title={listing.title}
              address={listing.fullAddress}
            />
          </div>

          {/* Landlord Contact Card */}
          <div className="bg-slate-900 text-white p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">{bi('বাড়িওয়ালার তথ্য', 'Landlord Details')}</span>
              <h4 className="text-lg font-bold text-white mt-0.5">{listing.landlordName}</h4>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-2">
                <span className="flex items-center space-x-1">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{listing.landlordPhone}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{listing.landlordEmail}</span>
                </span>
                {listing.contactTime && (
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{listing.contactTime}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full sm:w-auto">
              <a
                href={`tel:${listing.landlordPhone}`}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center space-x-1.5"
              >
                <Phone className="w-4 h-4 text-emerald-400" />
                <span>{bi('সরাসরি কল করুন', 'Call Now')}</span>
              </a>

              {onSaveLandlordToContacts && (
                <button
                  type="button"
                  onClick={() => onSaveLandlordToContacts({
                    name: listing.landlordName,
                    phone: listing.landlordPhone,
                    email: listing.landlordEmail,
                    notes: bi(`বাড়িওয়ালা - ${listing.title} (${listing.fullAddress})`, `Landlord - ${listing.title} (${listing.fullAddress})`)
                  })}
                  className="px-4 py-2.5 bg-emerald-800/80 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center space-x-1.5 border border-emerald-600/50 cursor-pointer"
                  title={bi('Google Contacts-এ বাড়িওয়ালার নম্বর সংরক্ষণ করুন', 'Save landlord contact to Google Contacts')}
                >
                  <Users className="w-4 h-4 text-emerald-300" />
                  <span>{bi('কন্টাক্টসে সেভ', 'Save Contact')}</span>
                </button>
              )}

              {onOpenPayment && (
                <button
                  id="btn-modal-payment"
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPayment(listing);
                  }}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>{bi('অগ্রিম পেমেন্ট', 'Book & Pay')}</span>
                </button>
              )}

              <button
                id="btn-modal-inquiry"
                onClick={() => {
                  onClose();
                  onOpenInquiry(listing);
                }}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>{bi('ভাড়া নেওয়ার আবেদন', 'Apply to Rent')}</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

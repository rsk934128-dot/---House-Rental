import React from 'react';
import { HouseRentalListing } from '../types';
import { MapPin, Bed, Bath, Maximize2, ShieldCheck, Flame, Phone, Eye, Sparkles } from 'lucide-react';
import { WishlistButton } from './WishlistButton';
import { useLanguage } from '../context/LanguageContext';

interface HouseCardProps {
  listing: HouseRentalListing;
  onSelect: (listing: HouseRentalListing) => void;
  onOpenInquiry: (listing: HouseRentalListing) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (listingId: string) => void;
}

export const isFeaturedListing = (listing: HouseRentalListing): boolean => {
  if (listing.isFeatured) return true;
  if (typeof listing.viewCount === 'number' && listing.viewCount >= 140) return true;
  if (listing.verified && typeof listing.viewCount === 'number' && listing.viewCount >= 100) return true;
  return false;
};

export const HouseCard: React.FC<HouseCardProps> = ({
  listing,
  onSelect,
  onOpenInquiry,
  isWishlisted = false,
  onToggleWishlist
}) => {
  const { bi, formatNumber, formatCurrency, translateArea, translatePropertyType, translateGas } = useLanguage();
  const isFeatured = isFeaturedListing(listing);

  return (
    <div 
      id={`house-card-${listing.id}`}
      className={`bg-white rounded-2xl transition-all duration-300 overflow-hidden flex flex-col group relative ${
        isFeatured 
          ? 'border-2 border-amber-300/90 shadow-sm hover:shadow-xl hover:border-amber-400 ring-2 ring-amber-400/20' 
          : 'border border-slate-200 shadow-xs hover:shadow-lg'
      }`}
    >
      {/* Photo carousel / Preview image */}
      <div 
        className="relative h-56 sm:h-60 w-full overflow-hidden cursor-pointer bg-slate-100"
        onClick={() => onSelect(listing)}
      >
        <img
          src={listing.images?.[0] || 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80'}
          alt={listing.title || bi('বাসা ভাড়া', 'House Rental')}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
          {isFeatured && (
            <span 
              id={`featured-badge-${listing.id}`}
              title={bi('ফিচার্ড লিস্টিং - অধিক ভিউ ও মানসম্মত প্রিমিয়াম বাসা', 'Featured Listing - High engagement premium home')}
              className="bg-gradient-to-r from-amber-500 via-amber-600 to-orange-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center space-x-1 shadow-md shadow-amber-500/30 border border-amber-300/50 backdrop-blur-xs ring-1 ring-amber-400/40 transition-transform group-hover:scale-105"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-100 fill-amber-100 animate-pulse" />
              <span>{bi('ফিচার্ড', 'Featured')}</span>
            </span>
          )}

          <span className="bg-emerald-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow-xs backdrop-blur-xs">
            {translatePropertyType(listing.propertyType)}
          </span>
          {listing.verified && (
            <span className="bg-blue-600/90 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center space-x-1 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{bi('যাচাইকৃত', 'Verified')}</span>
            </span>
          )}
        </div>

        {/* Photo Count, View Count & Wishlist */}
        <div className="absolute top-3 right-3 flex items-center space-x-1.5 z-10">
          {listing.viewCount !== undefined && (
            <div 
              title={`${formatNumber(listing.viewCount)} ${bi('বার দেখা হয়েছে', 'views')}`}
              className={`text-xs px-2 py-0.5 rounded-md backdrop-blur-xs font-mono flex items-center space-x-1 ${
                isFeatured 
                  ? 'bg-amber-950/80 text-amber-200 border border-amber-400/40 shadow-xs' 
                  : 'bg-black/60 text-white'
              }`}
            >
              <Eye className={`w-3 h-3 ${isFeatured ? 'text-amber-300' : 'text-emerald-400'}`} />
              <span>{formatNumber(listing.viewCount)}</span>
            </div>
          )}
          <div className="bg-black/60 text-white text-xs px-2 py-0.5 rounded-md backdrop-blur-xs font-mono">
            📷 {formatNumber(Array.isArray(listing.images) ? listing.images.length : 0)}
          </div>
          {onToggleWishlist && (
            <WishlistButton
              listingId={listing.id}
              isSaved={isWishlisted}
              onToggle={onToggleWishlist}
            />
          )}
        </div>

        {/* Bottom Price & Available From */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
          <div>
            <div className="text-2xl font-bold tracking-tight text-white drop-shadow-xs">
              {formatCurrency(Number(listing.rentAmount) || 0)}{' '}
              <span className="text-xs font-normal text-slate-200">{bi('/মাস', '/mo')}</span>
            </div>
            {listing.serviceCharge ? (
              <p className="text-xs text-slate-200 drop-shadow-xs">
                + {bi('সার্ভিস চার্জ', 'Service charge')} {formatCurrency(Number(listing.serviceCharge) || 0)}
              </p>
            ) : null}
          </div>
          <span className="text-xs bg-white/20 backdrop-blur-md px-2 py-1 rounded text-white font-medium">
            {listing.availableFrom}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Title */}
          <h3 
            onClick={() => onSelect(listing)}
            className="font-bold text-slate-900 text-base sm:text-lg line-clamp-1 hover:text-emerald-600 cursor-pointer transition-colors"
          >
            {listing.title}
          </h3>

          {/* Location */}
          <div className="flex items-center text-slate-500 text-xs sm:text-sm mt-1.5 mb-3">
            <MapPin className="w-4 h-4 mr-1 text-rose-500 shrink-0" />
            <span className="truncate">{translateArea(listing.area)}, {translateArea(listing.city)}</span>
          </div>

          {/* House Spec Badges */}
          <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-slate-100 text-slate-700 text-xs sm:text-sm mb-3 font-medium bg-slate-50/50 rounded-xl px-2">
            <div className="flex items-center space-x-1.5">
              <Bed className="w-4 h-4 text-emerald-600" />
              <span>{formatNumber(listing.bedrooms)} {bi('বেড', 'Bed')}</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Bath className="w-4 h-4 text-emerald-600" />
              <span>{formatNumber(listing.bathrooms)} {bi('বাথ', 'Bath')}</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Maximize2 className="w-4 h-4 text-emerald-600" />
              <span>{formatNumber(listing.sizeSqFt)} {bi('স্কয়ার ফিট', 'sq ft')}</span>
            </div>
          </div>

          {/* Quick tags */}
          <div className="flex flex-wrap gap-1.5 mb-4 text-xs text-slate-600">
            <span className="bg-slate-100 px-2 py-0.5 rounded-md flex items-center space-x-1">
              <Flame className="w-3 h-3 text-amber-500" />
              <span>{translateGas(listing.gasFacility)}</span>
            </span>
            <span className="bg-slate-100 px-2 py-0.5 rounded-md">
              {listing.floor}
            </span>
            {listing.lift && (
              <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md">
                {bi('লিফট আছে', 'Lift')}
              </span>
            )}
            {listing.parking !== 'none' && (
              <span className="bg-slate-100 px-2 py-0.5 rounded-md">
                {bi('পার্কিং', 'Parking')}
              </span>
            )}
            {isFeatured && (
              <span className="bg-amber-50 text-amber-800 border border-amber-200/80 px-2 py-0.5 rounded-md flex items-center space-x-1 font-medium">
                <Sparkles className="w-3 h-3 text-amber-600 fill-amber-600" />
                <span>
                  {listing.viewCount && listing.viewCount >= 100
                    ? bi('উচ্চ ভিউ / জনপ্রিয়', 'Popular')
                    : bi('প্রিমিয়াম পছন্দ', 'Top Pick')}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Card Action Buttons */}
        <div className="pt-2 flex items-center space-x-2">
          <button
            id={`btn-view-${listing.id}`}
            onClick={() => onSelect(listing)}
            className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-50 hover:border-slate-300 transition-colors text-center cursor-pointer"
          >
            {bi('বিস্তারিত দেখুন', 'View Details')}
          </button>
          <button
            id={`btn-inquire-${listing.id}`}
            onClick={() => onOpenInquiry(listing)}
            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-xs flex items-center justify-center space-x-1 cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{bi('ভাড়া নিতে আবেদন', 'Apply to Rent')}</span>
          </button>
        </div>

      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { HouseRentalListing, RentalInquiry } from '../types';
import { User } from 'firebase/auth';
import { sendRentalInquiryViaGmail } from '../services/gmail';
import { googleWorkspaceSignIn, getAccessToken } from '../services/auth';
import { X, Send, Mail, Phone, User as UserIcon, CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface InquiryModalProps {
  listing: HouseRentalListing | null;
  currentUser: User | null;
  userPhone?: string;
  onClose: () => void;
  onSubmitSuccess: (inquiry: RentalInquiry) => void;
}

export const InquiryModal: React.FC<InquiryModalProps> = ({
  listing,
  currentUser,
  userPhone,
  onClose,
  onSubmitSuccess
}) => {
  const { bi, formatCurrency } = useLanguage();
  const [tenantName, setTenantName] = useState(currentUser?.displayName || '');
  const [tenantPhone, setTenantPhone] = useState(userPhone || '');
  const [tenantEmail, setTenantEmail] = useState(currentUser?.email || '');
  const [familyMembers, setFamilyMembers] = useState<number | ''>(3);
  const [profession, setProfession] = useState(() => bi('চাকরিজীবী', 'Service Holder'));
  const [proposedMoveInDate, setProposedMoveInDate] = useState(() => bi('আগামী মাসের ১ তারিখ', '1st of Next Month'));
  const [message, setMessage] = useState(
    listing
      ? bi(
          `আসসালামু আলাইকুম, আমি আপনার "${listing.title}" বাসাটি ভাড়া নিতে আগ্রহী। অনুগ্রহ করে বাসাটি সরেজমিনে দেখার সময় জানাবেন।`,
          `Hello, I am interested in renting "${listing.title}". Please let me know a suitable time to visit the property.`
        )
      : ''
  );

  const [sendGmail, setSendGmail] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (listing) {
      setMessage(
        bi(
          `আসসালামু আলাইকুম, আমি আপনার "${listing.title}" বাসাটি ভাড়া নিতে আগ্রহী। অনুগ্রহ করে বাসাটি সরেজমিনে দেখার সময় জানাবেন।`,
          `Hello, I am interested in renting "${listing.title}". Please let me know a suitable time to visit the property.`
        )
      );
    }
  }, [listing?.id, bi]);

  React.useEffect(() => {
    if (currentUser) {
      if (!tenantName && currentUser.displayName) setTenantName(currentUser.displayName);
      if (!tenantEmail && currentUser.email) setTenantEmail(currentUser.email);
    }
    if (userPhone && !tenantPhone) {
      setTenantPhone(userPhone);
    }
  }, [currentUser, userPhone]);

  if (!listing) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!tenantName.trim()) {
      setErrorMsg(bi('আপনার নাম আবশ্যক।', 'Your name is required.'));
      return;
    }
    if (!tenantPhone.trim()) {
      setErrorMsg(bi('আপনার মোবাইল নম্বর আবশ্যক।', 'Your phone number is required.'));
      return;
    }
    if (!tenantEmail.trim()) {
      setErrorMsg(bi('আপনার ইমেইল আবশ্যক।', 'Your email is required.'));
      return;
    }

    setIsLoading(true);

    let sentViaGmail = false;

    if (sendGmail) {
      let token = getAccessToken();
      if (!token && !currentUser) {
        try {
          const authRes = await googleWorkspaceSignIn();
          token = authRes?.accessToken || null;
        } catch (authErr) {
          console.warn('Google sign in canceled or failed:', authErr);
        }
      }

      if (token) {
        const gmailRes = await sendRentalInquiryViaGmail({
          toEmail: listing.landlordEmail,
          toName: listing.landlordName,
          fromName: tenantName.trim(),
          fromEmail: tenantEmail.trim(),
          fromPhone: tenantPhone.trim(),
          listingTitle: listing.title,
          proposedMoveInDate: proposedMoveInDate.trim(),
          familyMembers: familyMembers ? Number(familyMembers) : undefined,
          profession: profession.trim(),
          userMessage: message.trim()
        });

        if (gmailRes.success) {
          sentViaGmail = true;
        } else {
          console.warn('Gmail sending note:', gmailRes.error);
        }
      }
    }

    const newInquiry: RentalInquiry = {
      id: `inquiry-${Date.now()}`,
      listingId: listing.id,
      listingTitle: listing.title,
      tenantName: tenantName.trim(),
      tenantPhone: tenantPhone.trim(),
      tenantEmail: tenantEmail.trim(),
      familyMembers: familyMembers ? Number(familyMembers) : undefined,
      profession: profession.trim(),
      proposedMoveInDate: proposedMoveInDate.trim(),
      message: message.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
      sentViaGmail,
      tenantUid: currentUser?.uid || undefined,
      landlordUid: listing.landlordUid || undefined,
      landlordName: listing.landlordName,
      landlordEmail: listing.landlordEmail
    };

    setIsLoading(false);
    onSubmitSuccess(newInquiry);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs overflow-y-auto animate-fadeIn">
      <div 
        id="inquiry-modal"
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[95vh] flex flex-col"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-4 text-white flex items-center justify-between">
          <div>
            <span className="text-xs uppercase tracking-wider text-emerald-200 font-semibold">
              {bi('ভাড়া নেওয়ার আবেদনপত্র', 'Rental Application')}
            </span>
            <h2 className="text-lg font-bold text-white mt-0.5">
              {bi('বাড়িওয়ালার কাছে মেসেজ ও তথ্য পাঠান', 'Send Message & Details to Landlord')}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selected House Brief */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex items-center space-x-3">
          <img
            src={listing.images[0]}
            alt={listing.title}
            className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200"
          />
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-slate-900 truncate">{listing.title}</h4>
            <div className="flex items-center text-[11px] text-slate-500 mt-0.5 space-x-2">
              <span>{bi('বাড়িওয়ালা:', 'Landlord:')} {listing.landlordName}</span>
              <span>•</span>
              <span className="text-emerald-700 font-bold">{formatCurrency(listing.rentAmount)} {bi('/মাস', '/mo')}</span>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              {bi('আপনার পূর্ণ নাম *', 'Full Name *')}
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
                placeholder={bi('যেমন: সাকিব হাসান', 'e.g., Sakib Hasan')}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                {bi('মোবাইল নম্বর *', 'Mobile Number *')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="tel"
                  value={tenantPhone}
                  onChange={(e) => setTenantPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                {bi('আপনার ইমেইল *', 'Your Email *')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="email"
                  value={tenantEmail}
                  onChange={(e) => setTenantEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-hidden"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                {bi('পরিবারের সদস্য সংখ্যা', 'Family Members')}
              </label>
              <input
                type="number"
                value={familyMembers}
                onChange={(e) => setFamilyMembers(e.target.value ? Number(e.target.value) : '')}
                placeholder="3"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                {bi('পেশা', 'Profession')}
              </label>
              <input
                type="text"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                placeholder={bi('চাকরিজীবী/ব্যবসায়ী', 'Job / Business')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                {bi('কবে উঠতে চান?', 'Move-in Date')}
              </label>
              <input
                type="text"
                value={proposedMoveInDate}
                onChange={(e) => setProposedMoveInDate(e.target.value)}
                placeholder={bi('১লা নভেম্বর', 'Nov 1')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              {bi('বাড়িওয়ালার প্রতি আপনার বার্তা বা বিশেষ শর্ত', 'Message or Notes for Landlord')}
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-hidden"
            />
          </div>

          {/* Gmail integration badge & toggle */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-start space-x-2.5">
            <input
              id="checkbox-gmail"
              type="checkbox"
              checked={sendGmail}
              onChange={(e) => setSendGmail(e.target.checked)}
              className="mt-1 w-4 h-4 text-emerald-600 rounded"
            />
            <label htmlFor="checkbox-gmail" className="text-xs text-slate-700 cursor-pointer">
              <span className="font-bold text-slate-900 flex items-center space-x-1">
                <span>{bi('বাড়িওয়ালার Gmail এ সরাসরি ইমেইল নোটিফিকেশন পাঠান', 'Send direct Gmail notification to landlord')}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              </span>
              <span className="text-slate-500 block text-[11px] mt-0.5">
                {bi(
                  `Google Workspace / Gmail এর মাধ্যমে বাড়িওয়ালার (${listing.landlordEmail}) ঠিকানায় আপনার সমস্ত তথ্যসহ পেশাদার ইমেইল পৌঁছাবে।`,
                  `A structured email with your application details will be delivered via Gmail to ${listing.landlordEmail}.`
                )}
              </span>
            </label>
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              {bi('বাতিল', 'Cancel')}
            </button>
            <button
              id="btn-confirm-inquiry"
              type="submit"
              disabled={isLoading}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/30 flex items-center space-x-1.5 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {isLoading
                  ? bi('আবেদন পাঠানো হচ্ছে...', 'Submitting...')
                  : bi('আবেদনপত্র জমা দিন', 'Submit Inquiry')}
              </span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

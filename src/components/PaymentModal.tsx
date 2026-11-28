import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  BookingPayment,
  HouseRentalListing,
  PaymentMethod,
  PaymentType,
  RentalInquiry,
} from '../types';
import {
  X,
  CreditCard,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  Receipt,
  Printer,
} from 'lucide-react';

interface PaymentModalProps {
  listing: HouseRentalListing | null;
  inquiry?: RentalInquiry | null;
  currentUser: User | null;
  userPhone?: string;
  onClose: () => void;
  onPaymentSuccess: (payment: BookingPayment) => Promise<void> | void;
}

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  sublabel: string;
  merchantLabel: string;
  merchantAccount: string;
  accentClass: string;
}[] = [
  {
    id: 'bKash',
    label: 'bKash',
    sublabel: 'বিকাশ মার্চেন্ট / সেন্ড মানি',
    merchantLabel: 'bKash পার্সোনাল/মার্চেন্ট',
    merchantAccount: '01711-000000',
    accentClass: 'border-pink-500 bg-pink-50 text-pink-800',
  },
  {
    id: 'Nagad',
    label: 'Nagad',
    sublabel: 'নগদ মোবাইল ওয়ালেট',
    merchantLabel: 'Nagad মার্চেন্ট নম্বর',
    merchantAccount: '01811-000000',
    accentClass: 'border-orange-500 bg-orange-50 text-orange-800',
  },
  {
    id: 'Rocket',
    label: 'Rocket',
    sublabel: 'ডাচ-বাংলা রকেট',
    merchantLabel: 'Rocket একাউন্ট নম্বর',
    merchantAccount: '01711-000000-4',
    accentClass: 'border-purple-500 bg-purple-50 text-purple-800',
  },
  {
    id: 'Card',
    label: 'Card / SSL',
    sublabel: 'Visa / Mastercard রেফারেন্স',
    merchantLabel: 'SSLCommerz / ব্যাংক রেফারেন্স',
    merchantAccount: 'DHAKA-RENT-ESCROW',
    accentClass: 'border-emerald-600 bg-emerald-50 text-emerald-800',
  },
];

export const PaymentModal: React.FC<PaymentModalProps> = ({
  listing,
  inquiry,
  currentUser,
  userPhone,
  onClose,
  onPaymentSuccess,
}) => {
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [paymentType, setPaymentType] = useState<PaymentType>('advance_booking');
  const [amount, setAmount] = useState<number>(0);
  const [payerName, setPayerName] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [payerEmail, setPayerEmail] = useState('');
  const [senderAccount, setSenderAccount] = useState('');
  const [trxId, setTrxId] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<BookingPayment | null>(null);

  useEffect(() => {
    if (!listing) return;
    const defaultAdvance =
      listing.advanceDeposit && listing.advanceDeposit > 0
        ? listing.advanceDeposit
        : Math.round(listing.rentAmount * 0.5);

    setPaymentType('advance_booking');
    setAmount(defaultAdvance);
    setPayerName(inquiry?.tenantName || currentUser?.displayName || '');
    setPayerPhone(inquiry?.tenantPhone || userPhone || '');
    setPayerEmail(inquiry?.tenantEmail || currentUser?.email || '');
    setSenderAccount(inquiry?.tenantPhone || userPhone || '');
    setTrxId('');
    setNotes('');
    setErrorMsg(null);
    setIsConfirming(false);
    setSubmittedReceipt(null);
  }, [listing?.id, inquiry?.id, currentUser?.uid, userPhone]);

  if (!listing) return null;

  const selectedMethodMeta =
    PAYMENT_METHODS.find((m) => m.id === method) || PAYMENT_METHODS[0];

  const handlePaymentTypeChange = (nextType: PaymentType) => {
    setPaymentType(nextType);
    if (nextType === 'advance_booking') {
      setAmount(
        listing.advanceDeposit && listing.advanceDeposit > 0
          ? listing.advanceDeposit
          : Math.round(listing.rentAmount * 0.5)
      );
    } else {
      setAmount(listing.rentAmount + (listing.serviceCharge || 0));
    }
  };

  const handleCopyAccount = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(selectedMethodMeta.merchantAccount);
      }
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const buildPaymentRecord = (): BookingPayment => {
    const cleanName = payerName.trim();
    const cleanPhone = payerPhone.trim();
    const cleanEmail = payerEmail.trim() || 'guest@basabari.local';
    const cleanTrxId = trxId.trim().toUpperCase();
    const cleanLandlordEmail =
      (listing.landlordEmail || inquiry?.landlordEmail || 'landlord@basabari.local').trim();

    return {
      id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      listingId: listing.id,
      listingTitle: (listing.title || 'বাসা ভাড়া').slice(0, 200),
      inquiryId: inquiry?.id || undefined,
      payerUid: currentUser?.uid || undefined,
      payerName: cleanName.slice(0, 100),
      payerPhone: cleanPhone.slice(0, 30),
      payerEmail: cleanEmail.slice(0, 120),
      landlordEmail: cleanLandlordEmail.slice(0, 120),
      method,
      paymentType,
      amount: Math.round(amount),
      trxId: cleanTrxId.slice(0, 60),
      senderAccount: senderAccount.trim().slice(0, 40) || undefined,
      notes: notes.trim().slice(0, 500) || undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = payerName.trim();
    const cleanPhone = payerPhone.trim();
    const cleanTrxId = trxId.trim().toUpperCase();

    if (!cleanName) {
      setErrorMsg('দয়া করে আপনার নাম লিখুন।');
      return;
    }
    if (cleanPhone.length < 6) {
      setErrorMsg('সঠিক মোবাইল নম্বর প্রদান করুন।');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 5000000) {
      setErrorMsg('পেমেন্টের পরিমাণ ১ থেকে ৫০,০০,০০০ টাকার মধ্যে হতে হবে।');
      return;
    }
    if (cleanTrxId.length < 4) {
      setErrorMsg('সঠিক ট্রানজাকশন আইডি (TrxID) লিখুন (কমপক্ষে ৪ অক্ষর)।');
      return;
    }

    setIsConfirming(true);
  };

  const handleConfirmPayment = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    const paymentRecord = buildPaymentRecord();

    try {
      await onPaymentSuccess(paymentRecord);
      setIsConfirming(false);
      setSubmittedReceipt(paymentRecord);
    } catch (err) {
      console.error('Payment submission error:', err);
      setErrorMsg('পেমেন্ট তথ্য সংরক্ষণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="payment-modal-backdrop"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs overflow-y-auto"
    >
      <div
        id="payment-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                {submittedReceipt
                  ? 'পেমেন্ট রশিদ (যাচাইয়ের অপেক্ষায়)'
                  : isConfirming
                    ? 'পেমেন্ট তথ্য নিশ্চিত করুন'
                    : 'বুকিং ও ভাড়া পেমেন্ট'}
              </h2>
              <p className="text-xs text-slate-300 truncate">{listing.title}</p>
            </div>
          </div>
          <button
            type="button"
            id="btn-close-payment-modal"
            onClick={onClose}
            aria-label="পেমেন্ট মডাল বন্ধ করুন"
            className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          {submittedReceipt ? (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start space-x-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-emerald-950">
                    পেমেন্ট তথ্য সফলভাবে জমা হয়েছে!
                  </h3>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    আপনার ট্রানজাকশন আইডি ({submittedReceipt.trxId}) বাড়িওয়ালা ও এডমিনের কাছে যাচাইয়ের জন্য পাঠানো হয়েছে। যাচাই সম্পন্ন হলে আপনি রিয়েল-টাইম নোটিফিকেশন পাবেন।
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                    <Receipt className="w-4 h-4 text-emerald-600" />
                    <span>ডিজিটাল রশিদ</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                    যাচাই অপেক্ষমান
                  </span>
                </div>

                <div className="flex justify-between py-1">
                  <span className="text-slate-500">পেমেন্ট ধরন</span>
                  <span className="font-semibold text-slate-800">
                    {submittedReceipt.paymentType === 'advance_booking'
                      ? 'অগ্রিম বুকিং জামানত'
                      : 'মাসিক ভাড়া পরিশোধ'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">মাধ্যম</span>
                  <span className="font-semibold text-slate-800">{submittedReceipt.method}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">টাকার পরিমাণ</span>
                  <span className="font-bold text-emerald-700 font-mono tabular-nums text-sm">
                    ৳ {submittedReceipt.amount.toLocaleString('en-US')}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">TrxID</span>
                  <span className="font-mono font-bold text-slate-900 select-all">
                    {submittedReceipt.trxId}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">প্রদানকারী</span>
                  <span className="font-semibold text-slate-800">
                    {submittedReceipt.payerName} ({submittedReceipt.payerPhone})
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>রশিদ প্রিন্ট</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  সম্পন্ন হয়েছে
                </button>
              </div>
            </div>
          ) : isConfirming ? (
            <div id="payment-confirmation-step" className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start space-x-3">
                <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    জমা দেওয়ার আগে পেমেন্ট তথ্য মিলিয়ে নিন
                  </h3>
                  <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                    নিশ্চিত করলে আপনার TrxID ও পেমেন্ট স্ট্যাটাস Firestore ডেটাবেসে সংরক্ষিত হবে এবং বাড়িওয়ালা ও এডমিনের কাছে নোটিফিকেশন পৌঁছে যাবে।
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">বাসা</span>
                  <span className="font-bold text-slate-900 text-right max-w-[65%] truncate">
                    {listing.title}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">পেমেন্ট ধরন</span>
                  <span className="font-semibold text-slate-800">
                    {paymentType === 'advance_booking' ? 'অগ্রিম বুকিং জামানত' : 'মাসিক ভাড়া + চার্জ'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">মাধ্যম</span>
                  <span className="font-bold text-slate-900">{method}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">প্রাপক একাউন্ট</span>
                  <span className="font-mono text-slate-700">{selectedMethodMeta.merchantAccount}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">টাকার পরিমাণ</span>
                  <span className="font-bold text-emerald-700 font-mono tabular-nums text-sm">
                    ৳ {Math.round(Number(amount || 0)).toLocaleString('en-US')}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">TrxID</span>
                  <span className="font-mono font-bold text-slate-900 uppercase">
                    {trxId.trim().toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">প্রদানকারী</span>
                  <span className="font-semibold text-slate-800">
                    {payerName.trim()} ({payerPhone.trim()})
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  id="btn-edit-payment"
                  onClick={() => setIsConfirming(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  তথ্য পরিবর্তন করুন
                </button>
                <button
                  type="button"
                  id="btn-confirm-payment"
                  onClick={handleConfirmPayment}
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center justify-center space-x-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>নিশ্চিত করা হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>নিশ্চিত করুন ও পেমেন্ট জমা দিন</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              {/* Payment Type Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  পেমেন্টের উদ্দেশ্য নির্বাচন করুন
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    id="btn-paytype-advance"
                    onClick={() => handlePaymentTypeChange('advance_booking')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      paymentType === 'advance_booking'
                        ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">অগ্রিম বুকিং জামানত</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      ৳ {(listing.advanceDeposit || Math.round(listing.rentAmount * 0.5)).toLocaleString('en-US')}
                    </div>
                  </button>
                  <button
                    type="button"
                    id="btn-paytype-rent"
                    onClick={() => handlePaymentTypeChange('monthly_rent')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      paymentType === 'monthly_rent'
                        ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">মাসিক ভাড়া + চার্জ</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      ৳ {(listing.rentAmount + (listing.serviceCharge || 0)).toLocaleString('en-US')}
                    </div>
                  </button>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  পেমেন্ট মাধ্যম (MFS / কার্ড)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PAYMENT_METHODS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      id={`btn-paymethod-${item.id.toLowerCase()}`}
                      onClick={() => setMethod(item.id)}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        method === item.id
                          ? `${item.accentClass} font-bold shadow-2xs`
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-bold">{item.label}</div>
                      <div className="text-[10px] opacity-80 truncate mt-0.5">{item.sublabel}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Instruction Box */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 text-xs text-slate-700">
                    <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold">{selectedMethodMeta.merchantLabel}:</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="font-mono font-bold text-sm text-slate-900 select-all">
                      {selectedMethodMeta.merchantAccount}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                      title="নম্বর কপি করুন"
                    >
                      {copiedAccount ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  উপরোক্ত {selectedMethodMeta.label} একাউন্টে নির্ধারিত টাকা পাঠিয়ে প্রাপ্ত <strong>Transaction ID (TrxID)</strong> নিচে জমা দিন। বাড়িওয়ালা ও এডমিন TrxID যাচাই করে বুকিং স্ট্যাটাস নিশ্চিত করবেন।
                </p>
              </div>

              {/* Amount & TrxID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    পরিমাণ (৳ টাকা) *
                  </label>
                  <input
                    id="input-payment-amount"
                    type="number"
                    min={1}
                    max={5000000}
                    required
                    value={amount || ''}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold tabular-nums focus:border-emerald-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ট্রানজাকশন আইডি (TrxID) *
                  </label>
                  <input
                    id="input-payment-trxid"
                    type="text"
                    required
                    maxLength={60}
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="যেমন: BKH8293XJ9"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:border-emerald-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Payer Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    আপনার নাম *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="পূর্ণ নাম"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    যোগাযোগের মোবাইল নম্বর *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={30}
                    value={payerPhone}
                    onChange={(e) => setPayerPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono focus:border-emerald-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    প্রেরকের {method} নম্বর / কার্ডের শেষ ৪ ডিজিট
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={senderAccount}
                    onChange={(e) => setSenderAccount(e.target.value)}
                    placeholder={method === 'Card' ? 'শেষ ৪ ডিজিট (যেমন 4242)' : '01XXXXXXXXX'}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono focus:border-emerald-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ইমেইল (রশিদ ও নোটিফিকেশনের জন্য)
                  </label>
                  <input
                    type="email"
                    maxLength={120}
                    value={payerEmail}
                    onChange={(e) => setPayerEmail(e.target.value)}
                    placeholder="name@gmail.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  অতিরিক্ত নোট (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="যেমন: ১লা মে থেকে ওঠার জন্য অগ্রিম জামানত"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-500 outline-hidden"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center space-x-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>নিরাপদ TrxID ভেরিফিকেশন</span>
                </div>
                <button
                  id="btn-submit-payment"
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>যাচাইয়ের জন্য পাঠানো হচ্ছে...</span>
                    </>
                  ) : (
                    <span>৳ {Number(amount || 0).toLocaleString('en-US')} পেমেন্ট জমা দিন</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

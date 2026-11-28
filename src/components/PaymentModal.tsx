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
  Zap,
  Globe,
  Lock,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface PaymentModalProps {
  listing: HouseRentalListing | null;
  inquiry?: RentalInquiry | null;
  currentUser: User | null;
  userPhone?: string;
  onClose: () => void;
  onPaymentSuccess: (payment: BookingPayment) => Promise<void> | void;
}

type CheckoutMode = 'auto_gateway' | 'manual_trx';
type GatewayProvider = 'sslcommerz' | 'bkash';

interface GatewayConfigInfo {
  sslcommerzConfigured: boolean;
  bkashConfigured: boolean;
  isSandbox: boolean;
}

interface SandboxSessionState {
  sessionId: string;
  tranId: string;
  paymentId: string;
  provider: GatewayProvider;
  amount: number;
  signature: string;
  gatewayMode: 'live' | 'sandbox';
}

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  sublabelBn: string;
  sublabelEn: string;
  merchantLabelBn: string;
  merchantLabelEn: string;
  merchantAccount: string;
  accentClass: string;
}[] = [
  {
    id: 'bKash',
    label: 'bKash',
    sublabelBn: 'বিকাশ মার্চেন্ট / সেন্ড মানি',
    sublabelEn: 'bKash Merchant / Send Money',
    merchantLabelBn: 'bKash পার্সোনাল/মার্চেন্ট',
    merchantLabelEn: 'bKash Personal/Merchant',
    merchantAccount: '01711-000000',
    accentClass: 'border-pink-500 bg-pink-50 text-pink-800',
  },
  {
    id: 'Nagad',
    label: 'Nagad',
    sublabelBn: 'নগদ মোবাইল ওয়ালেট',
    sublabelEn: 'Nagad Mobile Wallet',
    merchantLabelBn: 'Nagad মার্চেন্ট নম্বর',
    merchantLabelEn: 'Nagad Merchant Number',
    merchantAccount: '01811-000000',
    accentClass: 'border-orange-500 bg-orange-50 text-orange-800',
  },
  {
    id: 'Rocket',
    label: 'Rocket',
    sublabelBn: 'ডাচ-বাংলা রকেট',
    sublabelEn: 'Dutch-Bangla Rocket',
    merchantLabelBn: 'Rocket একাউন্ট নম্বর',
    merchantLabelEn: 'Rocket Account Number',
    merchantAccount: '01711-000000-4',
    accentClass: 'border-purple-500 bg-purple-50 text-purple-800',
  },
  {
    id: 'Card',
    label: 'Card / SSL',
    sublabelBn: 'Visa / Mastercard রেফারেন্স',
    sublabelEn: 'Visa / Mastercard Reference',
    merchantLabelBn: 'SSLCommerz / ব্যাংক রেফারেন্স',
    merchantLabelEn: 'SSLCommerz / Bank Reference',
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
  const { bi, isBn, formatCurrency } = useLanguage();
  const [checkoutMode, setCheckoutMode] = useState<CheckoutMode>('auto_gateway');
  const [gatewayProvider, setGatewayProvider] = useState<GatewayProvider>('sslcommerz');
  const [gatewayConfig, setGatewayConfig] = useState<GatewayConfigInfo>({
    sslcommerzConfigured: false,
    bkashConfigured: false,
    isSandbox: true,
  });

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
  const [sandboxSession, setSandboxSession] = useState<SandboxSessionState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<BookingPayment | null>(null);

  useEffect(() => {
    if (!listing) return;
    const defaultAdvance =
      listing.advanceDeposit && listing.advanceDeposit > 0
        ? listing.advanceDeposit
        : Math.round(listing.rentAmount * 0.5);

    setCheckoutMode('auto_gateway');
    setGatewayProvider('sslcommerz');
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
    setSandboxSession(null);
    setSubmittedReceipt(null);

    let cancelled = false;
    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data === 'object') {
          setGatewayConfig({
            sslcommerzConfigured: Boolean(data.sslcommerzConfigured),
            bkashConfigured: Boolean(data.bkashConfigured),
            isSandbox: Boolean(data.isSandbox ?? true),
          });
        }
      })
      .catch(() => {
        // fallback silently to sandbox defaults if offline
      });

    return () => {
      cancelled = true;
    };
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

  const buildPaymentRecord = (overrides?: Partial<BookingPayment>): BookingPayment => {
    const cleanName = payerName.trim();
    const cleanPhone = payerPhone.trim();
    const cleanEmail = payerEmail.trim() || 'guest@basabari.local';
    const cleanTrxId = (overrides?.trxId || trxId).trim().toUpperCase();
    const cleanLandlordEmail =
      (listing.landlordEmail || inquiry?.landlordEmail || 'landlord@basabari.local').trim();

    return {
      id: overrides?.id || `pay-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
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
      senderAccount: (overrides?.senderAccount ?? senderAccount).trim().slice(0, 40) || undefined,
      notes: (overrides?.notes ?? notes).trim().slice(0, 500) || undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
      ...overrides,
    };
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = payerName.trim();
    const cleanPhone = payerPhone.trim();

    if (!cleanName) {
      setErrorMsg(bi('দয়া করে আপনার নাম লিখুন।', 'Please enter your name.'));
      return;
    }
    if (cleanPhone.length < 6) {
      setErrorMsg(bi('সঠিক মোবাইল নম্বর প্রদান করুন।', 'Please provide a valid mobile number.'));
      return;
    }
    if (!Number.isFinite(amount) || amount < 10 || amount > 5000000) {
      setErrorMsg(bi('পেমেন্টের পরিমাণ ১০ থেকে ৫০,০০,০০০ টাকার মধ্যে হতে হবে।', 'Payment amount must be between ৳10 and ৳5,000,000.'));
      return;
    }

    if (checkoutMode === 'manual_trx') {
      const cleanTrxId = trxId.trim().toUpperCase();
      if (cleanTrxId.length < 4) {
        setErrorMsg(bi('সঠিক ট্রানজাকশন আইডি (TrxID) লিখুন (কমপক্ষে ৪ অক্ষর)।', 'Enter a valid Transaction ID (TrxID) of at least 4 characters.'));
        return;
      }
      setIsConfirming(true);
      return;
    }

    // Automated Gateway Flow (bKash Tokenized Checkout / SSLCommerz)
    setIsSubmitting(true);
    try {
      const paymentId = `pay-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const resp = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId,
          listingId: listing.id,
          listingTitle: listing.title,
          inquiryId: inquiry?.id,
          provider: gatewayProvider,
          method: gatewayProvider === 'bkash' ? 'bKash' : method,
          paymentType,
          amount: Math.round(amount),
          payerName: cleanName,
          payerPhone: cleanPhone,
          payerEmail: payerEmail.trim() || 'guest@basabari.local',
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || bi('গেটওয়ে সেশন শুরু করতে সমস্যা হয়েছে।', 'Failed to start payment gateway session.'));
      }

      if (data.gatewayUrl && typeof data.gatewayUrl === 'string' && data.gatewayUrl.startsWith('https://')) {
        window.location.assign(data.gatewayUrl);
        return;
      }

      setSandboxSession({
        sessionId: data.sessionId,
        tranId: data.tranId,
        paymentId: data.paymentId || paymentId,
        provider: data.provider || gatewayProvider,
        amount: data.amount || Math.round(amount),
        signature: data.signature,
        gatewayMode: data.gatewayMode || 'sandbox',
      });
    } catch (err) {
      console.error('Gateway initiate error:', err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : bi(
              'অটোমেটেড গেটওয়ে সংযোগ করা যায়নি। অনুগ্রহ করে ম্যানুয়াল TrxID ব্যবহার করুন।',
              'Could not connect to automated gateway. Please use Manual TrxID.'
            )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteSandboxGateway = async () => {
    if (!sandboxSession) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const completeResp = await fetch('/api/payments/sandbox/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sandboxSession.sessionId,
          tranId: sandboxSession.tranId,
          signature: sandboxSession.signature,
          action: 'approve',
        }),
      });

      const completeData = await completeResp.json();
      if (!completeResp.ok || completeData.status !== 'verified') {
        throw new Error(completeData.error || bi('গেটওয়ে ভেরিফিকেশন সম্পন্ন হয়নি।', 'Gateway verification did not complete.'));
      }

      // Cross-verify server transaction state
      const verifyResp = await fetch(`/api/payments/verify/${encodeURIComponent(sandboxSession.tranId)}`);
      const verifyData = verifyResp.ok ? await verifyResp.json() : completeData;

      const verifiedTrxId = String(verifyData.trxId || completeData.trxId || sandboxSession.tranId);
      const valId = verifyData.valId || completeData.valId || '';
      const providerTag = sandboxSession.provider === 'bkash' ? 'BKASH-AUTO' : 'SSLCOMMERZ-AUTO';
      const userNote = notes.trim();
      const gatewayMetaNote = `[Auto Gateway: ${sandboxSession.provider.toUpperCase()} | TranID: ${sandboxSession.tranId}${valId ? ` | ValID: ${valId}` : ''}]`;

      const paymentRecord = buildPaymentRecord({
        id: sandboxSession.paymentId,
        method: sandboxSession.provider === 'bkash' ? 'bKash' : method,
        trxId: verifiedTrxId,
        senderAccount: providerTag,
        notes: userNote ? `${gatewayMetaNote} ${userNote}` : gatewayMetaNote,
        gatewayMode: 'auto_gateway',
        gatewayProvider: sandboxSession.provider,
        gatewayTranId: sandboxSession.tranId,
        gatewayVerified: true,
      });

      await onPaymentSuccess(paymentRecord);
      setSandboxSession(null);
      setSubmittedReceipt(paymentRecord);
    } catch (err) {
      console.error('Sandbox gateway completion error:', err);
      setErrorMsg(
        err instanceof Error ? err.message : bi('গেটওয়ে পেমেন্ট সম্পন্ন করতে সমস্যা হয়েছে।', 'Failed to complete gateway payment.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmManualPayment = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    const paymentRecord = buildPaymentRecord({
      gatewayMode: 'manual_trx',
      gatewayProvider: 'manual',
      gatewayVerified: false,
    });

    try {
      await onPaymentSuccess(paymentRecord);
      setIsConfirming(false);
      setSubmittedReceipt(paymentRecord);
    } catch (err) {
      console.error('Payment submission error:', err);
      setErrorMsg(bi('পেমেন্ট তথ্য সংরক্ষণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 'Failed to save payment details. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const liveGatewayReady =
    gatewayProvider === 'sslcommerz'
      ? gatewayConfig.sslcommerzConfigured
      : gatewayConfig.bkashConfigured;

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
                  ? submittedReceipt.gatewayVerified
                    ? bi('গেটওয়ে পেমেন্ট রশিদ (যাচাইকৃত)', 'Gateway Payment Receipt (Verified)')
                    : bi('পেমেন্ট রশিদ (যাচাইয়ের অপেক্ষায়)', 'Payment Receipt (Pending Verification)')
                  : sandboxSession
                    ? `${sandboxSession.provider === 'bkash' ? 'bKash' : 'SSLCommerz'} ${bi('স্যান্ডবক্স চেকআউট', 'Sandbox Checkout')}`
                    : isConfirming
                      ? bi('পেমেন্ট তথ্য নিশ্চিত করুন', 'Confirm Payment Details')
                      : bi('বুকিং ও ভাড়া পেমেন্ট', 'Booking & Rent Payment')}
              </h2>
              <p className="text-xs text-slate-300 truncate">{listing.title}</p>
            </div>
          </div>
          <button
            type="button"
            id="btn-close-payment-modal"
            onClick={onClose}
            aria-label={bi('পেমেন্ট মডাল বন্ধ করুন', 'Close payment modal')}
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
                    {submittedReceipt.gatewayVerified
                      ? bi('অটোমেটেড গেটওয়ে পেমেন্ট সফলভাবে যাচাই হয়েছে!', 'Automated gateway payment verified successfully!')
                      : bi('পেমেন্ট তথ্য সফলভাবে জমা হয়েছে!', 'Payment details submitted successfully!')}
                  </h3>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    {submittedReceipt.gatewayVerified
                      ? bi(
                          `গেটওয়ে ওয়েব-হুক ভেরিফিকেশন সম্পন্ন হয়েছে (TrxID: ${submittedReceipt.trxId})। বাড়িওয়ালা ও এডমিনের কাছে তাৎক্ষণিক নোটিফিকেশন পাঠানো হয়েছে।`,
                          `Gateway webhook verification completed (TrxID: ${submittedReceipt.trxId}). Instant notifications sent to the landlord and admin.`
                        )
                      : bi(
                          `আপনার ট্রানজাকশন আইডি (${submittedReceipt.trxId}) বাড়িওয়ালা ও এডমিনের কাছে যাচাইয়ের জন্য পাঠানো হয়েছে। যাচাই সম্পন্ন হলে আপনি রিয়েল-টাইম নোটিফিকেশন পাবেন।`,
                          `Your Transaction ID (${submittedReceipt.trxId}) has been sent to the landlord and admin for verification. You will receive a real-time notification once verified.`
                        )}
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                    <Receipt className="w-4 h-4 text-emerald-600" />
                    <span>{bi('ডিজিটাল রশিদ', 'Digital Receipt')}</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-bold ${
                      submittedReceipt.gatewayVerified
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {submittedReceipt.gatewayVerified
                      ? bi('গেটওয়ে যাচাইকৃত', 'Gateway Verified')
                      : bi('যাচাই অপেক্ষমান', 'Pending Verification')}
                  </span>
                </div>

                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('পেমেন্ট ধরন', 'Payment Type')}</span>
                  <span className="font-semibold text-slate-800">
                    {submittedReceipt.paymentType === 'advance_booking'
                      ? bi('অগ্রিম বুকিং জামানত', 'Advance Booking Deposit')
                      : bi('মাসিক ভাড়া পরিশোধ', 'Monthly Rent Payment')}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('মাধ্যম', 'Method')}</span>
                  <span className="font-semibold text-slate-800">
                    {submittedReceipt.method}
                    {submittedReceipt.gatewayProvider && submittedReceipt.gatewayProvider !== 'manual'
                      ? ` (${submittedReceipt.gatewayProvider.toUpperCase()})`
                      : ''}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('টাকার পরিমাণ', 'Amount')}</span>
                  <span className="font-bold text-emerald-700 font-mono tabular-nums text-sm">
                    {formatCurrency(submittedReceipt.amount)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">TrxID</span>
                  <span className="font-mono font-bold text-slate-900 select-all">
                    {submittedReceipt.trxId}
                  </span>
                </div>
                {submittedReceipt.gatewayTranId && (
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">{bi('গেটওয়ে রেফারেন্স', 'Gateway Reference')}</span>
                    <span className="font-mono text-slate-700 select-all">
                      {submittedReceipt.gatewayTranId}
                    </span>
                  </div>
                )}
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('প্রদানকারী', 'Payer')}</span>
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
                  <span>{bi('রশিদ প্রিন্ট', 'Print Receipt')}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  {bi('সম্পন্ন হয়েছে', 'Done')}
                </button>
              </div>
            </div>
          ) : sandboxSession ? (
            <div id="gateway-sandbox-step" className="space-y-4">
              <div
                className={`rounded-2xl p-4 border flex items-start space-x-3 ${
                  sandboxSession.provider === 'bkash'
                    ? 'bg-pink-50 border-pink-200'
                    : 'bg-emerald-50 border-emerald-200'
                }`}
              >
                <Lock
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    sandboxSession.provider === 'bkash' ? 'text-pink-600' : 'text-emerald-700'
                  }`}
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {sandboxSession.provider === 'bkash'
                      ? 'bKash Tokenized Sandbox Checkout'
                      : 'SSLCommerz Sandbox Gateway Checkout'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {bi(
                      'সার্ভার থেকে সিগনেচার-যাচাইকৃত পেমেন্ট সেশন তৈরি হয়েছে। নিচে অনুমোদন দিলে ওয়েব-হুক ভেরিফিকেশন হয়ে সরাসরি রশিদ তৈরি হবে।',
                      'A signature-verified payment session was created on the server. Approving below triggers webhook verification and issues an instant receipt.'
                    )}
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">{bi('গেটওয়ে ট্রানজাকশন আইডি', 'Gateway Transaction ID')}</span>
                  <span className="font-mono font-bold text-slate-900">{sandboxSession.tranId}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('বাসা', 'Property')}</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[60%]">
                    {listing.title}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('প্রদানকারী', 'Payer')}</span>
                  <span className="font-semibold text-slate-800">
                    {payerName.trim()} ({payerPhone.trim()})
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('পরিশোধযোগ্য পরিমাণ', 'Payable Amount')}</span>
                  <span className="font-bold text-emerald-700 font-mono tabular-nums text-base">
                    {formatCurrency(sandboxSession.amount)}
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
                  onClick={() => setSandboxSession(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {bi('পিছনে ফিরুন', 'Go Back')}
                </button>
                <button
                  type="button"
                  id="btn-approve-sandbox-gateway"
                  onClick={handleCompleteSandboxGateway}
                  disabled={isSubmitting}
                  className={`px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center justify-center space-x-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                    sandboxSession.provider === 'bkash'
                      ? 'bg-pink-600 hover:bg-pink-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{bi('ওয়েব-হুক যাচাই চলছে...', 'Verifying webhook...')}</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>{bi('পেমেন্ট অনুমোদন করুন (Sandbox Webhook)', 'Approve Payment (Sandbox Webhook)')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : isConfirming ? (
            <div id="payment-confirmation-step" className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start space-x-3">
                <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    {bi('জমা দেওয়ার আগে পেমেন্ট তথ্য মিলিয়ে নিন', 'Review payment details before submitting')}
                  </h3>
                  <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                    {bi(
                      'নিশ্চিত করলে আপনার TrxID ও পেমেন্ট স্ট্যাটাস Firestore ডেটাবেসে সংরক্ষিত হবে এবং বাড়িওয়ালা ও এডমিনের কাছে নোটিফিকেশন পৌঁছে যাবে।',
                      'Once confirmed, your TrxID and payment status will be saved in Firestore and notifications will be sent to the landlord and admin.'
                    )}
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">{bi('বাসা', 'Property')}</span>
                  <span className="font-bold text-slate-900 text-right max-w-[65%] truncate">
                    {listing.title}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('পেমেন্ট ধরন', 'Payment Type')}</span>
                  <span className="font-semibold text-slate-800">
                    {paymentType === 'advance_booking'
                      ? bi('অগ্রিম বুকিং জামানত', 'Advance Booking Deposit')
                      : bi('মাসিক ভাড়া + চার্জ', 'Monthly Rent + Charges')}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('মাধ্যম', 'Method')}</span>
                  <span className="font-bold text-slate-900">{method}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('প্রাপক একাউন্ট', 'Recipient Account')}</span>
                  <span className="font-mono text-slate-700">{selectedMethodMeta.merchantAccount}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('টাকার পরিমাণ', 'Amount')}</span>
                  <span className="font-bold text-emerald-700 font-mono tabular-nums text-sm">
                    {formatCurrency(Math.round(Number(amount || 0)))}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">TrxID</span>
                  <span className="font-mono font-bold text-slate-900 uppercase">
                    {trxId.trim().toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{bi('প্রদানকারী', 'Payer')}</span>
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
                  {bi('তথ্য পরিবর্তন করুন', 'Edit Details')}
                </button>
                <button
                  type="button"
                  id="btn-confirm-payment"
                  onClick={handleConfirmManualPayment}
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center justify-center space-x-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{bi('নিশ্চিত করা হচ্ছে...', 'Confirming...')}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{bi('নিশ্চিত করুন ও পেমেন্ট জমা দিন', 'Confirm & Submit Payment')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Checkout Mode Selector */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  id="btn-mode-auto-gateway"
                  onClick={() => {
                    setCheckoutMode('auto_gateway');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                    checkoutMode === 'auto_gateway'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{bi('অটোমেটেড গেটওয়ে', 'Automated Gateway')}</span>
                </button>
                <button
                  type="button"
                  id="btn-mode-manual-trx"
                  onClick={() => {
                    setCheckoutMode('manual_trx');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                    checkoutMode === 'manual_trx'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{bi('ম্যানুয়াল TrxID', 'Manual TrxID')}</span>
                </button>
              </div>

              {/* Payment Type Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  {bi('পেমেন্টের উদ্দেশ্য নির্বাচন করুন', 'Select Payment Purpose')}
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
                    <div className="text-xs font-bold text-slate-900">{bi('অগ্রিম বুকিং জামানত', 'Advance Booking Deposit')}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      {formatCurrency(listing.advanceDeposit || Math.round(listing.rentAmount * 0.5))}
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
                    <div className="text-xs font-bold text-slate-900">{bi('মাসিক ভাড়া + চার্জ', 'Monthly Rent + Charges')}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      {formatCurrency(listing.rentAmount + (listing.serviceCharge || 0))}
                    </div>
                  </button>
                </div>
              </div>

              {checkoutMode === 'auto_gateway' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      {bi('পেমেন্ট গেটওয়ে নির্বাচন করুন', 'Choose Payment Gateway')}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        id="btn-gateway-sslcommerz"
                        onClick={() => setGatewayProvider('sslcommerz')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          gatewayProvider === 'sslcommerz'
                            ? 'border-emerald-600 bg-emerald-50/80 ring-1 ring-emerald-500'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">SSLCommerz Checkout</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            {gatewayConfig.sslcommerzConfigured ? 'Live' : 'Sandbox'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Visa / Mastercard, bKash, Nagad, Rocket
                        </p>
                      </button>

                      <button
                        type="button"
                        id="btn-gateway-bkash"
                        onClick={() => {
                          setGatewayProvider('bkash');
                          setMethod('bKash');
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          gatewayProvider === 'bkash'
                            ? 'border-pink-500 bg-pink-50/80 ring-1 ring-pink-500'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">bKash Tokenized API</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-pink-100 text-pink-800">
                            {gatewayConfig.bkashConfigured ? 'Live' : 'Sandbox'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {bi('সরাসরি বিকাশ ইন-অ্যাপ অটো ভেরিফিকেশন', 'Direct bKash in-app auto verification')}
                        </p>
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-start space-x-2.5 text-xs text-slate-600">
                    <Globe className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      {liveGatewayReady
                        ? bi(
                            'সার্ভার সাইড লাইভ গেটওয়ে কনফিগার করা আছে। সাবমিট করলে নিরাপদ পেমেন্ট গেটওয়ে পেজে নিয়ে যাওয়া হবে এবং ওয়েব-হুক স্বয়ংক্রিয়ভাবে যাচাই করবে।',
                            'Live server-side gateway is configured. Submitting redirects to the secure payment gateway page with automatic webhook verification.'
                          )
                        : bi(
                            'বর্তমানে Sandbox Checkout মোড সক্রিয় আছে। সার্ভার-সাইনড চেকআউট ও অটো ওয়েব-হুক ভেরিফিকেশন সরাসরি পরীক্ষা করতে পারবেন (প্রোডাকশনে `.env`-এ গেটওয়ে ক্রেডেনশিয়াল যোগ করলেই লাইভ হবে)।',
                            'Sandbox Checkout mode is active. Test server-signed checkout and auto webhook verification directly (add gateway credentials in `.env` to go live).'
                          )}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Manual Payment Method Selector */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      {bi('পেমেন্ট মাধ্যম (MFS / কার্ড)', 'Payment Method (MFS / Card)')}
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
                          <div className="text-[10px] opacity-80 truncate mt-0.5">
                            {isBn ? item.sublabelBn : item.sublabelEn}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Manual Instruction Box */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-2 text-xs text-slate-700">
                        <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold">
                          {isBn ? selectedMethodMeta.merchantLabelBn : selectedMethodMeta.merchantLabelEn}:
                        </span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <span className="font-mono font-bold text-sm text-slate-900 select-all">
                          {selectedMethodMeta.merchantAccount}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                          title={bi('নম্বর কপি করুন', 'Copy number')}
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
                      {isBn ? (
                        <>
                          উপরোক্ত {selectedMethodMeta.label} একাউন্টে নির্ধারিত টাকা পাঠিয়ে প্রাপ্ত <strong>Transaction ID (TrxID)</strong> নিচে জমা দিন। বাড়িওয়ালা ও এডমিন TrxID যাচাই করে বুকিং স্ট্যাটাস নিশ্চিত করবেন।
                        </>
                      ) : (
                        <>
                          Send the required amount to the {selectedMethodMeta.label} account above and submit the <strong>Transaction ID (TrxID)</strong> below. The landlord and admin will verify your TrxID to confirm booking.
                        </>
                      )}
                    </p>
                  </div>
                </>
              )}

              {/* Amount & optional manual TrxID */}
              <div className={`grid grid-cols-1 ${checkoutMode === 'manual_trx' ? 'sm:grid-cols-2' : ''} gap-3`}>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {bi('পরিমাণ (৳ টাকা) *', 'Amount (৳ BDT) *')}
                  </label>
                  <input
                    id="input-payment-amount"
                    type="number"
                    min={10}
                    max={5000000}
                    required
                    value={amount || ''}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold tabular-nums focus:border-emerald-500 outline-hidden"
                  />
                </div>
                {checkoutMode === 'manual_trx' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {bi('ট্রানজাকশন আইডি (TrxID) *', 'Transaction ID (TrxID) *')}
                    </label>
                    <input
                      id="input-payment-trxid"
                      type="text"
                      required
                      maxLength={60}
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder={bi('যেমন: BKH8293XJ9', 'e.g. BKH8293XJ9')}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:border-emerald-500 outline-hidden"
                    />
                  </div>
                )}
              </div>

              {/* Payer Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {bi('আপনার নাম *', 'Your Name *')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder={bi('পূর্ণ নাম', 'Full name')}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {bi('যোগাযোগের মোবাইল নম্বর *', 'Contact Mobile Number *')}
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

              <div className={`grid grid-cols-1 ${checkoutMode === 'manual_trx' ? 'sm:grid-cols-2' : ''} gap-3`}>
                {checkoutMode === 'manual_trx' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {bi(`প্রেরকের ${method} নম্বর / কার্ডের শেষ ৪ ডিজিট`, `Sender ${method} Number / Card Last 4 Digits`)}
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={senderAccount}
                      onChange={(e) => setSenderAccount(e.target.value)}
                      placeholder={method === 'Card' ? bi('শেষ ৪ ডিজিট (যেমন 4242)', 'Last 4 digits (e.g. 4242)') : '01XXXXXXXXX'}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono focus:border-emerald-500 outline-hidden"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {bi('ইমেইল (রশিদ ও নোটিফিকেশনের জন্য)', 'Email (for receipt & notifications)')}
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
                  {bi('অতিরিক্ত নোট (ঐচ্ছিক)', 'Additional Note (Optional)')}
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={bi('যেমন: ১লা মে থেকে ওঠার জন্য অগ্রিম জামানত', 'e.g. Advance deposit for moving in May 1')}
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
                  <span>
                    {checkoutMode === 'auto_gateway'
                      ? bi('সার্ভার-যাচাইকৃত নিরাপদ গেটওয়ে', 'Server-verified secure gateway')
                      : bi('নিরাপদ TrxID ভেরিফিকেশন', 'Secure TrxID verification')}
                  </span>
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
                      <span>{bi('গেটওয়ে প্রস্তুত হচ্ছে...', 'Preparing gateway...')}</span>
                    </>
                  ) : checkoutMode === 'auto_gateway' ? (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>{formatCurrency(Number(amount || 0))} {bi('গেটওয়েতে পরিশোধ করুন', 'Pay via Gateway')}</span>
                    </>
                  ) : (
                    <span>{formatCurrency(Number(amount || 0))} {bi('পেমেন্ট জমা দিন', 'Submit Payment')}</span>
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

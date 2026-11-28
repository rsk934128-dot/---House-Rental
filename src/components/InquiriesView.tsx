import React, { useState } from 'react';
import { BookingPayment, RentalInquiry } from '../types';
import { Mail, Phone, Calendar, CheckCircle2, Clock, User, Check, Users, FileDown, Loader2, MessageCircle, CreditCard } from 'lucide-react';
import { generateRentalInquirySummaryPdf } from '../services/pdfSummaryService';
import { useLanguage } from '../context/LanguageContext';

interface InquiriesViewProps {
  inquiries: RentalInquiry[];
  payments?: BookingPayment[];
  onUpdateStatus: (id: string, newStatus: 'pending' | 'contacted' | 'booked' | 'rejected') => void;
  onUpdatePaymentStatus?: (paymentId: string, status: 'verified' | 'rejected') => void;
  currentUserEmail?: string | null;
  isAdmin?: boolean;
  onSaveToContacts?: (inquiry: RentalInquiry) => void;
  onOpenChat?: (inquiry: RentalInquiry) => void;
  onOpenPayment?: (inquiry: RentalInquiry) => void;
  landlordName?: string;
  onPdfGenerated?: (fileName: string) => void;
}

export const InquiriesView: React.FC<InquiriesViewProps> = ({ 
  inquiries,
  payments = [],
  onUpdateStatus,
  onUpdatePaymentStatus,
  currentUserEmail,
  isAdmin = false,
  onSaveToContacts,
  onOpenChat,
  onOpenPayment,
  landlordName,
  onPdfGenerated
}) => {
  const { language, bi, formatNumber, formatCurrency, formatDate } = useLanguage();
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);

  const statusLabels: Record<string, { label: string; color: string }> = {
    pending: { label: bi('অপেক্ষমাণ (Pending)', 'Pending'), color: 'bg-amber-100 text-amber-800' },
    contacted: { label: bi('যোগাযোগ সম্পন্ন (Contacted)', 'Contacted'), color: 'bg-blue-100 text-blue-800' },
    booked: { label: bi('ভাড়া নিশ্চিত (Booked)', 'Booked'), color: 'bg-emerald-100 text-emerald-800' },
    rejected: { label: bi('বাতিল (Rejected)', 'Rejected'), color: 'bg-slate-100 text-slate-700' }
  };

  const handleDownloadPdfSummary = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    setPdfFeedback(null);
    try {
      const result = await generateRentalInquirySummaryPdf(inquiries, landlordName, language);
      setPdfFeedback(
        bi(
          `PDF রিপোর্ট (${result.fileName}) ডাউনলোড হয়েছে!`,
          `PDF report (${result.fileName}) downloaded!`
        )
      );
      if (onPdfGenerated) {
        onPdfGenerated(result.fileName);
      }
      setTimeout(() => setPdfFeedback(null), 4000);
    } catch (err) {
      console.error('Failed to generate inquiry PDF summary:', err);
      setPdfFeedback(
        bi('PDF তৈরি করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।', 'Failed to generate PDF, please try again.')
      );
      setTimeout(() => setPdfFeedback(null), 4000);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {bi('ভাড়াটিয়াদের আবেদনপত্রসমূহ', 'Tenant Rental Inquiries')}
          </h1>
          <p className="text-sm text-slate-500">
            {bi(
              'আপনার বাসা ভাড়ার বিজ্ঞাপনে আসা সকল আবেদন ও যোগাযোগের তালিকা',
              'All rental applications and messages received for your properties'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="bg-emerald-50 text-emerald-800 text-xs font-semibold px-3 py-2 rounded-xl border border-emerald-200">
            {bi('মোট আবেদন:', 'Total Inquiries:')} {formatNumber(inquiries.length)} {bi('টি', '')}
          </div>

          <button
            id="btn-download-inquiries-pdf"
            type="button"
            onClick={handleDownloadPdfSummary}
            disabled={isGeneratingPdf || inquiries.length === 0}
            title={bi(
              'রেকর্ড সংরক্ষণের জন্য সকল আবেদনপত্রের PDF সারসংক্ষেপ ডাউনলোড করুন',
              'Download a PDF summary of all rental inquiries'
            )}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isGeneratingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
            ) : (
              <FileDown className="w-4 h-4 text-emerald-300" />
            )}
            <span>
              {isGeneratingPdf
                ? bi('PDF তৈরি হচ্ছে...', 'Generating PDF...')
                : bi('PDF সারসংক্ষেপ ডাউনলোড', 'Download PDF Summary')}
            </span>
          </button>
        </div>
      </div>

      {pdfFeedback && (
        <div className="mb-4 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{pdfFeedback}</span>
        </div>
      )}

      {inquiries.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8">
          <Mail className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-700">
            {bi('এখনো কোনো আবেদন আসেনি', 'No inquiries yet')}
          </h3>
          <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
            {bi(
              'ভাড়াটিয়ারা আপনার বিজ্ঞাপন দেখে আবেদন করলে এখানে তালিকা দেখতে পারবেন এবং Gmail এ নোটিফিকেশন পাবেন।',
              'When tenants submit inquiries on your listings, they will appear here along with Gmail alerts.'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inquiry) => {
            const matchedPayment = payments.find(
              (p) =>
                p.inquiryId === inquiry.id ||
                (p.listingId === inquiry.listingId &&
                  p.payerEmail.toLowerCase() === inquiry.tenantEmail.toLowerCase())
            );
            return (
            <div
              key={inquiry.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${statusLabels[inquiry.status]?.color || 'bg-slate-100'}`}>
                    {statusLabels[inquiry.status]?.label || inquiry.status}
                  </span>
                  {matchedPayment && (
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold flex items-center space-x-1 border ${
                        matchedPayment.status === 'verified'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : matchedPayment.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      <CreditCard className="w-3 h-3" />
                      <span>
                        {matchedPayment.method} {formatCurrency(matchedPayment.amount)} (
                        {matchedPayment.status === 'verified'
                          ? bi('যাচাইকৃত', 'Verified')
                          : matchedPayment.status === 'rejected'
                            ? bi('বাতিল', 'Rejected')
                            : bi('যাচাই অপেক্ষমান', 'Pending')}
                        )
                      </span>
                    </span>
                  )}
                  {inquiry.sentViaGmail && (
                    <span className="text-[11px] bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full flex items-center space-x-1 font-medium">
                      <Mail className="w-3 h-3 text-red-500" />
                      <span>{bi('Gmail এ প্রেরিত', 'Sent via Gmail')}</span>
                    </span>
                  )}
                  <span className="text-xs text-slate-400">
                    {formatDate(inquiry.createdAt)}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">
                  {bi('বাসা:', 'Property:')} {inquiry.listingTitle}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                  <div className="flex items-center space-x-1.5">
                    <User className="w-4 h-4 text-emerald-600" />
                    <span><strong>{bi('ভাড়াটিয়া:', 'Tenant:')}</strong> {inquiry.tenantName} {inquiry.profession ? `(${inquiry.profession})` : ''}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Phone className="w-4 h-4 text-emerald-600" />
                    <span><strong>{bi('ফোন:', 'Phone:')}</strong> <a href={`tel:${inquiry.tenantPhone}`} className="text-emerald-700 hover:underline">{inquiry.tenantPhone}</a></span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Mail className="w-4 h-4 text-emerald-600" />
                    <span><strong>{bi('ইমেইল:', 'Email:')}</strong> {inquiry.tenantEmail}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    <span><strong>{bi('উঠতে চান:', 'Move-in:')}</strong> {inquiry.proposedMoveInDate}</span>
                  </div>
                </div>

                {inquiry.message && (
                  <div className="bg-slate-50 p-3 rounded-xl text-xs text-slate-700 italic border-l-2 border-emerald-500 mt-2">
                    "{inquiry.message}"
                  </div>
                )}
              </div>

              {/* Status Change & Action Buttons */}
              <div className="flex flex-row flex-wrap md:flex-col justify-end gap-2 shrink-0 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-4">
                {onOpenChat && (
                  <button
                    id={`btn-chat-inquiry-${inquiry.id}`}
                    type="button"
                    onClick={() => onOpenChat(inquiry)}
                    title={bi('বাড়িওয়ালা ও ভাড়াটিয়ার সাথে রিয়েল-টাইম চ্যাট করুন', 'Real-time chat between landlord and tenant')}
                    className="px-3 py-2 bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-1.5 transition-colors shadow-2xs cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{bi('চ্যাট করুন', 'Chat')}</span>
                  </button>
                )}

                <a
                  href={`tel:${inquiry.tenantPhone}`}
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center space-x-1 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{bi('কল করুন', 'Call')}</span>
                </a>

                {onSaveToContacts && (
                  <button
                    onClick={() => onSaveToContacts(inquiry)}
                    title={bi('এই ভাড়াটিয়াকে Google Contacts-এ সেভ করুন', 'Save tenant to Google Contacts')}
                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl flex items-center justify-center space-x-1 transition-colors border border-emerald-200 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{bi('কন্টাক্টসে সেভ', 'Save Contact')}</span>
                  </button>
                )}

                {inquiry.status !== 'booked' && (
                  <button
                    onClick={() => onUpdateStatus(inquiry.id, 'booked')}
                    className="px-3 py-2 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 text-xs font-semibold rounded-xl flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{bi('ভাড়া নিশ্চিত', 'Mark Booked')}</span>
                  </button>
                )}

                {onOpenPayment && (
                  <button
                    id={`btn-pay-inquiry-${inquiry.id}`}
                    type="button"
                    onClick={() => onOpenPayment(inquiry)}
                    className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold rounded-xl flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-amber-700" />
                    <span>
                      {matchedPayment
                        ? bi('আবার পেমেন্ট করুন', 'Pay Again')
                        : bi('অগ্রিম পেমেন্ট', 'Advance Payment')}
                    </span>
                  </button>
                )}

                {onUpdatePaymentStatus &&
                  matchedPayment &&
                  matchedPayment.status === 'pending' &&
                  (isAdmin ||
                    (currentUserEmail &&
                      matchedPayment.landlordEmail?.toLowerCase() ===
                        currentUserEmail.toLowerCase())) && (
                    <button
                      id={`btn-verify-payment-${matchedPayment.id}`}
                      type="button"
                      onClick={() => onUpdatePaymentStatus(matchedPayment.id, 'verified')}
                      className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-1 transition-colors shadow-2xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{bi('পেমেন্ট নিশ্চিত করুন', 'Verify Payment')}</span>
                    </button>
                  )}

                {inquiry.status !== 'contacted' && inquiry.status !== 'booked' && (
                  <button
                    onClick={() => onUpdateStatus(inquiry.id, 'contacted')}
                    className="px-3 py-2 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-semibold rounded-xl flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{bi('কথা বলেছি', 'Mark Contacted')}</span>
                  </button>
                )}
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import { RentalInquiry, ChatMessage, UserProfile } from '../types';
import {
  subscribeToInquiryMessages,
  sendInquiryChatMessage,
  ensureInquiryInFirestore
} from '../services/firestoreService';
import {
  X, Send, MessageCircle, Phone, Calendar, User as UserIcon,
  ShieldCheck, Loader2, AlertCircle, Sparkles, Home
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface InquiryChatModalProps {
  inquiry: RentalInquiry | null;
  currentUser: User | null;
  userProfile?: UserProfile | null;
  listingLandlordName?: string;
  listingLandlordEmail?: string;
  onClose: () => void;
  onOpenSignInModal?: () => void;
  onMessageSent?: (inquiry: RentalInquiry, message: ChatMessage) => void;
}

const QUICK_REPLIES_LANDLORD_BN = [
  'বাসাটি দেখার জন্য কবে আসতে পারবেন?',
  'হ্যাঁ, বাসাটি এখনো ভাড়ার জন্য খালি আছে।',
  'অনুগ্রহ করে বিকেল ৪টার পর ফোনে যোগাযোগ করুন।',
  'আপনার পরিবারের তথ্য ও পেশার জন্য ধন্যবাদ।'
];

const QUICK_REPLIES_LANDLORD_EN = [
  'When would you like to visit the property?',
  'Yes, this apartment is still available for rent.',
  'Please call me after 4:00 PM for details.',
  'Thank you for sharing your family and job details.'
];

const QUICK_REPLIES_TENANT_BN = [
  'আসসালামু আলাইকুম, বাসাটি কি এখনো খালি আছে?',
  'আমি আগামীকাল বাসাটি সরাসরি দেখতে আসতে চাই।',
  'সার্ভিস চার্জ ও গ্যাস বিল সম্পর্কে একটু জানাবেন?',
  'ধন্যবাদ, আমি আপনার নম্বরে কল করছি।'
];

const QUICK_REPLIES_TENANT_EN = [
  'Hello, is this house still available?',
  'I would like to visit and inspect the flat tomorrow.',
  'Could you clarify the service charge and gas utility details?',
  'Thank you, I will give you a call shortly.'
];

export const InquiryChatModal: React.FC<InquiryChatModalProps> = ({
  inquiry,
  currentUser,
  userProfile,
  listingLandlordName,
  listingLandlordEmail,
  onClose,
  onOpenSignInModal,
  onMessageSent
}) => {
  const { bi, isBn, formatDate } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resolvedLandlordName = listingLandlordName || inquiry?.landlordName || bi('বাড়িওয়ালা', 'Landlord');
  const resolvedLandlordEmail = listingLandlordEmail || inquiry?.landlordEmail;

  const detectInitialRole = (): 'landlord' | 'tenant' => {
    if (!inquiry) return 'landlord';
    if (
      currentUser?.uid &&
      inquiry.tenantUid &&
      currentUser.uid === inquiry.tenantUid
    ) {
      return 'tenant';
    }
    if (
      currentUser?.email &&
      inquiry.tenantEmail &&
      currentUser.email.toLowerCase() === inquiry.tenantEmail.toLowerCase() &&
      resolvedLandlordEmail?.toLowerCase() !== currentUser.email.toLowerCase()
    ) {
      return 'tenant';
    }
    return 'landlord';
  };

  const [activeRole, setActiveRole] = useState<'landlord' | 'tenant'>(detectInitialRole);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveRole(detectInitialRole());
  }, [inquiry?.id, currentUser?.uid]);

  useEffect(() => {
    if (!inquiry) return;

    setIsLoading(true);
    setErrorMsg(null);

    ensureInquiryInFirestore(inquiry).catch((err) => {
      console.warn('Parent inquiry sync note:', err);
    });

    const unsubscribe = subscribeToInquiryMessages(
      inquiry.id,
      (liveMessages) => {
        setMessages(liveMessages);
        setIsLoading(false);
      },
      (err) => {
        console.warn('Chat listener warning:', err);
        setErrorMsg(
          bi(
            'রিয়েল-টাইম মেসেজ লোড করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করুন।',
            'Unable to load live messages. Please check your connection.'
          )
        );
        setIsLoading(false);
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [inquiry?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!inquiry) return null;

  const getSenderName = () => {
    if (activeRole === 'tenant') {
      if (
        currentUser?.email &&
        currentUser.email.toLowerCase() === inquiry.tenantEmail.toLowerCase()
      ) {
        return userProfile?.displayName || currentUser.displayName || inquiry.tenantName;
      }
      return inquiry.tenantName || userProfile?.displayName || currentUser?.displayName || bi('ভাড়াটিয়া', 'Tenant');
    }
    return userProfile?.displayName || currentUser?.displayName || resolvedLandlordName || bi('বাড়িওয়ালা', 'Landlord');
  };

  const handleSendMessage = async (textToSend?: string) => {
    const cleanText = (textToSend ?? inputText).trim();
    if (!cleanText || isSending) return;
    if (cleanText.length > 2000) {
      setErrorMsg(bi('বার্তা সর্বোচ্চ ২০০০ অক্ষরের মধ্যে হতে হবে।', 'Message must be 2,000 characters or fewer.'));
      return;
    }

    setErrorMsg(null);
    setIsSending(true);
    if (!textToSend) setInputText('');

    const messageId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const newMessage: ChatMessage = {
      id: messageId,
      inquiryId: inquiry.id,
      senderUid: currentUser?.uid || undefined,
      senderName: getSenderName().slice(0, 100),
      senderRole: activeRole,
      senderEmail: currentUser?.email || (activeRole === 'tenant' ? inquiry.tenantEmail : resolvedLandlordEmail) || undefined,
      text: cleanText,
      createdAt: new Date().toISOString()
    };

    try {
      await sendInquiryChatMessage(inquiry, newMessage);
      onMessageSent?.(inquiry, newMessage);
    } catch (err) {
      console.error('Failed to send chat message:', err);
      setErrorMsg(bi('বার্তা পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।', 'Failed to send message. Please try again.'));
      if (!textToSend) setInputText(cleanText);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickReplies =
    activeRole === 'landlord'
      ? isBn
        ? QUICK_REPLIES_LANDLORD_BN
        : QUICK_REPLIES_LANDLORD_EN
      : isBn
        ? QUICK_REPLIES_TENANT_BN
        : QUICK_REPLIES_TENANT_EN;

  return (
    <div
      id="inquiry-chat-modal-backdrop"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        id="inquiry-chat-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-2xl h-[90vh] sm:h-[85vh] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        {/* Chat Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 px-4 sm:px-6 py-4 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h2 className="font-bold text-sm sm:text-base text-white truncate">
                  {activeRole === 'landlord' ? inquiry.tenantName : resolvedLandlordName}
                </h2>
                <span className="inline-flex items-center space-x-1 text-[10px] bg-emerald-500/25 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-400/30 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{bi('লাইভ চ্যাট', 'Live Chat')}</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate flex items-center space-x-1.5 mt-0.5">
                <Home className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate">{inquiry.listingTitle}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            <a
              href={`tel:${inquiry.tenantPhone}`}
              title={`${bi('কল করুন:', 'Call:')} ${inquiry.tenantPhone}`}
              className="p-2 rounded-xl bg-white/10 hover:bg-emerald-500/30 text-white transition-colors"
            >
              <Phone className="w-4 h-4 text-emerald-300" />
            </a>
            <button
              id="btn-close-inquiry-chat"
              type="button"
              onClick={onClose}
              aria-label={bi('চ্যাট বন্ধ করুন', 'Close chat')}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Role & Identity Sub-bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-semibold text-slate-500">{bi('আপনার ভূমিকা:', 'Your role:')}</span>
            <div className="inline-flex rounded-xl bg-slate-200/80 p-0.5">
              <button
                id="btn-chat-role-landlord"
                type="button"
                onClick={() => setActiveRole('landlord')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  activeRole === 'landlord'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {bi('বাড়িওয়ালা', 'Landlord')}
              </button>
              <button
                id="btn-chat-role-tenant"
                type="button"
                onClick={() => setActiveRole('tenant')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  activeRole === 'tenant'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {bi('ভাড়াটিয়া', 'Tenant')}
              </button>
            </div>
          </div>

          {currentUser ? (
            <span className="text-[11px] text-emerald-800 font-medium flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="truncate max-w-[180px]">{currentUser.email}</span>
            </span>
          ) : (
            onOpenSignInModal && (
              <button
                type="button"
                onClick={onOpenSignInModal}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 underline underline-offset-2 cursor-pointer"
              >
                {bi('Google লগইন করে চ্যাট করুন', 'Sign in with Google to chat')}
              </button>
            )
          )}
        </div>

        {/* Conversation Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50">
          {/* Initial Inquiry Summary Card */}
          <div className="bg-white border border-emerald-200/80 rounded-2xl p-3.5 shadow-2xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="font-bold text-emerald-800 flex items-center space-x-1">
                <UserIcon className="w-3.5 h-3.5 text-emerald-600" />
                <span>{bi('মূল আবেদনপত্র', 'Original Inquiry')} ({inquiry.tenantName})</span>
              </span>
              <span className="flex items-center space-x-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span>{bi('উঠতে চান:', 'Move-in:')} {inquiry.proposedMoveInDate}</span>
              </span>
            </div>
            <p className="text-xs text-slate-700 bg-emerald-50/60 p-2.5 rounded-xl border-l-2 border-emerald-500">
              "{inquiry.message}"
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              <span className="text-xs">{bi('কথোপকথন লোড হচ্ছে...', 'Loading conversation...')}</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-10 px-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-slate-700">{bi('এখনো কোনো মেসেজ আদান-প্রদান হয়নি', 'No messages yet')}</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {bi(
                  'নিচের বক্সে লিখে অথবা দ্রুত উত্তর ব্যবহার করে সরাসরি রিয়েল-টাইম কথোপকথন শুরু করুন।',
                  'Type below or tap a quick reply to start a real-time conversation.'
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => {
                const isMine = msg.senderRole === activeRole;
                const timeLabel = formatDate(msg.createdAt, {
                  hour: '2-digit',
                  minute: '2-digit'
                });

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center space-x-1.5 mb-1 px-1">
                      <span className="text-[11px] font-bold text-slate-700">{msg.senderName}</span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-md ${
                          msg.senderRole === 'landlord'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-teal-100 text-teal-800'
                        }`}
                      >
                        {msg.senderRole === 'landlord' ? bi('বাড়িওয়ালা', 'Landlord') : bi('ভাড়াটিয়া', 'Tenant')}
                      </span>
                      <span className="text-[10px] text-slate-400">{timeLabel}</span>
                    </div>

                    <div
                      className={`max-w-[85%] sm:max-w-[75%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-2xs whitespace-pre-wrap break-words ${
                        isMine
                          ? 'bg-emerald-700 text-white rounded-tr-xs'
                          : 'bg-white text-slate-800 border border-slate-200 rounded-tl-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Quick Reply Chips + Composer */}
        <div className="bg-white border-t border-slate-200 p-3 sm:p-4 space-y-2.5 shrink-0">
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 no-scrollbar">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                disabled={isSending}
                onClick={() => handleSendMessage(reply)}
                className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 transition-colors cursor-pointer"
              >
                {reply}
              </button>
            ))}
          </div>

          <div className="flex items-end space-x-2">
            <textarea
              id="input-chat-message"
              rows={1}
              maxLength={2000}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={bi('আপনার বার্তা লিখুন... (Enter দিয়ে পাঠান)', 'Type your message... (Press Enter to send)')}
              className="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-hidden resize-none max-h-28"
            />
            <button
              id="btn-send-chat-message"
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!inputText.trim() || isSending}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center space-x-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{bi('পাঠান', 'Send')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

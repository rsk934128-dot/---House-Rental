import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AdminRoleRecord,
  BookingPayment,
  HouseRentalListing,
  PaymentStatus,
  RentalInquiry,
  UserProfile,
} from '../types';
import { PRIMARY_ADMIN_EMAIL, isVerifiedPrimaryAdminEmail } from '../utils/adminConfig';
import {
  ShieldCheck,
  Lock,
  Search,
  Download,
  Building2,
  Inbox,
  Eye,
  Users,
  CheckCircle2,
  XCircle,
  Sparkles,
  Trash2,
  MessageSquare,
  UserPlus,
  UserMinus,
  ArrowLeft,
  SlidersHorizontal,
  ExternalLink,
  CreditCard,
} from 'lucide-react';

interface AdminPanelViewProps {
  currentUser: User | null;
  isAdmin: boolean;
  listings: HouseRentalListing[];
  inquiries: RentalInquiry[];
  payments?: BookingPayment[];
  usersDirectory: UserProfile[];
  delegatedAdmins: AdminRoleRecord[];
  onOpenSignInModal: () => void;
  onBackToBrowse: () => void;
  onSelectListing: (listing: HouseRentalListing) => void;
  onModerateListing: (
    listingId: string,
    patch: Partial<Pick<HouseRentalListing, 'verified' | 'isFeatured' | 'isAvailable'>>
  ) => Promise<void> | void;
  onDeleteListing: (listingId: string) => Promise<void> | void;
  onUpdateInquiryStatus: (
    inquiryId: string,
    status: RentalInquiry['status']
  ) => Promise<void> | void;
  onDeleteInquiry: (inquiryId: string) => Promise<void> | void;
  onUpdatePaymentStatus?: (
    paymentId: string,
    status: PaymentStatus
  ) => Promise<void> | void;
  onOpenChat: (inquiry: RentalInquiry) => void;
  onAddAdminRole: (record: AdminRoleRecord) => Promise<void>;
  onRemoveAdminRole: (uid: string) => Promise<void>;
}

type AdminSection = 'overview' | 'listings' | 'inquiries' | 'payments' | 'users';
type ListingFilter = 'all' | 'verified' | 'unverified' | 'featured' | 'unavailable';
type InquiryFilter = 'all' | RentalInquiry['status'];
type PaymentFilter = 'all' | PaymentStatus;

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  currentUser,
  isAdmin,
  listings,
  inquiries,
  payments = [],
  usersDirectory,
  delegatedAdmins,
  onOpenSignInModal,
  onBackToBrowse,
  onSelectListing,
  onModerateListing,
  onDeleteListing,
  onUpdateInquiryStatus,
  onDeleteInquiry,
  onUpdatePaymentStatus,
  onOpenChat,
  onAddAdminRole,
  onRemoveAdminRole,
}) => {
  const [section, setSection] = useState<AdminSection>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [listingFilter, setListingFilter] = useState<ListingFilter>('all');
  const [inquiryFilter, setInquiryFilter] = useState<InquiryFilter>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all');
  const [confirmDeleteListingId, setConfirmDeleteListingId] = useState<string | null>(null);
  const [confirmDeleteInquiryId, setConfirmDeleteInquiryId] = useState<string | null>(null);

  // Add Admin form state
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [adminActionBusy, setAdminActionBusy] = useState(false);

  // Aggregate KPI metrics
  const metrics = useMemo(() => {
    const totalListings = listings.length;
    const verifiedListings = listings.filter((l) => l.verified).length;
    const featuredListings = listings.filter((l) => l.isFeatured).length;
    const availableListings = listings.filter((l) => l.isAvailable).length;
    const totalViews = listings.reduce((sum, l) => sum + (l.viewCount || 0), 0);
    const avgRent =
      totalListings > 0
        ? Math.round(listings.reduce((sum, l) => sum + l.rentAmount, 0) / totalListings)
        : 0;

    const totalInquiries = inquiries.length;
    const pendingInquiries = inquiries.filter((i) => i.status === 'pending').length;
    const bookedInquiries = inquiries.filter((i) => i.status === 'booked').length;

    return {
      totalListings,
      verifiedListings,
      featuredListings,
      availableListings,
      totalViews,
      avgRent,
      totalInquiries,
      pendingInquiries,
      bookedInquiries,
      totalUsers: usersDirectory.length,
      totalAdmins: 1 + delegatedAdmins.filter((a) => !isVerifiedPrimaryAdminEmail(a.email)).length,
    };
  }, [listings, inquiries, usersDirectory, delegatedAdmins]);

  // Area summary breakdown
  const areaBreakdown = useMemo(() => {
    const mapByArea: Record<
      string,
      {
        area: string;
        count: number;
        verifiedCount: number;
        rentSum: number;
        views: number;
        inquiriesCount: number;
      }
    > = {};

    const listingAreaById: Record<string, string> = {};
    for (const item of listings) {
      listingAreaById[item.id] = item.area;
      if (!mapByArea[item.area]) {
        mapByArea[item.area] = {
          area: item.area,
          count: 0,
          verifiedCount: 0,
          rentSum: 0,
          views: 0,
          inquiriesCount: 0,
        };
      }
      mapByArea[item.area].count += 1;
      if (item.verified) mapByArea[item.area].verifiedCount += 1;
      mapByArea[item.area].rentSum += item.rentAmount;
      mapByArea[item.area].views += item.viewCount || 0;
    }

    for (const inq of inquiries) {
      const areaName = listingAreaById[inq.listingId];
      if (areaName && mapByArea[areaName]) {
        mapByArea[areaName].inquiriesCount += 1;
      }
    }

    return Object.values(mapByArea).sort((a, b) => b.count - a.count);
  }, [listings, inquiries]);

  // Filtered listings
  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (listingFilter === 'verified' && !item.verified) return false;
      if (listingFilter === 'unverified' && item.verified) return false;
      if (listingFilter === 'featured' && !item.isFeatured) return false;
      if (listingFilter === 'unavailable' && item.isAvailable) return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.area.toLowerCase().includes(q) ||
        item.landlordName.toLowerCase().includes(q) ||
        item.landlordEmail.toLowerCase().includes(q) ||
        item.landlordPhone.toLowerCase().includes(q)
      );
    });
  }, [listings, listingFilter, searchQuery]);

  // Filtered inquiries
  const filteredInquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (inquiryFilter !== 'all' && inq.status !== inquiryFilter) return false;
      if (!q) return true;
      return (
        inq.tenantName.toLowerCase().includes(q) ||
        inq.tenantPhone.toLowerCase().includes(q) ||
        inq.tenantEmail.toLowerCase().includes(q) ||
        inq.listingTitle.toLowerCase().includes(q)
      );
    });
  }, [inquiries, inquiryFilter, searchQuery]);

  // Filtered users
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return usersDirectory.filter((u) => {
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [usersDirectory, searchQuery]);

  // Filtered payments
  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (paymentFilter !== 'all' && p.status !== paymentFilter) return false;
      if (!q) return true;
      return (
        p.trxId.toLowerCase().includes(q) ||
        p.payerName.toLowerCase().includes(q) ||
        p.payerPhone.toLowerCase().includes(q) ||
        p.listingTitle.toLowerCase().includes(q)
      );
    });
  }, [payments, paymentFilter, searchQuery]);

  const paymentSummary = useMemo(() => {
    const verifiedTotal = payments
      .filter((p) => p.status === 'verified')
      .reduce((sum, p) => sum + p.amount, 0);
    const pendingCount = payments.filter((p) => p.status === 'pending').length;
    return { verifiedTotal, pendingCount };
  }, [payments]);

  const unverifiedListings = useMemo(
    () => listings.filter((l) => !l.verified),
    [listings]
  );

  // CSV Report Export (sanitizes CSV formula injection)
  const handleExportCsv = () => {
    const sanitizeCell = (val: string | number | boolean | undefined) => {
      const str = String(val ?? '').replace(/"/g, '""');
      const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
      return `"${safe}"`;
    };

    const headers = [
      'ID',
      'Title',
      'Area',
      'Type',
      'Rent_BDT',
      'Bedrooms',
      'Verified',
      'Featured',
      'Available',
      'Views',
      'Landlord',
      'Phone',
      'CreatedAt',
    ];
    const rows = listings.map((l) =>
      [
        l.id,
        l.title,
        l.area,
        l.propertyType,
        l.rentAmount,
        l.bedrooms,
        l.verified ? 'Yes' : 'No',
        l.isFeatured ? 'Yes' : 'No',
        l.isAvailable ? 'Available' : 'Rented',
        l.viewCount || 0,
        l.landlordName,
        l.landlordPhone,
        l.createdAt,
      ]
        .map(sanitizeCell)
        .join(',')
    );

    const csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `admin-listings-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCreateAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    setAdminActionBusy(true);
    try {
      await onAddAdminRole({
        uid: newAdminUid.trim(),
        email: newAdminEmail.trim(),
        displayName: newAdminName.trim() || newAdminEmail.split('@')[0],
        addedBy: currentUser?.email || PRIMARY_ADMIN_EMAIL,
        addedAt: new Date().toISOString(),
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
    } finally {
      setAdminActionBusy(false);
    }
  };

  // RBAC Gate when user is not signed in as an authorized admin
  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-xs space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto">
            {currentUser ? <Lock className="w-7 h-7 text-amber-400" /> : <ShieldCheck className="w-7 h-7 text-emerald-400" />}
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900">
              এডমিন কন্ট্রোল প্যানেল
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
              {currentUser
                ? `আপনি বর্তমানে ${currentUser.email} দিয়ে লগইন আছেন, তবে এই একাউন্টে এডমিন অনুমতি নেই। এডমিন প্যানেল ব্যবহার করতে অনুমোদিত এডমিন গুগল একাউন্ট (${PRIMARY_ADMIN_EMAIL}) দিয়ে লগইন করুন।`
                : 'বিজ্ঞাপন যাচাই, আবেদনপত্র পরিচালনা ও ব্যবহারকারী নিয়ন্ত্রণের জন্য অনুমোদিত এডমিন গুগল একাউন্ট দিয়ে সাইন ইন করুন।'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              id="btn-admin-gate-signin"
              onClick={onOpenSignInModal}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>এডমিন গুগল লগইন</span>
            </button>
            <button
              type="button"
              onClick={onBackToBrowse}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-1.5 px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>হোমে ফিরে যান</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const inquiryStatusLabel: Record<RentalInquiry['status'], string> = {
    pending: 'অপেক্ষমান',
    contacted: 'যোগাযোগ হয়েছে',
    booked: 'বুকড সম্পন্ন',
    rejected: 'বাতিল',
  };

  return (
    <div id="admin-panel-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Admin Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>প্ল্যাটফর্ম প্রশাসন</span>
            <span aria-hidden="true">/</span>
            <span className="text-emerald-700 font-semibold">সক্রিয় এডমিন: {currentUser?.email}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center space-x-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
            <span>এডমিন কন্ট্রোল প্যানেল</span>
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="admin-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="বিজ্ঞাপন, এলাকা, নাম বা ফোন খুঁজুন..."
              className="w-full sm:w-72 pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-hidden text-xs sm:text-sm"
            />
          </div>
          <button
            type="button"
            id="btn-admin-export-csv"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>CSV রিপোর্ট ডাউনলোড</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip (Tabular Numerals, Flat Single-Elevation) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>মোট বিজ্ঞাপন</span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.totalListings}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
            <span className="text-emerald-700 font-semibold font-mono tabular-nums">
              {metrics.verifiedListings} যাচাইকৃত
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{metrics.featuredListings} ফিচার্ড</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>ভাড়া আবেদনপত্র</span>
            <Inbox className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.totalInquiries}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
            <span className="text-amber-700 font-semibold font-mono tabular-nums">
              {metrics.pendingInquiries} অপেক্ষমান
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-700 font-mono tabular-nums">{metrics.bookedInquiries} বুকড</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>মোট প্রপার্টি ভিউ</span>
            <Eye className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.totalViews.toLocaleString('en-US')}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
            গড় ভাড়া: ৳{metrics.avgRent.toLocaleString('en-US')}/মাস
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>ব্যবহারকারী ও এডমিন</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.totalUsers}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
            <span className="text-emerald-700 font-semibold font-mono tabular-nums">
              {metrics.totalAdmins} জন এডমিন
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{metrics.availableListings} বাসা উপলব্ধ</span>
          </div>
        </div>
      </div>

      {/* Segmented Workspace Navigation */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto w-full sm:w-fit">
        <button
          type="button"
          id="admin-tab-overview"
          onClick={() => setSection('overview')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'overview'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          ওভারভিউ ও এলাকা সারসংক্ষেপ
        </button>
        <button
          type="button"
          id="admin-tab-listings"
          onClick={() => setSection('listings')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'listings'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          বিজ্ঞাপন ম্যানেজমেন্ট ({listings.length})
        </button>
        <button
          type="button"
          id="admin-tab-inquiries"
          onClick={() => setSection('inquiries')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'inquiries'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          আবেদনপত্র ({inquiries.length})
        </button>
        <button
          type="button"
          id="admin-tab-payments"
          onClick={() => setSection('payments')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'payments'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          পেমেন্টসমূহ ({payments.length})
        </button>
        <button
          type="button"
          id="admin-tab-users"
          onClick={() => setSection('users')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'users'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          ব্যবহারকারী ও এডমিন ({usersDirectory.length})
        </button>
      </div>

      {/* SECTION 1: Overview */}
      {section === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Area-wise Distribution Table */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  এলাকাভিত্তিক বিজ্ঞাপন ও ভাড়ার পরিসংখ্যান
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  জনপ্রিয় এলাকাসমূহের বর্তমান প্রপার্টি ঘনত্ব ও গড় ভাড়া
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('listings')}
                className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                সব বিজ্ঞাপন দেখুন
              </button>
            </div>

            {areaBreakdown.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                কোনো বিজ্ঞাপনের তথ্য পাওয়া যায়নি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500 bg-slate-50/60">
                      <th className="py-3 px-5">এলাকা</th>
                      <th className="py-3 px-4 text-right">বিজ্ঞাপন</th>
                      <th className="py-3 px-4 text-right">যাচাইকৃত</th>
                      <th className="py-3 px-4 text-right">গড় ভাড়া</th>
                      <th className="py-3 px-5 text-right">ভিউ / আবেদন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {areaBreakdown.map((row) => (
                      <tr key={row.area} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-5 font-semibold text-slate-900">{row.area}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {row.count}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                          {row.verifiedCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 font-semibold">
                          ৳{Math.round(row.rentSum / row.count).toLocaleString('en-US')}
                        </td>
                        <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-500">
                          {row.views} / {row.inquiriesCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right Column: Moderation Queue */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  দ্রুত মডারেশন ও পেন্ডিং তালিকা
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  যাচাইয়ের অপেক্ষায় থাকা বিজ্ঞাপন ও সর্বশেষ আবেদন
                </p>
              </div>
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            </div>

            <div className="p-4 space-y-4 flex-1">
              {unverifiedListings.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-amber-700">
                    যাচাইয়ের অপেক্ষায় ({unverifiedListings.length} টি বিজ্ঞাপন)
                  </div>
                  {unverifiedListings.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {item.area} · ৳{item.rentAmount.toLocaleString('en-US')} · {item.landlordName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onModerateListing(item.id, { verified: true })}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        অনুমোদন করুন
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-5 px-4 bg-emerald-50/60 border border-emerald-100 rounded-xl text-xs text-emerald-800 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>সকল প্রকাশিত বিজ্ঞাপন ইতিমধ্যে যাচাইকৃত রয়েছে।</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    সাম্প্রতিক আবেদন ({inquiries.slice(0, 3).length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSection('inquiries')}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    সব দেখুন
                  </button>
                </div>

                {inquiries.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">এখনো কোনো আবেদন জমা হয়নি।</p>
                ) : (
                  inquiries.slice(0, 3).map((inq) => (
                    <div
                      key={inq.id}
                      className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {inq.tenantName} · {inq.tenantPhone}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {inq.listingTitle} — {inquiryStatusLabel[inq.status]}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenChat(inq)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        চ্যাট
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: Listings Management */}
      {section === 'listings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'সব বিজ্ঞাপন' },
                  { id: 'verified', label: 'যাচাইকৃত' },
                  { id: 'unverified', label: 'অযাচাইকৃত' },
                  { id: 'featured', label: 'ফিচার্ড' },
                  { id: 'unavailable', label: 'ভাড়া সম্পন্ন' },
                ] as { id: ListingFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setListingFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    listingFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              প্রদর্শিত: {filteredListings.length} / {listings.length}
            </span>
          </div>

          {filteredListings.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">কোনো বিজ্ঞাপন পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500">ফিল্টার বা সার্চ পরিবর্তন করে আবার চেষ্টা করুন।</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-5">প্রপার্টি ও এলাকা</th>
                    <th className="py-3 px-4">বাড়িওয়ালা</th>
                    <th className="py-3 px-4 text-right">ভাড়া / মাস</th>
                    <th className="py-3 px-4 text-right">ভিউ</th>
                    <th className="py-3 px-4">মডারেশন কন্ট্রোল</th>
                    <th className="py-3 px-5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredListings.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 max-w-[290px]">
                        <div className="flex items-center space-x-3">
                          <img
                            src={item.images[0]}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-12 h-10 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{item.title}</p>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {item.area} · {item.bedrooms} বেড · {item.sizeSqFt} ব.ফু.
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{item.landlordName}</div>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {item.landlordPhone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        ৳{item.rentAmount.toLocaleString('en-US')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {item.viewCount || 0}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onModerateListing(item.id, { verified: !item.verified })
                            }
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              item.verified
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {item.verified ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            <span>{item.verified ? 'যাচাইকৃত' : 'ভেরিফাই'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onModerateListing(item.id, { isFeatured: !item.isFeatured })
                            }
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              item.isFeatured
                                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <Sparkles
                              className={`w-3.5 h-3.5 ${
                                item.isFeatured ? 'text-amber-600' : 'text-slate-400'
                              }`}
                            />
                            <span>{item.isFeatured ? 'ফিচার্ড' : 'সাধারণ'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onModerateListing(item.id, { isAvailable: !item.isAvailable })
                            }
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              item.isAvailable
                                ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {item.isAvailable ? 'উপলব্ধ' : 'ভাড়া সম্পন্ন'}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectListing(item)}
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="বিস্তারিত প্রিভিউ"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteListingId === item.id ? (
                            <div className="inline-flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteListing(item.id);
                                  setConfirmDeleteListingId(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                নিশ্চিত মুছুন
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteListingId(null)}
                                className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteListingId(item.id)}
                              className="p-2 rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="বিজ্ঞাপন মুছুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: Inquiries Management */}
      {section === 'inquiries' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'সব আবেদন' },
                  { id: 'pending', label: 'অপেক্ষমান' },
                  { id: 'contacted', label: 'যোগাযোগ হয়েছে' },
                  { id: 'booked', label: 'বুকড সম্পন্ন' },
                  { id: 'rejected', label: 'বাতিল' },
                ] as { id: InquiryFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInquiryFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    inquiryFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              প্রদর্শিত: {filteredInquiries.length} / {inquiries.length}
            </span>
          </div>

          {filteredInquiries.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">কোনো আবেদনপত্র পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500">ফিল্টার পরিবর্তন করে দেখুন।</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-5">আবেদনকারী</th>
                    <th className="py-3 px-4">বাসা ও বার্তা</th>
                    <th className="py-3 px-4">উঠার সময়</th>
                    <th className="py-3 px-4">স্ট্যাটাস</th>
                    <th className="py-3 px-5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredInquiries.map((inq) => (
                    <tr key={inq.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{inq.tenantName}</div>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {inq.tenantPhone} · {inq.tenantEmail}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[300px]">
                        <p className="font-semibold text-slate-800 truncate">{inq.listingTitle}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{inq.message}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                        {inq.proposedMoveInDate}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            onUpdateInquiryStatus(
                              inq.id,
                              e.target.value as RentalInquiry['status']
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-hidden cursor-pointer"
                        >
                          <option value="pending">অপেক্ষমান</option>
                          <option value="contacted">যোগাযোগ হয়েছে</option>
                          <option value="booked">বুকড সম্পন্ন</option>
                          <option value="rejected">বাতিল</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenChat(inq)}
                            className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>চ্যাট</span>
                          </button>

                          {confirmDeleteInquiryId === inq.id ? (
                            <div className="inline-flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteInquiry(inq.id);
                                  setConfirmDeleteInquiryId(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                মুছুন
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteInquiryId(null)}
                                className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInquiryId(inq.id)}
                              className="p-2 rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="আবেদন মুছুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: Payments Verification & Ledger */}
      {section === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'সব পেমেন্ট' },
                  { id: 'pending', label: 'যাচাই অপেক্ষমান' },
                  { id: 'verified', label: 'যাচাইকৃত' },
                  { id: 'rejected', label: 'বাতিল' },
                ] as { id: PaymentFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPaymentFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paymentFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span className="text-amber-700 font-semibold">
                পেন্ডিং: {paymentSummary.pendingCount} টি
              </span>
              <span className="text-emerald-700 font-bold">
                যাচাইকৃত মোট: ৳{paymentSummary.verifiedTotal.toLocaleString('en-US')}
              </span>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <CreditCard className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500">
                ভাড়াটিয়ারা bKash, Nagad বা কার্ডের মাধ্যমে বুকিং পেমেন্ট জমা দিলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-5">প্রদানকারী ও বাসা</th>
                    <th className="py-3 px-4">মাধ্যম ও TrxID</th>
                    <th className="py-3 px-4 text-right">পরিমাণ</th>
                    <th className="py-3 px-4">স্ট্যাটাস</th>
                    <th className="py-3 px-5 text-right">ভেরিফিকেশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredPayments.map((pay) => (
                    <tr key={pay.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 max-w-[280px]">
                        <p className="font-bold text-slate-900 truncate">{pay.payerName}</p>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
                          {pay.payerPhone} · {pay.payerEmail}
                        </p>
                        <p className="text-[11px] text-emerald-700 truncate mt-0.5">
                          {pay.listingTitle}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-800">
                          {pay.method} ({pay.paymentType === 'advance_booking' ? 'অগ্রিম বুকিং' : 'মাসিক ভাড়া'})
                        </div>
                        <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                          TrxID: <span className="font-bold text-slate-900">{pay.trxId}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        ৳{pay.amount.toLocaleString('en-US')}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            pay.status === 'verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : pay.status === 'rejected'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {pay.status === 'verified'
                            ? 'যাচাইকৃত'
                            : pay.status === 'rejected'
                              ? 'বাতিল'
                              : 'অপেক্ষমান'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {onUpdatePaymentStatus && (
                          <div className="inline-flex items-center space-x-1.5">
                            {pay.status !== 'verified' && (
                              <button
                                type="button"
                                onClick={() => onUpdatePaymentStatus(pay.id, 'verified')}
                                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>যাচাই করুন</span>
                              </button>
                            )}
                            {pay.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => onUpdatePaymentStatus(pay.id, 'rejected')}
                                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>বাতিল</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 5: Users & Admin Roles */}
      {section === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Users Directory */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  নিবন্ধিত ব্যবহারকারী ({filteredUsers.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  গুগল লগইন করা বাড়িওয়ালা ও ভাড়াটিয়াদের প্রোফাইল তালিকা
                </p>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Users className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-800">
                  কোনো ব্যবহারকারী প্রোফাইল পাওয়া যায়নি
                </p>
                <p className="text-xs text-slate-500">
                  ব্যবহারকারীরা গুগল দিয়ে সাইন ইন করলে তাদের প্রোফাইল এখানে স্বয়ংক্রিয়ভাবে যুক্ত হবে।
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isPrimary = isVerifiedPrimaryAdminEmail(u.email);
                  const hasDelegatedAdmin = delegatedAdmins.some((a) => a.uid === u.uid);
                  const roleLabel =
                    u.role === 'landlord'
                      ? 'বাড়িওয়ালা'
                      : u.role === 'tenant'
                        ? 'ভাড়াটিয়া'
                        : 'উভয়';

                  return (
                    <div
                      key={u.uid}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {u.displayName}
                          </span>
                          {(isPrimary || hasDelegatedAdmin) && (
                            <span className="text-[11px] font-bold text-emerald-700">
                              · এডমিন
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {u.email} · {roleLabel}
                          {u.phone ? ` · ${u.phone}` : ''}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono truncate mt-0.5">
                          UID: {u.uid}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isPrimary ? (
                          <span className="text-xs font-semibold text-slate-500">
                            মূল এডমিন (সুরক্ষিত)
                          </span>
                        ) : hasDelegatedAdmin ? (
                          <button
                            type="button"
                            onClick={() => onRemoveAdminRole(u.uid)}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                            <span>এডমিন সরান</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onAddAdminRole({
                                uid: u.uid,
                                email: u.email,
                                displayName: u.displayName,
                                addedBy: currentUser?.email || PRIMARY_ADMIN_EMAIL,
                                addedAt: new Date().toISOString(),
                              })
                            }
                            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>এডমিন করুন</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delegated Admins List & Manual Grant Form */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  অনুমোদিত এডমিন তালিকা
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  মডারেশন ও ব্যবহারকারী নিয়ন্ত্রণের পূর্ণ অধিকারপ্রাপ্ত একাউন্টসমূহ
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {PRIMARY_ADMIN_EMAIL}
                    </p>
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      মূল প্ল্যাটফর্ম এডমিন
                    </p>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>

                {delegatedAdmins
                  .filter((a) => !isVerifiedPrimaryAdminEmail(a.email))
                  .map((admin) => (
                    <div
                      key={admin.uid}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {admin.displayName} ({admin.email})
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono truncate">
                          UID: {admin.uid}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveAdminRole(admin.uid)}
                        className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        সরান
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            <form
              onSubmit={handleCreateAdminSubmit}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  নতুন এডমিন যুক্ত করুন
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  ব্যবহারকারীর Firebase UID ও ইমেইল দিয়ে সরাসরি এডমিন অ্যাক্সেস দিন
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Firebase UID *
                </label>
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="যেমন: abc123XYZ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-hidden focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  গুগল ইমেইল *
                </label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  নাম (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="এডমিনের নাম"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={adminActionBusy}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {adminActionBusy ? 'সংরক্ষণ হচ্ছে...' : 'এডমিন অ্যাক্সেস প্রদান করুন'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

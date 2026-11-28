import React, { useState, useEffect, useMemo } from 'react';
import { User } from 'firebase/auth';
import {
  HouseRentalListing,
  RentalInquiry,
  FilterState,
  UserProfile,
  AdminRoleRecord,
  BookingPayment,
  PaymentStatus,
  AppNotification,
  ChatMessage
} from './types';
import { INITIAL_HOUSES } from './data/mockListings';
import { initAuth } from './services/auth';
import { testFirestoreConnection } from './services/firebase';
import { 
  subscribeToListings, 
  saveListingToFirestore, 
  deleteListingFromFirestore,
  subscribeToInquiries,
  saveInquiryToFirestore,
  updateInquiryStatusInFirestore,
  getListingsFromFirestore,
  getUserProfileFromFirestore,
  saveUserProfileToFirestore,
  subscribeToUserProfile,
  incrementListingViewCount,
  updateListingModerationInFirestore,
  deleteInquiryFromFirestore,
  subscribeToAllUsers,
  subscribeToAdmins,
  addAdminRoleInFirestore,
  removeAdminRoleInFirestore,
  saveWishlistToFirestore,
  savePaymentToFirestore,
  updatePaymentStatusInFirestore,
  subscribeToPayments,
  createNotificationInFirestore,
  markNotificationReadInFirestore,
  markAllNotificationsReadInFirestore,
  subscribeToNotifications
} from './services/firestoreService';
import { Navbar, AppTab } from './components/Navbar';
import { FilterBar } from './components/FilterBar';
import { HouseCard, isFeaturedListing } from './components/HouseCard';
import { HouseDetailModal } from './components/HouseDetailModal';
import { PostListingForm } from './components/PostListingForm';
import { InquiryModal } from './components/InquiryModal';
import { InquiriesView } from './components/InquiriesView';
import { ProfileModal } from './components/ProfileModal';
import { LandlordAnalyticsView } from './components/LandlordAnalyticsView';
import { MultiAccountModal } from './components/MultiAccountModal';
import { GoogleContactsModal } from './components/GoogleContactsModal';
import { BottomNav } from './components/BottomNav';
import { MobileInstallBanner } from './components/MobileInstallBanner';
import { ApkReleaseGuideModal } from './components/ApkReleaseGuideModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { GoogleLoginModal } from './components/GoogleLoginModal';
import { InquiryChatModal } from './components/InquiryChatModal';
import { BrowseListingsMap } from './components/BrowseListingsMap';
import { AdminPanelView } from './components/AdminPanelView';
import { PaymentModal } from './components/PaymentModal';
import { clusterHouseListings } from './utils/mapClustering';
import { isUserAdmin } from './utils/adminConfig';
import { useLanguage, getStoredLanguage } from './context/LanguageContext';
import { 
  PlusCircle, Sparkles, MapPin, CheckCircle2, ShieldCheck, 
  Home, Camera, PhoneCall, Trash2, Edit3, User as UserIcon, Settings, BarChart2, Eye,
  LayoutGrid, MapPinned
} from 'lucide-react';

const LOCAL_STORAGE_LISTINGS_KEY = 'bd_house_rental_listings_v2';
const LEGACY_STORAGE_LISTINGS_KEY = 'bd_house_rental_listings_v1';
const LOCAL_STORAGE_INQUIRIES_KEY = 'bd_house_rental_inquiries_v1';
const LOCAL_STORAGE_PAYMENTS_KEY = 'bd_house_rental_payments_v1';
const LOCAL_STORAGE_NOTIFICATIONS_KEY = 'bd_house_rental_notifications_v1';

const FALLBACK_HOUSE_IMAGE =
  'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80';

function sanitizeListings(raw: unknown): HouseRentalListing[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, any> => Boolean(item && typeof item === 'object' && item.id))
    .map((item) => ({
      ...item,
      id: String(item.id),
      title: typeof item.title === 'string' ? item.title : 'বাসা ভাড়ার বিজ্ঞাপন',
      propertyType: item.propertyType || 'family',
      rentAmount: Number.isFinite(Number(item.rentAmount)) ? Number(item.rentAmount) : 0,
      advanceDeposit: Number.isFinite(Number(item.advanceDeposit)) ? Number(item.advanceDeposit) : 0,
      serviceCharge: Number.isFinite(Number(item.serviceCharge)) ? Number(item.serviceCharge) : 0,
      area: typeof item.area === 'string' && item.area ? item.area : 'ঢাকা',
      city: typeof item.city === 'string' && item.city ? item.city : 'ঢাকা',
      fullAddress: typeof item.fullAddress === 'string' ? item.fullAddress : '',
      bedrooms: Number.isFinite(Number(item.bedrooms)) ? Number(item.bedrooms) : 1,
      bathrooms: Number.isFinite(Number(item.bathrooms)) ? Number(item.bathrooms) : 1,
      balconies: Number.isFinite(Number(item.balconies)) ? Number(item.balconies) : 0,
      sizeSqFt: Number.isFinite(Number(item.sizeSqFt)) ? Number(item.sizeSqFt) : 0,
      floor: typeof item.floor === 'string' ? item.floor : '১ম তলা',
      gasFacility: item.gasFacility || 'line',
      waterSupply: Boolean(item.waterSupply ?? true),
      lift: Boolean(item.lift),
      generator: Boolean(item.generator),
      cctv: Boolean(item.cctv),
      wifi: Boolean(item.wifi),
      securityGuard: Boolean(item.securityGuard),
      parking: item.parking || 'none',
      availableFrom: typeof item.availableFrom === 'string' ? item.availableFrom : 'তাৎক্ষণিক',
      description: typeof item.description === 'string' ? item.description : '',
      images:
        Array.isArray(item.images) && item.images.length > 0
          ? item.images.filter((img): img is string => typeof img === 'string' && img.length > 0)
          : [FALLBACK_HOUSE_IMAGE],
      landlordName: typeof item.landlordName === 'string' ? item.landlordName : 'বাড়িওয়ালা',
      landlordPhone: typeof item.landlordPhone === 'string' ? item.landlordPhone : '',
      landlordEmail: typeof item.landlordEmail === 'string' ? item.landlordEmail : '',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      isAvailable: item.isAvailable !== false,
    }));
}

function sanitizeInquiries(raw: unknown): RentalInquiry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is RentalInquiry =>
      Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.listingId === 'string')
  );
}

export default function App() {
  const { bi, formatNumber, formatCurrency, translatePropertyType } = useLanguage();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('browse');
  const [browseViewMode, setBrowseViewMode] = useState<'grid' | 'map'>('grid');

  // Listings state (migrates any custom v1 entries and ensures multi-listing area samples exist)
  const [listings, setListings] = useState<HouseRentalListing[]>(() => {
    try {
      const savedV2 = localStorage.getItem(LOCAL_STORAGE_LISTINGS_KEY);
      if (savedV2) {
        const parsedV2 = sanitizeListings(JSON.parse(savedV2));
        if (parsedV2.length > 0) return parsedV2;
      }
      const savedV1 = localStorage.getItem(LEGACY_STORAGE_LISTINGS_KEY);
      if (savedV1) {
        const parsedV1 = sanitizeListings(JSON.parse(savedV1));
        if (parsedV1.length > 0) {
          const existingIds: Record<string, boolean> = {};
          parsedV1.forEach((item) => {
            existingIds[item.id] = true;
          });
          const newDefaults = INITIAL_HOUSES.filter((item) => !existingIds[item.id]);
          return [...parsedV1, ...newDefaults];
        }
      }
    } catch (e) {
      console.warn('Failed to load listings from storage:', e);
    }
    return INITIAL_HOUSES;
  });

  // Inquiries state
  const [inquiries, setInquiries] = useState<RentalInquiry[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_INQUIRIES_KEY);
      if (saved) {
        const parsed = sanitizeInquiries(JSON.parse(saved));
        if (parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load inquiries from storage:', e);
    }
    return [
      {
        id: 'inq-initial-1',
        listingId: 'house-1',
        listingTitle: 'মিরপুর ১০ এ মনোরম পরিবেশে ৩ বেডরুমের আলো-বাতাসপূর্ণ ফ্ল্যাট',
        tenantName: 'তানভীর আহমেদ',
        tenantPhone: '01799887766',
        tenantEmail: 'tanvir.tenant@gmail.com',
        familyMembers: 4,
        profession: 'সফটওয়্যার ইঞ্জিনিয়ার',
        proposedMoveInDate: '১লা নভেম্বর ২০২৪',
        message: 'আমরা ৪ জনের ছোট পরিবার। পরিবারসহ বাড়িটি দেখতে চাই। শুক্রবার কি দেখা সম্ভব?',
        status: 'pending',
        createdAt: new Date().toISOString(),
        sentViaGmail: true
      }
    ];
  });

  // Modals state
  const [selectedListing, setSelectedListing] = useState<HouseRentalListing | null>(null);
  const [inquiryListing, setInquiryListing] = useState<HouseRentalListing | null>(null);
  const [listingToDelete, setListingToDelete] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isMultiAccountModalOpen, setIsMultiAccountModalOpen] = useState<boolean>(false);
  const [isContactsModalOpen, setIsContactsModalOpen] = useState<boolean>(false);
  const [isApkGuideModalOpen, setIsApkGuideModalOpen] = useState<boolean>(false);
  const [isGoogleLoginModalOpen, setIsGoogleLoginModalOpen] = useState<boolean>(false);
  const [activeChatInquiry, setActiveChatInquiry] = useState<RentalInquiry | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<{
    listing: HouseRentalListing;
    inquiry?: RentalInquiry;
  } | null>(null);
  const [contactToSave, setContactToSave] = useState<{
    name: string;
    phone: string;
    email?: string;
    notes?: string;
    organization?: string;
  } | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [delegatedAdmins, setDelegatedAdmins] = useState<AdminRoleRecord[]>([]);
  const [usersDirectory, setUsersDirectory] = useState<UserProfile[]>([]);
  const [payments, setPayments] = useState<BookingPayment[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_PAYMENTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      console.warn('Failed to parse payments from storage:', e);
    }
    return [];
  });
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_NOTIFICATIONS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      console.warn('Failed to parse notifications from storage:', e);
    }
    const isEn = getStoredLanguage() === 'en';
    return [
      {
        id: 'notif-welcome-1',
        audience: 'all',
        type: 'system',
        title: isEn ? 'Welcome to House Rental BD' : 'বাসা বাড়ি ভাড়া প্ল্যাটফর্মে স্বাগতম',
        message: isEn
          ? 'Receive instant updates on home bookings, bKash/Nagad payments, and chat messages here.'
          : 'নতুন বাসা বুকিং, bKash/Nagad পেমেন্ট ও চ্যাট নোটিফিকেশন এখানে তাৎক্ষণিক দেখতে পাবেন।',
        read: false,
        createdAt: new Date().toISOString()
      }
    ];
  });
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('user_wishlist');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      console.warn('Failed to parse wishlist from storage:', e);
    }
    return [];
  });

  // Filters state
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    area: 'সব এলাকা',
    propertyType: 'all',
    minRent: 0,
    maxRent: 150000,
    bedrooms: 'all',
    gasFacility: 'all',
    hasLift: false,
    hasParking: false,
    sortBy: 'latest',
    featuredOnly: false,
    wishlistOnly: false
  });

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_LISTINGS_KEY, JSON.stringify(listings));
    } catch (e) {
      console.warn('Failed to save listings to localStorage:', e);
    }
  }, [listings]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_INQUIRIES_KEY, JSON.stringify(inquiries));
    } catch (e) {
      console.warn('Failed to save inquiries to localStorage:', e);
    }
  }, [inquiries]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_PAYMENTS_KEY, JSON.stringify(payments));
    } catch (e) {
      console.warn('Failed to save payments to localStorage:', e);
    }
  }, [payments]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_NOTIFICATIONS_KEY, JSON.stringify(notifications.slice(0, 50)));
    } catch (e) {
      console.warn('Failed to save notifications to localStorage:', e);
    }
  }, [notifications]);

  // Firebase Firestore connection & realtime listeners
  useEffect(() => {
    testFirestoreConnection();

    // Subscribe to realtime listings from Firestore
    const unsubListings = subscribeToListings((remoteListings) => {
      const sanitized = sanitizeListings(remoteListings);
      if (sanitized.length > 0) {
        setListings(sanitized);
      }
    });

    // Subscribe to realtime inquiries from Firestore
    const unsubInquiries = subscribeToInquiries((remoteInquiries) => {
      const sanitized = sanitizeInquiries(remoteInquiries);
      if (sanitized.length > 0 || (Array.isArray(remoteInquiries) && remoteInquiries.length === 0)) {
        setInquiries(sanitized);
      }
    });

    return () => {
      if (typeof unsubListings === 'function') unsubListings();
      if (typeof unsubInquiries === 'function') unsubInquiries();
    };
  }, []);

  // Open shared listing deep-link (?listing=<id>) or verify gateway callback (?payment_status=...&tran_id=...)
  const deepLinkHandledRef = React.useRef(false);
  useEffect(() => {
    if (deepLinkHandledRef.current || listings.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const sharedListingId = params.get('listing');
    const paymentStatusParam = params.get('payment_status');
    const gatewayTranIdParam = params.get('tran_id');

    if (sharedListingId) {
      const target = listings.find((item) => item.id === sharedListingId);
      if (target) {
        setSelectedListing(target);
      }
    }

    if (paymentStatusParam && gatewayTranIdParam) {
      deepLinkHandledRef.current = true;
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);

      if (paymentStatusParam === 'success' || paymentStatusParam === 'pending_validation') {
        fetch(`/api/payments/verify/${encodeURIComponent(gatewayTranIdParam)}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((verified) => {
            if (verified && verified.status === 'verified') {
              const targetListing = listings.find((l) => l.id === verified.listingId);
              if (targetListing) {
                const autoPayment: BookingPayment = {
                  id: verified.paymentId || `pay-${Date.now()}`,
                  listingId: verified.listingId,
                  listingTitle: targetListing.title,
                  inquiryId: verified.inquiryId,
                  payerUid: currentUser?.uid,
                  payerName: currentUser?.displayName || bi('ভাড়াটিয়া', 'Tenant'),
                  payerPhone: userProfile?.phone || '01700000000',
                  payerEmail: currentUser?.email || 'tenant@basabari.local',
                  landlordEmail: targetListing.landlordEmail || 'landlord@basabari.local',
                  method: verified.method || 'Card',
                  paymentType: verified.paymentType || 'advance_booking',
                  amount: Number(verified.amount) || targetListing.rentAmount,
                  trxId: verified.trxId || verified.tranId,
                  senderAccount: `${String(verified.provider || 'GATEWAY').toUpperCase()}-AUTO`,
                  notes: `[Auto Gateway Verified: ${verified.tranId}]`,
                  status: 'pending',
                  createdAt: verified.verifiedAt || new Date().toISOString(),
                  gatewayMode: 'auto_gateway',
                  gatewayProvider: verified.provider,
                  gatewayTranId: verified.tranId,
                  gatewayVerified: true,
                };
                handlePaymentSuccess(autoPayment);
              } else {
                showToast(
                  bi(
                    `গেটওয়ে পেমেন্ট সফলভাবে যাচাই হয়েছে (TrxID: ${verified.trxId || gatewayTranIdParam})।`,
                    `Gateway payment verified successfully (TrxID: ${verified.trxId || gatewayTranIdParam}).`
                  )
                );
              }
            } else {
              showToast(
                bi(
                  'গেটওয়ে পেমেন্ট যাচাই সম্পূর্ণ হয়নি। অনুগ্রহ করে পেমেন্ট তালিকা দেখুন।',
                  'Gateway payment verification is not complete yet. Please check your payments list.'
                )
              );
            }
          })
          .catch(() => {
            showToast(
              bi(
                'গেটওয়ে পেমেন্ট স্ট্যাটাস যাচাই করতে সমস্যা হয়েছে।',
                'Failed to verify gateway payment status.'
              )
            );
          });
      } else {
        showToast(
          paymentStatusParam === 'cancel'
            ? bi('গেটওয়ে পেমেন্ট বাতিল করা হয়েছে।', 'Gateway payment was cancelled.')
            : bi('গেটওয়ে পেমেন্ট সফল হয়নি। আবার চেষ্টা করুন।', 'Gateway payment failed. Please try again.')
        );
      }
      return;
    }

    deepLinkHandledRef.current = true;
  }, [listings, currentUser?.uid]);

  // Firebase auth initialization & UserProfile sync
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubscribe = initAuth(
      (user) => {
        setCurrentUser(user);
        if (user) {
          // Subscribe to user profile or create initial record if not exists
          unsubProfile = subscribeToUserProfile(user.uid, (existingProfile) => {
            if (existingProfile) {
              setUserProfile(existingProfile);
              if (Array.isArray(existingProfile.wishlistIds) && existingProfile.wishlistIds.length > 0) {
                setWishlistIds((prev) => {
                  const merged = Array.from(new Set([...prev, ...(existingProfile.wishlistIds || [])]));
                  try {
                    localStorage.setItem('user_wishlist', JSON.stringify(merged));
                  } catch {
                    // ignore storage quota errors
                  }
                  return merged;
                });
              }
            } else {
              // Create default profile document
              const initialProfile: UserProfile = {
                uid: user.uid,
                displayName: user.displayName || bi('সম্মানিত ব্যবহারকারী', 'Valued User'),
                email: user.email || '',
                role: 'both',
                notificationEmail: true,
                verifiedIdentity: false,
                joinedAt: new Date().toISOString().split('T')[0]
              };
              saveUserProfileToFirestore(initialProfile).catch((err) => {
                console.warn('Initial profile creation note:', err);
              });
              setUserProfile(initialProfile);
            }
          });
        } else {
          setUserProfile(null);
        }
      },
      () => {
        setCurrentUser(null);
        setUserProfile(null);
      }
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      if (typeof unsubProfile === 'function') unsubProfile();
    };
  }, []);

  const isAdmin = useMemo(
    () => isUserAdmin(currentUser, delegatedAdmins),
    [currentUser, delegatedAdmins]
  );

  // Admin role & users directory Firestore subscriptions
  useEffect(() => {
    if (!currentUser) {
      setDelegatedAdmins([]);
      setUsersDirectory([]);
      return;
    }
    const unsubAdmins = subscribeToAdmins((records) => {
      setDelegatedAdmins(records);
    });
    return () => {
      if (typeof unsubAdmins === 'function') unsubAdmins();
    };
  }, [currentUser]);

  useEffect(() => {
    if (!isAdmin) {
      setUsersDirectory([]);
      return;
    }
    const unsubUsers = subscribeToAllUsers((users) => {
      setUsersDirectory(users);
    });
    return () => {
      if (typeof unsubUsers === 'function') unsubUsers();
    };
  }, [isAdmin]);

  // Real-time Payments & Notifications Firestore subscriptions
  useEffect(() => {
    if (!currentUser && !isAdmin) return;

    const unsubPayments = subscribeToPayments(
      { isAdmin, userEmail: currentUser?.email },
      (remotePayments) => {
        setPayments((prev) => {
          const map = new Map<string, BookingPayment>();
          prev.forEach((p) => map.set(p.id, p));
          remotePayments.forEach((p) => map.set(p.id, p));
          return Array.from(map.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      }
    );

    const unsubNotifications = subscribeToNotifications(
      { isAdmin, userEmail: currentUser?.email, userUid: currentUser?.uid },
      (remoteNotifs) => {
        setNotifications((prev) => {
          const map = new Map<string, AppNotification>();
          prev.forEach((n) => map.set(n.id, n));
          remoteNotifs.forEach((n) => map.set(n.id, n));
          return Array.from(map.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      }
    );

    return () => {
      if (typeof unsubPayments === 'function') unsubPayments();
      if (typeof unsubNotifications === 'function') unsubNotifications();
    };
  }, [currentUser?.uid, currentUser?.email, isAdmin]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Listen for mobile auth feedback
  useEffect(() => {
    const handleAuthNotice = (e: any) => {
      if (e.detail?.message) {
        showToast(e.detail.message);
      }
    };
    window.addEventListener('auth-mobile-notice', handleAuthNotice);
    return () => window.removeEventListener('auth-mobile-notice', handleAuthNotice);
  }, []);

  // Add new listing handler
  const handleAddNewListing = async (newListing: HouseRentalListing) => {
    setListings(prev => [newListing, ...prev]);
    setActiveTab('browse');
    showToast(bi('আপনার বাসা ভাড়ার বিজ্ঞাপনটি সফলভাবে প্রকাশিত হয়েছে!', 'Your house rental listing has been published!'));
    try {
      await saveListingToFirestore(newListing);
    } catch (e) {
      console.warn('Listing saved locally, syncing to cloud:', e);
    }
  };

  // Delete listing handler
  const confirmDeleteListing = async () => {
    if (listingToDelete) {
      const targetId = listingToDelete;
      setListings(prev => prev.filter(item => item.id !== targetId));
      setListingToDelete(null);
      showToast(bi('বিজ্ঞাপনটি সফলভাবে মুছে ফেলা হয়েছে।', 'Listing deleted successfully.'));
      try {
        await deleteListingFromFirestore(targetId);
      } catch (e) {
        console.warn('Listing deleted locally, syncing cloud:', e);
      }
    }
  };

  // Emit an in-app notification locally and persist to Firestore
  const emitNotification = async (
    payload: Omit<AppNotification, 'id' | 'read' | 'createdAt'>
  ) => {
    const newNotif: AppNotification = {
      ...payload,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      read: false,
      createdAt: new Date().toISOString()
    };
    setNotifications((prev) => [newNotif, ...prev]);
    try {
      await createNotificationInFirestore(newNotif);
    } catch (e) {
      console.warn('Notification cloud sync note:', e);
    }
  };

  // Add new inquiry handler
  const handleNewInquiry = async (inquiry: RentalInquiry) => {
    setInquiries(prev => [inquiry, ...prev]);
    setInquiryListing(null);
    showToast(
      inquiry.sentViaGmail
        ? bi(
            'আপনার আবেদন জমা হয়েছে এবং বাড়িওয়ালার Gmail এ নোটিফিকেশন পৌঁছে গেছে!',
            'Your inquiry has been submitted and a Gmail notification was sent to the landlord!'
          )
        : bi(
            'আপনার আবেদন সফলভাবে বাড়িওয়ালার কাছে জমা হয়েছে!',
            'Your inquiry has been submitted to the landlord!'
          )
    );
    emitNotification({
      audience: 'user',
      recipientEmail: inquiry.landlordEmail,
      type: 'inquiry',
      title: bi('নতুন ভাড়া আবেদন এসেছে', 'New rental inquiry received'),
      message: bi(
        `${inquiry.tenantName} "${inquiry.listingTitle}" বাসার জন্য আবেদন করেছেন।`,
        `${inquiry.tenantName} applied for "${inquiry.listingTitle}".`
      ),
      listingId: inquiry.listingId,
      inquiryId: inquiry.id
    });
    try {
      await saveInquiryToFirestore(inquiry);
    } catch (e) {
      console.warn('Inquiry saved locally, syncing cloud:', e);
    }
  };

  // Update inquiry status
  const handleUpdateInquiryStatus = async (id: string, newStatus: 'pending' | 'contacted' | 'booked' | 'rejected') => {
    const targetInquiry = inquiries.find((inq) => inq.id === id);
    setInquiries(prev =>
      prev.map(inq => (inq.id === id ? { ...inq, status: newStatus } : inq))
    );
    showToast(bi('আবেদনের স্ট্যাটাস হালনাগাদ করা হয়েছে।', 'Inquiry status updated.'));

    if (targetInquiry) {
      const statusTextMap: Record<RentalInquiry['status'], string> = {
        pending: bi('অপেক্ষমান', 'Pending'),
        contacted: bi('যোগাযোগ সম্পন্ন', 'Contacted'),
        booked: bi('ভাড়া নিশ্চিত (বুকড)', 'Booked'),
        rejected: bi('বাতিল', 'Rejected')
      };
      emitNotification({
        audience: 'user',
        recipientEmail: targetInquiry.tenantEmail,
        recipientUid: targetInquiry.tenantUid,
        type: 'booking_status',
        title: bi(`আবেদনের স্ট্যাটাস: ${statusTextMap[newStatus]}`, `Inquiry status: ${statusTextMap[newStatus]}`),
        message: bi(
          `"${targetInquiry.listingTitle}" বাসায় আপনার আবেদনের অবস্থা "${statusTextMap[newStatus]}" হিসেবে আপডেট করা হয়েছে।`,
          `Your inquiry for "${targetInquiry.listingTitle}" has been updated to "${statusTextMap[newStatus]}".`
        ),
        listingId: targetInquiry.listingId,
        inquiryId: targetInquiry.id
      });
    }

    try {
      await updateInquiryStatusInFirestore(id, newStatus);
    } catch (e) {
      console.warn('Inquiry status updated locally, syncing cloud:', e);
    }
  };

  // Booking Payment submission handler
  const handlePaymentSuccess = async (payment: BookingPayment) => {
    setPayments((prev) => [payment, ...prev.filter((p) => p.id !== payment.id)]);
    const isAutoVerified = payment.gatewayMode === 'auto_gateway' && payment.gatewayVerified;
    showToast(
      isAutoVerified
        ? bi(
            `৳ ${payment.amount.toLocaleString('bn-BD')} (${payment.method}) গেটওয়ে ওয়েব-হুক যাচাই সম্পন্ন!`,
            `৳ ${payment.amount.toLocaleString('en-US')} (${payment.method}) gateway webhook verification complete!`
          )
        : bi(
            `৳ ${payment.amount.toLocaleString('bn-BD')} (${payment.method}) পেমেন্ট তথ্য জমা হয়েছে!`,
            `৳ ${payment.amount.toLocaleString('en-US')} (${payment.method}) payment info submitted!`
          )
    );

    emitNotification({
      audience: 'user',
      recipientEmail: payment.landlordEmail,
      type: 'payment',
      title: isAutoVerified
        ? bi(`অটো-গেটওয়ে ${payment.method} পেমেন্ট এসেছে`, `Auto-gateway ${payment.method} payment received`)
        : bi(`নতুন ${payment.method} পেমেন্ট জমা হয়েছে`, `New ${payment.method} payment submitted`),
      message: isAutoVerified
        ? bi(
            `${payment.payerName} ৳${payment.amount.toLocaleString('bn-BD')} গেটওয়েতে পরিশোধ করেছেন (TrxID: ${payment.trxId})।`,
            `${payment.payerName} paid ৳${payment.amount.toLocaleString('en-US')} via gateway (TrxID: ${payment.trxId}).`
          )
        : bi(
            `${payment.payerName} ৳${payment.amount.toLocaleString('bn-BD')} জমা দিয়েছেন (TrxID: ${payment.trxId}) — অনুগ্রহ করে যাচাই করুন।`,
            `${payment.payerName} submitted ৳${payment.amount.toLocaleString('en-US')} (TrxID: ${payment.trxId}) — please verify.`
          ),
      listingId: payment.listingId,
      inquiryId: payment.inquiryId,
      paymentId: payment.id
    });

    try {
      await savePaymentToFirestore(payment);
    } catch (e) {
      console.warn('Payment saved locally, Firestore sync note:', e);
    }

    // Automatically advance linked pending inquiry status in Firestore to 'contacted'
    const linkedInquiry = inquiries.find(
      (inq) =>
        inq.id === payment.inquiryId ||
        (inq.listingId === payment.listingId &&
          inq.tenantEmail?.toLowerCase() === payment.payerEmail.toLowerCase())
    );
    if (linkedInquiry && linkedInquiry.status === 'pending') {
      setInquiries((prev) =>
        prev.map((inq) =>
          inq.id === linkedInquiry.id ? { ...inq, status: 'contacted' } : inq
        )
      );
      try {
        await updateInquiryStatusInFirestore(linkedInquiry.id, 'contacted');
      } catch (e) {
        console.warn('Linked inquiry status Firestore sync note:', e);
      }
    }
  };

  // Admin / Landlord verify or reject payment
  const handleUpdatePaymentStatus = async (paymentId: string, status: PaymentStatus) => {
    const targetPayment = payments.find((p) => p.id === paymentId);
    const verifiedAt = status === 'verified' ? new Date().toISOString() : undefined;

    setPayments((prev) =>
      prev.map((p) => (p.id === paymentId ? { ...p, status, verifiedAt } : p))
    );
    showToast(
      status === 'verified'
        ? bi('পেমেন্ট TrxID সফলভাবে যাচাইকৃত হিসেবে চিহ্নিত হয়েছে।', 'Payment TrxID marked as verified.')
        : bi('পেমেন্ট স্ট্যাটাস বাতিল করা হয়েছে।', 'Payment status marked as rejected.')
    );

    if (targetPayment) {
      emitNotification({
        audience: 'user',
        recipientEmail: targetPayment.payerEmail,
        recipientUid: targetPayment.payerUid,
        type: 'payment',
        title: status === 'verified'
          ? bi('পেমেন্ট যাচাই সম্পন্ন হয়েছে', 'Payment verified')
          : bi('পেমেন্ট যাচাই বাতিল হয়েছে', 'Payment verification rejected'),
        message: bi(
          `"${targetPayment.listingTitle}" বাসার ৳${targetPayment.amount.toLocaleString('bn-BD')} (TrxID: ${targetPayment.trxId}) ${status === 'verified' ? 'অনুমোদিত হয়েছে।' : 'বাতিল হিসেবে চিহ্নিত হয়েছে।' }`,
          `৳${targetPayment.amount.toLocaleString('en-US')} for "${targetPayment.listingTitle}" (TrxID: ${targetPayment.trxId}) was ${status === 'verified' ? 'approved.' : 'rejected.'}`
        ),
        listingId: targetPayment.listingId,
        inquiryId: targetPayment.inquiryId,
        paymentId: targetPayment.id
      });
    }

    try {
      await updatePaymentStatusInFirestore(paymentId, status);
    } catch (e) {
      console.warn('Payment status updated locally, Firestore sync note:', e);
    }

    // When a payment is verified, confirm the linked inquiry status as 'booked' in Firestore
    if (status === 'verified' && targetPayment) {
      const linkedInquiry = inquiries.find(
        (inq) =>
          inq.id === targetPayment.inquiryId ||
          (inq.listingId === targetPayment.listingId &&
            inq.tenantEmail?.toLowerCase() === targetPayment.payerEmail.toLowerCase())
      );
      if (linkedInquiry && linkedInquiry.status !== 'booked') {
        setInquiries((prev) =>
          prev.map((inq) =>
            inq.id === linkedInquiry.id ? { ...inq, status: 'booked' } : inq
          )
        );
        try {
          await updateInquiryStatusInFirestore(linkedInquiry.id, 'booked');
        } catch (e) {
          console.warn('Booked inquiry status Firestore sync note:', e);
        }
      }
    }
  };

  const handleMarkNotificationRead = async (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
    await markNotificationReadInFirestore(notificationId);
  };

  const handleMarkAllNotificationsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await markAllNotificationsReadInFirestore(unreadIds);
  };

  const handleSelectNotification = (notification: AppNotification) => {
    if (notification.type === 'payment') {
      setActiveTab(isAdmin ? 'admin' : 'inquiries');
      return;
    }
    if (notification.type === 'inquiry' || notification.type === 'booking_status' || notification.type === 'chat') {
      setActiveTab('inquiries');
      if (notification.inquiryId) {
        const targetInq = inquiries.find((i) => i.id === notification.inquiryId);
        if (targetInq && notification.type === 'chat') {
          setActiveChatInquiry(targetInq);
        }
      }
      return;
    }
    if (notification.listingId) {
      const targetListing = listings.find((l) => l.id === notification.listingId);
      if (targetListing) {
        handleSelectListing(targetListing);
      }
    }
  };

  const handleChatMessageSent = (inquiry: RentalInquiry, msg: ChatMessage) => {
    const targetEmail =
      msg.senderRole === 'landlord' ? inquiry.tenantEmail : inquiry.landlordEmail;
    emitNotification({
      audience: 'user',
      recipientEmail: targetEmail,
      recipientUid: msg.senderRole === 'landlord' ? inquiry.tenantUid : inquiry.landlordUid,
      type: 'chat',
      title: bi(`${msg.senderName} নতুন বার্তা পাঠিয়েছেন`, `New message from ${msg.senderName}`),
      message: msg.text.slice(0, 140),
      listingId: inquiry.listingId,
      inquiryId: inquiry.id
    });
  };

  // Select listing with automatic view count increment
  const handleSelectListing = async (listing: HouseRentalListing) => {
    // Increment viewCount locally immediately
    const updatedCount = (listing.viewCount || 0) + 1;
    const updatedListing = { ...listing, viewCount: updatedCount };
    
    // Update selected listing in modal
    setSelectedListing(updatedListing);

    // Update in listings array
    setListings(prev =>
      prev.map(l => (l.id === listing.id ? { ...l, viewCount: updatedCount } : l))
    );

    // Trigger atomic Firestore increment
    try {
      await incrementListingViewCount(listing.id);
    } catch (e) {
      console.warn('View count incremented locally, Firestore sync note:', e);
    }
  };

  // Save profile updates
  const handleSaveProfile = async (updatedProfile: UserProfile) => {
    setUserProfile(updatedProfile);
    try {
      await saveUserProfileToFirestore(updatedProfile);
      showToast(bi('প্রোফাইল সফলভাবে ক্লাউড ডাটাবেসে হালনাগাদ হয়েছে!', 'Profile updated in cloud database!'));
    } catch (e) {
      console.warn('Profile save note:', e);
      showToast(bi('প্রোফাইল তথ্য সংরক্ষিত হয়েছে।', 'Profile information saved.'));
    }
  };

  // Admin: Moderate listing (verified, isFeatured, isAvailable)
  const handleAdminModerateListing = async (
    listingId: string,
    patch: Partial<Pick<HouseRentalListing, 'verified' | 'isFeatured' | 'isAvailable'>>
  ) => {
    setListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, ...patch } : item))
    );
    showToast(bi('বিজ্ঞাপনের তথ্য এডমিন কর্তৃক হালনাগাদ হয়েছে।', 'Listing moderated by admin.'));
    try {
      await updateListingModerationInFirestore(listingId, patch);
    } catch (e) {
      console.warn('Listing moderation updated locally, Firestore sync note:', e);
    }
  };

  // Admin: Delete listing directly
  const handleAdminDeleteListing = async (listingId: string) => {
    setListings((prev) => prev.filter((item) => item.id !== listingId));
    showToast(bi('বিজ্ঞাপনটি তালিকা থেকে মুছে ফেলা হয়েছে।', 'Listing removed from catalog.'));
    try {
      await deleteListingFromFirestore(listingId);
    } catch (e) {
      console.warn('Listing deleted locally, Firestore sync note:', e);
    }
  };

  // Admin: Delete inquiry directly
  const handleAdminDeleteInquiry = async (inquiryId: string) => {
    setInquiries((prev) => prev.filter((inq) => inq.id !== inquiryId));
    showToast(bi('আবেদনপত্রটি সফলভাবে মুছে ফেলা হয়েছে।', 'Inquiry deleted successfully.'));
    try {
      await deleteInquiryFromFirestore(inquiryId);
    } catch (e) {
      console.warn('Inquiry deleted locally, Firestore sync note:', e);
    }
  };

  // Admin: Grant delegated admin access
  const handleAddAdminRole = async (record: AdminRoleRecord) => {
    await addAdminRoleInFirestore(record);
    showToast(bi(`${record.email} কে এডমিন অ্যাক্সেস দেওয়া হয়েছে।`, `Admin access granted to ${record.email}.`));
  };

  // Admin: Revoke delegated admin access
  const handleRemoveAdminRole = async (uid: string) => {
    await removeAdminRoleInFirestore(uid);
    showToast(bi('এডমিন অ্যাক্সেস প্রত্যাহার করা হয়েছে।', 'Admin access revoked.'));
  };

  // Toggle listing in user wishlist (persisted in localStorage + Firestore when signed in)
  const handleToggleWishlist = (listingId: string) => {
    const exists = wishlistIds.includes(listingId);
    const updated = exists
      ? wishlistIds.filter((id) => id !== listingId)
      : [...wishlistIds, listingId];

    setWishlistIds(updated);
    try {
      localStorage.setItem('user_wishlist', JSON.stringify(updated));
    } catch (e) {
      console.warn('Wishlist localStorage note:', e);
    }

    if (currentUser?.uid) {
      saveWishlistToFirestore(currentUser.uid, updated);
    }

    showToast(
      exists
        ? bi('পছন্দের তালিকা থেকে সরানো হয়েছে।', 'Removed from saved wishlist.')
        : bi('বাসাটি পছন্দের তালিকায় (Wishlist) সেভ হয়েছে!', 'Listing saved to your wishlist!')
    );
  };

  // Filter listings
  const filteredListings = useMemo(() => {
    return listings.filter(item => {
      // Search query
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matchesTitle = (item.title || '').toLowerCase().includes(q);
        const matchesArea = (item.area || '').toLowerCase().includes(q);
        const matchesAddress = (item.fullAddress || '').toLowerCase().includes(q);
        const matchesLandmark = (item.landmark || '').toLowerCase().includes(q);
        if (!matchesTitle && !matchesArea && !matchesAddress && !matchesLandmark) {
          return false;
        }
      }

      // Area filter
      if (filters.area !== 'সব এলাকা' && item.area !== filters.area) {
        return false;
      }

      // Property type
      if (filters.propertyType !== 'all' && item.propertyType !== filters.propertyType) {
        return false;
      }

      // Bedrooms
      if (filters.bedrooms !== 'all') {
        if (filters.bedrooms === '4+' && item.bedrooms < 4) return false;
        if (filters.bedrooms !== '4+' && item.bedrooms !== Number(filters.bedrooms)) return false;
      }

      // Gas facility
      if (filters.gasFacility !== 'all' && item.gasFacility !== filters.gasFacility) {
        return false;
      }

      // Lift
      if (filters.hasLift && !item.lift) {
        return false;
      }

      // Parking
      if (filters.hasParking && item.parking === 'none') {
        return false;
      }

      // Featured only
      if (filters.featuredOnly && !isFeaturedListing(item)) {
        return false;
      }

      // Wishlist only
      if (filters.wishlistOnly && !wishlistIds.includes(item.id)) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (filters.sortBy === 'featured') {
        const aFeatured = isFeaturedListing(a);
        const bFeatured = isFeaturedListing(b);
        if (aFeatured !== bFeatured) {
          return aFeatured ? -1 : 1;
        }
        return (b.viewCount || 0) - (a.viewCount || 0);
      }
      if (filters.sortBy === 'rent_low_to_high') {
        return a.rentAmount - b.rentAmount;
      }
      if (filters.sortBy === 'rent_high_to_low') {
        return b.rentAmount - a.rentAmount;
      }
      // 'latest' default
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [listings, filters, wishlistIds]);

  const browseClusterCount = useMemo(
    () => clusterHouseListings(filteredListings, 12, 64).length,
    [filteredListings]
  );

  // My listings (filtered by user email if logged in, or recently created)
  const myListings = useMemo(() => {
    if (currentUser?.email) {
      return listings.filter(
        l => (l.landlordEmail || '').toLowerCase() === currentUser.email?.toLowerCase()
      );
    }
    // Fallback: show first 2 or created
    return listings.slice(0, 2);
  }, [listings, currentUser]);

  const visibleNotifications = useMemo(() => {
    if (isAdmin || !currentUser) return notifications;
    const email = currentUser.email?.toLowerCase();
    return notifications.filter(
      (n) =>
        n.audience === 'all' ||
        (n.recipientUid && n.recipientUid === currentUser.uid) ||
        (email && n.recipientEmail?.toLowerCase() === email)
    );
  }, [notifications, isAdmin, currentUser]);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50 flex flex-col selection:bg-emerald-100 selection:text-emerald-900">
      
      {/* Top Mobile & PWA Install Banner */}
      <MobileInstallBanner onOpenApkGuide={() => setIsApkGuideModalOpen(true)} />

      {/* Top Navbar */}
      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        myListingsCount={myListings.length}
        inquiriesCount={inquiries.length}
        isAdmin={isAdmin}
        onOpenSignInModal={() => setIsGoogleLoginModalOpen(true)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenMultiAccount={() => setIsMultiAccountModalOpen(true)}
        onOpenContacts={() => {
          setContactToSave(null);
          setIsContactsModalOpen(true);
        }}
        onOpenApkGuide={() => setIsApkGuideModalOpen(true)}
        notifications={visibleNotifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onSelectNotification={handleSelectNotification}
      />

      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-xl border border-slate-800 flex items-center space-x-3 text-sm animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Container with Mobile Bottom Nav Padding */}
      <main className="flex-1 pb-20 md:pb-6">
        
        {/* VIEW 1: Browse Houses */}
        {activeTab === 'browse' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            
            {/* Hero Banner Section */}
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 sm:p-12 mb-8 shadow-xl">
              <div className="relative z-10 max-w-2xl space-y-3">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold backdrop-blur-xs border border-emerald-500/30">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{bi('বাড়িওয়ালা ও ভাড়াটিয়াদের নির্ভরযোগ্য প্ল্যাটফর্ম', 'Trusted Platform for Landlords & Tenants')}</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  {bi('পছন্দের বাসা বাড়ি খুঁজুন ও সরাসরি ভাড়া নিন', 'Find Your Ideal Home & Rent Directly')}
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {bi(
                    'বাড়িওয়ালারা তাদের ফ্ল্যাট বা রুমের ছবি তুলে লোকেশনসহ আপলোড করতে পারেন। ভাড়াটিয়ারা সরাসরি ছবি ও বিস্তারিত দেখে বুকিং আবেদন পাঠাতে পারবেন।',
                    'Landlords can upload flat or room photos with exact map locations. Tenants can inspect details and submit booking inquiries directly.'
                  )}
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    onClick={() => setActiveTab('post')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center space-x-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{bi('বাড়ি ভাড়ার বিজ্ঞাপন দিন', 'Post Rental Listing')}</span>
                  </button>
                  <a
                    href="#browse-list"
                    className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm backdrop-blur-xs transition-all flex items-center space-x-2"
                  >
                    <Home className="w-4 h-4 text-emerald-400" />
                    <span>{bi('উপলব্ধ বাসাগুলো দেখুন', 'Browse Available Homes')}</span>
                  </a>
                </div>
              </div>

              {/* Decorative background circle */}
              <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
            </div>

            {/* Filter and Search Bar */}
            <FilterBar
              filters={filters}
              setFilters={setFilters}
              totalResults={filteredListings.length}
              wishlistCount={wishlistIds.length}
            />

            {/* View Switcher: List Grid vs Clustered Map */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-600">
                <span className="font-bold text-slate-900">
                  {formatNumber(filteredListings.length)} {bi('টি বাসা', filteredListings.length === 1 ? 'Listing' : 'Listings')}
                </span>
                <span className="text-slate-300">•</span>
                <span>
                  {bi(
                    `${formatNumber(browseClusterCount)} টি এলাকা ক্লাস্টারে সাজানো`,
                    `Grouped into ${formatNumber(browseClusterCount)} area clusters`
                  )}
                </span>
              </div>

              <div className="inline-flex items-center p-1 rounded-2xl bg-white border border-slate-200 shadow-2xs self-start sm:self-auto">
                <button
                  type="button"
                  id="btn-browse-grid-view"
                  onClick={() => setBrowseViewMode('grid')}
                  className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    browseViewMode === 'grid'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{bi('তালিকা ভিউ', 'List View')}</span>
                </button>
                <button
                  type="button"
                  id="btn-browse-map-view"
                  onClick={() => setBrowseViewMode('map')}
                  className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    browseViewMode === 'map'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <MapPinned className="w-3.5 h-3.5" />
                  <span>{bi('ক্লাস্টার ম্যাপ ভিউ', 'Cluster Map')}</span>
                </button>
              </div>
            </div>

            {/* House Listings Grid or Clustered Map */}
            <div id="browse-list">
              {browseViewMode === 'map' ? (
                <BrowseListingsMap
                  listings={filteredListings}
                  onSelectListing={(l) => handleSelectListing(l)}
                  onOpenInquiry={(l) => setInquiryListing(l)}
                  activeArea={filters.area}
                  onAreaQuickSelect={(area) =>
                    setFilters((prev) => ({ ...prev, area }))
                  }
                />
              ) : filteredListings.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center my-6">
                  <Home className="w-14 h-14 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-slate-800">{bi('কোন বাসা পাওয়া যায়নি', 'No matching homes found')}</h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                    {bi(
                      'আপনার নির্বাচিত ফিল্টারের সাথে মিলে এমন কোনো বাড়ি পাওয়া যায়নি। অন্য এলাকা বা ফিল্টার রিসেট করে চেষ্টা করুন।',
                      'No properties match your active filters. Try another area or reset your filters.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredListings.map((listing) => (
                    <HouseCard
                      key={listing.id}
                      listing={listing}
                      onSelect={(l) => handleSelectListing(l)}
                      onOpenInquiry={(l) => setInquiryListing(l)}
                      isWishlisted={wishlistIds.includes(listing.id)}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* VIEW 2: Landlord Post Listing Form */}
        {activeTab === 'post' && (
          <PostListingForm
            userEmail={currentUser?.email || undefined}
            userName={userProfile?.displayName || currentUser?.displayName || undefined}
            userPhone={userProfile?.phone || undefined}
            currentUserId={currentUser?.uid || undefined}
            onSubmitSuccess={handleAddNewListing}
            onCancel={() => setActiveTab('browse')}
          />
        )}

        {/* VIEW 3: My Listings (বাড়িওয়ালার নিজস্ব বিজ্ঞাপন) */}
        {activeTab === 'my-listings' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            
            {/* User Profile Quick Banner */}
            {currentUser && (
              <div className="mb-6 bg-gradient-to-r from-emerald-800 to-slate-900 text-white p-5 rounded-3xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center space-x-3.5 text-left w-full sm:w-auto">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || ''}
                      className="w-12 h-12 rounded-2xl ring-2 ring-emerald-400/50 object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-emerald-700 flex items-center justify-center font-bold text-white text-lg">
                      {currentUser.displayName?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-base text-white flex items-center space-x-2">
                      <span>{userProfile?.displayName || currentUser.displayName}</span>
                      <span className="text-[11px] bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-400/30 font-medium">
                        {userProfile?.role === 'landlord'
                          ? bi('বাড়িওয়ালা', 'Landlord')
                          : userProfile?.role === 'tenant'
                            ? bi('ভাড়াটিয়া', 'Tenant')
                            : bi('বাড়িওয়ালা ও ভাড়াটিয়া', 'Landlord & Tenant')}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {userProfile?.phone ? `${bi('মোবাইল', 'Mobile')}: ${userProfile.phone}` : currentUser.email}
                      {userProfile?.preferredCity && ` • ${userProfile.preferredCity}`}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsProfileModalOpen(true)}
                  className="w-full sm:w-auto px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors border border-white/15 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>{bi('প্রোফাইল কন্ট্রোল ও সেটিংস', 'Profile & Settings')}</span>
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{bi('আমার প্রকাশিত বিজ্ঞাপনসমূহ', 'My Published Listings')}</h1>
                <p className="text-sm text-slate-500">{bi('আপনার দ্বারা পোস্ট করা বাসা বাড়ি ভাড়ার তালিকা', 'House and flat rentals posted by you')}</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setActiveTab('analytics')}
                  className="px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-bold shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <BarChart2 className="w-4 h-4 text-emerald-600" />
                  <span>{bi('ভিউ অ্যানালিটিক্স দেখুন', 'View Analytics')}</span>
                </button>
                <button
                  onClick={() => setActiveTab('post')}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs flex items-center space-x-1.5 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{bi('নতুন বাসা যুক্ত করুন', 'Add New Listing')}</span>
                </button>
              </div>
            </div>

            {myListings.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <Home className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">{bi('এখনো কোনো বিজ্ঞাপন দেননি', 'No listings posted yet')}</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto mb-4">
                  {bi(
                    'আপনার বাড়ি বা ফ্ল্যাট ভাড়া দিতে এখনই ছবি তুলে সম্পূর্ণ তথ্য দিয়ে বিজ্ঞাপন প্রকাশ করুন।',
                    'Upload photos and details of your home or flat to publish a listing now.'
                  )}
                </p>
                <button
                  onClick={() => setActiveTab('post')}
                  className="px-5 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  {bi('বিজ্ঞাপন দিন', 'Post Listing')}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {myListings.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4"
                  >
                    <div className="flex items-center space-x-4 w-full sm:w-auto">
                      <img
                        src={item.images?.[0] || FALLBACK_HOUSE_IMAGE}
                        alt={item.title}
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover shrink-0 border border-slate-100"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                            {translatePropertyType(item.propertyType)}
                          </span>
                          <span className="text-xs text-slate-400">
                            {bi('পোস্ট:', 'Posted:')} {item.createdAt}
                          </span>
                          {item.viewCount !== undefined && (
                            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center space-x-1">
                              <Eye className="w-3 h-3 text-emerald-600" />
                              <span>{formatNumber(item.viewCount)} {bi('ভিউ', 'views')}</span>
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-sm sm:text-base text-slate-900 truncate mt-1">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center mt-1">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 mr-1 shrink-0" />
                          <span className="truncate">{item.fullAddress}</span>
                        </p>
                        <p className="text-xs font-bold text-emerald-700 mt-1">
                          {formatCurrency(Number(item.rentAmount) || 0)} {bi('/মাস', '/mo')} • {formatNumber(item.bedrooms)} {bi('বেড', 'Beds')} • {formatNumber(item.sizeSqFt)} {bi('স্কয়ারফিট', 'sq ft')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                      <button
                        onClick={() => setSelectedListing(item)}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        {bi('প্রিভিউ', 'Preview')}
                      </button>
                      <button
                        id={`btn-delete-${item.id}`}
                        onClick={() => setListingToDelete(item.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-100 cursor-pointer"
                        title={bi('বিজ্ঞাপন মুছুন', 'Delete listing')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: Inquiries View */}
        {activeTab === 'inquiries' && (
          <InquiriesView
            inquiries={inquiries}
            payments={payments}
            onUpdateStatus={handleUpdateInquiryStatus}
            onUpdatePaymentStatus={handleUpdatePaymentStatus}
            currentUserEmail={currentUser?.email}
            isAdmin={isAdmin}
            onOpenChat={(inq) => setActiveChatInquiry(inq)}
            onOpenPayment={(inq) => {
              const targetListing =
                listings.find((l) => l.id === inq.listingId) || listings[0];
              if (targetListing) {
                setPaymentTarget({ listing: targetListing, inquiry: inq });
              }
            }}
            landlordName={userProfile?.displayName || currentUser?.displayName || currentUser?.email || undefined}
            onPdfGenerated={(fileName) => {
              showToast(bi(`আবেদনপত্রের PDF সারসংক্ষেপ (${fileName}) ডাউনলোড হয়েছে!`, `Inquiry PDF summary (${fileName}) downloaded!`));
            }}
            onSaveToContacts={(inq) => {
              setContactToSave({
                name: inq.tenantName,
                phone: inq.tenantPhone,
                email: inq.tenantEmail,
                notes: bi(`ভাড়াটিয়া আবেদনকারী - বাসা: ${inq.listingTitle}`, `Tenant applicant - Home: ${inq.listingTitle}`),
                organization: bi('বাসা বাড়ি ভাড়া', 'House Rental BD')
              });
              setIsContactsModalOpen(true);
            }}
          />
        )}

        {/* VIEW 5: Landlord Analytics View */}
        {activeTab === 'analytics' && (
          <LandlordAnalyticsView
            myListings={myListings}
            inquiries={inquiries}
            onSelectListing={(l) => handleSelectListing(l)}
            onNavigateToPost={() => setActiveTab('post')}
          />
        )}

        {/* VIEW 6: Admin Control Panel */}
        {activeTab === 'admin' && (
          <AdminPanelView
            currentUser={currentUser}
            isAdmin={isAdmin}
            listings={listings}
            inquiries={inquiries}
            payments={payments}
            usersDirectory={usersDirectory}
            delegatedAdmins={delegatedAdmins}
            onOpenSignInModal={() => setIsGoogleLoginModalOpen(true)}
            onBackToBrowse={() => setActiveTab('browse')}
            onSelectListing={(l) => handleSelectListing(l)}
            onModerateListing={handleAdminModerateListing}
            onDeleteListing={handleAdminDeleteListing}
            onUpdateInquiryStatus={handleUpdateInquiryStatus}
            onDeleteInquiry={handleAdminDeleteInquiry}
            onUpdatePaymentStatus={handleUpdatePaymentStatus}
            onOpenChat={(inq) => setActiveChatInquiry(inq)}
            onAddAdminRole={handleAddAdminRole}
            onRemoveAdminRole={handleRemoveAdminRole}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 px-4 sm:px-6 lg:px-8 text-center text-slate-500 text-xs mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2 font-semibold text-slate-800">
            <Home className="w-4 h-4 text-emerald-600" />
            <span>{bi('বাসা বাড়ি ভাড়া ম্যানেজমেন্ট প্ল্যাটফর্ম', 'House Rental BD Management Platform')}</span>
          </div>
          <p>
            © {new Date().getFullYear()}{' '}
            {bi(
              'সকল স্বত্ব সংরক্ষিত। বাড়িওয়ালা ও ভাড়াটিয়াদের জন্য সরাসরি সংযোগ মাধ্যম।',
              'All rights reserved. Direct connection platform for landlords & tenants.'
            )}
          </p>
          <div className="flex items-center space-x-4 text-slate-400">
            <span>{bi('ক্যামেরা ছবি আপলোড', 'Camera Photo Upload')}</span>
            <span>•</span>
            <span>{bi('Google Maps লোকেশন', 'Google Maps Location')}</span>
            <span>•</span>
            <span>{bi('Gmail নোটিফিকেশন', 'Gmail Notifications')}</span>
          </div>
        </div>
      </footer>

      {/* Delete Confirmation Modal */}
      {listingToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              {bi('বিজ্ঞাপন মুছে ফেলতে চান?', 'Delete this listing?')}
            </h3>
            <p className="text-xs text-slate-500 mb-5 leading-relaxed">
              {bi(
                'আপনি কি নিশ্চিত যে এই বাসা ভাড়ার বিজ্ঞাপনটি তালিকা থেকে স্থায়ীভাবে মুছে ফেলতে চান? এটি আর পুনরায় ফিরে পাওয়া যাবে না।',
                'Are you sure you want to permanently remove this rental listing? This action cannot be undone.'
              )}
            </p>
            <div className="flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setListingToDelete(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                {bi('বাতিল', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={confirmDeleteListing}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs cursor-pointer"
              >
                {bi('হ্যাঁ, মুছে ফেলুন', 'Yes, Delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* House Detail Modal */}
      {selectedListing && (
        <HouseDetailModal
          listing={selectedListing}
          onClose={() => setSelectedListing(null)}
          onOpenInquiry={(l) => {
            setSelectedListing(null);
            setInquiryListing(l);
          }}
          onOpenPayment={(l) => {
            setSelectedListing(null);
            const matchingInquiry = currentUser?.email
              ? inquiries.find(
                  (inq) =>
                    inq.listingId === l.id &&
                    inq.tenantEmail?.toLowerCase() === currentUser.email?.toLowerCase()
                )
              : undefined;
            setPaymentTarget({ listing: l, inquiry: matchingInquiry });
          }}
          onSaveLandlordToContacts={(contact) => {
            setContactToSave(contact);
            setIsContactsModalOpen(true);
          }}
          onShareFeedback={(msg) => showToast(msg)}
          isWishlisted={wishlistIds.includes(selectedListing.id)}
          onToggleWishlist={handleToggleWishlist}
        />
      )}

      {/* Rental Inquiry Modal */}
      {inquiryListing && (
        <InquiryModal
          listing={inquiryListing}
          currentUser={currentUser}
          userPhone={userProfile?.phone}
          onClose={() => setInquiryListing(null)}
          onSubmitSuccess={handleNewInquiry}
        />
      )}

      {/* Booking & Rent Payment Modal */}
      {paymentTarget && (
        <PaymentModal
          listing={paymentTarget.listing}
          inquiry={paymentTarget.inquiry}
          currentUser={currentUser}
          userPhone={userProfile?.phone}
          onClose={() => setPaymentTarget(null)}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}

      {/* User Profile & Account Control Modal */}
      {isProfileModalOpen && (
        <ProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          currentUser={currentUser}
          profile={userProfile}
          onSaveProfile={handleSaveProfile}
          userListingsCount={myListings.length}
          userInquiriesCount={inquiries.length}
          totalViewsCount={myListings.reduce((sum, item) => sum + (item.viewCount || 0), 0)}
          onNavigateToMyListings={() => setActiveTab('my-listings')}
          onNavigateToInquiries={() => setActiveTab('inquiries')}
          onNavigateToAnalytics={() => setActiveTab('analytics')}
          onOpenMultiAccount={() => setIsMultiAccountModalOpen(true)}
          onOpenContacts={() => {
            setContactToSave(null);
            setIsContactsModalOpen(true);
          }}
          onOpenApkGuide={() => setIsApkGuideModalOpen(true)}
        />
      )}

      {/* Multi-Account Google Login & Switcher Modal */}
      <MultiAccountModal
        isOpen={isMultiAccountModalOpen}
        currentUser={currentUser}
        userProfile={userProfile}
        onClose={() => setIsMultiAccountModalOpen(false)}
        onAccountSwitched={() => {
          showToast(bi('গুগল অ্যাকাউন্ট সফলভাবে পরিবর্তন করা হয়েছে!', 'Google account switched successfully!'));
        }}
      />

      {/* Google Contacts (People API) Modal */}
      <GoogleContactsModal
        isOpen={isContactsModalOpen}
        onClose={() => {
          setIsContactsModalOpen(false);
          setContactToSave(null);
        }}
        currentUser={currentUser}
        initialAddContact={contactToSave}
      />

      {/* GitHub Android APK Release Guide Modal */}
      <ApkReleaseGuideModal
        isOpen={isApkGuideModalOpen}
        onClose={() => setIsApkGuideModalOpen(false)}
      />

      {/* Universal Google Login Modal */}
      <GoogleLoginModal
        isOpen={isGoogleLoginModalOpen}
        onClose={() => setIsGoogleLoginModalOpen(false)}
        onLoginSuccess={(email) =>
          showToast(
            email
              ? bi(`${email} দিয়ে সফলভাবে লগইন হয়েছে!`, `Signed in as ${email}!`)
              : bi('সফলভাবে গুগল একাউন্টে লগইন হয়েছে!', 'Signed in with Google successfully!')
          )
        }
      />

      {/* Real-Time Inquiry Chat Modal */}
      <InquiryChatModal
        inquiry={activeChatInquiry}
        currentUser={currentUser}
        userProfile={userProfile}
        listingLandlordName={
          listings.find((l) => l.id === activeChatInquiry?.listingId)?.landlordName
        }
        listingLandlordEmail={
          listings.find((l) => l.id === activeChatInquiry?.listingId)?.landlordEmail
        }
        onClose={() => setActiveChatInquiry(null)}
        onOpenSignInModal={() => setIsGoogleLoginModalOpen(true)}
        onMessageSent={handleChatMessageSent}
      />

      {/* Mobile-Only Bottom Navigation Bar */}
      <BottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        inquiriesCount={inquiries.length}
        myListingsCount={myListings.length}
        currentUser={currentUser}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenContacts={() => {
          setContactToSave(null);
          setIsContactsModalOpen(true);
        }}
      />

      {/* PWA Offline Connectivity Indicator */}
      <OfflineIndicator />

    </div>
  );
}

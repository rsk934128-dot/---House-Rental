export interface HouseRentalListing {
  id: string;
  title: string;
  propertyType: 'family' | 'bachelor' | 'sublet' | 'office' | 'hostel';
  rentAmount: number; // in BDT (টাকা)
  serviceCharge?: number;
  advanceDeposit?: number;
  availableFrom: string; // e.g., '১লা নভেম্বর ২০২৪' or date string
  bedrooms: number;
  bathrooms: number;
  balconies: number;
  floor: string; // e.g. "৪র্থ তলা (4th floor)"
  totalFloors?: string;
  sizeSqFt: number; // square feet
  
  // Location
  city: string; // ঢাকা, চট্টগ্রাম, ইত্যাদি
  area: string; // যেমন: মিরপুর-১০, ধানমন্ডি, উত্তরা, গুলশান
  fullAddress: string;
  latitude?: number;
  longitude?: number;
  landmark?: string;

  // Features / Amenities
  gasFacility: 'cylinder' | 'line' | 'none';
  lift: boolean;
  generator: boolean;
  parking: 'bike' | 'car' | 'both' | 'none';
  cctv: boolean;
  wifi: boolean;
  securityGuard: boolean;

  // Photos
  images: string[];

  // Landlord / Contact Info
  landlordName: string;
  landlordPhone: string;
  landlordEmail: string;
  contactTime?: string;
  description: string;

  // Timestamps & Meta
  createdAt: string;
  isAvailable: boolean;
  verified?: boolean;
  landlordUid?: string;

  // Analytics
  viewCount?: number;
  viewHistory?: {
    date: string; // YYYY-MM-DD
    count: number;
  }[];
  isFeatured?: boolean;
}

export interface RentalInquiry {
  id: string;
  listingId: string;
  listingTitle: string;
  tenantName: string;
  tenantPhone: string;
  tenantEmail: string;
  familyMembers?: number;
  profession?: string;
  proposedMoveInDate: string;
  message: string;
  status: 'pending' | 'contacted' | 'booked' | 'rejected';
  createdAt: string;
  sentViaGmail?: boolean;
  tenantUid?: string;
  landlordUid?: string;
  landlordName?: string;
  landlordEmail?: string;
}

export interface ChatMessage {
  id: string;
  inquiryId: string;
  senderUid?: string;
  senderName: string;
  senderRole: 'landlord' | 'tenant';
  senderEmail?: string;
  text: string;
  createdAt: string;
}

export interface FilterState {
  searchQuery: string;
  area: string;
  propertyType: string;
  minRent: number;
  maxRent: number;
  bedrooms: string;
  gasFacility: string;
  hasLift: boolean;
  hasParking: boolean;
  sortBy: 'latest' | 'rent_low_to_high' | 'rent_high_to_low' | 'featured';
  featuredOnly?: boolean;
  wishlistOnly?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: 'landlord' | 'tenant' | 'both';
  nidNumber?: string;
  whatsappNumber?: string;
  address?: string;
  preferredCity?: string;
  occupation?: string;
  bio?: string;
  notificationEmail?: boolean;
  dailyEmailSummary?: boolean; // Toggle daily email summaries of new inquiries for listings
  verifiedIdentity?: boolean;
  wishlistIds?: string[];
  joinedAt: string;
}

export interface SavedGoogleAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role?: 'landlord' | 'tenant' | 'both';
  phone?: string;
  lastLoginAt: string;
}

export interface GoogleContactItem {
  resourceName: string;
  etag?: string;
  name: string;
  givenName?: string;
  familyName?: string;
  email?: string;
  phone?: string;
  photoUrl?: string;
  notes?: string;
  organization?: string;
  jobTitle?: string;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  displayName: string;
  addedBy?: string;
  addedAt: string;
}

export type PaymentMethod = 'bKash' | 'Nagad' | 'Rocket' | 'Card';
export type PaymentType = 'advance_booking' | 'monthly_rent';
export type PaymentStatus = 'pending' | 'verified' | 'rejected';

export interface BookingPayment {
  id: string;
  listingId: string;
  listingTitle: string;
  inquiryId?: string;
  payerUid?: string;
  payerName: string;
  payerPhone: string;
  payerEmail: string;
  landlordEmail: string;
  method: PaymentMethod;
  paymentType: PaymentType;
  amount: number;
  trxId: string;
  senderAccount?: string;
  notes?: string;
  status: PaymentStatus;
  createdAt: string;
  verifiedAt?: string;
  gatewayMode?: 'manual_trx' | 'auto_gateway';
  gatewayProvider?: 'sslcommerz' | 'bkash' | 'manual';
  gatewayTranId?: string;
  gatewayVerified?: boolean;
}

export type AppNotificationType =
  | 'inquiry'
  | 'booking_status'
  | 'payment'
  | 'chat'
  | 'system';

export interface AppNotification {
  id: string;
  recipientEmail?: string;
  recipientUid?: string;
  audience: 'user' | 'admin' | 'all';
  type: AppNotificationType;
  title: string;
  message: string;
  listingId?: string;
  inquiryId?: string;
  paymentId?: string;
  read: boolean;
  createdAt: string;
}


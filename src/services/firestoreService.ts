import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  increment,
  onSnapshot,
  query,
  orderBy,
  where
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  HouseRentalListing,
  RentalInquiry,
  UserProfile,
  ChatMessage,
  AdminRoleRecord,
  BookingPayment,
  PaymentStatus,
  AppNotification
} from '../types';
import { INITIAL_HOUSES } from '../data/mockListings';

const LISTINGS_COLLECTION = 'listings';
const INQUIRIES_COLLECTION = 'inquiries';
const USERS_COLLECTION = 'users';
const ADMINS_COLLECTION = 'admins';
const PAYMENTS_COLLECTION = 'payments';
const NOTIFICATIONS_COLLECTION = 'notifications';
const MESSAGES_SUBCOLLECTION = 'messages';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as Partial<T>;
}

/**
 * Fetch all listings from Firestore. If Firestore is empty, seed with initial mock listings.
 */
export async function getListingsFromFirestore(): Promise<HouseRentalListing[]> {
  try {
    const querySnapshot = await getDocs(collection(db, LISTINGS_COLLECTION));
    if (querySnapshot.empty) {
      // Seed initial listings so users immediately see demo data
      for (const house of INITIAL_HOUSES) {
        await setDoc(doc(db, LISTINGS_COLLECTION, house.id), house);
      }
      return INITIAL_HOUSES;
    }
    const listings: HouseRentalListing[] = [];
    querySnapshot.forEach(docSnap => {
      listings.push(docSnap.data() as HouseRentalListing);
    });
    // Sort latest first
    return listings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, LISTINGS_COLLECTION);
    return INITIAL_HOUSES;
  }
}

/**
 * Subscribe to realtime listings updates from Firestore
 */
export function subscribeToListings(callback: (listings: HouseRentalListing[]) => void) {
  const listingsCol = collection(db, LISTINGS_COLLECTION);
  return onSnapshot(
    listingsCol,
    (snapshot) => {
      if (snapshot.empty) {
        callback(INITIAL_HOUSES);
        return;
      }
      const items: HouseRentalListing[] = [];
      snapshot.forEach(docSnap => {
        items.push(docSnap.data() as HouseRentalListing);
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, LISTINGS_COLLECTION);
    }
  );
}

/**
 * Save new or updated rental listing to Firestore
 */
export async function saveListingToFirestore(listing: HouseRentalListing): Promise<void> {
  const docRef = doc(db, LISTINGS_COLLECTION, listing.id);
  try {
    await setDoc(docRef, listing);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${LISTINGS_COLLECTION}/${listing.id}`);
  }
}

/**
 * Increment the view count for a specific listing
 */
export async function incrementListingViewCount(listingId: string): Promise<void> {
  const docRef = doc(db, LISTINGS_COLLECTION, listingId);
  try {
    await updateDoc(docRef, {
      viewCount: increment(1)
    });
  } catch (error) {
    // Graceful fallback if document needs setDoc or offline
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const currentCount = snap.data().viewCount || 0;
        await updateDoc(docRef, { viewCount: currentCount + 1 });
      }
    } catch (e) {
      console.warn(`Could not increment view count for ${listingId}:`, e);
    }
  }
}

/**
 * Delete a listing from Firestore
 */
export async function deleteListingFromFirestore(listingId: string): Promise<void> {
  const docRef = doc(db, LISTINGS_COLLECTION, listingId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${LISTINGS_COLLECTION}/${listingId}`);
  }
}

/**
 * Subscribe to realtime rental inquiries
 */
export function subscribeToInquiries(callback: (inquiries: RentalInquiry[]) => void) {
  const inquiriesCol = collection(db, INQUIRIES_COLLECTION);
  return onSnapshot(
    inquiriesCol,
    (snapshot) => {
      const items: RentalInquiry[] = [];
      snapshot.forEach(docSnap => {
        items.push(docSnap.data() as RentalInquiry);
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, INQUIRIES_COLLECTION);
    }
  );
}

/**
 * Save a new tenant inquiry to Firestore
 */
export async function saveInquiryToFirestore(inquiry: RentalInquiry): Promise<void> {
  const docRef = doc(db, INQUIRIES_COLLECTION, inquiry.id);
  try {
    await setDoc(docRef, stripUndefined(inquiry as unknown as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${INQUIRIES_COLLECTION}/${inquiry.id}`);
  }
}

/**
 * Ensure parent inquiry document exists in Firestore before subcollection chat writes
 */
export async function ensureInquiryInFirestore(inquiry: RentalInquiry): Promise<void> {
  const docRef = doc(db, INQUIRIES_COLLECTION, inquiry.id);
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await setDoc(docRef, stripUndefined(inquiry as unknown as Record<string, unknown>));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${INQUIRIES_COLLECTION}/${inquiry.id}`);
  }
}

/**
 * Subscribe to real-time chat messages for a specific inquiry
 */
export function subscribeToInquiryMessages(
  inquiryId: string,
  callback: (messages: ChatMessage[]) => void,
  onError?: (error: unknown) => void
) {
  const messagesPath = `${INQUIRIES_COLLECTION}/${inquiryId}/${MESSAGES_SUBCOLLECTION}`;
  const messagesQuery = query(
    collection(db, INQUIRIES_COLLECTION, inquiryId, MESSAGES_SUBCOLLECTION),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(
    messagesQuery,
    (snapshot) => {
      const items: ChatMessage[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as ChatMessage);
      });
      items.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      callback(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, messagesPath);
      } catch (wrappedErr) {
        if (onError) onError(wrappedErr);
      }
    }
  );
}

/**
 * Send a chat message for an inquiry and persist to Firestore
 */
export async function sendInquiryChatMessage(
  inquiry: RentalInquiry,
  message: ChatMessage
): Promise<void> {
  await ensureInquiryInFirestore(inquiry);
  const messagePath = `${INQUIRIES_COLLECTION}/${inquiry.id}/${MESSAGES_SUBCOLLECTION}/${message.id}`;
  const msgRef = doc(db, INQUIRIES_COLLECTION, inquiry.id, MESSAGES_SUBCOLLECTION, message.id);
  const payload = stripUndefined({
    ...message,
    senderName: message.senderName.trim().slice(0, 100),
    text: message.text.trim().slice(0, 2000)
  } as unknown as Record<string, unknown>);

  try {
    await setDoc(msgRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, messagePath);
  }
}

/**
 * Update inquiry status in Firestore
 */
export async function updateInquiryStatusInFirestore(
  inquiryId: string,
  status: RentalInquiry['status']
): Promise<void> {
  const docRef = doc(db, INQUIRIES_COLLECTION, inquiryId);
  try {
    await updateDoc(docRef, { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${INQUIRIES_COLLECTION}/${inquiryId}`);
  }
}

/**
 * Fetch a user profile by UID
 */
export async function getUserProfileFromFirestore(uid: string): Promise<UserProfile | null> {
  const docRef = doc(db, USERS_COLLECTION, uid);
  try {
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${USERS_COLLECTION}/${uid}`);
    return null;
  }
}

/**
 * Save or update a user profile
 */
export async function saveUserProfileToFirestore(profile: UserProfile): Promise<void> {
  const docRef = doc(db, USERS_COLLECTION, profile.uid);
  try {
    await setDoc(docRef, profile, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${USERS_COLLECTION}/${profile.uid}`);
  }
}

/**
 * Subscribe to realtime updates for a user's profile
 */
export function subscribeToUserProfile(uid: string, callback: (profile: UserProfile | null) => void) {
  const docRef = doc(db, USERS_COLLECTION, uid);
  return onSnapshot(
    docRef,
    (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data() as UserProfile);
      } else {
        callback(null);
      }
    },
    (error) => {
      console.warn(`UserProfile subscription note for ${uid}:`, error.message);
    }
  );
}

/**
 * Admin: Update listing moderation fields (verified, isFeatured, isAvailable)
 */
export async function updateListingModerationInFirestore(
  listingId: string,
  patch: Partial<Pick<HouseRentalListing, 'verified' | 'isFeatured' | 'isAvailable'>>
): Promise<void> {
  const docRef = doc(db, LISTINGS_COLLECTION, listingId);
  try {
    await updateDoc(docRef, stripUndefined(patch as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${LISTINGS_COLLECTION}/${listingId}`);
  }
}

/**
 * Admin: Delete an inquiry from Firestore
 */
export async function deleteInquiryFromFirestore(inquiryId: string): Promise<void> {
  const docRef = doc(db, INQUIRIES_COLLECTION, inquiryId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${INQUIRIES_COLLECTION}/${inquiryId}`);
  }
}

/**
 * Admin: Subscribe to all registered users
 */
export function subscribeToAllUsers(
  callback: (users: UserProfile[]) => void,
  onError?: (error: unknown) => void
) {
  const usersCol = collection(db, USERS_COLLECTION);
  return onSnapshot(
    usersCol,
    (snapshot) => {
      const items: UserProfile[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as UserProfile);
      });
      items.sort((a, b) => (b.joinedAt || '').localeCompare(a.joinedAt || ''));
      callback(items);
    },
    (error) => {
      console.warn('Users directory subscription note:', error.message);
      if (onError) onError(error);
    }
  );
}

/**
 * Admin: Subscribe to delegated admin roles collection
 */
export function subscribeToAdmins(callback: (admins: AdminRoleRecord[]) => void) {
  const adminsCol = collection(db, ADMINS_COLLECTION);
  return onSnapshot(
    adminsCol,
    (snapshot) => {
      const items: AdminRoleRecord[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as AdminRoleRecord);
      });
      items.sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''));
      callback(items);
    },
    (error) => {
      console.warn('Admins subscription note:', error.message);
    }
  );
}

/**
 * Admin: Grant delegated admin role to a user UID
 */
export async function addAdminRoleInFirestore(record: AdminRoleRecord): Promise<void> {
  const docRef = doc(db, ADMINS_COLLECTION, record.uid);
  const payload = stripUndefined({
    uid: record.uid.trim(),
    email: record.email.trim().slice(0, 120),
    displayName: record.displayName.trim().slice(0, 100),
    addedBy: record.addedBy?.trim().slice(0, 120),
    addedAt: record.addedAt,
  } as Record<string, unknown>);
  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ADMINS_COLLECTION}/${record.uid}`);
  }
}

/**
 * Admin: Revoke delegated admin role for a user UID
 */
export async function removeAdminRoleInFirestore(adminUid: string): Promise<void> {
  const docRef = doc(db, ADMINS_COLLECTION, adminUid);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ADMINS_COLLECTION}/${adminUid}`);
  }
}

/**
 * Sync user's saved wishlist IDs to their Firestore user profile
 */
export async function saveWishlistToFirestore(uid: string, wishlistIds: string[]): Promise<void> {
  const docRef = doc(db, USERS_COLLECTION, uid);
  try {
    await setDoc(docRef, { uid, wishlistIds: wishlistIds.slice(0, 100) }, { merge: true });
  } catch (error) {
    console.warn(`Wishlist Firestore sync note for ${uid}:`, error);
  }
}

/**
 * Save a new booking deposit or rent payment to Firestore
 */
export async function savePaymentToFirestore(payment: BookingPayment): Promise<void> {
  const docRef = doc(db, PAYMENTS_COLLECTION, payment.id);
  const payload = stripUndefined({
    id: payment.id,
    listingId: payment.listingId,
    listingTitle: payment.listingTitle.slice(0, 200),
    inquiryId: payment.inquiryId,
    payerUid: payment.payerUid,
    payerName: payment.payerName.slice(0, 100),
    payerPhone: payment.payerPhone.slice(0, 30),
    payerEmail: payment.payerEmail.slice(0, 120),
    landlordEmail: payment.landlordEmail.slice(0, 120),
    method: payment.method,
    paymentType: payment.paymentType,
    amount: Math.round(payment.amount),
    trxId: payment.trxId.slice(0, 60),
    senderAccount: payment.senderAccount?.slice(0, 40),
    notes: payment.notes?.slice(0, 500),
    status: 'pending' as PaymentStatus,
    createdAt: payment.createdAt,
    verifiedAt: undefined
  } as Record<string, unknown>);
  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${PAYMENTS_COLLECTION}/${payment.id}`);
  }
}

/**
 * Admin or Landlord: Update payment verification status in Firestore
 */
export async function updatePaymentStatusInFirestore(
  paymentId: string,
  status: PaymentStatus
): Promise<void> {
  const docRef = doc(db, PAYMENTS_COLLECTION, paymentId);
  const patch: Record<string, unknown> = {
    status,
    verifiedAt: status === 'verified' ? new Date().toISOString() : null
  };
  try {
    await updateDoc(docRef, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PAYMENTS_COLLECTION}/${paymentId}`);
  }
}

/**
 * Subscribe to real-time payments scoped safely by admin status or user email
 */
export function subscribeToPayments(
  options: { isAdmin: boolean; userEmail?: string | null },
  callback: (payments: BookingPayment[]) => void
) {
  if (!options.isAdmin && !options.userEmail) {
    return () => {};
  }

  const mergeAndEmit = (mapRef: Map<string, BookingPayment>) => {
    const items = Array.from(mapRef.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    callback(items);
  };

  if (options.isAdmin) {
    const paymentsCol = collection(db, PAYMENTS_COLLECTION);
    return onSnapshot(
      paymentsCol,
      (snapshot) => {
        const items: BookingPayment[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as BookingPayment);
        });
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        callback(items);
      },
      (error) => {
        console.warn('Admin payments subscription note:', error.message);
      }
    );
  }

  const combinedMap = new Map<string, BookingPayment>();
  const email = options.userEmail!.trim();

  const payerQuery = query(
    collection(db, PAYMENTS_COLLECTION),
    where('payerEmail', '==', email)
  );
  const landlordQuery = query(
    collection(db, PAYMENTS_COLLECTION),
    where('landlordEmail', '==', email)
  );

  const unsubPayer = onSnapshot(
    payerQuery,
    (snapshot) => {
      snapshot.forEach((docSnap) => {
        combinedMap.set(docSnap.id, docSnap.data() as BookingPayment);
      });
      mergeAndEmit(combinedMap);
    },
    (error) => {
      console.warn('Payer payments subscription note:', error.message);
    }
  );

  const unsubLandlord = onSnapshot(
    landlordQuery,
    (snapshot) => {
      snapshot.forEach((docSnap) => {
        combinedMap.set(docSnap.id, docSnap.data() as BookingPayment);
      });
      mergeAndEmit(combinedMap);
    },
    (error) => {
      console.warn('Landlord payments subscription note:', error.message);
    }
  );

  return () => {
    unsubPayer();
    unsubLandlord();
  };
}

/**
 * Create a real-time in-app notification in Firestore
 */
export async function createNotificationInFirestore(
  notification: AppNotification
): Promise<void> {
  const docRef = doc(db, NOTIFICATIONS_COLLECTION, notification.id);
  const payload = stripUndefined({
    ...notification,
    read: false,
    title: notification.title.trim().slice(0, 160),
    message: notification.message.trim().slice(0, 600)
  } as unknown as Record<string, unknown>);
  try {
    await setDoc(docRef, payload);
  } catch (error) {
    console.warn(`Notification Firestore write note for ${notification.id}:`, error);
  }
}

/**
 * Mark a single notification as read in Firestore
 */
export async function markNotificationReadInFirestore(
  notificationId: string
): Promise<void> {
  const docRef = doc(db, NOTIFICATIONS_COLLECTION, notificationId);
  try {
    await updateDoc(docRef, { read: true });
  } catch (error) {
    console.warn(`Notification read update note for ${notificationId}:`, error);
  }
}

/**
 * Mark multiple notifications as read in Firestore
 */
export async function markAllNotificationsReadInFirestore(
  notificationIds: string[]
): Promise<void> {
  await Promise.all(
    notificationIds.map((id) => markNotificationReadInFirestore(id))
  );
}

/**
 * Subscribe to real-time notifications scoped by admin role or recipient email/broadcast
 */
export function subscribeToNotifications(
  options: { isAdmin: boolean; userEmail?: string | null; userUid?: string | null },
  callback: (notifications: AppNotification[]) => void
) {
  if (!options.isAdmin && !options.userEmail && !options.userUid) {
    return () => {};
  }

  if (options.isAdmin) {
    const colRef = collection(db, NOTIFICATIONS_COLLECTION);
    return onSnapshot(
      colRef,
      (snapshot) => {
        const items: AppNotification[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as AppNotification);
        });
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        callback(items);
      },
      (error) => {
        console.warn('Admin notifications subscription note:', error.message);
      }
    );
  }

  const merged = new Map<string, AppNotification>();
  const emit = () => {
    const list = Array.from(merged.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    callback(list);
  };

  const unsubs: (() => void)[] = [];

  if (options.userEmail) {
    const emailQuery = query(
      collection(db, NOTIFICATIONS_COLLECTION),
      where('recipientEmail', '==', options.userEmail.trim())
    );
    unsubs.push(
      onSnapshot(
        emailQuery,
        (snapshot) => {
          snapshot.forEach((docSnap) => {
            merged.set(docSnap.id, docSnap.data() as AppNotification);
          });
          emit();
        },
        (error) => {
          console.warn('Email notifications subscription note:', error.message);
        }
      )
    );
  }

  if (options.userUid) {
    const uidQuery = query(
      collection(db, NOTIFICATIONS_COLLECTION),
      where('recipientUid', '==', options.userUid)
    );
    unsubs.push(
      onSnapshot(
        uidQuery,
        (snapshot) => {
          snapshot.forEach((docSnap) => {
            merged.set(docSnap.id, docSnap.data() as AppNotification);
          });
          emit();
        },
        (error) => {
          console.warn('UID notifications subscription note:', error.message);
        }
      )
    );
  }

  const broadcastQuery = query(
    collection(db, NOTIFICATIONS_COLLECTION),
    where('audience', '==', 'all')
  );
  unsubs.push(
    onSnapshot(
      broadcastQuery,
      (snapshot) => {
        snapshot.forEach((docSnap) => {
          merged.set(docSnap.id, docSnap.data() as AppNotification);
        });
        emit();
      },
      (error) => {
        console.warn('Broadcast notifications subscription note:', error.message);
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

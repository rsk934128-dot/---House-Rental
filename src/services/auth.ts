import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { auth } from './firebase';
import { SavedGoogleAccount } from '../types';
import { getStoredLanguage } from '../context/LanguageContext';

export { auth };

export const SCOPES = [
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/contacts.other.readonly',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/directory.readonly',
  'https://www.googleapis.com/auth/user.addresses.read',
  'https://www.googleapis.com/auth/user.birthday.read',
  'https://www.googleapis.com/auth/user.emails.read',
  'https://www.googleapis.com/auth/user.gender.read',
  'https://www.googleapis.com/auth/user.organization.read',
  'https://www.googleapis.com/auth/user.phonenumbers.read',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly'
];

// Universal Google provider with standard identity scopes (works for ANY Google / Gmail account)
function createGoogleProvider(options?: {
  includeWorkspaceScopes?: boolean;
  forceAccountSelect?: boolean;
  loginHint?: string;
}): GoogleAuthProvider {
  const googleProvider = new GoogleAuthProvider();
  if (options?.includeWorkspaceScopes) {
    SCOPES.forEach(scope => googleProvider.addScope(scope));
  }
  const params: Record<string, string> = {};
  if (options?.forceAccountSelect !== false) {
    params.prompt = 'select_account';
  }
  if (options?.loginHint) {
    params.login_hint = options.loginHint;
  }
  if (Object.keys(params).length > 0) {
    googleProvider.setCustomParameters(params);
  }
  return googleProvider;
}

let cachedAccessToken: string | null = null;

export const SAVED_ACCOUNTS_KEY = 'bd_house_rental_google_accounts_v1';

/**
 * Retrieve list of previously logged in Google accounts from local storage
 */
export const getSavedGoogleAccounts = (): SavedGoogleAccount[] => {
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (acc): acc is SavedGoogleAccount =>
        Boolean(acc && typeof acc === 'object' && typeof acc.uid === 'string' && typeof acc.email === 'string')
    );
  } catch (e) {
    console.warn('Failed to parse saved accounts:', e);
    return [];
  }
};

/**
 * Save or update an account in the local multi-account list
 */
export const saveGoogleAccountToHistory = (
  user: User,
  extra?: { role?: 'landlord' | 'tenant' | 'both'; phone?: string; displayName?: string }
): SavedGoogleAccount[] => {
  try {
    const existing = getSavedGoogleAccounts();
    const updated: SavedGoogleAccount = {
      uid: user.uid,
      email: user.email || '',
      displayName:
        extra?.displayName ||
        user.displayName ||
        user.email?.split('@')[0] ||
        (getStoredLanguage() === 'en' ? 'User' : 'ব্যবহারকারী'),
      photoURL: user.photoURL || undefined,
      role: extra?.role || 'both',
      phone: extra?.phone,
      lastLoginAt: new Date().toISOString()
    };

    // Filter out previous entry if present and put newest at top
    const filtered = existing.filter(acc => acc.uid !== user.uid && acc.email !== user.email);
    const result = [updated, ...filtered];
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(result));
    return result;
  } catch (e) {
    console.warn('Failed to save account to history:', e);
    return [];
  }
};

/**
 * Remove an account from saved accounts list
 */
export const removeSavedGoogleAccount = (uid: string): SavedGoogleAccount[] => {
  try {
    const existing = getSavedGoogleAccounts();
    const result = existing.filter(acc => acc.uid !== uid);
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(result));
    return result;
  } catch (e) {
    console.warn('Failed to remove account:', e);
    return [];
  }
};

// Initialize auth state listener & capture any pending redirect result
export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  // Handle redirect sign-in result (e.g. mobile browsers / popup-blocked fallback)
  getRedirectResult(auth)
    .then((result) => {
      if (result?.user) {
        const credential = GoogleAuthProvider.credentialFromResult(result);
        if (credential?.accessToken) {
          cachedAccessToken = credential.accessToken;
        }
        saveGoogleAccountToHistory(result.user);
      }
    })
    .catch((err) => {
      if (err?.code && err.code !== 'auth/no-auth-event') {
        console.warn('Redirect sign-in note:', err.code, err.message);
      }
    });

  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      saveGoogleAccountToHistory(user);
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export interface GoogleSignInOptions {
  forceAccountSelect?: boolean;
  includeWorkspaceScopes?: boolean;
  loginHint?: string;
}

/**
 * Universal Sign in with ANY Google Account.
 * Uses standard email/profile scopes by default so any Gmail/Workspace account can sign in freely.
 */
export const googleSignIn = async (
  optionsOrForceSelect: boolean | GoogleSignInOptions = true
): Promise<{ user: User; accessToken: string | null } | null> => {
  const options: GoogleSignInOptions =
    typeof optionsOrForceSelect === 'boolean'
      ? { forceAccountSelect: optionsOrForceSelect }
      : optionsOrForceSelect;

  const googleProvider = createGoogleProvider({
    forceAccountSelect: options.forceAccountSelect ?? true,
    includeWorkspaceScopes: options.includeWorkspaceScopes ?? false,
    loginHint: options.loginHint
  });

  try {
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = credential?.accessToken || null;

    if (result.user) {
      saveGoogleAccountToHistory(result.user);
    }

    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    const errorCode = error?.code || '';
    const errorMessage = error?.message || '';

    if (
      errorCode === 'auth/popup-closed-by-user' ||
      errorCode === 'auth/cancelled-popup-request' ||
      errorCode === 'auth/user-cancelled' ||
      errorMessage.includes('popup-closed-by-user')
    ) {
      return null;
    }

    if (errorCode === 'auth/popup-blocked' || errorCode === 'auth/operation-not-supported-in-this-environment') {
      console.warn('Google sign-in popup was blocked by browser:', errorCode);
      if (typeof window !== 'undefined') {
        const isEn = getStoredLanguage() === 'en';
        window.dispatchEvent(new CustomEvent('auth-mobile-notice', {
          detail: {
            type: 'popup-blocked',
            message: isEn
              ? 'Pop-ups are blocked by your browser. Please allow pop-ups or use "Redirect Sign-In".'
              : 'ব্রাউজারে পপআপ ব্লক রয়েছে। Pop-ups এলাও করুন অথবা "Redirect লগইন" ব্যবহার করুন।'
          }
        }));
      }
      return null;
    }

    console.warn('Google sign in warning:', errorCode, errorMessage);
    if (typeof window !== 'undefined' && errorMessage) {
      const isEn = getStoredLanguage() === 'en';
      window.dispatchEvent(new CustomEvent('auth-mobile-notice', {
        detail: {
          type: 'auth-error',
          message: errorCode === 'auth/network-request-failed'
            ? (isEn ? 'Please check your internet connection and try again.' : 'ইন্টারনেট সংযোগ চেক করুন এবং পুনরায় চেষ্টা করুন।')
            : errorCode === 'auth/unauthorized-domain'
              ? (isEn ? 'This domain is not authorized in Firebase Auth.' : 'এই ডোমেইনটি Firebase Auth-এ অনুমোদিত নয়।')
              : (isEn ? 'Unable to sign in right now. Please try again.' : 'লগইন করতে সমস্যা হচ্ছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।')
        }
      }));
    }
    return null;
  }
};

/**
 * Redirect-based Google Sign-In (ideal for mobile WebViews or strict popup-blocking browsers)
 */
export const googleSignInWithRedirect = async (loginHint?: string): Promise<void> => {
  const googleProvider = createGoogleProvider({
    forceAccountSelect: true,
    includeWorkspaceScopes: false,
    loginHint
  });
  await signInWithRedirect(auth, googleProvider);
};

/**
 * Google Sign-In requesting Workspace (Contacts & Gmail) scopes
 */
export const googleWorkspaceSignIn = async (
  forceAccountSelect: boolean = true
): Promise<{ user: User; accessToken: string | null } | null> => {
  return await googleSignIn({
    forceAccountSelect,
    includeWorkspaceScopes: true
  });
};

/**
 * Switch to another Google Account (or specific saved email via loginHint)
 */
export const switchGoogleAccount = async (
  loginHint?: string
): Promise<{ user: User; accessToken: string | null } | null> => {
  return await googleSignIn({
    forceAccountSelect: true,
    includeWorkspaceScopes: false,
    loginHint
  });
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

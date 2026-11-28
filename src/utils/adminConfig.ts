import { User } from 'firebase/auth';
import { AdminRoleRecord } from '../types';

export const PRIMARY_ADMIN_EMAIL = 'skr491694@gmail.com';

export function isVerifiedPrimaryAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
}

export function isUserAdmin(
  user: User | null,
  delegatedAdmins: AdminRoleRecord[] = []
): boolean {
  if (!user) return false;
  if (isVerifiedPrimaryAdminEmail(user.email) && user.emailVerified !== false) {
    return true;
  }
  return delegatedAdmins.some(
    (admin) =>
      admin.uid === user.uid ||
      (user.email &&
        admin.email.toLowerCase() === user.email.toLowerCase() &&
        user.emailVerified !== false)
  );
}

import type { User } from "@supabase/supabase-js";

/**
 * Checks whether the current user is an administrator.
 * Matches either:
 * 1. `profileRole === 'admin'` from `public.profiles.role`, OR
 * 2. User email listed in `NEXT_PUBLIC_ADMIN_EMAILS` (comma-separated in .env.local), OR
 * 3. `user.app_metadata?.role === 'admin'` / `user.user_metadata?.role === 'admin'`.
 */
export function isAdminUser(
  user: User | null | undefined,
  profileRole?: string | null
): boolean {
  if (!user) return false;

  if (profileRole?.toLowerCase() === "admin") return true;
  if (user.app_metadata?.role === "admin") return true;
  if (user.user_metadata?.role === "admin") return true;

  const envEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (user.email && envEmails.includes(user.email.toLowerCase())) {
    return true;
  }

  return false;
}

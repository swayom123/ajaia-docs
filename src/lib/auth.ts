import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export const CURRENT_USER_COOKIE = "currentUserId";

export async function getCurrentUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(CURRENT_USER_COOKIE)?.value?.trim();
  return value || null;
}

/**
 * Resolves the active user from the HttpOnly cookie.
 * Falls back to the first seeded user only if no cookie is set yet so
 * first-time reviewers land in a working session; invalid cookie IDs return null.
 */
export async function getCurrentUser() {
  const cookieUserId = await getCurrentUserId();

  if (cookieUserId) {
    return prisma.user.findUnique({
      where: { id: cookieUserId },
      select: { id: true, name: true, email: true, avatarColor: true },
    });
  }

  return prisma.user.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, avatarColor: true },
  });
}

/**
 * Strict user ID check for API routes: requires a valid user in DB.
 * Uses the cookie if present, or falls back to the default seeded user
 * only when no cookie has been set yet; rejects unknown cookie IDs with null (401).
 */
export async function requireCurrentUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}

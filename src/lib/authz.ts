import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export type ShareRoleValue = "editor" | "viewer";
export type DocumentRole = "owner" | ShareRoleValue | null;
export type PermissionAction = "read" | "edit" | "share" | "delete";

export interface AuthorizableDocument {
  ownerId: string;
  shares?: Array<{ userId: string; role: ShareRoleValue }>;
}

export function resolveDocumentRole(
  userId: string | null | undefined,
  doc: AuthorizableDocument
): DocumentRole {
  if (!userId) return null;
  if (doc.ownerId === userId) return "owner";
  const share = doc.shares?.find((s) => s.userId === userId);
  return share ? share.role : null;
}

export function canPerformAction(
  role: DocumentRole,
  action: PermissionAction
): boolean {
  if (!role) return false;
  switch (action) {
    case "read":
      return role === "owner" || role === "editor" || role === "viewer";
    case "edit":
      return role === "owner" || role === "editor";
    case "share":
    case "delete":
      return role === "owner";
  }
}

export type AuthzResult =
  | { ok: true; role: Exclude<DocumentRole, null> }
  | { ok: false; status: 401 | 403 | 404; error: string };

export function authorizeDocumentAccess(
  userId: string | null | undefined,
  doc: AuthorizableDocument | null,
  action: PermissionAction
): AuthzResult {
  if (!userId) {
    return { ok: false, status: 401, error: "Authentication required" };
  }
  if (!doc) {
    return { ok: false, status: 404, error: "Document not found" };
  }
  const role = resolveDocumentRole(userId, doc);
  if (!role || !canPerformAction(role, action)) {
    return {
      ok: false,
      status: 403,
      error: "You do not have permission to perform this action",
    };
  }
  return { ok: true, role };
}

export async function requireDocumentPermission(
  documentId: string,
  userId: string | null | undefined,
  action: PermissionAction
) {
  if (!userId) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: {
      owner: {
        select: { id: true, name: true, email: true, avatarColor: true },
      },
      shares: {
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarColor: true },
          },
        },
      },
    },
  });

  const authz = authorizeDocumentAccess(userId, document, action);
  if (!authz.ok) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: authz.error },
        { status: authz.status }
      ),
    };
  }

  return {
    ok: true as const,
    document: document!,
    role: authz.role,
  };
}

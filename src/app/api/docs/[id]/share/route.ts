import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserId } from "@/lib/auth";
import { requireDocumentPermission } from "@/lib/authz";
import { revokeShareSchema, shareDocumentSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = await requireCurrentUserId();
    const authz = await requireDocumentPermission(id, userId, "share");

    if (!authz.ok) {
      return authz.response;
    }

    return NextResponse.json({ shares: authz.document.shares });
  } catch (err) {
    console.error("GET /api/docs/[id]/share failed:", err);
    return NextResponse.json(
      { error: "Failed to load sharing settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = await requireCurrentUserId();
    const authz = await requireDocumentPermission(id, userId, "share");

    if (!authz.ok) {
      return authz.response;
    }

    const body = await request.json().catch(() => null);
    const parsed = shareDocumentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid share payload" },
        { status: 400 }
      );
    }

    if (parsed.data.userId === authz.document.ownerId) {
      return NextResponse.json(
        { error: "Cannot share a document with its owner" },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: parsed.data.userId },
      select: { id: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "Target user not found" },
        { status: 404 }
      );
    }

    const share = await prisma.documentShare.upsert({
      where: {
        documentId_userId: {
          documentId: id,
          userId: parsed.data.userId,
        },
      },
      update: { role: parsed.data.role },
      create: {
        documentId: id,
        userId: parsed.data.userId,
        role: parsed.data.role,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarColor: true },
        },
      },
    });

    return NextResponse.json({ share });
  } catch (err) {
    console.error("PUT /api/docs/[id]/share failed:", err);
    return NextResponse.json(
      { error: "Failed to update sharing permissions" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = await requireCurrentUserId();
    const authz = await requireDocumentPermission(id, userId, "share");

    if (!authz.ok) {
      return authz.response;
    }

    const queryUserId = request.nextUrl.searchParams.get("userId");
    const body = queryUserId
      ? { userId: queryUserId }
      : await request.json().catch(() => null);
    const parsed = revokeShareSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "User ID is required" },
        { status: 400 }
      );
    }

    await prisma.documentShare.deleteMany({
      where: {
        documentId: id,
        userId: parsed.data.userId,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/docs/[id]/share failed:", err);
    return NextResponse.json(
      { error: "Failed to revoke access" },
      { status: 500 }
    );
  }
}
